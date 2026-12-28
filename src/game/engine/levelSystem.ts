import { ArenaTheme, ItemRarity, StatModifiers } from '../types';

export const MAX_PLAYER_LEVEL = 60;

/**
 * Generates the monotonic cumulative XP threshold table for Lv.1 .. Lv.60.
 * Greatly increased cultivation requirements for a deliberate, rewarding progression curve:
 * - Lv.1: 0, Lv.2: 450, Lv.5: 2,700, Lv.6: 3,750 (enters 绯樱渡口 6-15)
 * - Lv.16: 25,650 (enters 啸风山庄 16-25)
 * - Lv.26: 71,950 (enters 赤霄古坛 26-35)
 * - Lv.36: 153,850 (enters 断云崖顶 36-45)
 * - Lv.46: 285,450 (enters 古刹梵音阁 46-60)
 * - Lv.60: 588,200
 */
function buildLevelExpTable(): number[] {
  const table: number[] = [0]; // Lv.1
  let total = 0;
  for (let lvl = 2; lvl <= MAX_PLAYER_LEVEL; lvl++) {
    const step =
      lvl <= 6
        ? 450 + (lvl - 2) * 150
        : lvl <= 16
          ? 1200 + (lvl - 6) * 180
          : lvl <= 26
            ? 3200 + (lvl - 16) * 260
            : lvl <= 36
              ? 6100 + (lvl - 26) * 380
              : lvl <= 46
                ? 10300 + (lvl - 36) * 520
                : 16000 + (lvl - 46) * 750;
    total += Math.round(step / 10) * 10;
    table.push(total);
  }
  return table;
}

export const LEVEL_EXP_TABLE: number[] = buildLevelExpTable();

export function getPlayerLevel(xp: number): number {
  const safeXp = Math.max(0, Number.isFinite(xp) ? xp : 0);
  let lvl = 1;
  for (let i = LEVEL_EXP_TABLE.length - 1; i >= 0; i--) {
    if (safeXp >= LEVEL_EXP_TABLE[i]) {
      lvl = i + 1;
      break;
    }
  }
  return Math.min(MAX_PLAYER_LEVEL, lvl);
}

export function getNextLevelXp(xp: number): number {
  const lvl = getPlayerLevel(xp);
  if (lvl >= MAX_PLAYER_LEVEL) return LEVEL_EXP_TABLE[MAX_PLAYER_LEVEL - 1];
  return LEVEL_EXP_TABLE[lvl];
}

export function getLevelProgressPct(xp: number): number {
  const lvl = getPlayerLevel(xp);
  if (lvl >= MAX_PLAYER_LEVEL) return 100;
  const prev = LEVEL_EXP_TABLE[lvl - 1] ?? 0;
  const next = LEVEL_EXP_TABLE[lvl] ?? prev + 1;
  return Math.max(0, Math.min(100, ((xp - prev) / Math.max(1, next - prev)) * 100));
}

export interface ArenaLevelRange {
  arenaId: ArenaTheme['id'];
  chapter: number;
  minLevel: number;
  maxLevel: number;
  requiredXp: number;
}

export const ARENA_LEVEL_RANGES: Record<ArenaTheme['id'], ArenaLevelRange> = {
  huashan_peak: {
    arenaId: 'huashan_peak',
    chapter: 1,
    minLevel: 1,
    maxLevel: 5,
    requiredXp: LEVEL_EXP_TABLE[0],
  },
  peach_blossom: {
    arenaId: 'peach_blossom',
    chapter: 2,
    minLevel: 6,
    maxLevel: 15,
    requiredXp: LEVEL_EXP_TABLE[5],
  },
  juxian_hall: {
    arenaId: 'juxian_hall',
    chapter: 3,
    minLevel: 16,
    maxLevel: 25,
    requiredXp: LEVEL_EXP_TABLE[15],
  },
  bright_summit: {
    arenaId: 'bright_summit',
    chapter: 4,
    minLevel: 26,
    maxLevel: 35,
    requiredXp: LEVEL_EXP_TABLE[25],
  },
  black_wood_cliff: {
    arenaId: 'black_wood_cliff',
    chapter: 5,
    minLevel: 36,
    maxLevel: 45,
    requiredXp: LEVEL_EXP_TABLE[35],
  },
  shaolin_pavilion: {
    arenaId: 'shaolin_pavilion',
    chapter: 6,
    minLevel: 46,
    maxLevel: 60,
    requiredXp: LEVEL_EXP_TABLE[45],
  },
};

