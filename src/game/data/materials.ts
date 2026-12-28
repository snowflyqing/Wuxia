import { EquipSlot, EquipmentItem, ItemRarity, StatModifiers } from '../types';

export type MaterialId = 'iron_sand' | 'cold_steel' | 'xuantie' | 'shenbing_sui';

export interface MaterialDef {
  id: MaterialId;
  name: string;
  short: string;
  rarity: ItemRarity;
  desc: string;
  color: string;
  bg: string;
  border: string;
}

export interface MaterialRequirement {
  materialId: MaterialId;
  count: number;
}

export interface MaterialDrop {
  materialId: MaterialId;
  count: number;
}

export interface CraftRecipe {
  tier: ItemRarity;
  label: string;
  silverCost: number;
  materials: MaterialRequirement[];
  guaranteeDesc: string;
  minRarity: ItemRarity;
  targetLevel?: number;
}

export interface EnhanceRecipe {
  fromLevel: number;
  toLevel: number;
  silverCost: number;
  materials: MaterialRequirement[];
  bonusMultiplier: number;
}

export const MAX_ENHANCE_LEVEL = 5;
export const ENHANCE_BONUS_PER_LEVEL = 0.12; // +12% per level -> +60% at +5

export const MATERIALS: MaterialDef[] = [
  {
    id: 'iron_sand',
    name: '百炼精铁',
    short: '铁',
    rarity: 'common',
    desc: '千锤百炼而成的凡品精铁，用于基础打造与低阶强化。',
    color: '#d2d8d5',
    bg: '#1c2523',
    border: '#5a6b66',
  },
  {
    id: 'cold_steel',
    name: '寒铁精矿',
    short: '寒',
    rarity: 'rare',
    desc: '深山寒潭采得之良品矿石，用于良品打造与 +2/+3 强化。',
    color: '#53b597',
    bg: '#182b25',
    border: '#3f8f76',
  },
  {
    id: 'xuantie',
    name: '天外乌钢',
    short: '乌',
    rarity: 'epic',
    desc: '沉重无比的珍品乌钢，用于珍品打造与高阶 +3~+5 强化。',
    color: '#79b8e6',
    bg: '#18242f',
    border: '#4d82ab',
  },
  {
    id: 'shenbing_sui',
    name: '星辰陨铁',
    short: '星',
    rarity: 'legendary',
    desc: '天外坠落的神品陨铁，用于打造神品兵甲与 +5 巅峰强化。',
    color: '#e8bd63',
    bg: '#2b2314',
    border: '#cfa041',
  },
];

export const MATERIAL_BY_ID: Record<MaterialId, MaterialDef> = {
  iron_sand: MATERIALS[0],
  cold_steel: MATERIALS[1],
  xuantie: MATERIALS[2],
  shenbing_sui: MATERIALS[3],
};

export function getMaterialById(id: string): MaterialDef | undefined {
  return (MATERIAL_BY_ID as Record<string, MaterialDef | undefined>)[id];
}

export function getMaterialIdForRarity(rarity: ItemRarity): MaterialId {
  switch (rarity) {
    case 'immortal':
    case 'legendary':
      return 'shenbing_sui';
    case 'epic':
      return 'xuantie';
    case 'rare':
      return 'cold_steel';
    default:
      return 'iron_sand';
  }
}

/**
 * Salvaging yields a material strictly ONE quality tier below the item:
 *   common (白色/凡品)   -> null (silver only)
 *   rare (绿色/良品)     -> iron_sand (凡品)
 *   epic (蓝色/珍品)     -> cold_steel (良品)
 *   legendary (金色/神品)-> xuantie (珍品)
 *   immortal (红色/仙品) -> shenbing_sui (神品)
 */
export function getSalvageMaterialId(rarity: ItemRarity): MaterialId | null {
  switch (rarity) {
    case 'immortal':
      return 'shenbing_sui';
    case 'legendary':
      return 'xuantie';
    case 'epic':
      return 'cold_steel';
    case 'rare':
      return 'iron_sand';
    default:
      return null;
  }
}

export const CRAFT_RECIPES: CraftRecipe[] = [
  {
    tier: 'common',
    label: '凡品打造',
    silverCost: 45,
    materials: [{ materialId: 'iron_sand', count: 2 }],
    guaranteeDesc: '产出凡品或良品装备（小概率珍品）',
    minRarity: 'common',
  },
  {
    tier: 'rare',
    label: '良品打造',
    silverCost: 75,
    materials: [{ materialId: 'cold_steel', count: 2 }],
    guaranteeDesc: '必得良品以上（较高概率珍品）',
    minRarity: 'rare',
  },
  {
    tier: 'epic',
    label: '珍品打造',
    silverCost: 120,
    materials: [{ materialId: 'xuantie', count: 2 }],
    guaranteeDesc: '必得珍品以上（有几率直出神品）',
    minRarity: 'epic',
  },
  {
    tier: 'legendary',
    label: '神品打造',
    silverCost: 200,
    materials: [{ materialId: 'shenbing_sui', count: 2 }],
    guaranteeDesc: '必定锻出神品绝世装备',
    minRarity: 'legendary',
  },
];

