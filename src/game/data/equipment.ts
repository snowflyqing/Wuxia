import {
  EquipSlot,
  EquipmentItem,
  EquippedSlots,
  ItemRarity,
  StatModifiers,
} from '../types';
import { EMPTY_MODIFIERS, mergeStatModifiers } from './meridians';

export const RARITY_META: Record<
  ItemRarity,
  { label: string; color: string; bg: string; border: string; mult: number; sellBase: number }
> = {
  common: {
    label: '凡品',
    color: '#d2d8d5',
    bg: '#1c2523',
    border: '#5a6b66',
    mult: 1.0,
    sellBase: 18,
  },
  rare: {
    label: '良品',
    color: '#53b597',
    bg: '#182b25',
    border: '#3f8f76',
    mult: 1.45,
    sellBase: 36,
  },
  epic: {
    label: '珍品',
    color: '#79b8e6',
    bg: '#18242f',
    border: '#4d82ab',
    mult: 2.0,
    sellBase: 72,
  },
  legendary: {
    label: '神品',
    color: '#e8bd63',
    bg: '#2b2314',
    border: '#cfa041',
    mult: 2.75,
    sellBase: 135,
  },
};

export const SLOT_META: Record<EquipSlot, { label: string; short: string }> = {
  weapon: { label: '神兵', short: '兵' },
  armor: { label: '宝甲', short: '甲' },
  jade: { label: '玉佩', short: '佩' },
  manual: { label: '秘笈', short: '笈' },
};

export const FORGE_COST_SILVER = 65;

export const RARITY_AFFIX_COUNT: Record<ItemRarity, number> = {
  common: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
};

export const ENEMY_EQUIPMENT_DROP_CHANCE = 0.22;
export const ENEMY_ELIXIR_DROP_THRESHOLD = 0.5;

export interface ItemTemplate {
  name: string;
  slot: EquipSlot;
  rarity: ItemRarity;
  desc: string;
  bladeColor?: string;
  bonuses: Partial<StatModifiers>;
}

