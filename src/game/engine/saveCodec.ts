import { ARENAS } from '../data/arenas';
import { getManualById } from '../data/manuals';
import { EMPTY_MODIFIERS, sumUnlockedMeridianCosts } from '../data/meridians';
import { normalizeQuestProgress, syncRetroactiveQuestProgress } from './questSystem';
import { SECTS } from '../data/sects';
import { createEmptyEquipped, rebalanceEquipmentItem } from '../data/equipment';
import { EquipmentItem, SaveProgress, StatModifiers } from '../types';

export const MAX_SAVE_FILE_BYTES = 512 * 1024;
export const SAVE_EXPORT_VERSION = 1;
const MAX_SAFE_INT = 99_999_999;
const MAX_INVENTORY_ITEMS = 200;
const MAX_STRING_LIST = 100;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function stripUnsafeKeys(value: unknown, depth = 0): unknown {
  if (depth > 8 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.slice(0, 300).map((item) => stripUnsafeKeys(item, depth + 1));
  }
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    clean[key] = stripUnsafeKeys(val, depth + 1);
  }
  return clean;
}

function clampNonNegNumber(val: unknown, fallback: number, max = MAX_SAFE_INT): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback;
  return Math.max(0, Math.min(max, val));
}

function clampNonNegInt(val: unknown, fallback: number, max = MAX_SAFE_INT): number {
  return Math.floor(clampNonNegNumber(val, fallback, max));
}

function sanitizeStringArray(val: unknown, maxLen = MAX_STRING_LIST): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0 && item.length <= 64)
    .slice(0, maxLen);
}

function isPlainEquipmentLike(val: unknown): val is EquipmentItem {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
  const obj = val as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    typeof obj.name === 'string' &&
    (obj.slot === 'weapon' || obj.slot === 'armor' || obj.slot === 'jade') &&
    (obj.rarity === 'common' ||
      obj.rarity === 'rare' ||
      obj.rarity === 'epic' ||
      obj.rarity === 'legendary' ||
      obj.rarity === 'immortal')
  );
}

export function serializeSaveExport(save: SaveProgress): string {
  return JSON.stringify(
    {
      game: '剑影江湖录 · Blade Shadow',
      version: SAVE_EXPORT_VERSION,
      exportedAt: new Date().toISOString(),
      saveProgress: save,
    },
    null,
    2
  );
}

