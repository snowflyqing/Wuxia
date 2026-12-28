import {
  EquipSlot,
  EquipmentItem,
  EquippedSlots,
  ItemRarity,
  StatModifiers,
} from '../types';
import { EMPTY_MODIFIERS, mergeStatModifiers } from './meridians';
import {
  getArenaLevelRangeByChapter,
  getLevelStatScale,
} from '../engine/levelSystem';
import { computeEnhancedBonuses } from './materials';
import { findImmortalPieceByName } from './immortalSets';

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
  immortal: {
    label: '仙品',
    color: '#ff5247',
    bg: '#2c1414',
    border: '#d9382e',
    mult: 3.6,
    sellBase: 280,
  },
};

export const SLOT_META: Record<EquipSlot, { label: string; short: string }> = {
  weapon: { label: '神兵', short: '兵' },
  armor: { label: '宝甲', short: '甲' },
  jade: { label: '玉佩', short: '佩' },
};

export const FORGE_COST_SILVER = 65;

export const RARITY_AFFIX_COUNT: Record<ItemRarity, number> = {
  common: 1,
  rare: 2,
  epic: 3,
  legendary: 4,
  immortal: 5,
};

export const ENEMY_EQUIPMENT_DROP_CHANCE = 0.06;
export const ENEMY_ELIXIR_DROP_THRESHOLD = 0.24;

export interface ItemTemplate {
  name: string;
  slot: EquipSlot;
  rarity: ItemRarity;
  levelRange: [number, number];
  desc: string;
  bladeColor?: string;
  bonuses: Partial<StatModifiers>;
}

/**
 * 74 distinct original wuxia equipment templates (weapon / armor / jade only)
 * organized into 6 level brackets matching the 6 arenas:
 *   Tier 1: Lv.1-5   (苍岳问剑台) — 14 items
 *   Tier 2: Lv.6-15  (绯樱渡口) — 12 items
 *   Tier 3: Lv.16-25 (啸风山庄) — 12 items
 *   Tier 4: Lv.26-35 (赤霄古坛) — 12 items
 *   Tier 5: Lv.36-45 (断云崖顶) — 12 items
 *   Tier 6: Lv.46-60 (古刹梵音阁) — 12 items
 *
 * Supreme martial arts manuals are NOT dropped as regular equipment; they are
 * synthesized strictly from final-boss fragments 1-5 in manuals.ts.
 *
 * Every template strictly respects RARITY_AFFIX_COUNT (1 / 2 / 3 / 4).
 */