export const ITEM_TEMPLATES: ItemTemplate[] = [
  // 神兵 Weapons
  {
    name: '青钢长剑',
    slot: 'weapon',
    rarity: 'common',
    desc: '铸造精良的江湖制式长剑，轻便顺手。',
    bladeColor: '#dce2e6',
    bonuses: { damagePct: 0.04 },
  },
  {
    name: '松纹古剑',
    slot: 'weapon',
    rarity: 'common',
    desc: '剑脊浮现松纹，挥动时自带清风。',
    bladeColor: '#d0e2dc',
    bonuses: { attackSpeedPct: 0.04 },
  },
  {
    name: '碧水青锋',
    slot: 'weapon',
    rarity: 'rare',
    desc: '寒潭淬火而成，出剑迅疾锋利。',
    bladeColor: '#8ef0d8',
    bonuses: { damagePct: 0.07, critChanceFlat: 0.03 },
  },
  {
    name: '金蛇弯剑',
    slot: 'weapon',
    rarity: 'epic',
    desc: '剑势诡奇刁钻，专破敌军架势。',
    bladeColor: '#ffda73',
    bonuses: { damagePct: 0.12, critChanceFlat: 0.05, knockbackPct: 0.1 },
  },
  {
    name: '玄铁重剑',
    slot: 'weapon',
    rarity: 'legendary',
    desc: '重剑无锋，大巧不工；一剑击出山岳震颤。',
    bladeColor: '#a8b8c8',
    bonuses: { damagePct: 0.18, knockbackPct: 0.22, critChanceFlat: 0.06, maxHpFlat: 24 },
  },
  {
    name: '倚天屠龙双锋',
    slot: 'weapon',
    rarity: 'legendary',
    desc: '武林至尊绝世神兵，剑气所向莫敢争锋。',
    bladeColor: '#ffe082',
    bonuses: { damagePct: 0.17, attackSpeedPct: 0.08, critChanceFlat: 0.07, knockbackPct: 0.12 },
  },

  // 宝甲 Armor
  {
    name: '粗麻劲装',
    slot: 'armor',
    rarity: 'common',
    desc: '行侠必备的结实布衣，兼顾防护与身法。',
    bonuses: { maxHpFlat: 10 },
  },
  {
    name: '玄纹护心甲',
    slot: 'armor',
    rarity: 'rare',
    desc: '内衬薄铁护心镜，可抵御重击震荡。',
    bonuses: { maxHpFlat: 20, parryWindowFlat: 0.02 },
  },
  {
    name: '天蚕宝衣',
    slot: 'armor',
    rarity: 'epic',
    desc: '柔韧轻盈，受创后气血运转更加稳健。',
    bonuses: { maxHpFlat: 32, moveSpeedPct: 0.04, parryWindowFlat: 0.03 },
  },
  {
    name: '金丝软猬甲',
    slot: 'armor',
    rarity: 'legendary',
    desc: '桃花岛镇派宝甲，刀枪难入且助招架反震。',
    bonuses: { maxHpFlat: 48, parryWindowFlat: 0.04, knockbackPct: 0.1, moveSpeedPct: 0.04 },
  },

  // 玉佩 Jade
  {
    name: '青白玉坠',
    slot: 'jade',
    rarity: 'common',
    desc: '温润平安玉，略微聚拢丹田真气。',
    bonuses: { maxNeiliFlat: 8 },
  },
  {
    name: '翡翠玲珑佩',
    slot: 'jade',
    rarity: 'rare',
    desc: '色泽澄澈，行功周天事半功倍。',
    bonuses: { maxNeiliFlat: 15, neiliRegenFlat: 1.2 },
  },
  {
    name: '凌波古玉',
    slot: 'jade',
    rarity: 'epic',
    desc: '蕴含逍遥轻身之意，腾挪闪避愈发飘逸。',
    bonuses: { maxNeiliFlat: 22, moveSpeedPct: 0.06, dashCooldownPct: 0.08 },
  },
  {
    name: '和田九阳佩',
    slot: 'jade',
    rarity: 'legendary',
    desc: '贴身温热如阳，真气滔滔不绝生生不息。',
    bonuses: { maxNeiliFlat: 32, neiliRegenFlat: 2.6, lifestealPct: 0.03, dashCooldownPct: 0.1 },
  },

  // 秘笈 Manuals
  {
    name: '太祖长拳谱',
    slot: 'manual',
    rarity: 'common',
    desc: '江湖入门拳理，夯实招式根基。',
    bonuses: { damagePct: 0.03 },
  },
  {
    name: '紫霞神功残卷',
    slot: 'manual',
    rarity: 'rare',
    desc: '华山内功心法，攻守兼备。',
    bonuses: { damagePct: 0.06, neiliRegenFlat: 0.9 },
  },
  {
    name: '太极心经',
    slot: 'manual',
    rarity: 'epic',
    desc: '借力打力之精要，大幅提升招架时机与续航。',
    bonuses: { parryWindowFlat: 0.03, neiliRegenFlat: 1.5, lifestealPct: 0.02 },
  },
  {
    name: '九阴真经',
    slot: 'manual',
    rarity: 'legendary',
    desc: '武学至高总纲，攻速、威力与生机俱达绝顶。',
    bonuses: {
      damagePct: 0.12,
      attackSpeedPct: 0.07,
      critChanceFlat: 0.05,
      lifestealPct: 0.04,
    },
  },
];

export function rebalanceEquipmentItem(item: EquipmentItem): EquipmentItem {
  const tpl = ITEM_TEMPLATES.find((t) => t.name === item.name);
  if (!tpl) return item;
  return {
    ...item,
    slot: tpl.slot,
    rarity: tpl.rarity,
    desc: tpl.desc,
    bladeColor: tpl.bladeColor,
    bonuses: { ...tpl.bonuses },
  };
}

