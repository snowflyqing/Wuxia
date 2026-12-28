import test from 'node:test';
import assert from 'node:assert/strict';
import { ARENAS } from '../data/arenas';
import {
  ENEMY_EQUIPMENT_DROP_CHANCE,
  ITEM_TEMPLATES,
  RARITY_AFFIX_COUNT,
  aggregateEquipmentBonuses,
  computeEquipmentDiff,
  createEmptyEquipped,
  formatBonusesList,
  rebalanceEquipmentItem,
  rollEquipmentDrop,
} from '../data/equipment';
import {
  CRAFT_LEVEL_TIERS,
  CRAFT_RECIPES,
  MATERIALS,
  MAX_ENHANCE_LEVEL,
  applyEnhancementToItem,
  canAffordMaterials,
  consumeMaterials,
  getCraftRecipe,
  getEnhanceRecipe,
  getSalvageMaterialId,
  rollCraftedRarity,
  rollMaterialDrop,
} from '../data/materials';
import { BUILT_IN_MODS } from '../data/mods';
import {
  ARENA_LEVEL_RANGES,
  LEVEL_EXP_TABLE,
  MAX_PLAYER_LEVEL,
  getPlayerLevel,
} from './levelSystem';
import { compileEffectiveStats } from './modEngine';
import { rollEnemySilverDrop } from './combat';
import { createDefaultSave } from './gameLoop';

test('every equipment template has exact affix count by rarity (1/2/3/4/5)', () => {
  assert.deepEqual(RARITY_AFFIX_COUNT, {
    common: 1,
    rare: 2,
    epic: 3,
    legendary: 4,
    immortal: 5,
  });
  for (const tpl of ITEM_TEMPLATES) {
    const count = Object.keys(tpl.bonuses).length;
    assert.equal(
      count,
      RARITY_AFFIX_COUNT[tpl.rarity],
      `${tpl.name} (${tpl.rarity}) should have ${RARITY_AFFIX_COUNT[tpl.rarity]} stats, got ${count}`
    );
  }
});

test('starter gear in default save matches rebalanced affix counts and lowered stats', () => {
  const save = createDefaultSave();
  for (const item of save.inventory) {
    assert.equal(Object.keys(item.bonuses).length, RARITY_AFFIX_COUNT[item.rarity]);
  }
  const sword = save.inventory.find((i) => i.name === '青钢长剑');
  assert.ok(sword);
  assert.equal(sword.bonuses.damagePct, 0.04);

  const jade = save.inventory.find((i) => i.name === '翡翠玲珑佩');
  assert.ok(jade);
  assert.equal(jade.bonuses.maxNeiliFlat, 15);
});

test('rebalanceEquipmentItem downgrades legacy overpowered saved items', () => {
  const legacy = {
    id: 'old_1',
    name: '重岳乌钢剑',
    slot: 'weapon' as const,
    rarity: 'legendary' as const,
    desc: '',
    sellSilver: 135,
    sellXp: 88,
    bonuses: { damagePct: 0.36, knockbackPct: 0.45, critChanceFlat: 0.12 },
  };
  const updated = rebalanceEquipmentItem(legacy);
  assert.equal(updated.id, 'old_1');
  assert.equal(Object.keys(updated.bonuses).length, 4);
  assert.equal(updated.bonuses.damagePct, 0.18);
  assert.equal(updated.bonuses.knockbackPct, 0.22);
});

test('equipment drop rate and rarity odds are lowered appropriately', () => {
  assert.ok(ENEMY_EQUIPMENT_DROP_CHANCE <= 0.1);

  const bossLow = rollEquipmentDrop({ isBoss: true, rng: () => 0.99 });
  const bossMid = rollEquipmentDrop({ isBoss: true, rng: () => 0.25 });
  const bossHigh = rollEquipmentDrop({ isBoss: true, rng: () => 0.01 });
  assert.equal(bossLow.rarity, 'rare');
  assert.equal(bossMid.rarity, 'epic');
  assert.equal(bossHigh.rarity, 'legendary');

  const regEpic = rollEquipmentDrop({ arenaChapter: 1, rng: () => 0.04 });
  const regCommon = rollEquipmentDrop({ arenaChapter: 1, rng: () => 0.45 });
  assert.equal(regEpic.rarity, 'epic');
  assert.equal(regCommon.rarity, 'common');
});

