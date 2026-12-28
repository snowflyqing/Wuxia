import {
  ArenaId,
  DifficultyTier,
  EquipSlot,
  EquipmentItem,
  EquippedSlots,
  StatModifiers,
} from '../types';
import { getLevelStatScale } from '../engine/levelSystem';

/**
 * Strictly gated drop chance per boss kill at each map's highest difficulty (Tier 3).
 * Immortal sets NEVER drop from regular mobs, lower difficulties, forging, or Qiyu.
 */
export const IMMORTAL_BOSS_DROP_CHANCE = 0.03;
export const IMMORTAL_REQUIRED_DIFFICULTY: DifficultyTier = 3;

export interface ImmortalSetPieceTemplate {
  name: string;
  slot: EquipSlot;
  desc: string;
  bladeColor?: string;
  bonuses: Partial<StatModifiers>; // strictly 5 affixes for immortal rarity
}

export interface ImmortalSetDef {
  id: string;
  arenaId: ArenaId;
  name: string;
  levelRange: [number, number];
  pieces: [ImmortalSetPieceTemplate, ImmortalSetPieceTemplate, ImmortalSetPieceTemplate];
  threePieceBonuses: Partial<StatModifiers>;
  threePieceDefensePct: number;
  threePieceLabel: string;
}

export const IMMORTAL_SETS: ImmortalSetDef[] = [
  {
    id: 'set_huashan_immortal',
    arenaId: 'huashan_peak',
    name: '苍岳问仙',
    levelRange: [1, 5],
    pieces: [
      {
        name: '苍岳斩仙剑',
        slot: 'weapon',
        desc: '苍岳问剑台绝顶遗落之赤锋仙剑，剑意如虹贯苍穹。',
        bladeColor: '#ff5247',
        bonuses: {
          damagePct: 0.18,
          attackSpeedPct: 0.08,
          critChanceFlat: 0.07,
          knockbackPct: 0.14,
          parryWindowFlat: 0.03,
        },
      },
      {
        name: '苍岳云霞羽衣',
        slot: 'armor',
        desc: '采云海赤霞织就之仙衣，轻灵飘逸且坚逾金铁。',
        bonuses: {
          maxHpFlat: 50,
          moveSpeedPct: 0.06,
          parryWindowFlat: 0.04,
          dashCooldownPct: 0.08,
          neiliRegenFlat: 1.8,
        },
      },
      {
        name: '苍岳问道仙璧',
        slot: 'jade',
        desc: '刻有上古剑仙手泽的赤纹玉璧，真气绵延不绝。',
        bonuses: {
          maxNeiliFlat: 40,
          neiliRegenFlat: 2.4,
          critChanceFlat: 0.05,
          moveSpeedPct: 0.05,
          lifestealPct: 0.03,
        },
      },
    ],
    threePieceBonuses: {
      damagePct: 0.18,
      critChanceFlat: 0.08,
      parryWindowFlat: 0.05,
      maxHpFlat: 60,
    },
    threePieceDefensePct: 0.05,
    threePieceLabel: '伤害+18% · 暴击+8% · 招架+0.05s · 气血+60 · 防御+5%',
  },
  {
    id: 'set_peach_immortal',
    arenaId: 'peach_blossom',
    name: '绯樱仙缘',
    levelRange: [6, 15],
    pieces: [
      {
        name: '绯樱绝仙锋',
        slot: 'weapon',
        desc: '渡口古樱灵气凝铸赤刃，出招疾若落英缤纷。',
        bladeColor: '#ff6b7d',
        bonuses: {
          damagePct: 0.19,
          attackSpeedPct: 0.1,
          critChanceFlat: 0.08,
          moveSpeedPct: 0.05,
          lifestealPct: 0.03,
        },
      },
      {
        name: '绯樱霓裳仙衣',
        slot: 'armor',
        desc: '赤樱仙丝织就法衣，行步生风闪避鬼神难测。',
        bonuses: {
          maxHpFlat: 58,
          moveSpeedPct: 0.07,
          dashCooldownPct: 0.1,
          parryWindowFlat: 0.04,
          lifestealPct: 0.03,
        },
      },
      {
        name: '绯樱琉璃仙佩',
        slot: 'jade',
        desc: '封存绯樱仙露的丹红琉璃，滋养经脉生生不息。',
        bonuses: {
          maxNeiliFlat: 44,
          neiliRegenFlat: 2.6,
          lifestealPct: 0.04,
          maxHpFlat: 28,
          dashCooldownPct: 0.08,
        },
      },
    ],
    threePieceBonuses: {
      attackSpeedPct: 0.14,
      moveSpeedPct: 0.1,
      dashCooldownPct: 0.15,
      lifestealPct: 0.04,
    },
    threePieceDefensePct: 0.05,
    threePieceLabel: '攻速+14% · 移速+10% · 轻功冷却-15% · 吸血+4% · 防御+5%',
  },
  {
    id: 'set_juxian_immortal',
    arenaId: 'juxian_hall',
    name: '啸风战仙',
    levelRange: [16, 25],
    pieces: [
      {
        name: '啸风裂天戟',
        slot: 'weapon',
        desc: '啸风山庄镇庄仙兵，一击之下山川震荡。',
        bladeColor: '#ff5b42',
        bonuses: {
          damagePct: 0.2,
          knockbackPct: 0.22,
          attackSpeedPct: 0.08,
          critChanceFlat: 0.07,
          maxHpFlat: 32,
        },
      },
      {
        name: '啸风玄龙仙铠',
        slot: 'armor',
        desc: '赤龙鳞甲千锤成仙铠，不动如山万邪不侵。',
        bonuses: {
          maxHpFlat: 72,
          knockbackPct: 0.18,
          parryWindowFlat: 0.05,
          damagePct: 0.08,
          neiliRegenFlat: 1.8,
        },
      },
      {
        name: '啸风虎魄仙印',
        slot: 'jade',
        desc: '赤炎虎魄雕琢仙印，催动浑厚霸道内劲。',
        bonuses: {
          maxNeiliFlat: 46,
          maxHpFlat: 40,
          damagePct: 0.1,
          knockbackPct: 0.18,
          critChanceFlat: 0.05,
        },
      },
    ],
    threePieceBonuses: {
      damagePct: 0.2,
      knockbackPct: 0.25,
      maxHpFlat: 120,
    },
    threePieceDefensePct: 0.08,
    threePieceLabel: '伤害+20% · 击退+25% · 气血+120 · 防御+8%',
  },
  {
    id: 'set_bright_immortal',
    arenaId: 'bright_summit',
    name: '赤霄焚仙',
    levelRange: [26, 35],
    pieces: [
      {
        name: '赤霄曜炎刃',
        slot: 'weapon',
        desc: '赤霄古坛圣火凝炼之双锋仙刃，灼破护体真罡。',
        bladeColor: '#ff4830',
        bonuses: {
          damagePct: 0.21,
          attackSpeedPct: 0.09,
          critChanceFlat: 0.09,
          lifestealPct: 0.03,
          neiliRegenFlat: 1.8,
        },
      },
      {
        name: '赤霄涅槃仙袍',
        slot: 'armor',
        desc: '浴火不灭之赤金法袍，内息周天疾如烈风。',
        bonuses: {
          maxHpFlat: 78,
          damagePct: 0.1,
          knockbackPct: 0.18,
          parryWindowFlat: 0.05,
          neiliRegenFlat: 2.0,
        },
      },
      {
        name: '赤霄烈阳仙珏',
        slot: 'jade',
        desc: '凝聚烈阳真火之赤玉仙珏，真气取之不竭。',
        bonuses: {
          maxNeiliFlat: 54,
          neiliRegenFlat: 2.8,
          critChanceFlat: 0.07,
          dashCooldownPct: 0.1,
          damagePct: 0.08,
        },
      },
    ],
    threePieceBonuses: {
      damagePct: 0.22,
      critChanceFlat: 0.1,
      neiliRegenFlat: 3.2,
      maxNeiliFlat: 80,
    },
    threePieceDefensePct: 0.07,
    threePieceLabel: '伤害+22% · 暴击+10% · 回气+3.2/s · 内力+80 · 防御+7%',
  },
  {
    id: 'set_blackwood_immortal',
    arenaId: 'black_wood_cliff',
    name: '断云绯仙',
    levelRange: [36, 45],
    pieces: [
      {
        name: '断云赤月剑',
        slot: 'weapon',
        desc: '断云崖巅血月凝成仙剑，掠空瞬斩夺魄摄魂。',
        bladeColor: '#ff3b5c',
        bonuses: {
          damagePct: 0.22,
          attackSpeedPct: 0.1,
          critChanceFlat: 0.09,
          lifestealPct: 0.04,
          moveSpeedPct: 0.05,
        },
      },
      {
        name: '断云修罗仙裳',
        slot: 'armor',
        desc: '赤月天蚕丝织就仙裳，疾影如魅杀伐凌厉。',
        bonuses: {
          maxHpFlat: 82,
          moveSpeedPct: 0.08,
          dashCooldownPct: 0.13,
          critChanceFlat: 0.07,
          lifestealPct: 0.03,
        },
      },
      {
        name: '断云同辉仙璧',
        slot: 'jade',
        desc: '日月同辉赤月神璧，攻伐回血俱登绝顶。',
        bonuses: {
          maxNeiliFlat: 56,
          neiliRegenFlat: 3.0,
          damagePct: 0.11,
          lifestealPct: 0.05,
          critChanceFlat: 0.06,
        },
      },
    ],
    threePieceBonuses: {
      damagePct: 0.24,
      attackSpeedPct: 0.12,
      lifestealPct: 0.06,
      critChanceFlat: 0.09,
    },
    threePieceDefensePct: 0.08,
    threePieceLabel: '伤害+24% · 攻速+12% · 吸血+6% · 暴击+9% · 防御+8%',
  },
  {
    id: 'set_shaolin_immortal',
    arenaId: 'shaolin_pavilion',
    name: '梵音金仙',
    levelRange: [46, 60],
    pieces: [
      {
        name: '梵音降魔神锋',
        slot: 'weapon',
        desc: '古刹百年佛光淬炼之无上赤锋，破尽天下魔功。',
        bladeColor: '#ff5e47',
        bonuses: {
          damagePct: 0.24,
          knockbackPct: 0.24,
          critChanceFlat: 0.09,
          attackSpeedPct: 0.09,
          maxHpFlat: 40,
        },
      },
      {
        name: '梵音金身仙衣',
        slot: 'armor',
        desc: '莲华佛韵护体仙衣，气血澎湃稳若泰山。',
        bonuses: {
          maxHpFlat: 92,
          parryWindowFlat: 0.06,
          knockbackPct: 0.16,
          moveSpeedPct: 0.06,
          neiliRegenFlat: 2.2,
        },
      },
      {
        name: '梵音莲华仙珠',
        slot: 'jade',
        desc: '红莲舍利凝聚之无上仙珠，真元浩瀚如海。',
        bonuses: {
          maxNeiliFlat: 62,
          neiliRegenFlat: 3.4,
          lifestealPct: 0.05,
          dashCooldownPct: 0.12,
          parryWindowFlat: 0.04,
        },
      },
    ],
    threePieceBonuses: {
      damagePct: 0.25,
      maxHpFlat: 200,
      parryWindowFlat: 0.06,
      neiliRegenFlat: 3.5,
    },
    threePieceDefensePct: 0.1,
    threePieceLabel: '伤害+25% · 气血+200 · 招架+0.06s · 回气+3.5/s · 防御+10%',
  },
];