export function createEmptyEquipped(): EquippedSlots {
  return {
    weapon: null,
    armor: null,
    jade: null,
    manual: null,
  };
}

let lootSeq = 1;

import { scaleEquipmentStats } from '../engine/levelSystem';

export function createEquipmentFromTemplate(tpl: ItemTemplate, arenaChapter = 1): EquipmentItem {
  const meta = RARITY_META[tpl.rarity];
  const chapterScale = 1.0 + Math.max(0, arenaChapter - 1) * 0.22;
  const rawBonuses = scaleEquipmentStats(tpl.bonuses, tpl.rarity);
  const scaledBonuses: Partial<StatModifiers> = {};
  for (const k of Object.keys(rawBonuses) as (keyof StatModifiers)[]) {
    const v = rawBonuses[k];
    if (typeof v === 'number') {
      scaledBonuses[k] = k.endsWith('Flat') && k !== 'parryWindowFlat' && k !== 'neiliRegenFlat'
        ? Math.round(v * chapterScale)
        : Number((v * (1.0 + (chapterScale - 1) * 0.5)).toFixed(3));
    }
  }

  return {
    id: `eq_${Date.now()}_${lootSeq++}_${Math.floor(Math.random() * 999)}`,
    name: tpl.name,
    slot: tpl.slot,
    rarity: tpl.rarity,
    desc: `${tpl.desc} (Chapter ${arenaChapter} 产出)`,
    bladeColor: tpl.bladeColor,
    sellSilver: Math.round(meta.sellBase * (1.0 + (arenaChapter - 1) * 0.35)),
    sellXp: Math.round(meta.sellBase * 0.65 * (1.0 + (arenaChapter - 1) * 0.35)),
    bonuses: scaledBonuses,
  };
}

export function rollEquipmentDrop(opts?: {
  isBoss?: boolean;
  isForge?: boolean;
  arenaChapter?: number;
  rng?: () => number;
}): EquipmentItem {
  const rand = opts?.rng ?? Math.random;
  const r = rand();
  const chapter = opts?.arenaChapter ?? 1;
  const chapterBonus = Math.max(0, (chapter - 1) * 0.045);

  let rarity: ItemRarity = 'common';
  if (opts?.isBoss) {
    rarity = r < 0.25 + chapterBonus ? 'legendary' : r < 0.65 ? 'epic' : 'rare';
  } else if (opts?.isForge) {
    if (r < 0.08 + chapterBonus * 0.6) rarity = 'legendary';
    else if (r < 0.28 + chapterBonus) rarity = 'epic';
    else if (r < 0.65) rarity = 'rare';
    else rarity = 'common';
  } else {
    // Low-level maps can drop high-rarity items with lower probability, but high-level maps drop them more often
    if (r < 0.03 + chapterBonus * 0.5) rarity = 'legendary';
    else if (r < 0.12 + chapterBonus) rarity = 'epic';
    else if (r < 0.40 + chapterBonus) rarity = 'rare';
    else rarity = 'common';
  }

  const pool = ITEM_TEMPLATES.filter((t) => t.rarity === rarity);
  const chosen = pool[Math.floor(rand() * pool.length)] ?? ITEM_TEMPLATES[0];
  return createEquipmentFromTemplate(chosen, chapter);
}

export function aggregateEquipmentBonuses(equipped: EquippedSlots): StatModifiers {
  let acc: StatModifiers = { ...EMPTY_MODIFIERS };
  const slots: EquipSlot[] = ['weapon', 'armor', 'jade', 'manual'];
  for (const s of slots) {
    const item = equipped[s];
    if (item) {
      acc = mergeStatModifiers(acc, item.bonuses);
    }
  }
  return acc;
}

