import { MeridianNode, StatModifiers } from '../types';

export const MERIDIAN_NODES: MeridianNode[] = [
  // 任脉 (Ren Mai — Vitality & Neili center line)
  {
    id: 'ren_huiyin',
    name: '会阴',
    meridian: 'ren',
    meridianLabel: '任脉',
    x: 150,
    y: 255,
    cost: 40,
    effectLabel: '真气上限 +20',
    bonuses: { maxNeiliFlat: 20 },
  },
  {
    id: 'ren_dantian',
    name: '气海',
    meridian: 'ren',
    meridianLabel: '任脉',
    x: 150,
    y: 215,
    cost: 70,
    requires: 'ren_huiyin',
    effectLabel: '回气速度 +3.5/秒 · 生命 +20',
    bonuses: { neiliRegenFlat: 3.5, maxHpFlat: 20 },
  },
  {
    id: 'ren_shanzhong',
    name: '膻中',
    meridian: 'ren',
    meridianLabel: '任脉',
    x: 150,
    y: 162,
    cost: 110,
    requires: 'ren_dantian',
    effectLabel: '生命 +35 · 内力 +25',
    bonuses: { maxHpFlat: 35, maxNeiliFlat: 25 },
  },
  {
    id: 'ren_baihui',
    name: '百会',
    meridian: 'ren',
    meridianLabel: '任脉',
    x: 150,
    y: 66,
    cost: 180,
    requires: 'ren_shanzhong',
    effectLabel: '暴击率 +10% · 吸血 +6%',
    bonuses: { critChanceFlat: 0.1, lifestealPct: 0.06 },
  },

  // 督脉 (Du Mai — Power & Knockback)
  {
    id: 'du_mingmen',
    name: '命门',
    meridian: 'du',
    meridianLabel: '督脉',
    x: 198,
    y: 225,
    cost: 50,
    effectLabel: '招式威力 +12%',
    bonuses: { damagePct: 0.12 },
  },
  {
    id: 'du_dazhui',
    name: '大椎',
    meridian: 'du',
    meridianLabel: '督脉',
    x: 208,
    y: 145,
    cost: 90,
    requires: 'du_mingmen',
    effectLabel: '击退力道 +25% · 威力 +10%',
    bonuses: { knockbackPct: 0.25, damagePct: 0.1 },
  },
  {
    id: 'du_fengfu',
    name: '风府',
    meridian: 'du',
    meridianLabel: '督脉',
    x: 188,
    y: 92,
    cost: 150,
    requires: 'du_dazhui',
    effectLabel: '招架判定 +0.08秒 · 威力 +14%',
    bonuses: { parryWindowFlat: 0.08, damagePct: 0.14 },
  },

  // 冲脉 (Chong Mai — Speed & Blade Flow)
  {
    id: 'chong_quchi',
    name: '曲池',
    meridian: 'chong',
    meridianLabel: '冲脉',
    x: 84,
    y: 175,
    cost: 45,
    effectLabel: '出招攻速 +12%',
    bonuses: { attackSpeedPct: 0.12 },
  },
  {
    id: 'chong_hegu',
    name: '合谷',
    meridian: 'chong',
    meridianLabel: '冲脉',
    x: 62,
    y: 235,
    cost: 85,
    requires: 'chong_quchi',
    effectLabel: '暴击率 +8% · 攻速 +10%',
    bonuses: { critChanceFlat: 0.08, attackSpeedPct: 0.1 },
  },
  {
    id: 'chong_laogong',
    name: '劳宫',
    meridian: 'chong',
    meridianLabel: '冲脉',
    x: 236,
    y: 205,
    cost: 120,
    requires: 'du_mingmen',
    effectLabel: '生命吸取 +8% · 回气 +2.5/秒',
    bonuses: { lifestealPct: 0.08, neiliRegenFlat: 2.5 },
  },

  // 带脉 (Dai Mai — Qinggong & Footwork)
  {
    id: 'dai_zusanli',
    name: '足三里',
    meridian: 'dai',
    meridianLabel: '带脉',
    x: 118,
    y: 315,
    cost: 45,
    effectLabel: '轻功身法 +10%',
    bonuses: { moveSpeedPct: 0.1 },
  },
  {
    id: 'dai_yongquan',
    name: '涌泉',
    meridian: 'dai',
    meridianLabel: '带脉',
    x: 184,
    y: 345,
    cost: 95,
    requires: 'dai_zusanli',
    effectLabel: '轻功冷却 -22% · 身法 +8%',
    bonuses: { dashCooldownPct: 0.22, moveSpeedPct: 0.08 },
  },
];

export const EMPTY_MODIFIERS: StatModifiers = {
  maxHpFlat: 0,
  maxNeiliFlat: 0,
  damagePct: 0,
  attackSpeedPct: 0,
  moveSpeedPct: 0,
  critChanceFlat: 0,
  parryWindowFlat: 0,
  neiliRegenFlat: 0,
  knockbackPct: 0,
  dashCooldownPct: 0,
  lifestealPct: 0,
};

export function mergeStatModifiers(
  base: StatModifiers,
  delta: Partial<StatModifiers>
): StatModifiers {
  return {
    maxHpFlat: base.maxHpFlat + (delta.maxHpFlat ?? 0),
    maxNeiliFlat: base.maxNeiliFlat + (delta.maxNeiliFlat ?? 0),
    damagePct: base.damagePct + (delta.damagePct ?? 0),
    attackSpeedPct: base.attackSpeedPct + (delta.attackSpeedPct ?? 0),
    moveSpeedPct: base.moveSpeedPct + (delta.moveSpeedPct ?? 0),
    critChanceFlat: base.critChanceFlat + (delta.critChanceFlat ?? 0),
    parryWindowFlat: base.parryWindowFlat + (delta.parryWindowFlat ?? 0),
    neiliRegenFlat: base.neiliRegenFlat + (delta.neiliRegenFlat ?? 0),
    knockbackPct: base.knockbackPct + (delta.knockbackPct ?? 0),
    dashCooldownPct: base.dashCooldownPct + (delta.dashCooldownPct ?? 0),
    lifestealPct: base.lifestealPct + (delta.lifestealPct ?? 0),
  };
}

export function canUnlockMeridian(
  nodeId: string,
  unlocked: string[],
  xp: number
): { ok: boolean; reason?: string } {
  const node = MERIDIAN_NODES.find((n) => n.id === nodeId);
  if (!node) return { ok: false, reason: '未知穴位' };
  if (unlocked.includes(nodeId)) return { ok: false, reason: '已贯通' };
  if (node.requires && !unlocked.includes(node.requires)) {
    const req = MERIDIAN_NODES.find((n) => n.id === node.requires);
    return { ok: false, reason: `需先贯通「${req?.name ?? node.requires}」` };
  }
  if (xp < node.cost) return { ok: false, reason: `修为不足（需 ${node.cost}）` };
  return { ok: true };
}

export function aggregateMeridianBonuses(unlocked: string[]): StatModifiers {
  return unlocked.reduce<StatModifiers>((acc, id) => {
    const node = MERIDIAN_NODES.find((n) => n.id === id);
    return node ? mergeStatModifiers(acc, node.bonuses) : acc;
  }, { ...EMPTY_MODIFIERS });
}
