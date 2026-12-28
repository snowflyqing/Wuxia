import { MATERIAL_BY_ID, MaterialId, addMaterial } from '../data/materials';
import { JIANGHU_BOUNTIES, STORY_QUESTS } from '../data/quests';
import { QuestDef, QuestKind, QuestProgress, SaveProgress } from '../types';

export const ALL_QUESTS: QuestDef[] = [...STORY_QUESTS, ...JIANGHU_BOUNTIES];

export function normalizeQuestProgress(rawList: unknown): QuestProgress[] {
  const arr = Array.isArray(rawList) ? rawList : [];
  return ALL_QUESTS.map((def) => {
    const found = arr.find(
      (item): item is Record<string, unknown> =>
        Boolean(item) &&
        typeof item === 'object' &&
        (item as Record<string, unknown>).questId === def.id
    );
    const rawProgress = found?.progress;
    const progress =
      typeof rawProgress === 'number' && Number.isFinite(rawProgress)
        ? Math.max(0, Math.min(999_999, Math.floor(rawProgress)))
        : 0;
    return {
      questId: def.id,
      progress,
      claimed: Boolean(found?.claimed),
    };
  });
}

function hasClearedDifficulty(save: SaveProgress, minTier: number): boolean {
  const map = save.clearedArenaDifficulties ?? {};
  for (const tiers of Object.values(map)) {
    if (Array.isArray(tiers) && tiers.some((t) => t >= minTier)) return true;
  }
  return false;
}

/**
 * Keeps progress entries synchronized with persistent save milestones
 * so returning players immediately get credit for chapters, meridians,
 * manuals, difficulties, and cumulative stats already earned.
 */
export function syncRetroactiveQuestProgress(save: SaveProgress): QuestProgress[] {
  const base = normalizeQuestProgress(save.questProgress);
  const byId = new Map(base.map((p) => [p.questId, { ...p }]));

  for (const def of ALL_QUESTS) {
    const entry = byId.get(def.id);
    if (!entry || entry.claimed) continue;

    let derived = entry.progress;
    if (def.kind === 'kills') {
      derived = Math.max(derived, Math.floor(save.totalKills ?? 0));
    } else if (def.kind === 'parries') {
      derived = Math.max(derived, Math.floor(save.totalParries ?? 0));
    } else if (def.kind === 'combos') {
      derived = Math.max(derived, Math.floor(save.bestCombo ?? 0));
    } else if (def.kind === 'qiyu') {
      derived = Math.max(derived, Math.floor(save.qiyuCount ?? 0), (save.usedQiyuArenas ?? []).length);
    } else if (def.kind === 'arena_clear' && def.arenaId) {
      if ((save.clearedArenas ?? []).includes(def.arenaId)) {
        derived = Math.max(derived, def.target);
      }
    } else if (def.kind === 'meridian_unlock') {
      derived = Math.max(derived, (save.unlockedMeridians ?? []).length);
    } else if (def.kind === 'manual_own') {
      derived = Math.max(derived, (save.ownedManualIds ?? []).length);
    } else if (def.kind === 'difficulty_clear') {
      const minTier = def.difficultyMin ?? 2;
      if (hasClearedDifficulty(save, minTier)) {
        derived = Math.max(derived, def.target);
      }
    } else if (def.kind === 'craft_or_enhance') {
      const hasEnhanced =
        (save.inventory ?? []).some((it) => (it.enhanceLevel ?? 0) > 0) ||
        Boolean(save.equipped?.weapon && (save.equipped.weapon.enhanceLevel ?? 0) > 0) ||
        Boolean(save.equipped?.armor && (save.equipped.armor.enhanceLevel ?? 0) > 0) ||
        Boolean(save.equipped?.jade && (save.equipped.jade.enhanceLevel ?? 0) > 0);
      if (hasEnhanced) {
        derived = Math.max(derived, def.target);
      }
    }

    entry.progress = Math.min(def.target, derived);
  }

  return ALL_QUESTS.map((def) => byId.get(def.id) ?? { questId: def.id, progress: 0, claimed: false });
}

