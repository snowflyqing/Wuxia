export interface EndlessBoonDef {
  id: string;
  name: string;
  tag: string;
  desc: string;
  color: string;
  maxStacks?: number;
}

export const ENDLESS_BOONS: EndlessBoonDef[] = [
  {
    id: 'parry_sword_wave',
    name: '弹反剑气',
    tag: '反击',
    desc: '完美招架时自动斩出一道穿透剑气波',
    color: '#6ca6cd',
    maxStacks: 2,
  },
  {
    id: 'qinggong_blast',
    name: '踏云震地',
    tag: '轻功',
    desc: '轻功落地时爆发震地气浪，击伤并震退周围敌人',
    color: '#e8bd63',
    maxStacks: 3,
  },
  {
    id: 'crit_neili',
    name: '气贯长虹',
    tag: '内息',
    desc: '每次暴击额外回复 8 点内力，暴击伤害提升',
    color: '#53b597',
    maxStacks: 3,
  },
  {
    id: 'lifesteal_jade',
    name: '碧血丹心',
    tag: '续航',
    desc: '命中敌人额外汲取 4% 气血',
    color: '#df6c7d',
    maxStacks: 3,
  },
  {
    id: 'swift_blade',
    name: '疾风快剑',
    tag: '身法',
    desc: '攻击速度 +16%，移动速度 +8%',
    color: '#9ad8ff',
    maxStacks: 3,
  },
  {
    id: 'iron_wall',
    name: '金钟护体',
    tag: '体魄',
    desc: '防御 +9%，气血上限 +35',
    color: '#d9a441',
    maxStacks: 3,
  },
  {
    id: 'thunder_combo',
    name: '连环破势',
    tag: '猛攻',
    desc: '第四段重击伤害 +35%，破势效果大幅增强',
    color: '#f08b4a',
    maxStacks: 3,
  },
  {
    id: 'flying_dart',
    name: '飞星余劲',
    tag: '暗劲',
    desc: '每段连招收尾额外发射穿透气劲飞镖',
    color: '#b8a8ff',
    maxStacks: 2,
  },
  {
    id: 'meditation',
    name: '吐纳归元',
    tag: '回气',
    desc: '内力回复 +50%，内力上限 +30',
    color: '#79d2be',
    maxStacks: 3,
  },
  {
    id: 'slam_master',
    name: '凌空霸体',
    tag: '绝技',
    desc: '空中攻击“凌空重斩”伤害 +40%、范围 +25%',
    color: '#ffd470',
    maxStacks: 3,
  },
];

export const ENDLESS_BOON_BY_ID: Record<string, EndlessBoonDef> = Object.fromEntries(
  ENDLESS_BOONS.map((b) => [b.id, b])
);

export function getBoonStackCount(boonIds: readonly string[], boonId: string): number {
  let count = 0;
  for (let i = 0; i < boonIds.length; i++) {
    if (boonIds[i] === boonId) count++;
  }
  return count;
}

/**
 * Picks up to `count` distinct eligible boons for the 3-choice Endless draft.
 */
export function rollEndlessBoonChoices(
  currentBoonIds: readonly string[],
  count = 3,
  rng: () => number = Math.random
): EndlessBoonDef[] {
  const pool = ENDLESS_BOONS.filter((b) => {
    const stacks = getBoonStackCount(currentBoonIds, b.id);
    return stacks < (b.maxStacks ?? 3);
  });
  const source = pool.length >= count ? [...pool] : [...ENDLESS_BOONS];
  const picks: EndlessBoonDef[] = [];
  while (picks.length < count && source.length > 0) {
    const idx = Math.floor(rng() * source.length);
    picks.push(source.splice(idx, 1)[0]);
  }
  return picks;
}

export interface CompiledBoonEffects {
  parryWaveStacks: number;
  qinggongBlastStacks: number;
  critNeiliStacks: number;
  lifestealPct: number;
  attackSpeedPct: number;
  moveSpeedPct: number;
  defensePct: number;
  maxHpFlat: number;
  thunderComboStacks: number;
  flyingDartStacks: number;
  neiliRegenPct: number;
  maxNeiliFlat: number;
  slamMasterStacks: number;
}

export function compileEndlessBoonEffects(boonIds: readonly string[]): CompiledBoonEffects {
  const c = (id: string) => getBoonStackCount(boonIds, id);
  return {
    parryWaveStacks: c('parry_sword_wave'),
    qinggongBlastStacks: c('qinggong_blast'),
    critNeiliStacks: c('crit_neili'),
    lifestealPct: c('lifesteal_jade') * 0.04,
    attackSpeedPct: c('swift_blade') * 0.16,
    moveSpeedPct: c('swift_blade') * 0.08,
    defensePct: c('iron_wall') * 0.09,
    maxHpFlat: c('iron_wall') * 35,
    thunderComboStacks: c('thunder_combo'),
    flyingDartStacks: c('flying_dart'),
    neiliRegenPct: c('meditation') * 0.5,
    maxNeiliFlat: c('meditation') * 30,
    slamMasterStacks: c('slam_master'),
  };
}