test('forge roll respects tightened rarity tiers', () => {
  const leg = rollEquipmentDrop({ isForge: true, rng: () => 0.02 });
  const common = rollEquipmentDrop({ isForge: true, rng: () => 0.75 });
  assert.equal(leg.rarity, 'legendary');
  assert.equal(common.rarity, 'common');
});

test('aggregateEquipmentBonuses sums bonuses across all three slots', () => {
  const equipped = createEmptyEquipped();
  equipped.weapon = {
    id: 'w1',
    name: '重岳乌钢剑',
    slot: 'weapon',
    rarity: 'legendary',
    desc: '',
    sellSilver: 100,
    sellXp: 50,
    bonuses: { damagePct: 0.3, knockbackPct: 0.4 },
  };
  equipped.armor = {
    id: 'a1',
    name: '金鳞软护甲',
    slot: 'armor',
    rarity: 'legendary',
    desc: '',
    sellSilver: 100,
    sellXp: 50,
    bonuses: { maxHpFlat: 85, parryWindowFlat: 0.07 },
  };
  const agg = aggregateEquipmentBonuses(equipped);
  assert.equal(agg.damagePct, 0.3);
  assert.equal(agg.knockbackPct, 0.4);
  assert.equal(agg.maxHpFlat, 85);
  assert.equal(agg.parryWindowFlat, 0.07);

  const labels = formatBonusesList(agg);
  assert.ok(labels.some((l) => l.includes('85')));
  assert.ok(labels.some((l) => l.includes('30%')));
});

test('compileEffectiveStats includes equipped gear stats', () => {
  const save = createDefaultSave();
  const base = compileEffectiveStats(save, BUILT_IN_MODS);
  save.equipped.weapon = {
    id: 'w2',
    name: '镇岳霜锋',
    slot: 'weapon',
    rarity: 'legendary',
    desc: '',
    sellSilver: 135,
    sellXp: 88,
    bonuses: { damagePct: 0.34, critChanceFlat: 0.14 },
  };
  save.equipped.armor = {
    id: 'a2',
    name: '雪丝软衣',
    slot: 'armor',
    rarity: 'epic',
    desc: '',
    sellSilver: 72,
    sellXp: 47,
    bonuses: { maxHpFlat: 54 },
  };
  const geared = compileEffectiveStats(save, BUILT_IN_MODS);
  assert.ok(geared.damage > base.damage);
  assert.ok(geared.critChance > base.critChance);
  assert.equal(geared.maxHp, base.maxHp + 54);
});

test('computeEquipmentDiff reports up/down deltas accurately including cooldown reduction', () => {
  const current = {
    id: 'cur_j',
    name: '翡翠玲珑佩',
    slot: 'jade' as const,
    rarity: 'rare' as const,
    desc: '',
    sellSilver: 36,
    sellXp: 24,
    bonuses: { maxNeiliFlat: 15, neiliRegenFlat: 1.2 },
  };
  const next = {
    id: 'nxt_j',
    name: '凌波古玉',
    slot: 'jade' as const,
    rarity: 'epic' as const,
    desc: '',
    sellSilver: 72,
    sellXp: 47,
    bonuses: { maxNeiliFlat: 22, moveSpeedPct: 0.06, dashCooldownPct: 0.08 },
  };
  const diffs = computeEquipmentDiff(next, current);
  const neili = diffs.find((d) => d.key === 'maxNeiliFlat');
  const regen = diffs.find((d) => d.key === 'neiliRegenFlat');
  const cd = diffs.find((d) => d.key === 'dashCooldownPct');
  assert.deepEqual(neili, { key: 'maxNeiliFlat', label: '内力上限', deltaText: '+7', direction: 'up' });
  assert.deepEqual(regen, { key: 'neiliRegenFlat', label: '回气速度', deltaText: '-1.2/s', direction: 'down' });
  assert.deepEqual(cd, { key: 'dashCooldownPct', label: '轻功冷却', deltaText: '-8%', direction: 'up' });
});

test('default save initializes empty clearedArenas list', () => {
  const save = createDefaultSave();
  assert.deepEqual(save.clearedArenas, []);
});