export const CRAFT_LEVEL_TIERS = [5, 10, 15, 25, 35, 45, 60] as const;

export function getCraftMaterialCountForLevel(targetLevel: number): number {
  const lvl = Math.max(1, Math.floor(targetLevel));
  if (lvl <= 5) return 2;
  if (lvl <= 10) return 3;
  if (lvl <= 15) return 4;
  if (lvl <= 25) return 5;
  if (lvl <= 35) return 6;
  if (lvl <= 45) return 7;
  return 8;
}

export function getCraftSilverCostForLevel(
  tier: ItemRarity,
  baseSilverCost: number,
  targetLevel: number
): number {
  const lvl = Math.max(1, Math.floor(targetLevel));
  const perLevel = tier === 'legendary' ? 14 : tier === 'epic' ? 9 : tier === 'rare' ? 6 : 4;
  if (lvl === 5) return baseSilverCost;
  if (lvl > 5) return Math.round(baseSilverCost + (lvl - 5) * perLevel);
  return Math.max(20, Math.round(baseSilverCost - (5 - lvl) * perLevel * 0.5));
}

export function getCraftRecipe(tier: ItemRarity, targetLevel = 5): CraftRecipe {
  const base = CRAFT_RECIPES.find((r) => r.tier === tier) ?? CRAFT_RECIPES[0];
  const lvl = Math.max(1, Math.floor(targetLevel));
  const matCount = getCraftMaterialCountForLevel(lvl);
  return {
    ...base,
    targetLevel: lvl,
    silverCost: getCraftSilverCostForLevel(base.tier, base.silverCost, lvl),
    materials: base.materials.map((m) => ({
      ...m,
      count: matCount,
    })),
  };
}

export function getEnhanceMultiplier(enhanceLevel: number): number {
  const clamped = Math.max(0, Math.min(MAX_ENHANCE_LEVEL, Math.floor(enhanceLevel)));
  return Number((1 + clamped * ENHANCE_BONUS_PER_LEVEL).toFixed(4));
}

export function getEnhanceRecipe(currentEnhance: number, itemLevel = 1): EnhanceRecipe | null {
  const from = Math.max(0, Math.floor(currentEnhance));
  if (from >= MAX_ENHANCE_LEVEL) return null;
  const lvl = Math.max(1, Math.floor(itemLevel));
  const to = from + 1;

  if (to === 1) {
    return {
      fromLevel: 0,
      toLevel: 1,
      silverCost: 30 + lvl * 2,
      materials: [{ materialId: 'iron_sand', count: 2 }],
      bonusMultiplier: getEnhanceMultiplier(1),
    };
  }
  if (to === 2) {
    return {
      fromLevel: 1,
      toLevel: 2,
      silverCost: 55 + lvl * 3,
      materials: [{ materialId: 'cold_steel', count: 2 }],
      bonusMultiplier: getEnhanceMultiplier(2),
    };
  }
  if (to === 3) {
    return {
      fromLevel: 2,
      toLevel: 3,
      silverCost: 85 + lvl * 4,
      materials: [
        { materialId: 'cold_steel', count: 3 },
        { materialId: 'xuantie', count: 1 },
      ],
      bonusMultiplier: getEnhanceMultiplier(3),
    };
  }
  if (to === 4) {
    return {
      fromLevel: 3,
      toLevel: 4,
      silverCost: 125 + lvl * 5,
      materials: [{ materialId: 'xuantie', count: 3 }],
      bonusMultiplier: getEnhanceMultiplier(4),
    };
  }
  return {
    fromLevel: 4,
    toLevel: 5,
    silverCost: 180 + lvl * 6,
    materials: [
      { materialId: 'xuantie', count: 2 },
      { materialId: 'shenbing_sui', count: 2 },
    ],
    bonusMultiplier: getEnhanceMultiplier(5),
  };
}