export function incrementQuestProgressList(
  questProgress: QuestProgress[],
  kind: QuestKind,
  value: number
): QuestProgress[] {
  const safeValue = Math.max(0, Math.floor(value));
  if (safeValue <= 0) return questProgress;
  const byId = new Map(questProgress.map((p) => [p.questId, { ...p }]));
  for (const def of ALL_QUESTS) {
    if (def.kind !== kind) continue;
    const entry = byId.get(def.id) ?? { questId: def.id, progress: 0, claimed: false };
    if (entry.claimed) continue;
    if (kind === 'combos') {
      entry.progress = Math.min(def.target, Math.max(entry.progress, safeValue));
    } else {
      entry.progress = Math.min(def.target, entry.progress + safeValue);
    }
    byId.set(def.id, entry);
  }
  return ALL_QUESTS.map((def) => byId.get(def.id) ?? { questId: def.id, progress: 0, claimed: false });
}

export function countClaimableQuests(
  questProgress: QuestProgress[],
  scope: 'all' | 'story' | 'bounty' = 'all'
): number {
  const pool =
    scope === 'story' ? STORY_QUESTS : scope === 'bounty' ? JIANGHU_BOUNTIES : ALL_QUESTS;
  let count = 0;
  for (const def of pool) {
    const prog = questProgress.find((p) => p.questId === def.id);
    if (prog && !prog.claimed && prog.progress >= def.target) {
      count += 1;
    }
  }
  return count;
}

export interface ActiveMainQuestView {
  def: QuestDef;
  progress: number;
  claimable: boolean;
  pct: number;
}

/**
 * Picks the quest shown in the compact HUD tracker:
 * prioritizes the first claimable main story quest so players notice finished
 * rewards immediately, otherwise shows the first incomplete chapter quest.
 */
export function getActiveMainQuest(questProgress: QuestProgress[]): ActiveMainQuestView | null {
  let firstIncomplete: ActiveMainQuestView | null = null;
  for (const def of STORY_QUESTS) {
    const p = questProgress.find((item) => item.questId === def.id);
    const val = Math.min(def.target, Math.max(0, p?.progress ?? 0));
    const claimed = Boolean(p?.claimed);
    if (claimed) continue;
    const claimable = val >= def.target;
    const pct = Math.min(100, (val / Math.max(1, def.target)) * 100);
    if (claimable) {
      return { def, progress: val, claimable: true, pct: 100 };
    }
    if (!firstIncomplete) {
      firstIncomplete = { def, progress: val, claimable: false, pct };
    }
  }
  return firstIncomplete;
}

export function claimQuestInSave(
  save: SaveProgress,
  questId: string
): { ok: true; nextSave: SaveProgress; def: QuestDef } | { ok: false } {
  const def = ALL_QUESTS.find((q) => q.id === questId);
  if (!def) return { ok: false };
  const normalized = normalizeQuestProgress(save.questProgress);
  const prog = normalized.find((p) => p.questId === questId);
  if (!prog || prog.claimed || prog.progress < def.target) {
    return { ok: false };
  }
  prog.claimed = true;

  let nextMaterials = { ...save.materials };
  if (def.rewardMaterials) {
    for (const [matId, count] of Object.entries(def.rewardMaterials)) {
      if (typeof count === 'number' && count > 0) {
        nextMaterials = addMaterial(nextMaterials, matId as MaterialId, count);
      }
    }
  }

  return {
    ok: true,
    def,
    nextSave: {
      ...save,
      questProgress: normalized,
      xp: save.xp + def.rewardXp,
      totalXp: save.totalXp + def.rewardXp,
      silver: save.silver + def.rewardSilver,
      sectRep: save.sectRep + def.rewardSectRep,
      materials: nextMaterials,
    },
  };
}

export function formatRewardMaterials(rewardMaterials?: QuestDef['rewardMaterials']): string {
  if (!rewardMaterials) return '';
  const parts: string[] = [];
  for (const [matId, count] of Object.entries(rewardMaterials)) {
    if (typeof count !== 'number' || count <= 0) continue;
    const def = MATERIAL_BY_ID[matId as MaterialId];
    if (def) {
      parts.push(`${def.name}×${count}`);
    }
  }
  return parts.join(' · ');
}