test('expanded equipment pool covers all 6 map level brackets with 74 weapon/armor/jade templates and no legacy manuals', () => {
  assert.equal(ITEM_TEMPLATES.length, 74);
  assert.equal(
    ITEM_TEMPLATES.filter((t) => (t.slot as string) === 'manual').length,
    0,
    'Legacy manual equipment templates must be removed'
  );
  assert.equal(LEVEL_EXP_TABLE.length, MAX_PLAYER_LEVEL);
  assert.equal(MAX_PLAYER_LEVEL, 60);
  assert.equal(getPlayerLevel(0), 1);
  assert.ok(LEVEL_EXP_TABLE[1] >= 450, 'Lv.2 should require at least 450 XP');
  assert.ok(LEVEL_EXP_TABLE[5] >= 3500, 'Lv.6 should require at least 3,500 XP');
  assert.ok(LEVEL_EXP_TABLE[59] >= 500000, 'Lv.60 should require at least 500,000 XP');
  assert.equal(getPlayerLevel(LEVEL_EXP_TABLE[5]), 6);
  assert.equal(getPlayerLevel(LEVEL_EXP_TABLE[59]), 60);
  for (let i = 0; i < ARENAS.length; i++) {
    const startLvl = ARENAS[i].levelRange[0];
    assert.equal(ARENAS[i].recommendedXp, LEVEL_EXP_TABLE[startLvl - 1]);
  }

  assert.deepEqual(ARENAS[0].levelRange, [1, 5]);
  assert.deepEqual(ARENAS[1].levelRange, [6, 15]);
  assert.deepEqual(ARENAS[2].levelRange, [16, 25]);
  assert.deepEqual(ARENAS[3].levelRange, [26, 35]);
  assert.deepEqual(ARENAS[4].levelRange, [36, 45]);
  assert.deepEqual(ARENAS[5].levelRange, [46, 60]);

  for (const arena of ARENAS) {
    const cfg = ARENA_LEVEL_RANGES[arena.id];
    assert.equal(cfg.minLevel, arena.levelRange[0]);
    assert.equal(cfg.maxLevel, arena.levelRange[1]);

    // Check deterministic samples spanning rarity and level within each map
    const samples = [0.005, 0.08, 0.25, 0.55, 0.99];
    for (const r of samples) {
      const drop = rollEquipmentDrop({
        arenaChapter: arena.chapter,
        levelRange: arena.levelRange,
        rng: () => r,
      });
      assert.notEqual((drop.slot as string), 'manual', `${arena.name} must not drop legacy manual items`);
      const lvl = drop.level ?? 0;
      assert.ok(
        lvl >= arena.levelRange[0] && lvl <= arena.levelRange[1],
        `Map ${arena.name} dropped Lv.${lvl} outside [${arena.levelRange[0]}, ${arena.levelRange[1]}]`
      );
    }
  }

  // Low-level map (Lv.1-5) can still drop high rarity (legendary) items inside Lv.1-5
  const ch1Leg = rollEquipmentDrop({
    arenaChapter: 1,
    levelRange: [1, 5],
    rng: () => 0.005,
  });
  assert.equal(ch1Leg.rarity, 'legendary');
  assert.ok((ch1Leg.level ?? 0) >= 1 && (ch1Leg.level ?? 0) <= 5);

  // Higher-level gear of the same rarity scales stronger than low-level gear
  const lowCommon = rollEquipmentDrop({ arenaChapter: 1, levelRange: [1, 5], rng: () => 0.9 });
  const highCommon = rollEquipmentDrop({ arenaChapter: 6, levelRange: [46, 60], rng: () => 0.9 });
  assert.ok(highCommon.sellSilver > lowCommon.sellSilver * 2);
});