export const ITEM_TEMPLATES: ItemTemplate[] = [
  // =========================================================================
  // Tier 1: Lv.1-5 · 苍岳问剑台 (14 items)
  // =========================================================================
  {
    name: '青钢长剑',
    slot: 'weapon',
    rarity: 'common',
    levelRange: [1, 5],
    desc: '铸造精良的江湖制式长剑，轻便顺手。',
    bladeColor: '#dce2e6',
    bonuses: { damagePct: 0.04 },
  },
  {
    name: '松纹古剑',
    slot: 'weapon',
    rarity: 'common',
    levelRange: [1, 5],
    desc: '剑脊浮现松纹，挥动时自带清风。',
    bladeColor: '#d0e2dc',
    bonuses: { attackSpeedPct: 0.04 },
  },
  {
    name: '苍岳佩剑',
    slot: 'weapon',
    rarity: 'rare',
    levelRange: [1, 5],
    desc: '苍岳弟子入门利器，出剑迅疾锐利。',
    bladeColor: '#c4e3f5',
    bonuses: { damagePct: 0.06, critChanceFlat: 0.03 },
  },
  {
    name: '流云轻剑',
    slot: 'weapon',
    rarity: 'epic',
    levelRange: [1, 5],
    desc: '剑身薄如流云，连招衔接流畅无滞。',
    bladeColor: '#9cd8f5',
    bonuses: { damagePct: 0.09, attackSpeedPct: 0.05, critChanceFlat: 0.04 },
  },
  {
    name: '烟岚初锋',
    slot: 'weapon',
    rarity: 'legendary',
    levelRange: [1, 5],
    desc: '前辈初登苍岳所留宝剑，隐有烟岚缭绕。',
    bladeColor: '#e5b8ff',
    bonuses: { damagePct: 0.13, attackSpeedPct: 0.06, critChanceFlat: 0.05, knockbackPct: 0.1 },
  },
  {
    name: '粗麻劲装',
    slot: 'armor',
    rarity: 'common',
    levelRange: [1, 5],
    desc: '行侠必备的结实布衣，兼顾防护与身法。',
    bonuses: { maxHpFlat: 10 },
  },
  {
    name: '青布短衫',
    slot: 'armor',
    rarity: 'common',
    levelRange: [1, 5],
    desc: '轻便耐穿的江湖武服，略增奔走轻快。',
    bonuses: { moveSpeedPct: 0.03 },
  },
  {
    name: '牛皮护腕衣',
    slot: 'armor',
    rarity: 'rare',
    levelRange: [1, 5],
    desc: '要害处缝缀熟牛皮，能卸去不少震力。',
    bonuses: { maxHpFlat: 16, parryWindowFlat: 0.02 },
  },
  {
    name: '山岚云裳',
    slot: 'armor',
    rarity: 'epic',
    levelRange: [1, 5],
    desc: '苍岳晨露织就软衫，轻灵且护心脉。',
    bonuses: { maxHpFlat: 24, moveSpeedPct: 0.04, parryWindowFlat: 0.02 },
  },
  {
    name: '御风鹤氅',
    slot: 'armor',
    rarity: 'legendary',
    levelRange: [1, 5],
    desc: '名匠仿仙鹤羽翼缝制，飘逸如风坚韧异常。',
    bonuses: { maxHpFlat: 34, moveSpeedPct: 0.05, parryWindowFlat: 0.03, dashCooldownPct: 0.06 },
  },
  {
    name: '青白玉坠',
    slot: 'jade',
    rarity: 'common',
    levelRange: [1, 5],
    desc: '温润平安玉，略微聚拢丹田真气。',
    bonuses: { maxNeiliFlat: 8 },
  },
  {
    name: '翡翠玲珑佩',
    slot: 'jade',
    rarity: 'rare',
    levelRange: [1, 5],
    desc: '色泽澄澈，行功周天事半功倍。',
    bonuses: { maxNeiliFlat: 15, neiliRegenFlat: 1.2 },
  },
  {
    name: '清心玉环',
    slot: 'jade',
    rarity: 'epic',
    levelRange: [1, 5],
    desc: '佩之凝神静气，回气与身法皆有所长。',
    bonuses: { maxNeiliFlat: 20, neiliRegenFlat: 1.5, dashCooldownPct: 0.05 },
  },
  {
    name: '朝露灵玉',
    slot: 'jade',
    rarity: 'legendary',
    levelRange: [1, 5],
    desc: '苍岳绝壁采得寒玉，真气绵延润泽百脉。',
    bonuses: { maxNeiliFlat: 28, neiliRegenFlat: 1.9, moveSpeedPct: 0.04, lifestealPct: 0.02 },
  },
  // =========================================================================
  // Tier 2: Lv.6-15 · 绯樱渡口 (12 items)
  // =========================================================================
  {
    name: '柳叶单刀',
    slot: 'weapon',
    rarity: 'common',
    levelRange: [6, 15],
    desc: '刀身轻薄如柳叶，挥劈利落。',
    bladeColor: '#d9e3df',
    bonuses: { damagePct: 0.05 },
  },
  {
    name: '碧水青锋',
    slot: 'weapon',
    rarity: 'rare',
    levelRange: [6, 15],
    desc: '寒潭淬火而成，出剑迅疾锋利。',
    bladeColor: '#8ef0d8',
    bonuses: { damagePct: 0.08, critChanceFlat: 0.03 },
  },
  {
    name: '碧笛剑影',
    slot: 'weapon',
    rarity: 'epic',
    levelRange: [6, 15],
    desc: '笛管暗藏锋芒，剑气伴随清音直破要害。',
    bladeColor: '#7be8cb',
    bonuses: { damagePct: 0.11, attackSpeedPct: 0.05, critChanceFlat: 0.05 },
  },
  {
    name: '飞花落雪剑',
    slot: 'weapon',
    rarity: 'legendary',
    levelRange: [6, 15],
    desc: '挥剑之际如飞花落雪，令敌无从招架。',
    bladeColor: '#ffb3c6',
    bonuses: { damagePct: 0.14, attackSpeedPct: 0.07, critChanceFlat: 0.06, moveSpeedPct: 0.04 },
  },
  {
    name: '青竹蓑衣',
    slot: 'armor',
    rarity: 'common',
    levelRange: [6, 15],
    desc: '江南渡客所编青竹衣，防风避雨兼护身。',
    bonuses: { maxHpFlat: 14 },
  },
  {
    name: '玄纹护心甲',
    slot: 'armor',
    rarity: 'rare',
    levelRange: [6, 15],
    desc: '内衬薄铁护心镜，可抵御重击震荡。',
    bonuses: { maxHpFlat: 22, parryWindowFlat: 0.02 },
  },
  {
    name: '绯樱雾影袍',
    slot: 'armor',
    rarity: 'epic',
    levelRange: [6, 15],
    desc: '浸过药草烟霞，身法飘忽难测。',
    bonuses: { maxHpFlat: 30, moveSpeedPct: 0.05, dashCooldownPct: 0.06 },
  },
  {
    name: '沧海惊涛甲',
    slot: 'armor',
    rarity: 'legendary',
    levelRange: [6, 15],
    desc: '沧海玄鳞所制宝甲，韧若浪潮生生不息。',
    bonuses: { maxHpFlat: 42, parryWindowFlat: 0.03, moveSpeedPct: 0.05, lifestealPct: 0.02 },
  },
  {
    name: '赤珊瑚佩',
    slot: 'jade',
    rarity: 'common',
    levelRange: [6, 15],
    desc: '渡口渔人拾得珊瑚坠，略微活络气血。',
    bonuses: { maxHpFlat: 10 },
  },
  {
    name: '碧波翠玉',
    slot: 'jade',
    rarity: 'rare',
    levelRange: [6, 15],
    desc: '宛如江南碧水，滋养经脉真元。',
    bonuses: { maxNeiliFlat: 18, neiliRegenFlat: 1.3 },
  },
  {
    name: '迷踪玲珑玉',
    slot: 'jade',
    rarity: 'epic',
    levelRange: [6, 15],
    desc: '刻有奇门阵纹，助侠客穿行花林无碍。',
    bonuses: { maxNeiliFlat: 24, moveSpeedPct: 0.06, dashCooldownPct: 0.07 },
  },
  {
    name: '百草凝露坠',
    slot: 'jade',
    rarity: 'legendary',
    levelRange: [6, 15],
    desc: '封存绯樱渡奇药香气，回气疗伤两相宜。',
    bonuses: { maxNeiliFlat: 32, neiliRegenFlat: 2.0, lifestealPct: 0.03, maxHpFlat: 16 },
  },
  // =========================================================================
  // Tier 3: Lv.16-25 · 啸风山庄 (12 items)
  // =========================================================================
  {
    name: '百炼镔铁刀',
    slot: 'weapon',
    rarity: 'common',
    levelRange: [16, 25],
    desc: '啸风山庄常用厚刃刀，刚猛结实。',
    bladeColor: '#b9c2c9',
    bonuses: { knockbackPct: 0.08 },
  },
  {
    name: '沉砂乌钢棍',
    slot: 'weapon',
    rarity: 'rare',
    levelRange: [16, 25],
    desc: '棍身缠满暗沉铁砂，砸击震耳欲聋。',
    bladeColor: '#d4a36a',
    bonuses: { damagePct: 0.09, knockbackPct: 0.12 },
  },
  {
    name: '赤蟒弯剑',
    slot: 'weapon',
    rarity: 'epic',
    levelRange: [16, 25],
    desc: '剑势诡奇刁钻，专破敌军架势。',
    bladeColor: '#ffda73',
    bonuses: { damagePct: 0.12, critChanceFlat: 0.05, knockbackPct: 0.12 },
  },
  {
    name: '蟠龙翠竹杖',
    slot: 'weapon',
    rarity: 'legendary',
    levelRange: [16, 25],
    desc: '晶莹翠竹所削神兵，横扫千军所向披靡。',
    bladeColor: '#88f2aa',
    bonuses: { damagePct: 0.15, knockbackPct: 0.18, attackSpeedPct: 0.06, critChanceFlat: 0.05 },
  },
  {
    name: '铁布短靠',
    slot: 'armor',
    rarity: 'common',
    levelRange: [16, 25],
    desc: '江湖好汉穿戴的硬衬护甲，抗击打极佳。',
    bonuses: { maxHpFlat: 18 },
  },
  {
    name: '乌钢锁子甲',
    slot: 'armor',
    rarity: 'rare',
    levelRange: [16, 25],
    desc: '环环相扣乌钢细甲，刀砍不入。',
    bonuses: { maxHpFlat: 28, parryWindowFlat: 0.02 },
  },
  {
    name: '雪丝软衣',
    slot: 'armor',
    rarity: 'epic',
    levelRange: [16, 25],
    desc: '柔韧轻盈，受创后气血运转更加稳健。',
    bonuses: { maxHpFlat: 38, moveSpeedPct: 0.04, parryWindowFlat: 0.03 },
  },
  {
    name: '啸风重战铠',
    slot: 'armor',
    rarity: 'legendary',
    levelRange: [16, 25],
    desc: '啸风山庄传世重甲，如山岳般屹立不倒。',
    bonuses: { maxHpFlat: 54, knockbackPct: 0.14, parryWindowFlat: 0.04, damagePct: 0.06 },
  },
  {
    name: '青铜虎符',
    slot: 'jade',
    rarity: 'common',
    levelRange: [16, 25],
    desc: '古朴铁血信物，激发体内刚毅血气。',
    bonuses: { damagePct: 0.04 },
  },
  {
    name: '黑曜镇岳佩',
    slot: 'jade',
    rarity: 'rare',
    levelRange: [16, 25],
    desc: '沉稳厚重玉石，稳固下盘力道。',
    bonuses: { maxHpFlat: 16, knockbackPct: 0.1 },
  },
  {
    name: '豪侠血玉坠',
    slot: 'jade',
    rarity: 'epic',
    levelRange: [16, 25],
    desc: '丹红如血，愈战愈勇汲取敌人元气。',
    bonuses: { maxHpFlat: 24, damagePct: 0.07, lifestealPct: 0.02 },
  },
  {
    name: '龙首玄玉印',
    slot: 'jade',
    rarity: 'legendary',
    levelRange: [16, 25],
    desc: '雕有盘龙威严玉印，真气与力量俱达巅峰。',
    bonuses: { maxNeiliFlat: 30, maxHpFlat: 26, damagePct: 0.08, knockbackPct: 0.14 },
  },
  // =========================================================================
  // Tier 4: Lv.26-35 · 赤霄古坛 (12 items)
  // =========================================================================
  {
    name: '赤霄短戟',
    slot: 'weapon',
    rarity: 'common',
    levelRange: [26, 35],
    desc: '赤霄教徒常备兵刃，锐利炽烈。',
    bladeColor: '#f5b062',
    bonuses: { damagePct: 0.06 },
  },
  {
    name: '白虹寒光剑',
    slot: 'weapon',
    rarity: 'rare',
    levelRange: [26, 35],
    desc: '寒光如虹，破甲迅疾无比。',
    bladeColor: '#f2e8a0',
    bonuses: { damagePct: 0.1, critChanceFlat: 0.04 },
  },
  {
    name: '斩岳断刃',
    slot: 'weapon',
    rarity: 'epic',
    levelRange: [26, 35],
    desc: '乌钢混金锻造残刃，威压逼人。',
    bladeColor: '#ffcb6b',
    bonuses: { damagePct: 0.13, knockbackPct: 0.16, critChanceFlat: 0.05 },
  },
  {
    name: '赤霄令双刃',
    slot: 'weapon',
    rarity: 'legendary',
    levelRange: [26, 35],
    desc: '西域赤霄教镇坛之物，招式诡奇难防威力绝伦。',
    bladeColor: '#ff9e4a',
    bonuses: { damagePct: 0.16, attackSpeedPct: 0.07, critChanceFlat: 0.07, lifestealPct: 0.02 },
  },
  {
    name: '烈焰灰袍',
    slot: 'armor',
    rarity: 'common',
    levelRange: [26, 35],
    desc: '耐火粗织法袍，御寒挡风。',
    bonuses: { maxHpFlat: 22 },
  },
  {
    name: '狮纹黄金甲',
    slot: 'armor',
    rarity: 'rare',
    levelRange: [26, 35],
    desc: '胸前铭刻金狮图腾，坚固且提振气势。',
    bonuses: { maxHpFlat: 32, knockbackPct: 0.08 },
  },
  {
    name: '赤霄炎纹衣',
    slot: 'armor',
    rarity: 'epic',
    levelRange: [26, 35],
    desc: '古坛长老所着法衣，护体真气浑厚。',
    bonuses: { maxHpFlat: 44, neiliRegenFlat: 1.4, parryWindowFlat: 0.03 },
  },
  {
    name: '狂雷啸狮铠',
    slot: 'armor',
    rarity: 'legendary',
    levelRange: [26, 35],
    desc: '赤发狂徒贴身金甲，咆哮间震慑八方敌手。',
    bonuses: { maxHpFlat: 60, damagePct: 0.08, knockbackPct: 0.16, parryWindowFlat: 0.04 },
  },
  {
    name: '赤霄火焰佩',
    slot: 'jade',
    rarity: 'common',
    levelRange: [26, 35],
    desc: '赤砂烧制教众信物，微微温养丹田。',
    bonuses: { maxNeiliFlat: 14 },
  },
  {
    name: '琥珀狮心玉',
    slot: 'jade',
    rarity: 'rare',
    levelRange: [26, 35],
    desc: '金黄琥珀雕成，气血内力皆有进益。',
    bonuses: { maxNeiliFlat: 22, critChanceFlat: 0.04 },
  },
  {
    name: '踏烟古玉',
    slot: 'jade',
    rarity: 'epic',
    levelRange: [26, 35],
    desc: '蕴含御风轻身之意，腾挪闪避愈发飘逸。',
    bonuses: { maxNeiliFlat: 28, moveSpeedPct: 0.06, dashCooldownPct: 0.08 },
  },
  {
    name: '赤曜烈阳璧',
    slot: 'jade',
    rarity: 'legendary',
    levelRange: [26, 35],
    desc: '赤霄古坛温养百年古璧，真气滔滔不绝。',
    bonuses: { maxNeiliFlat: 38, neiliRegenFlat: 2.3, critChanceFlat: 0.05, dashCooldownPct: 0.09 },
  },
  // =========================================================================
  // Tier 5: Lv.36-45 · 断云崖顶 (12 items)
  // =========================================================================
  {
    name: '寒影飞刀',
    slot: 'weapon',
    rarity: 'common',
    levelRange: [36, 45],
    desc: '冷冽薄刃，出手极快。',
    bladeColor: '#e8a2b4',
    bonuses: { attackSpeedPct: 0.05 },
  },
  {
    name: '赤血软剑',
    slot: 'weapon',
    rarity: 'rare',
    levelRange: [36, 45],
    desc: '可绕腰而藏，出鞘如赤蛇噬心。',
    bladeColor: '#ff708c',
    bonuses: { damagePct: 0.11, attackSpeedPct: 0.05 },
  },
  {
    name: '绯影银针盒',
    slot: 'weapon',
    rarity: 'epic',
    levelRange: [36, 45],
    desc: '暗藏百枚绝细银针，电光火石间连破要害。',
    bladeColor: '#ff8fb1',
    bonuses: { damagePct: 0.14, attackSpeedPct: 0.08, critChanceFlat: 0.06 },
  },
  {
    name: '赤月玄血剑',
    slot: 'weapon',
    rarity: 'legendary',
    levelRange: [36, 45],
    desc: '断云崖教主佩剑，红影掠空血染千山。',
    bladeColor: '#ff4f73',
    bonuses: { damagePct: 0.17, attackSpeedPct: 0.08, critChanceFlat: 0.07, lifestealPct: 0.03 },
  },
  {
    name: '断云玄衣',
    slot: 'armor',
    rarity: 'common',
    levelRange: [36, 45],
    desc: '夜行暗紫紧身衣，行动悄无声息。',
    bonuses: { moveSpeedPct: 0.04 },
  },
  {
    name: '绯绸魅影袍',
    slot: 'armor',
    rarity: 'rare',
    levelRange: [36, 45],
    desc: '光滑如镜绯色丝袍，滑开敌刃。',
    bonuses: { maxHpFlat: 34, moveSpeedPct: 0.05 },
  },
  {
    name: '赤月星辰法衣',
    slot: 'armor',
    rarity: 'epic',
    levelRange: [36, 45],
    desc: '刺绣赤月金纹，既显威仪又擅避锋芒。',
    bonuses: { maxHpFlat: 46, moveSpeedPct: 0.06, dashCooldownPct: 0.08 },
  },
  {
    name: '绯月教主锦袍',
    slot: 'armor',
    rarity: 'legendary',
    levelRange: [36, 45],
    desc: '教主绝世华服，穿者身形如鬼魅电闪难捉。',
    bonuses: { maxHpFlat: 62, moveSpeedPct: 0.07, dashCooldownPct: 0.11, critChanceFlat: 0.05 },
  },
  {
    name: '血髓玛瑙',
    slot: 'jade',
    rarity: 'common',
    levelRange: [36, 45],
    desc: '红润玛瑙坠，蕴含微弱煞气。',
    bonuses: { lifestealPct: 0.02 },
  },
  {
    name: '幽月灵佩',
    slot: 'jade',
    rarity: 'rare',
    levelRange: [36, 45],
    desc: '如弦月泛银光，提升闪避灵动。',
    bonuses: { maxNeiliFlat: 24, dashCooldownPct: 0.07 },
  },
  {
    name: '红莲业火玉',
    slot: 'jade',
    rarity: 'epic',
    levelRange: [36, 45],
    desc: '炽烈赤玉佩，击敌之际引动血气回涌。',
    bonuses: { damagePct: 0.08, critChanceFlat: 0.05, lifestealPct: 0.03 },
  },
  {
    name: '赤月同辉神璧',
    slot: 'jade',
    rarity: 'legendary',
    levelRange: [36, 45],
    desc: '双面阴阳赤月奇玉，内息与杀伐并臻极致。',
    bonuses: { maxNeiliFlat: 40, neiliRegenFlat: 2.5, damagePct: 0.09, lifestealPct: 0.04 },
  },
  // =========================================================================
  // Tier 6: Lv.46-60 · 古刹梵音阁 (12 items)
  // =========================================================================
  {
    name: '沉香木禅棒',
    slot: 'weapon',
    rarity: 'common',
    levelRange: [46, 60],
    desc: '百年沉香木削制，自带沉稳力道。',
    bladeColor: '#d9c38f',
    bonuses: { maxHpFlat: 26 },
  },
  {
    name: '镇岳铜环杖',
    slot: 'weapon',
    rarity: 'rare',
    levelRange: [46, 60],
    desc: '铜环九声震人心魄，扫荡群敌。',
    bladeColor: '#f5d27a',
    bonuses: { damagePct: 0.12, knockbackPct: 0.16 },
  },
  {
    name: '重岳乌钢剑',
    slot: 'weapon',
    rarity: 'legendary',
    levelRange: [46, 60],
    desc: '沉浑厚重古剑，挥斩之际山岳震颤。',
    bladeColor: '#a8b8c8',
    bonuses: { damagePct: 0.18, knockbackPct: 0.22, critChanceFlat: 0.06, maxHpFlat: 24 },
  },
  {
    name: '镇岳斩云双锋',
    slot: 'weapon',
    rarity: 'legendary',
    levelRange: [46, 60],
    desc: '传世双锋神兵，剑气所向莫敢争锋。',
    bladeColor: '#ffe082',
    bonuses: { damagePct: 0.17, attackSpeedPct: 0.08, critChanceFlat: 0.07, knockbackPct: 0.12 },
  },
  {
    name: '古刹百衲衣',
    slot: 'armor',
    rarity: 'common',
    levelRange: [46, 60],
    desc: '补缀千针旧布衣，暗藏无上坚韧禅心。',
    bonuses: { maxHpFlat: 30 },
  },
  {
    name: '镇岳僧袍',
    slot: 'armor',
    rarity: 'rare',
    levelRange: [46, 60],
    desc: '赤金丝织护身法衣，抵御万邪侵袭。',
    bonuses: { maxHpFlat: 42, parryWindowFlat: 0.03 },
  },
  {
    name: '无相护体禅衣',
    slot: 'armor',
    rarity: 'epic',
    levelRange: [46, 60],
    desc: '清光隐现护持周身，气血厚重如城墙。',
    bonuses: { maxHpFlat: 58, parryWindowFlat: 0.04, neiliRegenFlat: 1.6 },
  },
  {
    name: '金鳞软护甲',
    slot: 'armor',
    rarity: 'legendary',
    levelRange: [46, 60],
    desc: '秘锻金鳞软甲，刀枪难入且助招架反震。',
    bonuses: { maxHpFlat: 48, parryWindowFlat: 0.04, knockbackPct: 0.1, moveSpeedPct: 0.04 },
  },
  {
    name: '菩提木珠',
    slot: 'jade',
    rarity: 'common',
    levelRange: [46, 60],
    desc: '梵音阁古树结珠，平心静气。',
    bonuses: { neiliRegenFlat: 1.2 },
  },
  {
    name: '舍利琉璃佩',
    slot: 'jade',
    rarity: 'rare',
    levelRange: [46, 60],
    desc: '澄澈如琉璃，滋养丹田真气。',
    bonuses: { maxNeiliFlat: 28, neiliRegenFlat: 1.8 },
  },
  {
    name: '无相佛心玉',
    slot: 'jade',
    rarity: 'epic',
    levelRange: [46, 60],
    desc: '万法皆空护持心境，进退从容不迫。',
    bonuses: { maxNeiliFlat: 34, neiliRegenFlat: 2.2, parryWindowFlat: 0.03 },
  },
  {
    name: '和田暖阳佩',
    slot: 'jade',
    rarity: 'legendary',
    levelRange: [46, 60],
    desc: '贴身温热如阳，真气滔滔不绝生生不息。',
    bonuses: { maxNeiliFlat: 32, neiliRegenFlat: 2.6, lifestealPct: 0.03, dashCooldownPct: 0.1 },
  },
];