export function computeEnhancedBonuses(
  baseBonuses: Partial<StatModifiers>,
  enhanceLevel: number
): Partial<StatModifiers> {
  const mult = getEnhanceMultiplier(enhanceLevel);
  const out: Partial<StatModifiers> = {};
  for (const k of Object.keys(baseBonuses) as (keyof StatModifiers)[]) {
    const v = baseBonuses[k];
    if (typeof v !== 'number') continue;
    if (k === 'maxHpFlat' || k === 'maxNeiliFlat') {
      out[k] = Math.max(1, Math.round(v * mult));
    } else if (k === 'parryWindowFlat' || k === 'neiliRegenFlat') {
      out[k] = Number((v * mult).toFixed(2));
    } else {
      out[k] = Number((v * mult).toFixed(3));
    }
  }
  return out;
}

export function applyEnhancementToItem(item: EquipmentItem, nextLevel?: number): EquipmentItem {
  const cur = item.enhanceLevel ?? 0;
  const target = Math.max(
    0,
    Math.min(MAX_ENHANCE_LEVEL, Math.floor(nextLevel ?? cur + 1))
  );
  const base = item.baseBonuses ? { ...item.baseBonuses } : { ...item.bonuses };
  return {
    ...item,
    enhanceLevel: target,
    baseBonuses: base,
    bonuses: computeEnhancedBonuses(base, target),
  };
}

export function canAffordMaterials(
  materials: Record<string, number>,
  reqs: MaterialRequirement[]
): { ok: boolean; missingLabel?: string } {
  for (const req of reqs) {
    const owned = materials[req.materialId] ?? 0;
    if (owned < req.count) {
      const def = MATERIAL_BY_ID[req.materialId];
      return { ok: false, missingLabel: `${def.name}不足（${owned}/${req.count}）` };
    }
  }
  return { ok: true };
}

export function consumeMaterials(
  materials: Record<string, number>,
  reqs: MaterialRequirement[]
): Record<string, number> {
  const next = { ...materials };
  for (const req of reqs) {
    next[req.materialId] = Math.max(0, (next[req.materialId] ?? 0) - req.count);
  }
  return next;
}

export function addMaterial(
  materials: Record<string, number>,
  materialId: MaterialId,
  count: number
): Record<string, number> {
  if (count <= 0) return materials;
  return {
    ...materials,
    [materialId]: Math.max(0, (materials[materialId] ?? 0) + Math.floor(count)),
  };
}

export function rollCraftedRarity(tier: ItemRarity, rng: () => number = Math.random): ItemRarity {
  const r = rng();
  if (tier === 'legendary') return 'legendary';
  if (tier === 'epic') return r < 0.22 ? 'legendary' : 'epic';
  if (tier === 'rare') return r < 0.08 ? 'legendary' : r < 0.36 ? 'epic' : 'rare';
  return r < 0.08 ? 'epic' : r < 0.38 ? 'rare' : 'common';
}

export function rollMaterialDrop(opts?: {
  isBoss?: boolean;
  isFinalBoss?: boolean;
  arenaChapter?: number;
  difficulty?: number;
  rng?: () => number;
}): MaterialDrop | null {
  const rand = opts?.rng ?? Math.random;
  const chapter = Math.max(1, opts?.arenaChapter ?? 1);
  const diff = Math.max(1, opts?.difficulty ?? 1);
  const highBias = (chapter - 1) * 0.04 + (diff - 1) * 0.05;

  if (opts?.isFinalBoss) {
    if (rand() > 0.78) return null;
    const r = rand();
    if (r < 0.30 + highBias * 0.45) {
      return { materialId: 'shenbing_sui', count: 1 };
    }
    return { materialId: 'xuantie', count: 1 };
  }

  if (opts?.isBoss) {
    if (rand() > 0.48) return null;
    const r = rand();
    if (r < 0.10 + highBias * 0.35) return { materialId: 'shenbing_sui', count: 1 };
    if (r < 0.45 + highBias * 0.4) return { materialId: 'xuantie', count: 1 };
    return { materialId: 'cold_steel', count: 1 };
  }

  // Regular mob drop significantly reduced (~12% base chance)
  const dropChance = 0.12 + (diff - 1) * 0.03;
  if (rand() > dropChance) return null;

  const r = rand();
  if (r < 0.015 + highBias * 0.1) return { materialId: 'shenbing_sui', count: 1 };
  if (r < 0.09 + highBias * 0.25) return { materialId: 'xuantie', count: 1 };
  if (r < 0.36 + highBias * 0.3) return { materialId: 'cold_steel', count: 1 };
  return { materialId: 'iron_sand', count: 1 };
}

export function formatSlotLabel(slot: EquipSlot | 'random'): string {
  if (slot === 'weapon') return '神兵';
  if (slot === 'armor') return '宝甲';
  if (slot === 'jade') return '玉佩';
  return '随机部位';
}