test('forging materials have 4 rarities, craft guarantees, and enhancement escalates up to +5', () => {
  assert.equal(MATERIALS.length, 4);
  assert.equal(CRAFT_RECIPES.length, 4);
  assert.equal(MAX_ENHANCE_LEVEL, 5);

  // Crafting rarity floors
  assert.equal(rollCraftedRarity('legendary', () => 0.99), 'legendary');
  assert.ok(['epic', 'legendary'].includes(rollCraftedRarity('epic', () => 0.99)));
  assert.ok(['rare', 'epic', 'legendary'].includes(rollCraftedRarity('rare', () => 0.99)));

  // Material drops: drastically lowered rates; high roll returns null even for final boss
  assert.equal(rollMaterialDrop({ arenaChapter: 1, rng: () => 0.9 }), null);
  assert.equal(rollMaterialDrop({ arenaChapter: 1, rng: () => 0.3 }), null);
  assert.equal(rollMaterialDrop({ isFinalBoss: true, arenaChapter: 1, rng: () => 0.9 }), null);

  // When material does drop on final/mini boss, quality matches high tier
  const finalDrop = rollMaterialDrop({ isFinalBoss: true, arenaChapter: 1, rng: () => 0.2 });
  assert.ok(finalDrop);
  assert.ok(finalDrop.materialId === 'shenbing_sui' || finalDrop.materialId === 'xuantie');

  const bossDrop = rollMaterialDrop({ isBoss: true, arenaChapter: 6, rng: () => 0.1 });
  assert.ok(bossDrop);
  assert.equal(bossDrop.materialId, 'shenbing_sui');

  // Salvage material yields strictly one tier lower; white/common yields null (silver only)
  assert.equal(getSalvageMaterialId('common'), null);
  assert.equal(getSalvageMaterialId('rare'), 'iron_sand');
  assert.equal(getSalvageMaterialId('epic'), 'cold_steel');
  assert.equal(getSalvageMaterialId('legendary'), 'xuantie');

  // Enhancement recipe escalation: +1 uses iron_sand, +2 uses cold_steel, +3 uses cold_steel+xuantie, +4 uses xuantie, +5 uses xuantie+shenbing_sui
  const r1 = getEnhanceRecipe(0, 10)!;
  const r2 = getEnhanceRecipe(1, 10)!;
  const r3 = getEnhanceRecipe(2, 10)!;
  const r4 = getEnhanceRecipe(3, 10)!;
  const r5 = getEnhanceRecipe(4, 10)!;
  const r6 = getEnhanceRecipe(5, 10);

  assert.equal(r1.materials[0].materialId, 'iron_sand');
  assert.equal(r2.materials[0].materialId, 'cold_steel');
  assert.ok(r3.materials.some((m) => m.materialId === 'xuantie'));
  assert.ok(r4.materials.some((m) => m.materialId === 'xuantie'));
  assert.ok(r5.materials.some((m) => m.materialId === 'shenbing_sui'));
  assert.equal(r6, null, 'Cannot enhance past +5');

  assert.ok(r5.silverCost > r4.silverCost && r4.silverCost > r3.silverCost);

  // Applying enhancement scales stats deterministically and caps at +5 (and keeps critChanceFlat fractional)
  const baseSword = rollEquipmentDrop({ arenaChapter: 1, levelRange: [1, 5], slot: 'weapon', forcedRarity: 'rare', rng: () => 0.5 });
  const baseDmg = baseSword.bonuses.damagePct ?? 0;
  const plus5 = applyEnhancementToItem(baseSword, 5);
  assert.equal(plus5.enhanceLevel, 5);
  assert.ok((plus5.bonuses.damagePct ?? 0) > baseDmg * 1.5);
  assert.ok((plus5.bonuses.critChanceFlat ?? 0) < 0.2, `critChanceFlat should stay fractional, got ${plus5.bonuses.critChanceFlat}`);
  const capped = applyEnhancementToItem(plus5, 9);
  assert.equal(capped.enhanceLevel, 5);

  // Material afford & consume
  const stash = { iron_sand: 3, cold_steel: 0, xuantie: 0, shenbing_sui: 0 };
  assert.equal(canAffordMaterials(stash, r1.materials).ok, true);
  assert.equal(canAffordMaterials(stash, r2.materials).ok, false);
  const after = consumeMaterials(stash, r1.materials);
  assert.equal(after.iron_sand, 1);
});

