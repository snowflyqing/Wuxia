import { EquippedSlots, ItemRarity, SectId } from '../types';

export type BossTraitKind =
  | 'multi_thrust'
  | 'phantom_clone'
  | 'counter_stance'
  | 'shockwave_ring';

export interface BossTraitDef {
  trait: BossTraitKind;
  introLine: string;
  enrageLine: string;
  cloneName?: string;
}

/**
 * Per-boss signature mechanics & short dramatic battle lines so all 18 villains
 * feel distinct beyond their base attack style template.
 */
export const BOSS_TRAITS: Record<string, BossTraitDef> = {
  // Chapter 1: 苍岳问剑台
  boss_yucanghai: {
    trait: 'multi_thrust',
    introLine: '青岚疾剑，看招！',
    enrageLine: '休想走脱，连环疾刺！',
  },
  boss_zuoleng: {
    trait: 'shockwave_ring',
    introLine: '寒锋所向，受死吧！',
    enrageLine: '玄霜裂地，跃起来吧！',
  },
  boss_yuebuqun: {
    trait: 'phantom_clone',
    introLine: '浮名虚誉，岂容小觑！',
    enrageLine: '紫雾幻影，真假难辨！',
    cloneName: '温慕白·剑影',
  },
  // Chapter 2: 绯樱渡口
  boss_ouyangke: {
    trait: 'multi_thrust',
    introLine: '折扇暗锋，接得住吗？',
    enrageLine: '银蛇连扑，闪不开的！',
  },
  boss_meichaofeng: {
    trait: 'phantom_clone',
    introLine: '幽冥森寒，拿命来！',
    enrageLine: '鬼魅残影，四面楚歌！',
    cloneName: '柳青煞·鬼影',
  },
  boss_ouyangfeng: {
    trait: 'shockwave_ring',
    introLine: '赤蝎毒起，天地变色！',
    enrageLine: '万毒震波，快跳起！',
  },
  // Chapter 3: 啸风山庄
  boss_murongfu: {
    trait: 'counter_stance',
    introLine: '以势借势，原路奉还！',
    enrageLine: '返虚逆转，休想伤我！',
  },
  boss_dingchunqiu: {
    trait: 'shockwave_ring',
    introLine: '百虫听令，尽归我手！',
    enrageLine: '蚀骨毒波，震碎四方！',
  },
  boss_xiaoyao: {
    trait: 'multi_thrust',
    introLine: '绝影无踪，接招！',
    enrageLine: '裂风连环，退无可退！',
  },
  // Chapter 4: 赤霄古坛
  boss_chengkun: {
    trait: 'phantom_clone',
    introLine: '隐雷破空，谁敢拦我！',
    enrageLine: '暗影重重，死期将至！',
    cloneName: '顾长冥·幻影',
  },
  boss_xiejinxing: {
    trait: 'shockwave_ring',
    introLine: '狂雷震脉，五脏俱颤！',
    enrageLine: '怒吼震地，退散！',
  },
  boss_miejue: {
    trait: 'counter_stance',
    introLine: '霜锋出鞘，邪徒伏诛！',
    enrageLine: '剑心反震，寸步难行！',
  },
  // Chapter 5: 断云崖顶
  boss_renwoxing: {
    trait: 'shockwave_ring',
    introLine: '噬元秘法，尽归我手！',
    enrageLine: '赤月霸气，震裂悬崖！',
  },
  boss_xiangwentian: {
    trait: 'multi_thrust',
    introLine: '痛快！接我疾风连击！',
    enrageLine: '断云怒斩，连绵不绝！',
  },
  boss_dongfang: {
    trait: 'phantom_clone',
    introLine: '绯影飞针，谁人能敌！',
    enrageLine: '红影双身，谁能看破！',
    cloneName: '红拂夜·红影',
  },
  // Chapter 6: 古刹梵音阁
  boss_jiumozhi: {
    trait: 'shockwave_ring',
    introLine: '炽焰刀至，焚尽尘嚣！',
    enrageLine: '烈焰地波，跃空可避！',
  },
  boss_xuanzhu: {
    trait: 'counter_stance',
    introLine: '古刹禅威，止戈为武！',
    enrageLine: '无相反震，慎之！',
  },
  boss_saodi: {
    trait: 'shockwave_ring',
    introLine: '施主留步，请赐教。',
    enrageLine: '无形气墙，震荡八方！',
  },
};