export const IMMORTAL_SET_BY_ID: Record<string, ImmortalSetDef> = Object.fromEntries(
  IMMORTAL_SETS.map((s) => [s.id, s])
);

export const IMMORTAL_SET_BY_ARENA: Record<ArenaId, ImmortalSetDef> = Object.fromEntries(
  IMMORTAL_SETS.map((s) => [s.arenaId, s])
) as Record<ArenaId, ImmortalSetDef>;

export function getImmortalSetById(setId?: string): ImmortalSetDef | undefined {
  if (!setId) return undefined;
  return IMMORTAL_SET_BY_ID[setId];
}

export function getImmortalSetByArena(arenaId: ArenaId): ImmortalSetDef {
  return IMMORTAL_SET_BY_ARENA[arenaId] ?? IMMORTAL_SETS[0];
}

export function findImmortalPieceByName(
  name: string
): { set: ImmortalSetDef; piece: ImmortalSetPieceTemplate } | undefined {
  for (const set of IMMORTAL_SETS) {
    for (const piece of set.pieces) {
      if (piece.name === name) return { set, piece };
    }
  }
  return undefined;
}

let immortalLootSeq = 1;

export function createImmortalSetItem(
  set: ImmortalSetDef,
  piece: ImmortalSetPieceTemplate,
  itemLevel?: number
): EquipmentItem {
  const level = Math.max(set.levelRange[0], Math.min(set.levelRange[1], Math.round(itemLevel ?? set.levelRange[1])));
  const levelScale = getLevelStatScale(level);

  const scaledBonuses: Partial<StatModifiers> = {};
  for (const k of Object.keys(piece.bonuses) as (keyof StatModifiers)[]) {
    const v = piece.bonuses[k];
    if (typeof v !== 'number') continue;
    if (k === 'maxHpFlat' || k === 'maxNeiliFlat') {
      scaledBonuses[k] = Math.max(1, Math.round(v * levelScale));
    } else if (k === 'parryWindowFlat' || k === 'neiliRegenFlat') {
      scaledBonuses[k] = Number((v * (1 + (levelScale - 1) * 0.45)).toFixed(2));
    } else {
      scaledBonuses[k] = Number((v * (1 + (levelScale - 1) * 0.45)).toFixed(3));
    }
  }

  return {
    id: `imm_${Date.now()}_${immortalLootSeq++}_${Math.floor(Math.random() * 999)}`,
    name: piece.name,
    slot: piece.slot,
    rarity: 'immortal',
    level,
    enhanceLevel: 0,
    setId: set.id,
    setName: set.name,
    baseBonuses: { ...scaledBonuses },
    desc: piece.desc,
    bladeColor: piece.bladeColor,
    sellSilver: Math.round(280 * (1 + (level - 1) * 0.08)),
    sellXp: Math.round(180 * (1 + (level - 1) * 0.08)),
    bonuses: scaledBonuses,
  };
}