export function rebalanceEquipmentItem(item: EquipmentItem): EquipmentItem {
  const immortalHit = findImmortalPieceByName(item.name);
  const enhanceLevel = Math.max(0, Math.min(5, Math.floor(item.enhanceLevel ?? 0)));
  if (immortalHit) {
    const { set, piece } = immortalHit;
    const lvl = item.level ?? set.levelRange[0];
    const base = item.baseBonuses ? { ...item.baseBonuses } : { ...piece.bonuses };
    return {
      ...item,
      slot: piece.slot,
      rarity: 'immortal',
      setId: set.id,
      setName: set.name,
      level: lvl,
      enhanceLevel,
      baseBonuses: base,
      desc: piece.desc,
      bladeColor: piece.bladeColor,
      bonuses: enhanceLevel > 0 ? computeEnhancedBonuses(base, enhanceLevel) : { ...base },
    };
  }
  const tpl = ITEM_TEMPLATES.find((t) => t.name === item.name);
  if (!tpl) {
    const base = item.baseBonuses ? { ...item.baseBonuses } : { ...item.bonuses };
    return {
      ...item,
      level: item.level ?? 1,
      enhanceLevel,
      baseBonuses: base,
      bonuses: enhanceLevel > 0 ? computeEnhancedBonuses(base, enhanceLevel) : { ...item.bonuses },
    };
  }
  const lvl = item.level ?? tpl.levelRange[0];
  const base = item.baseBonuses ? { ...item.baseBonuses } : { ...tpl.bonuses };
  return {
    ...item,
    slot: tpl.slot,
    rarity: tpl.rarity,
    level: lvl,
    enhanceLevel,
    baseBonuses: base,
    desc: tpl.desc,
    bladeColor: tpl.bladeColor,
    bonuses: enhanceLevel > 0 ? computeEnhancedBonuses(base, enhanceLevel) : { ...base },
  };
}

