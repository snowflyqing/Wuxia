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
    cost: 400,
    effectLabel: '真气上限 +6',
    bonuses: { maxNeiliFlat: 6 },
  },
  {
    id: 'ren_dantian',
    name: '气海',
    meridian: 'ren',
    meridianLabel: '任脉',
    x: 150,
    y: 215,
    cost: 700,
    requires: 'ren_huiyin',
    effectLabel: '回气基础 +0.4/秒 · 生命 +6',
    bonuses: { neiliRegenFlat: 0.4, maxHpFlat: 6 },
  },
  {
    id: 'ren_shanzhong',
    name: '膻中',
    meridian: 'ren',
    meridianLabel: '任脉',
    x: 150,
    y: 162,
    cost: 1100,
    requires: 'ren_dantian',
    effectLabel: '生命 +10 · 内力 +8',
    bonuses: { maxHpFlat: 10, maxNeiliFlat: 8 },
  },
  {
    id: 'ren_baihui',
    name: '百会',
    meridian: 'ren',
    meridianLabel: '任脉',
    x: 150,
    y: 66,
    cost: 1800,
    requires: 'ren_shanzhong',
    effectLabel: '暴击率 +2% · 吸血 +1.5%',
    bonuses: { critChanceFlat: 0.02, lifestealPct: 0.015 },
  },

  // 督脉 (Du Mai — Power & Knockback)
  {
    id: 'du_mingmen',
    name: '命门',
    meridian: 'du',
    meridianLabel: '督脉',
    x: 198,
    y: 225,
    cost: 500,
    effectLabel: '招式威力 +3%',
    bonuses: { damagePct: 0.03 },
  },
  {
    id: 'du_dazhui',
    name: '大椎',
    meridian: 'du',
    meridianLabel: '督脉',
    x: 208,
    y: 145,
    cost: 900,
    requires: 'du_mingmen',
    effectLabel: '击退力道 +6% · 威力 +3%',
    bonuses: { knockbackPct: 0.06, damagePct: 0.03 },
  },
  {
    id: 'du_fengfu',
    name: '风府',
    meridian: 'du',
    meridianLabel: '督脉',
    x: 188,
    y: 92,
    cost: 1500,
    requires: 'du_dazhui',
    effectLabel: '招架判定 +0.02秒 · 威力 +4%',
    bonuses: { parryWindowFlat: 0.02, damagePct: 0.04 },
  },

  // 冲脉 (Chong Mai — Speed & Blade Flow)
  {
    id: 'chong_quchi',
    name: '曲池',
    meridian: 'chong',
    meridianLabel: '冲脉',
    x: 84,
    y: 175,
    cost: 450,
    effectLabel: '出招攻速 +3%',
    bonuses: { attackSpeedPct: 0.03 },
  },
  {
    id: 'chong_hegu',
    name: '合谷',
    meridian: 'chong',
    meridianLabel: '冲脉',
    x: 62,
    y: 235,
    cost: 850,
    requires: 'chong_quchi',
    effectLabel: '暴击率 +2% · 攻速 +3%',
    bonuses: { critChanceFlat: 0.02, attackSpeedPct: 0.03 },
  },
  {
    id: 'chong_laogong',
    name: '劳宫',
    meridian: 'chong',
    meridianLabel: '冲脉',
    x: 236,
    y: 205,
    cost: 1200,
    requires: 'du_mingmen',
    effectLabel: '生命吸取 +2% · 回气基础 +0.3/秒',
    bonuses: { lifestealPct: 0.02, neiliRegenFlat: 0.3 },
  },

  // 带脉 (Dai Mai — Qinggong & Footwork)
  {
    id: 'dai_zusanli',
    name: '足三里',
    meridian: 'dai',
    meridianLabel: '带脉',
    x: 118,
    y: 315,
    cost: 450,
    effectLabel: '轻功身法 +3%',
    bonuses: { moveSpeedPct: 0.03 },
  },
  {
    id: 'dai_yongquan',
    name: '涌泉',
    meridian: 'dai',
    meridianLabel: '带脉',
    x: 184,
    y: 345,
    cost: 950,
    requires: 'dai_zusanli',
    effectLabel: '轻功冷却 -5% · 身法 +2%',
    bonuses: { dashCooldownPct: 0.05, moveSpeedPct: 0.02 },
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

export const MERIDIAN_UNLOCK_LEVEL = 15;

/**
 * Each unlocked meridian doubles the XP cost required for the next breakthrough.
 * Base node costs are already scaled 10x from original values.
 */
export function getEffectiveMeridianCost(
  nodeOrId: MeridianNode | string,
  unlockedCount: number
): number {
  const node =
    typeof nodeOrId === 'string'
      ? MERIDIAN_NODES.find((n) => n.id === nodeOrId)
      : nodeOrId;
  if (!node) return 0;
  const mult = Math.pow(2, Math.max(0, Math.floor(unlockedCount)));
  return Math.round(node.cost * mult);
}

/**
 * Computes total cultivation XP historically spent to unlock a given list of meridians,
 * used when migrating legacy saves that only stored remaining spendable XP.
 */
export function sumUnlockedMeridianCosts(unlocked: string[]): number {
  let total = 0;
  let validCount = 0;
  for (const id of unlocked) {
    const node = MERIDIAN_NODES.find((n) => n.id === id);
    if (!node) continue;
    total += getEffectiveMeridianCost(node, validCount);
    validCount += 1;
  }
  return total;
}

export function canUnlockMeridian(
  nodeId: string,
  unlocked: string[],
  xp: number,
  playerLevel = 1
): { ok: boolean; reason?: string; cost?: number } {
  const node = MERIDIAN_NODES.find((n) => n.id === nodeId);
  if (!node) return { ok: false, reason: '未知穴位' };
  if (unlocked.includes(nodeId)) return { ok: false, reason: '已贯通' };
  const cost = getEffectiveMeridianCost(node, unlocked.length);
  if (playerLevel < MERIDIAN_UNLOCK_LEVEL) {
    return {
      ok: false,
      reason: `需角色达到 Lv.${MERIDIAN_UNLOCK_LEVEL} 开启（当前 Lv.${playerLevel}）`,
      cost,
    };
  }
  if (node.requires && !unlocked.includes(node.requires)) {
    const req = MERIDIAN_NODES.find((n) => n.id === node.requires);
    return { ok: false, reason: `需先贯通「${req?.name ?? node.requires}」`, cost };
  }
  if (xp < cost) return { ok: false, reason: `修为不足（需 ${cost}）`, cost };
  return { ok: true, cost };
}

/**
 * Pure breakthrough reducer: deducts spendable XP (`xp`) while keeping
 * cumulative level XP (`totalXp`) strictly unchanged so level never drops.
 */
export function applyMeridianUnlock(
  state: { xp: number; totalXp: number; unlockedMeridians: string[] },
  nodeId: string,
  playerLevel: number
): {
  ok: boolean;
  reason?: string;
  cost: number;
  nextState: { xp: number; totalXp: number; unlockedMeridians: string[] };
} {
  const check = canUnlockMeridian(nodeId, state.unlockedMeridians, state.xp, playerLevel);
  if (!check.ok) {
    return { ok: false, reason: check.reason, cost: 0, nextState: state };
  }
  const cost = check.cost ?? getEffectiveMeridianCost(nodeId, state.unlockedMeridians.length);
  return {
    ok: true,
    cost,
    nextState: {
      xp: Math.max(0, state.xp - cost),
      totalXp: Math.max(state.totalXp, state.xp),
      unlockedMeridians: [...state.unlockedMeridians, nodeId],
    },
  };
}

export function aggregateMeridianBonuses(unlocked: string[]): StatModifiers {
  return unlocked.reduce<StatModifiers>((acc, id) => {
    const node = MERIDIAN_NODES.find((n) => n.id === id);
    return node ? mergeStatModifiers(acc, node.bonuses) : acc;
  }, { ...EMPTY_MODIFIERS });
}