export function parseAndValidateSaveImport(
  rawJson: string,
  fallback: SaveProgress
): { ok: true; save: SaveProgress } | { ok: false; error: string } {
  if (typeof rawJson !== 'string' || rawJson.trim().length === 0) {
    return { ok: false, error: '存档内容为空，请选择有效的 .json 存档文件。' };
  }
  if (new TextEncoder().encode(rawJson).byteLength > MAX_SAVE_FILE_BYTES) {
    return { ok: false, error: '存档文件过大（上限 512KB），请确认是否为本游戏导出的文件。' };
  }

  let parsedRaw: unknown;
  try {
    parsedRaw = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: '存档文件格式损坏，无法解析 JSON。' };
  }

  const sanitizedRoot = stripUnsafeKeys(parsedRaw);
  if (!sanitizedRoot || typeof sanitizedRoot !== 'object' || Array.isArray(sanitizedRoot)) {
    return { ok: false, error: '存档数据结构无效。' };
  }

  const rootObj = sanitizedRoot as Record<string, unknown>;
  const candidateObj =
    rootObj.saveProgress &&
    typeof rootObj.saveProgress === 'object' &&
    !Array.isArray(rootObj.saveProgress)
      ? (rootObj.saveProgress as Record<string, unknown>)
      : rootObj;

  // Require at least one recognizable save field so arbitrary JSON files are rejected cleanly.
  const hasCoreField =
    'sectId' in candidateObj ||
    'xp' in candidateObj ||
    'totalXp' in candidateObj ||
    'silver' in candidateObj ||
    'inventory' in candidateObj ||
    'equipped' in candidateObj;
  if (!hasCoreField) {
    return { ok: false, error: '该 JSON 文件不是《剑影江湖录》的有效存档。' };
  }

  const unlockedMeridians = sanitizeStringArray(candidateObj.unlockedMeridians, 24);
  const xp = clampNonNegNumber(candidateObj.xp, fallback.xp);
  const minTotalXp = xp + sumUnlockedMeridianCosts(unlockedMeridians);
  const totalXp = Math.max(
    xp,
    clampNonNegNumber(candidateObj.totalXp, minTotalXp)
  );

  const rawDifficulty = candidateObj.difficulty;
  const difficulty: 1 | 2 | 3 = rawDifficulty === 2 || rawDifficulty === 3 ? rawDifficulty : 1;
  const rawUnlocked = candidateObj.unlockedDifficulty;
  const unlockedDifficulty: 1 | 2 | 3 =
    rawUnlocked === 2 || rawUnlocked === 3 ? rawUnlocked : 1;

  const rawEquipped =
    candidateObj.equipped && typeof candidateObj.equipped === 'object' && !Array.isArray(candidateObj.equipped)
      ? (candidateObj.equipped as Record<string, unknown>)
      : {};
  const emptyEquipped = createEmptyEquipped();
  const equipped = {
    weapon: isPlainEquipmentLike(rawEquipped.weapon)
      ? rebalanceEquipmentItem(rawEquipped.weapon)
      : emptyEquipped.weapon,
    armor: isPlainEquipmentLike(rawEquipped.armor)
      ? rebalanceEquipmentItem(rawEquipped.armor)
      : emptyEquipped.armor,
    jade: isPlainEquipmentLike(rawEquipped.jade)
      ? rebalanceEquipmentItem(rawEquipped.jade)
      : emptyEquipped.jade,
  };

  const inventory = Array.isArray(candidateObj.inventory)
    ? candidateObj.inventory
        .filter(isPlainEquipmentLike)
        .slice(0, MAX_INVENTORY_ITEMS)
        .map((it) => rebalanceEquipmentItem(it))
    : fallback.inventory;

  const rawMaterials =
    candidateObj.materials && typeof candidateObj.materials === 'object' && !Array.isArray(candidateObj.materials)
      ? (candidateObj.materials as Record<string, unknown>)
      : {};

  const rawFragments =
    candidateObj.manualFragments &&
    typeof candidateObj.manualFragments === 'object' &&
    !Array.isArray(candidateObj.manualFragments)
      ? (candidateObj.manualFragments as Record<string, unknown>)
      : {};
  const manualFragments: Record<string, number> = {};
  for (const [k, v] of Object.entries(rawFragments).slice(0, 120)) {
    if (k.length <= 64 && typeof v === 'number' && Number.isFinite(v) && v > 0) {
      manualFragments[k] = clampNonNegInt(v, 0, 9999);
    }
  }

  const rawClearedMap =
    candidateObj.clearedArenaDifficulties &&
    typeof candidateObj.clearedArenaDifficulties === 'object' &&
    !Array.isArray(candidateObj.clearedArenaDifficulties)
      ? (candidateObj.clearedArenaDifficulties as Record<string, unknown>)
      : {};
  const clearedArenaDifficulties: Record<string, (1 | 2 | 3)[]> = {};
  for (const [arenaId, tiers] of Object.entries(rawClearedMap).slice(0, 20)) {
    if (Array.isArray(tiers)) {
      const validTiers = Array.from(
        new Set(tiers.filter((t): t is 1 | 2 | 3 => t === 1 || t === 2 || t === 3))
      );
      if (validTiers.length > 0) {
        clearedArenaDifficulties[arenaId] = validTiers;
      }
    }
  }

  const rawSectId = typeof candidateObj.sectId === 'string' ? candidateObj.sectId : '';
  const sectId = rawSectId in SECTS ? (rawSectId as SaveProgress['sectId']) : fallback.sectId;

  const rawPlayerName = typeof candidateObj.playerName === 'string' ? candidateObj.playerName.trim() : '';
  const playerName = rawPlayerName.length > 0 ? rawPlayerName.slice(0, 20) : '江湖少侠';

  const ownedManualIds = sanitizeStringArray(candidateObj.ownedManualIds, 40).filter((id) =>
    Boolean(getManualById(id))
  );
  const equippedManualId =
    typeof candidateObj.equippedManualId === 'string' &&
    ownedManualIds.includes(candidateObj.equippedManualId) &&
    getManualById(candidateObj.equippedManualId)
      ? candidateObj.equippedManualId
      : null;

  const questProgress = normalizeQuestProgress(candidateObj.questProgress);

  const rawQiyuBonuses =
    candidateObj.qiyuBonuses &&
    typeof candidateObj.qiyuBonuses === 'object' &&
    !Array.isArray(candidateObj.qiyuBonuses)
      ? (candidateObj.qiyuBonuses as Record<string, unknown>)
      : {};
  const qiyuBonuses: StatModifiers = { ...EMPTY_MODIFIERS };
  for (const key of Object.keys(EMPTY_MODIFIERS) as (keyof StatModifiers)[]) {
    const val = rawQiyuBonuses[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      qiyuBonuses[key] = Math.max(-500, Math.min(500, val));
    }
  }

  const nextSave: SaveProgress = {
    ...fallback,
    sectId,
    xp,
    totalXp,
    silver: clampNonNegInt(candidateObj.silver, fallback.silver),
    sectRep: clampNonNegInt(candidateObj.sectRep, fallback.sectRep),
    unlockedMeridians,
    questProgress,
    bestCombo: clampNonNegInt(candidateObj.bestCombo, 0, 99_999),
    bestScore: clampNonNegInt(candidateObj.bestScore, 0),
    bestEndlessWave: clampNonNegInt(candidateObj.bestEndlessWave, 0, 9_999),
    playerName,
    gameMode: candidateObj.gameMode === 'endless' ? 'endless' : 'story',
    arenaIndex: Math.min(
      Math.max(0, ARENAS.length - 1),
      clampNonNegInt(candidateObj.arenaIndex, 0, ARENAS.length - 1)
    ),
    difficulty: Math.min(difficulty, unlockedDifficulty) as 1 | 2 | 3,
    unlockedDifficulty,
    clearedArenas: sanitizeStringArray(candidateObj.clearedArenas, 20),
    clearedArenaDifficulties,
    usedQiyuArenas: sanitizeStringArray(candidateObj.usedQiyuArenas, 20),
    qiyuBonuses,
    activeModIds: sanitizeStringArray(candidateObj.activeModIds, 40),
    customMods: [],
    equipped,
    inventory,
    manualFragments,
    ownedManualIds,
    equippedManualId,
    materials: {
      iron_sand: clampNonNegInt(rawMaterials.iron_sand, 0, 999_999),
      cold_steel: clampNonNegInt(rawMaterials.cold_steel, 0, 999_999),
      xuantie: clampNonNegInt(rawMaterials.xuantie, 0, 999_999),
      shenbing_sui: clampNonNegInt(rawMaterials.shenbing_sui, 0, 999_999),
    },
  };

  nextSave.questProgress = syncRetroactiveQuestProgress(nextSave);
  return { ok: true, save: nextSave };
}
