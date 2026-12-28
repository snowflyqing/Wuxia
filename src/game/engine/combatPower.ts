import { computeActiveImmortalSetBonus } from '../data/immortalSets';
import { ItemRarity, SaveProgress } from '../types';
import { getPlayerLevel } from './levelSystem';
import { compileEffectiveStats } from './modEngine';

export interface CombatPowerBreakdown {
  total: number;
  tierLabel: string;
  tierColor: string;
  offense: number;
  defense: number;
  internal: number;
  mastery: number;
  gear: number;
}

const RARITY_POWER_BONUS: Record<ItemRarity, number> = {
  common: 20,
  rare: 60,
  epic: 150,
  legendary: 320,
  immortal: 520,
};

export function getCombatPowerTier(score: number): { label: string; color: string } {
  if (score >= 10000) return { label: '天人合一', color: '#ffd978' };
  if (score >= 6500) return { label: '震古烁今', color: '#e8bd63' };
  if (score >= 3800) return { label: '宗师气象', color: '#c47ae6' };
  if (score >= 2000) return { label: '名动一方', color: '#79b8e6' };
  if (score >= 1000) return { label: '江湖新锐', color: '#53b597' };
  return { label: '初露锋芒', color: '#c8cfc9' };
}

/**
 * Computes deterministic, non-MOD combat power evaluation from sect base,
 * cumulative level, unlocked meridians, ultimate manuals, Qiyu bonuses, and gear.
 */
export function computeCombatPower(save: SaveProgress): CombatPowerBreakdown {
  const cleanSave: SaveProgress = {
    ...save,
    activeModIds: [],
  };
  const stats = compileEffectiveStats(cleanSave, []);
  const playerLevel = getPlayerLevel(Math.max(save.xp ?? 0, save.totalXp ?? save.xp ?? 0));

  const offense = Math.round(
    stats.damage * stats.attackSpeed * (1 + stats.critChance * 0.75) * 10
  );
  const defense = Math.round(
    stats.maxHp * (1 + stats.defensePct * 1.8) * 1.4 + stats.lifestealPct * 800
  );
  const internal = Math.round(
    stats.maxNeili * 0.8 +
      stats.neiliRegen * 45 +
      stats.moveSpeed * 0.25 +
      Math.max(0, stats.parryWindow - 0.16) * 400
  );
  const mastery = Math.round(
    playerLevel * 35 +
      (save.unlockedMeridians?.length ?? 0) * 140 +
      (save.ownedManualIds?.length ?? 0) * 180 +
      (save.equippedManualId ? 240 : 0)
  );

  const slots = [save.equipped?.weapon, save.equipped?.armor, save.equipped?.jade];
  const gear = slots.reduce((sum, item) => {
    if (!item) return sum;
    const lvl = Math.max(1, item.level ?? 1);
    const enhance = Math.max(0, item.enhanceLevel ?? 0);
    const rarityBonus = RARITY_POWER_BONUS[item.rarity] ?? 20;
    return sum + lvl * 12 + enhance * 45 + rarityBonus;
  }, 0);

  const activeSet = computeActiveImmortalSetBonus(save.equipped);
  const setBonusPower = activeSet?.isComplete ? 480 : 0;
  const total = Math.max(0, Math.round(offense + defense + internal + mastery + gear + setBonusPower));
  const tier = getCombatPowerTier(total);

  return {
    total,
    tierLabel: tier.label,
    tierColor: tier.color,
    offense,
    defense,
    internal,
    mastery,
    gear,
  };
}
