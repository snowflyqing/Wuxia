import { ArenaTheme, EquipmentItem, ItemRarity, StatModifiers } from '../types';
import { EMPTY_MODIFIERS, mergeStatModifiers } from '../data/meridians';

export const LEVEL_EXP_TABLE = [
  0,     // Level 1
  100,   // Level 2
  250,   // Level 3
  450,   // Level 4
  700,   // Level 5 (Max)
];

export function getPlayerLevel(xp: number): number {
  let lvl = 1;
  for (let i = LEVEL_EXP_TABLE.length - 1; i >= 0; i--) {
    if (xp >= LEVEL_EXP_TABLE[i]) {
      lvl = i + 1;
      break;
    }
  }
  return Math.min(5, lvl);
}

export function getNextLevelXp(xp: number): number {
  const lvl = getPlayerLevel(xp);
  if (lvl >= 5) return LEVEL_EXP_TABLE[4];
  return LEVEL_EXP_TABLE[lvl];
}

export interface ArenaLevelRequirement {
  arenaId: ArenaTheme['id'];
  requiredLevel: number;
  requiredXp: number;
}

export const ARENA_LEVEL_REQUIREMENTS: Record<ArenaTheme['id'], { level: number; xp: number }> = {
  huashan_peak: { level: 1, xp: 0 },
  peach_blossom: { level: 2, xp: 100 },
  juxian_hall: { level: 3, xp: 250 },
  bright_summit: { level: 4, xp: 450 },
  black_wood_cliff: { level: 4, xp: 520 },
  shaolin_pavilion: { level: 5, xp: 700 },
};

export const EQUIPMENT_TIER_SCALING: Record<ItemRarity, { minLevel: number; statMult: number }> = {
  common: { minLevel: 1, statMult: 1.0 },
  rare: { minLevel: 2, statMult: 1.6 },
  epic: { minLevel: 3, statMult: 2.3 },
  legendary: { minLevel: 4, statMult: 3.2 },
};

/**
 * Scales an equipment item's stat bonuses based on its rarity and tier level.
 */
export function scaleEquipmentStats(bonuses: Partial<StatModifiers>, rarity: ItemRarity): Partial<StatModifiers> {
  const mult = EQUIPMENT_TIER_SCALING[rarity]?.statMult ?? 1.0;
  const scaled: Partial<StatModifiers> = {};
  for (const key of Object.keys(bonuses) as (keyof StatModifiers)[]) {
    const val = bonuses[key];
    if (typeof val === 'number') {
      if (key.endsWith('Flat') && key !== 'parryWindowFlat' && key !== 'neiliRegenFlat') {
        scaled[key] = Math.round(val * mult);
      } else if (key === 'parryWindowFlat' || key === 'neiliRegenFlat') {
        scaled[key] = Number((val * Math.min(1.5, Math.max(1.0, mult * 0.85))).toFixed(2));
      } else {
        scaled[key] = Number((val * mult).toFixed(3));
      }
    }
  }
  return scaled;
}
