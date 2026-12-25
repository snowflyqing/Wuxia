import { ArenaId } from '../types';

export type UltimateEffectType =
  | 'purple_aura'
  | 'nine_swords'
  | 'finger_fan'
  | 'petal_burst'
  | 'dragon_burst'
  | 'star_reflect'
  | 'solar_nova'
  | 'cosmos_vortex'
  | 'sunflower_rush'
  | 'star_absorb'
  | 'diamond_shield'
  | 'six_veins';

export interface UltimateManualDef {
  id: string;
  name: string;
  arenaId: ArenaId;
  arenaName: string;
  desc: string;
  effectType: UltimateEffectType;
  neiliCost: number;
  cooldown: number;
  color: string;
  accentColor: string;
}

export interface ManualFragmentDrop {
  manualId: string;
  manualName: string;
  fragmentIndex: 1 | 2 | 3 | 4 | 5;
  key: string;
}

export const MANUAL_FRAGMENT_INDICES = [1, 2, 3, 4, 5] as const;

export const ULTIMATE_MANUALS: UltimateManualDef[] = [
  // Map 1: 华山论剑台 (笑傲江湖)
  {
    id: 'zixia_shengong',
    name: '紫霞神功',
    arenaId: 'huashan_peak',
    arenaName: '华山论剑台',
    desc: '紫霞护体震荡八方，重创并击退群敌，同时回复 28 点气血。',
    effectType: 'purple_aura',
    neiliCost: 58,
    cooldown: 9.0,
    color: '#c47ae6',
    accentColor: '#f0b8ff',
  },
  {
    id: 'dugu_jiujian',
    name: '独孤九剑',
    arenaId: 'huashan_peak',
    arenaName: '华山论剑台',
    desc: '无招胜有招！化作破剑流光贯穿前方群敌，必定触发暴击破绽。',
    effectType: 'nine_swords',
    neiliCost: 62,
    cooldown: 8.5,
    color: '#7ac7f5',
    accentColor: '#e0f4ff',
  },

  // Map 2: 桃花林渡口 (射雕英雄传)
  {
    id: 'tanzhi_shentong',
    name: '弹指神通',
    arenaId: 'peach_blossom',
    arenaName: '桃花林渡口',
    desc: '凌空连弹五道破空指劲，扇形穿透远距群敌造成高额伤害。',
    effectType: 'finger_fan',
    neiliCost: 56,
    cooldown: 8.0,
    color: '#e890a8',
    accentColor: '#ffd4e1',
  },
  {
    id: 'luoying_zhang',
    name: '落英神剑掌',
    arenaId: 'peach_blossom',
    arenaName: '桃花林渡口',
    desc: '落英缤纷化作双环掌风，横扫周身所有敌人并大幅震退。',
    effectType: 'petal_burst',
    neiliCost: 60,
    cooldown: 9.0,
    color: '#f27c9c',
    accentColor: '#ffc4d4',
  },

  // Map 3: 聚贤庄庭院 (天龙八部)
  {
    id: 'xianglong_zhang',
    name: '降龙十八掌',
    arenaId: 'juxian_hall',
    arenaName: '聚贤庄庭院',
    desc: '亢龙有悔！轰出双道金龙巨掌波，超强击退并重创前方敌阵。',
    effectType: 'dragon_burst',
    neiliCost: 70,
    cooldown: 9.5,
    color: '#f2b84b',
    accentColor: '#ffe79e',
  },
  {
    id: 'douzhuan_xingyi',
    name: '斗转星移',
    arenaId: 'juxian_hall',
    arenaName: '聚贤庄庭院',
    desc: '以彼之道还施彼身！反弹周围所有暗器并爆发星移冲击波。',
    effectType: 'star_reflect',
    neiliCost: 60,
    cooldown: 9.0,
    color: '#6ca8f5',
    accentColor: '#cfe5ff',
  },

  // Map 4: 光明顶圣坛 (倚天屠龙记)
  {
    id: 'jiuyang_shengong',
    name: '九阳神功',
    arenaId: 'bright_summit',
    arenaName: '光明顶圣坛',
    desc: '炽烈九阳轰然爆发，灼烧四周群敌，并恢复 40 气血与 25 内力。',
    effectType: 'solar_nova',
    neiliCost: 66,
    cooldown: 10.5,
    color: '#ff9638',
    accentColor: '#ffe0a3',
  },
  {
    id: 'qiankun_danuoyi',
    name: '乾坤大挪移',
    arenaId: 'bright_summit',
    arenaName: '光明顶圣坛',
    desc: '扭转乾坤将群敌牵引聚拢至身前，随即轰然炸裂震伤全员。',
    effectType: 'cosmos_vortex',
    neiliCost: 64,
    cooldown: 9.5,
    color: '#e8c455',
    accentColor: '#fff2b8',
  },

  // Map 5: 黑木崖绝顶 (笑傲江湖·黑木崖)
  {
    id: 'kuihua_baodian',
    name: '葵花宝典',
    arenaId: 'black_wood_cliff',
    arenaName: '黑木崖绝顶',
    desc: '身形如鬼魅疾突，同时甩出七枚红影绣针横扫全场必定暴击。',
    effectType: 'sunflower_rush',
    neiliCost: 68,
    cooldown: 8.5,
    color: '#f03e62',
    accentColor: '#ffa8ba',
  },
  {
    id: 'xixing_dafa',
    name: '吸星大法',
    arenaId: 'black_wood_cliff',
    arenaName: '黑木崖绝顶',
    desc: '强行吸聚周围敌人并汲取生机气血，命中越多回复越高。',
    effectType: 'star_absorb',
    neiliCost: 66,
    cooldown: 10.0,
    color: '#b83d62',
    accentColor: '#ff9eb8',
  },

  // Map 6: 少林藏经阁 (天龙八部·少室山)
  {
    id: 'yijin_jing',
    name: '易筋经',
    arenaId: 'shaolin_pavilion',
    arenaName: '少林藏经阁',
    desc: '无上金刚护体真气！巨幅震退群敌并立即回复 65 点气血。',
    effectType: 'diamond_shield',
    neiliCost: 72,
    cooldown: 11.0,
    color: '#f2ca52',
    accentColor: '#fff0ad',
  },
  {
    id: 'liumai_shenjian',
    name: '六脉神剑',
    arenaId: 'shaolin_pavilion',
    arenaName: '少林藏经阁',
    desc: '六道无形剑气扇形破空齐射，贯穿全场造成毁灭性暴击。',
    effectType: 'six_veins',
    neiliCost: 74,
    cooldown: 9.5,
    color: '#5ec9f0',
    accentColor: '#d1f5ff',
  },
];