export const ARENA_LEVEL_REQUIREMENTS: Record<ArenaTheme['id'], { level: number; xp: number }> = {
  huashan_peak: {
    level: ARENA_LEVEL_RANGES.huashan_peak.minLevel,
    xp: ARENA_LEVEL_RANGES.huashan_peak.requiredXp,
  },
  peach_blossom: {
    level: ARENA_LEVEL_RANGES.peach_blossom.minLevel,
    xp: ARENA_LEVEL_RANGES.peach_blossom.requiredXp,
  },
  juxian_hall: {
    level: ARENA_LEVEL_RANGES.juxian_hall.minLevel,
    xp: ARENA_LEVEL_RANGES.juxian_hall.requiredXp,
  },
  bright_summit: {
    level: ARENA_LEVEL_RANGES.bright_summit.minLevel,
    xp: ARENA_LEVEL_RANGES.bright_summit.requiredXp,
  },
  black_wood_cliff: {
    level: ARENA_LEVEL_RANGES.black_wood_cliff.minLevel,
    xp: ARENA_LEVEL_RANGES.black_wood_cliff.requiredXp,
  },
  shaolin_pavilion: {
    level: ARENA_LEVEL_RANGES.shaolin_pavilion.minLevel,
    xp: ARENA_LEVEL_RANGES.shaolin_pavilion.requiredXp,
  },
};

export function getArenaLevelRangeByChapter(chapter: number): [number, number] {
  const match = Object.values(ARENA_LEVEL_RANGES).find((r) => r.chapter === chapter);
  if (match) return [match.minLevel, match.maxLevel];
  if (chapter <= 1) return [1, 5];
  if (chapter >= 6) return [46, 60];
  return [1, 5];
}

export const EQUIPMENT_TIER_SCALING: Record<ItemRarity, { minLevel: number; statMult: number }> = {
  common: { minLevel: 1, statMult: 1.0 },
  rare: { minLevel: 1, statMult: 1.45 },
  epic: { minLevel: 1, statMult: 2.0 },
  legendary: { minLevel: 1, statMult: 2.75 },
  immortal: { minLevel: 1, statMult: 3.6 },
};

/**
 * Smooth monotonic stat multiplier based on equipment level (Lv.1 = 1.0, Lv.60 ~= 3.95x).
 * Ensures higher-level brackets create meaningful power gaps while rarity stays impactful inside every bracket.
 */
export function getLevelStatScale(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_PLAYER_LEVEL, Math.round(level)));
  return Number((1 + (clamped - 1) * 0.05).toFixed(3));
}

/**
 * Scales an equipment item's stat bonuses based on rarity and optional equipment level.
 */
export function scaleEquipmentStats(
  bonuses: Partial<StatModifiers>,
  rarity: ItemRarity,
  level = 1
): Partial<StatModifiers> {
  const rarityMult = EQUIPMENT_TIER_SCALING[rarity]?.statMult ?? 1.0;
  const levelMult = getLevelStatScale(level);
  const flatMult = rarityMult * levelMult;
  const pctMult = rarityMult * (1 + (levelMult - 1) * 0.55);

  const scaled: Partial<StatModifiers> = {};
  for (const key of Object.keys(bonuses) as (keyof StatModifiers)[]) {
    const val = bonuses[key];
    if (typeof val !== 'number') continue;
    if (key.endsWith('Flat') && key !== 'parryWindowFlat' && key !== 'neiliRegenFlat') {
      scaled[key] = Math.max(1, Math.round(val * flatMult));
    } else if (key === 'parryWindowFlat' || key === 'neiliRegenFlat') {
      scaled[key] = Number((val * Math.min(2.4, Math.max(1.0, pctMult * 0.85))).toFixed(2));
    } else {
      scaled[key] = Number((val * pctMult).toFixed(3));
    }
  }
  return scaled;
}