/**
 * Strictly gated drop roller for map-exclusive red Immortal set gear.
 * Only story-mode bosses killed at each map's highest difficulty (Tier 3)
 * have a very low chance (3%) to drop a piece from that map's 3-piece set.
 */
export function rollImmortalSetDrop(opts: {
  arenaId: ArenaId;
  levelRange?: [number, number];
  isBoss: boolean;
  difficulty: DifficultyTier;
  isStoryMode: boolean;
  rng?: () => number;
}): EquipmentItem | null {
  if (!opts.isBoss || !opts.isStoryMode || opts.difficulty < IMMORTAL_REQUIRED_DIFFICULTY) {
    return null;
  }
  const rand = opts.rng ?? Math.random;
  if (rand() >= IMMORTAL_BOSS_DROP_CHANCE) {
    return null;
  }
  const set = getImmortalSetByArena(opts.arenaId);
  const piece = set.pieces[Math.floor(rand() * set.pieces.length)] ?? set.pieces[0];
  const [minLvl, maxLvl] = opts.levelRange ?? set.levelRange;
  const rolledLevel = minLvl + Math.floor(rand() * (maxLvl - minLvl + 1));
  return createImmortalSetItem(set, piece, rolledLevel);
}

export interface ActiveImmortalSetInfo {
  set: ImmortalSetDef;
  count: number;
  isComplete: boolean;
  activeBonuses: Partial<StatModifiers>;
  activeDefensePct: number;
}