export const ULTIMATE_MANUAL_MAP: Record<string, UltimateManualDef> = Object.fromEntries(
  ULTIMATE_MANUALS.map((m) => [m.id, m])
);

export function getManualsForArena(arenaId: ArenaId): UltimateManualDef[] {
  return ULTIMATE_MANUALS.filter((m) => m.arenaId === arenaId);
}

export function getManualById(id: string | null | undefined): UltimateManualDef | null {
  if (!id) return null;
  return ULTIMATE_MANUAL_MAP[id] ?? null;
}

export function getFragmentKey(manualId: string, index: 1 | 2 | 3 | 4 | 5): string {
  return `${manualId}:${index}`;
}

export function getManualFragmentCounts(
  fragments: Record<string, number>,
  manualId: string
): [number, number, number, number, number] {
  return [
    Math.max(0, Math.floor(fragments[getFragmentKey(manualId, 1)] ?? 0)),
    Math.max(0, Math.floor(fragments[getFragmentKey(manualId, 2)] ?? 0)),
    Math.max(0, Math.floor(fragments[getFragmentKey(manualId, 3)] ?? 0)),
    Math.max(0, Math.floor(fragments[getFragmentKey(manualId, 4)] ?? 0)),
    Math.max(0, Math.floor(fragments[getFragmentKey(manualId, 5)] ?? 0)),
  ];
}

export function canSynthesizeManual(
  fragments: Record<string, number>,
  ownedIds: string[],
  manualId: string
): { ok: boolean; reason?: string } {
  const manual = getManualById(manualId);
  if (!manual) return { ok: false, reason: '未知秘笈' };
  if (ownedIds.includes(manualId)) return { ok: false, reason: '已拥有此秘笈' };
  const counts = getManualFragmentCounts(fragments, manualId);
  const missing = MANUAL_FRAGMENT_INDICES.filter((_, i) => counts[i] < 1);
  if (missing.length > 0) {
    return { ok: false, reason: `缺少残卷 ${missing.join('、')}` };
  }
  return { ok: true };
}

export function synthesizeManual(
  fragments: Record<string, number>,
  ownedIds: string[],
  manualId: string
): {
  ok: boolean;
  fragments: Record<string, number>;
  ownedIds: string[];
  manual?: UltimateManualDef;
  reason?: string;
} {
  const check = canSynthesizeManual(fragments, ownedIds, manualId);
  if (!check.ok) {
    return { ok: false, fragments, ownedIds, reason: check.reason };
  }
  const manual = getManualById(manualId)!;
  const nextFragments: Record<string, number> = { ...fragments };
  for (const idx of MANUAL_FRAGMENT_INDICES) {
    const key = getFragmentKey(manualId, idx);
    const left = Math.max(0, (nextFragments[key] ?? 0) - 1);
    if (left === 0) {
      delete nextFragments[key];
    } else {
      nextFragments[key] = left;
    }
  }
  return {
    ok: true,
    fragments: nextFragments,
    ownedIds: [...ownedIds, manualId],
    manual,
  };
}

export function rollFinalBossManualFragment(
  arenaId: ArenaId,
  rng: () => number = Math.random
): ManualFragmentDrop {
  const candidates = getManualsForArena(arenaId);
  const pool = candidates.length > 0 ? candidates : ULTIMATE_MANUALS;
  const manual = pool[Math.floor(rng() * pool.length) % pool.length];
  const fragmentIndex = (1 + (Math.floor(rng() * 5) % 5)) as 1 | 2 | 3 | 4 | 5;
  return {
    manualId: manual.id,
    manualName: manual.name,
    fragmentIndex,
    key: getFragmentKey(manual.id, fragmentIndex),
  };
}