export function createEmptyEquipped(): EquippedSlots {
  return {
    weapon: null,
    armor: null,
    jade: null,
  };
}

let lootSeq = 1;

export function createEquipmentFromTemplate(
  tpl: ItemTemplate,
  itemLevel?: number
): EquipmentItem {
  const meta = RARITY_META[tpl.rarity];
  const level = Math.max(1, Math.round(itemLevel ?? tpl.levelRange[0]));
  const levelScale = getLevelStatScale(level);

  const scaledBonuses: Partial<StatModifiers> = {};
  for (const k of Object.keys(tpl.bonuses) as (keyof StatModifiers)[]) {
    const v = tpl.bonuses[k];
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
    id: `eq_${Date.now()}_${lootSeq++}_${Math.floor(Math.random() * 999)}`,
    name: tpl.name,
    slot: tpl.slot,
    rarity: tpl.rarity,
    level,
    enhanceLevel: 0,
    baseBonuses: { ...scaledBonuses },
    desc: tpl.desc,
    bladeColor: tpl.bladeColor,
    sellSilver: Math.round(meta.sellBase * (1 + (level - 1) * 0.08)),
    sellXp: Math.round(meta.sellBase * 0.65 * (1 + (level - 1) * 0.08)),
    bonuses: scaledBonuses,
  };
}