/**
 * Evaluates worn pieces for Immortal set progress.
 * Extra set attributes ONLY activate when all 3 pieces from the SAME set are equipped.
 */
export function computeActiveImmortalSetBonus(
  equipped: EquippedSlots
): ActiveImmortalSetInfo | null {
  const counts = new Map<string, number>();
  const slots = [equipped.weapon, equipped.armor, equipped.jade];
  for (const item of slots) {
    if (!item || !item.setId) continue;
    const set = getImmortalSetById(item.setId);
    if (!set) continue;
    counts.set(set.id, (counts.get(set.id) ?? 0) + 1);
  }
  if (counts.size === 0) return null;

  let bestSet: ImmortalSetDef | null = null;
  let bestCount = 0;
  for (const [setId, count] of counts.entries()) {
    const def = getImmortalSetById(setId);
    if (!def) continue;
    if (count > bestCount || (count === bestCount && bestSet && def.levelRange[1] > bestSet.levelRange[1])) {
      bestSet = def;
      bestCount = count;
    }
  }
  if (!bestSet) return null;

  const isComplete = bestCount >= 3;
  return {
    set: bestSet,
    count: bestCount,
    isComplete,
    activeBonuses: isComplete ? { ...bestSet.threePieceBonuses } : {},
    activeDefensePct: isComplete ? bestSet.threePieceDefensePct : 0,
  };
}
