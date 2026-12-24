import test from 'node:test';
import assert from 'node:assert/strict';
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
import { BUILT_IN_MODS } from '../data/mods';
import { compileEffectiveStats } from './modEngine';
import { createDefaultSave } from './gameLoop';

test('every equipment template has exact affix count by rarity (1/2/3/4)', () => {
  assert.deepEqual(RARITY_AFFIX_COUNT, {
    common: 1,
    rare: 2,
    epic: 3,
    legendary: 4,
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
    name: '玄铁重剑',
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
  assert.ok(ENEMY_EQUIPMENT_DROP_CHANCE <= 0.25);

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

test('aggregateEquipmentBonuses sums bonuses across all four slots', () => {
  const equipped = createEmptyEquipped();
  equipped.weapon = {
    id: 'w1',
    name: '玄铁重剑',
    slot: 'weapon',
    rarity: 'legendary',
    desc: '',
    sellSilver: 100,
    sellXp: 50,
    bonuses: { damagePct: 0.3, knockbackPct: 0.4 },
  };
  equipped.armor = {
    id: 'a1',
    name: '金丝软猬甲',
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
    name: '倚天剑',
    slot: 'weapon',
    rarity: 'legendary',
    desc: '',
    sellSilver: 135,
    sellXp: 88,
    bonuses: { damagePct: 0.34, critChanceFlat: 0.14 },
  };
  save.equipped.armor = {
    id: 'a2',
    name: '天蚕宝衣',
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