/**
 * Rolls an equipment drop strictly constrained to the map's [minLevel, maxLevel] range.
 * Low-level maps can still drop high-rarity items (epic/legendary) within their own level bracket!
 */
export function rollEquipmentDrop(opts?: {
  isBoss?: boolean;
  isForge?: boolean;
  arenaChapter?: number;
  levelRange?: [number, number];
  rarityBonus?: number;
  forcedRarity?: ItemRarity;
  slot?: EquipSlot;
  rng?: () => number;
}): EquipmentItem {
  const rand = opts?.rng ?? Math.random;
  const r = rand();
  const chapter = opts?.arenaChapter ?? 1;
  const [minLvl, maxLvl] = opts?.levelRange ?? getArenaLevelRangeByChapter(chapter);
  const chapterBonus = Math.max(0, (chapter - 1) * 0.03) + (opts?.rarityBonus ?? 0);

  let rarity: ItemRarity = opts?.forcedRarity ?? 'common';
  if (!opts?.forcedRarity) {
    if (opts?.isBoss) {
      rarity = r < 0.25 + chapterBonus ? 'legendary' : r < 0.65 ? 'epic' : 'rare';
    } else if (opts?.isForge) {
      if (r < 0.08 + chapterBonus * 0.6) rarity = 'legendary';
      else if (r < 0.28 + chapterBonus) rarity = 'epic';
      else if (r < 0.65) rarity = 'rare';
      else rarity = 'common';
    } else {
      if (r < 0.03 + chapterBonus * 0.45) rarity = 'legendary';
      else if (r < 0.12 + chapterBonus * 0.85) rarity = 'epic';
      else if (r < 0.40 + chapterBonus) rarity = 'rare';
      else rarity = 'common';
    }
  }

  // Strictly match templates belonging to the map's level bracket (and optional slot)
  const inRangeAll = ITEM_TEMPLATES.filter(
    (t) => t.levelRange[0] <= maxLvl && t.levelRange[1] >= minLvl
  );
  const inRangeSlot = opts?.slot
    ? inRangeAll.filter((t) => t.slot === opts.slot)
    : inRangeAll;
  const inRangePool = inRangeSlot.length > 0 ? inRangeSlot : inRangeAll;
  const rarityPool = inRangePool.filter((t) => t.rarity === rarity);
  const finalPool = rarityPool.length > 0 ? rarityPool : inRangePool.length > 0 ? inRangePool : ITEM_TEMPLATES;
  const chosen = finalPool[Math.floor(rand() * finalPool.length)] ?? ITEM_TEMPLATES[0];

  // Roll an exact equipment level strictly inside [minLvl, maxLvl]
  const rolledLevel = minLvl + Math.floor(rand() * (maxLvl - minLvl + 1));
  return createEquipmentFromTemplate(chosen, rolledLevel);
}

export function aggregateEquipmentBonuses(equipped: EquippedSlots): StatModifiers {
  let acc: StatModifiers = { ...EMPTY_MODIFIERS };
  const slots: EquipSlot[] = ['weapon', 'armor', 'jade'];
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
