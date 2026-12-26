import { SectId } from '../types';

export type ExtraSkillSlot = 'secondary' | 'heavy';

export interface SectExtraSkillDef {
  id: string;
  slot: ExtraSkillSlot;
  sectId: SectId;
  hotkey: string;
  altHotkey: string;
  name: string;
  shortDesc: string;
  neiliCost: number;
  cooldown: number;
  accentColor: string;
}

export interface SectExtraSkillPair {
  secondary: SectExtraSkillDef;
  heavy: SectExtraSkillDef;
}

/**
 * Two extra built-in active martial skills per sect so combat flows smoothly
 * through [H] fast opener/utility -> [K] signature -> [Y] AoE/control
 * instead of relying mostly on basic attacks.
 */
export const SECT_EXTRA_SKILLS: Record<SectId, SectExtraSkillPair> = {
  huashan: {
    secondary: {
      id: 'huashan_triple_thrust',
      slot: 'secondary',
      sectId: 'huashan',
      hotkey: 'H',
      altHotkey: '1',
      name: '惊鸿三刺',
      shortDesc: '连发三道疾刺剑气，大幅削减架势',
      neiliCost: 20,
      cooldown: 2.4,
      accentColor: '#7bc3ef',
    },
    heavy: {
      id: 'huashan_falling_petals',
      slot: 'heavy',
      sectId: 'huashan',
      hotkey: 'Y',
      altHotkey: '2',
      name: '漫天落英',
      shortDesc: '后跃旋释八道飞剑，破绽伤+30%',
      neiliCost: 34,
      cooldown: 5.8,
      accentColor: '#a8d9ff',
    },
  },
  wudang: {
    secondary: {
      id: 'wudang_liangyi_waves',
      slot: 'secondary',
      sectId: 'wudang',
      hotkey: 'H',
      altHotkey: '1',
      name: '两仪剑气',
      shortDesc: '阴阳双波穿透并大幅减速敌群',
      neiliCost: 18,
      cooldown: 2.2,
      accentColor: '#67d4b3',
    },
    heavy: {
      id: 'wudang_bagua_array',
      slot: 'heavy',
      sectId: 'wudang',
      hotkey: 'Y',
      altHotkey: '2',
      name: '八卦剑阵',
      shortDesc: '展开三段脉冲符阵弹飞飞镖与敌群',
      neiliCost: 36,
      cooldown: 6.2,
      accentColor: '#98f5d8',
    },
  },
  gaibang: {
    secondary: {
      id: 'gaibang_trip_sweep',
      slot: 'secondary',
      sectId: 'gaibang',
      hotkey: 'H',
      altHotkey: '1',
      name: '绊马棍势',
      shortDesc: '宽弧横扫击飞并短暂眩晕敌阵',
      neiliCost: 20,
      cooldown: 2.5,
      accentColor: '#f2b85b',
    },
    heavy: {
      id: 'gaibang_dragon_quake',
      slot: 'heavy',
      sectId: 'gaibang',
      hotkey: 'Y',
      altHotkey: '2',
      name: '怒龙裂地',
      shortDesc: '双层震地金环重创并震碎周围箱坛',
      neiliCost: 38,
      cooldown: 6.0,
      accentColor: '#ffd470',
    },
  },
  emei: {
    secondary: {
      id: 'emei_flower_needles',
      slot: 'secondary',
      sectId: 'emei',
      hotkey: 'H',
      altHotkey: '1',
      name: '穿花飞针',
      shortDesc: '五枚寒针扇射破势并短暂提速',
      neiliCost: 18,
      cooldown: 2.1,
      accentColor: '#f28fa0',
    },
    heavy: {
      id: 'emei_jinding_radiance',
      slot: 'heavy',
      sectId: 'emei',
      hotkey: 'Y',
      altHotkey: '2',
      name: '金顶佛光',
      shortDesc: '莲华光爆晕敌回血并射出六道剑气',
      neiliCost: 35,
      cooldown: 6.0,
      accentColor: '#ffd4dc',
    },
  },
};

export function getSectExtraSkills(sectId: SectId): SectExtraSkillPair {
  return SECT_EXTRA_SKILLS[sectId];
}

/**
 * Active-combat neili recovery for basic attacks only (skills never refund their own cost).
 * Keeps base passive regen balance (0.9/s) and dash cost (15) intact.
 */
export function computeCombatNeiliGain(opts: {
  isCrit: boolean;
  isRanged?: boolean;
  bonusCritNeili?: number;
}): number {
  const base = opts.isRanged ? (opts.isCrit ? 2.4 : 1.5) : opts.isCrit ? 3.2 : 2.0;
  return base + (opts.isCrit ? (opts.bonusCritNeili ?? 0) : 0);
}