export function formatBonusesList(bonuses: Partial<StatModifiers>): string[] {
  const lines: string[] = [];
  if (bonuses.maxHpFlat) lines.push(`气血上限 +${bonuses.maxHpFlat}`);
  if (bonuses.maxNeiliFlat) lines.push(`内力上限 +${bonuses.maxNeiliFlat}`);
  if (bonuses.damagePct) lines.push(`招式威力 +${Math.round(bonuses.damagePct * 100)}%`);
  if (bonuses.attackSpeedPct) lines.push(`出招攻速 +${Math.round(bonuses.attackSpeedPct * 100)}%`);
  if (bonuses.moveSpeedPct) lines.push(`轻功移速 +${Math.round(bonuses.moveSpeedPct * 100)}%`);
  if (bonuses.critChanceFlat) lines.push(`暴击率 +${Math.round(bonuses.critChanceFlat * 100)}%`);
  if (bonuses.parryWindowFlat) lines.push(`招架判定 +${bonuses.parryWindowFlat.toFixed(2)}s`);
  if (bonuses.neiliRegenFlat) lines.push(`回气速度 +${bonuses.neiliRegenFlat.toFixed(1)}/s`);
  if (bonuses.knockbackPct) lines.push(`击退力道 +${Math.round(bonuses.knockbackPct * 100)}%`);
  if (bonuses.dashCooldownPct) lines.push(`轻功冷却 -${Math.round(bonuses.dashCooldownPct * 100)}%`);
  if (bonuses.lifestealPct) lines.push(`生命吸取 +${Math.round(bonuses.lifestealPct * 100)}%`);
  return lines;
}

export interface StatDiffLine {
  key: keyof StatModifiers;
  label: string;
  deltaText: string;
  direction: 'up' | 'down';
}

const STAT_DIFF_META: Array<{
  key: keyof StatModifiers;
  label: string;
  format: (absDelta: number) => string;
  isReduction?: boolean;
}> = [
  { key: 'maxHpFlat', label: '气血上限', format: (v) => `${Math.round(v)}` },
  { key: 'maxNeiliFlat', label: '内力上限', format: (v) => `${Math.round(v)}` },
  { key: 'damagePct', label: '招式威力', format: (v) => `${Math.round(v * 100)}%` },
  { key: 'attackSpeedPct', label: '出招攻速', format: (v) => `${Math.round(v * 100)}%` },
  { key: 'moveSpeedPct', label: '轻功移速', format: (v) => `${Math.round(v * 100)}%` },
  { key: 'critChanceFlat', label: '暴击率', format: (v) => `${Math.round(v * 100)}%` },
  { key: 'parryWindowFlat', label: '招架判定', format: (v) => `${v.toFixed(2)}s` },
  { key: 'neiliRegenFlat', label: '回气速度', format: (v) => `${v.toFixed(1)}/s` },
  { key: 'knockbackPct', label: '击退力道', format: (v) => `${Math.round(v * 100)}%` },
  {
    key: 'dashCooldownPct',
    label: '轻功冷却',
    format: (v) => `${Math.round(v * 100)}%`,
    isReduction: true,
  },
  { key: 'lifestealPct', label: '生命吸取', format: (v) => `${Math.round(v * 100)}%` },
];

export function computeEquipmentDiff(
  candidate: EquipmentItem,
  current: EquipmentItem | null
): StatDiffLine[] {
  const lines: StatDiffLine[] = [];
  for (const meta of STAT_DIFF_META) {
    const nextVal = candidate.bonuses[meta.key] ?? 0;
    const prevVal = current?.bonuses[meta.key] ?? 0;
    const rawDiff = nextVal - prevVal;
    if (Math.abs(rawDiff) < 0.0005) continue;
    const isBetter = rawDiff > 0;
    const sign = meta.isReduction ? (rawDiff > 0 ? '-' : '+') : rawDiff > 0 ? '+' : '-';
    lines.push({
      key: meta.key,
      label: meta.label,
      deltaText: `${sign}${meta.format(Math.abs(rawDiff))}`,
      direction: isBetter ? 'up' : 'down',
    });
  }
  return lines;
}