test('silver drops follow strict gradient: Diff 1 Ch1 mobs 1-2 and bosses <= 10, rising per map and difficulty', () => {
  // Difficulty 1, Map 1 (苍岳问剑台): regular mobs drop 1-2 when dropping, 0 when miss
  for (const r of [0.0, 0.2, 0.49, 0.67]) {
    const amt = rollEnemySilverDrop({ isBoss: false, arenaChapter: 1, difficulty: 1, rng: () => r });
    assert.ok(amt === 1 || amt === 2, `Expected Ch1 Diff1 mob silver 1-2, got ${amt}`);
  }
  assert.equal(rollEnemySilverDrop({ isBoss: false, arenaChapter: 1, difficulty: 1, rng: () => 0.9 }), 0);

  // Difficulty 1, Map 1 bosses: mini-boss 6-8, final boss 8-10 (never > 10)
  for (const r of [0.0, 0.5, 0.99]) {
    const mini = rollEnemySilverDrop({ isBoss: true, isFinalBoss: false, arenaChapter: 1, difficulty: 1, rng: () => r });
    const fin = rollEnemySilverDrop({ isBoss: true, isFinalBoss: true, arenaChapter: 1, difficulty: 1, rng: () => r });
    assert.ok(mini >= 6 && mini <= 8, `Expected Ch1 Diff1 mini-boss 6-8, got ${mini}`);
    assert.ok(fin >= 8 && fin <= 10, `Expected Ch1 Diff1 final boss 8-10, got ${fin}`);
  }

  // Subsequent maps (Ch1 -> Ch6) increase monotonically for both mobs and bosses
  let prevMobMax = 0;
  let prevBossMax = 0;
  for (let ch = 1; ch <= 6; ch++) {
    const mobMin = rollEnemySilverDrop({ isBoss: false, arenaChapter: ch, difficulty: 1, rng: () => 0.0 });
    const mobMax = rollEnemySilverDrop({ isBoss: false, arenaChapter: ch, difficulty: 1, rng: () => 0.67 });
    const bossMax = rollEnemySilverDrop({ isBoss: true, isFinalBoss: true, arenaChapter: ch, difficulty: 1, rng: () => 0.99 });
    assert.ok(mobMax > prevMobMax, `Map ${ch} mob max (${mobMax}) should exceed previous (${prevMobMax})`);
    assert.ok(mobMin >= 1 && mobMax >= mobMin);
    assert.ok(bossMax > prevBossMax, `Map ${ch} final boss max (${bossMax}) should exceed previous (${prevBossMax})`);
    prevMobMax = mobMax;
    prevBossMax = bossMax;
  }

  // Higher difficulty tiers scale silver rewards upward
  const d1 = rollEnemySilverDrop({ isBoss: true, isFinalBoss: true, arenaChapter: 1, difficulty: 1, rng: () => 0.5 });
  const d2 = rollEnemySilverDrop({ isBoss: true, isFinalBoss: true, arenaChapter: 1, difficulty: 2, rng: () => 0.5 });
  const d3 = rollEnemySilverDrop({ isBoss: true, isFinalBoss: true, arenaChapter: 1, difficulty: 3, rng: () => 0.5 });
  assert.ok(d2 > d1 && d3 > d2);
});

test('crafting recipes scale material count and silver cost monotonically by target level', () => {
  const c5 = getCraftRecipe('common', 5);
  const c10 = getCraftRecipe('common', 10);
  assert.equal(c5.materials[0].count, 2, 'Lv.5 craft should require 2 iron');
  assert.ok(c10.materials[0].count >= 3, 'Lv.10 craft should require at least 3 iron');
  assert.ok(c10.silverCost > c5.silverCost, 'Lv.10 craft should cost more silver than Lv.5');

  const tiers = ['common', 'rare', 'epic', 'legendary'] as const;
  for (const tier of tiers) {
    let prevMat = 0;
    let prevSilver = 0;
    for (const lvl of CRAFT_LEVEL_TIERS) {
      const r = getCraftRecipe(tier, lvl);
      assert.equal(r.targetLevel, lvl);
      assert.ok(
        r.materials[0].count > prevMat,
        `${tier} Lv.${lvl} material count (${r.materials[0].count}) should exceed previous (${prevMat})`
      );
      assert.ok(
        r.silverCost > prevSilver,
        `${tier} Lv.${lvl} silver (${r.silverCost}) should exceed previous (${prevSilver})`
      );
      prevMat = r.materials[0].count;
      prevSilver = r.silverCost;
    }
  }

  for (const lvl of CRAFT_LEVEL_TIERS) {
    const common = getCraftRecipe('common', lvl);
    const rare = getCraftRecipe('rare', lvl);
    const epic = getCraftRecipe('epic', lvl);
    const leg = getCraftRecipe('legendary', lvl);
    assert.ok(
      leg.silverCost > epic.silverCost &&
        epic.silverCost > rare.silverCost &&
        rare.silverCost > common.silverCost,
      `Rarity silver ordering failed at Lv.${lvl}`
    );
  }
});