export function resolveBossTrait(spriteKey?: string, bossStyle?: string): BossTraitDef {
  if (spriteKey && BOSS_TRAITS[spriteKey]) {
    return BOSS_TRAITS[spriteKey];
  }
  if (bossStyle === 'nova_burst') {
    return {
      trait: 'shockwave_ring',
      introLine: '真气澎湃，小心震波！',
      enrageLine: '地波扩散，轻功可避！',
    };
  }
  if (bossStyle === 'fan_darts') {
    return {
      trait: 'phantom_clone',
      introLine: '暗器无影，防不胜防！',
      enrageLine: '幻影现身，看真假！',
      cloneName: '宗师·幻影',
    };
  }
  return {
    trait: 'multi_thrust',
    introLine: '江湖险恶，接招吧！',
    enrageLine: '狂暴连击，莫要大意！',
  };
}

export interface SectPassiveInfo {
  title: string;
  desc: string;
}

export const SECT_PASSIVES: Record<SectId, SectPassiveInfo> = {
  huashan: {
    title: '烟岚剑意',
    desc: '命中破绽/眩晕敌人伤害 +28%',
  },
  wudang: {
    title: '太虚借力',
    desc: '完美弹反额外回气 +18 并反震剑气',
  },
  gaibang: {
    title: '铁骨烈酒',
    desc: '气血低于 50% 时伤害 +25%',
  },
  emei: {
    title: '绯莲生机',
    desc: '第四段重击命中回复 6% 气血',
  },
};

export interface EquipmentResonance {
  pieces: 0 | 2 | 3;
  rarity: ItemRarity | null;
  label: string;
  damagePct: number;
  maxHpFlat: number;
  defensePct: number;
}

const RARITY_RANK: Record<ItemRarity, number> = {
  common: 0,
  rare: 1,
  epic: 2,
  legendary: 3,
  immortal: 4,
};

/**
 * Simple rarity set resonance rewarding players who match 2 or 3 rare+ equipped pieces.
 */
export function computeEquipmentResonance(equipped: EquippedSlots): EquipmentResonance {
  const counts: Record<ItemRarity, number> = {
    common: 0,
    rare: 0,
    epic: 0,
    legendary: 0,
    immortal: 0,
  };
  const slots = [equipped.weapon, equipped.armor, equipped.jade];
  for (const item of slots) {
    if (item) counts[item.rarity] += 1;
  }

  let bestRarity: ItemRarity | null = null;
  let bestCount = 0;
  for (const r of ['immortal', 'legendary', 'epic', 'rare'] as ItemRarity[]) {
    if (counts[r] >= 2 && (counts[r] > bestCount || (bestRarity && RARITY_RANK[r] > RARITY_RANK[bestRarity]))) {
      bestRarity = r;
      bestCount = counts[r];
    }
  }

  if (!bestRarity || bestCount < 2) {
    return { pieces: 0, rarity: null, label: '', damagePct: 0, maxHpFlat: 0, defensePct: 0 };
  }

  const rarityLabel =
    bestRarity === 'immortal'
      ? '仙品'
      : bestRarity === 'legendary'
        ? '传说'
        : bestRarity === 'epic'
          ? '精良'
          : '良品';
  if (bestCount >= 3) {
    const mult =
      bestRarity === 'immortal'
        ? 3.0
        : bestRarity === 'legendary'
          ? 2.2
          : bestRarity === 'epic'
            ? 1.5
            : 1.0;
    return {
      pieces: 3,
      rarity: bestRarity,
      label: `${rarityLabel}三件共鸣：伤害+${Math.round(10 * mult)}% · 气血+${Math.round(35 * mult)} · 防御+${Math.round(4 * mult)}%`,
      damagePct: 0.1 * mult,
      maxHpFlat: Math.round(35 * mult),
      defensePct: 0.04 * mult,
    };
  }

  const mult =
    bestRarity === 'immortal'
      ? 2.4
      : bestRarity === 'legendary'
        ? 1.8
        : bestRarity === 'epic'
          ? 1.3
          : 1.0;
  return {
    pieces: 2,
    rarity: bestRarity,
    label: `${rarityLabel}双件共鸣：伤害+${Math.round(6 * mult)}% · 气血+${Math.round(18 * mult)}`,
    damagePct: 0.06 * mult,
    maxHpFlat: Math.round(18 * mult),
    defensePct: 0,
  };
}

/**
 * Checks whether an expanding ground shockwave ring hits an actor.
 * Players airborne via Qinggong leap (`z > 10`) cleanly clear the ring!
 */
export function evaluateGroundWaveHit(
  waveX: number,
  waveY: number,
  waveRadius: number,
  waveThickness: number,
  actorX: number,
  actorY: number,
  actorZ: number,
  actorRadius: number
): 'hit' | 'jumped' | 'miss' {
  const dist = Math.hypot(actorX - waveX, actorY - waveY);
  const bandHalf = waveThickness * 0.5 + actorRadius * 0.65;
  if (Math.abs(dist - waveRadius) > bandHalf) {
    return 'miss';
  }
  if (actorZ > 10) {
    return 'jumped';
  }
  return 'hit';
}
