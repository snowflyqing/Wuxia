import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SECT_EXTRA_SKILLS,
  computeCombatNeiliGain,
  getSectExtraSkills,
} from '../data/sectSkills';
import { SECTS } from '../data/sects';
import { SectId } from '../types';

test('all 4 sects define distinct affordable secondary and heavy active skills', () => {
  const sectIds: SectId[] = ['huashan', 'wudang', 'gaibang', 'emei'];
  const allIds = new Set<string>();
  const allNames = new Set<string>();

  for (const id of sectIds) {
    const pair = getSectExtraSkills(id);
    assert.ok(pair, `Missing extra skills for ${id}`);
    assert.equal(pair.secondary.slot, 'secondary');
    assert.equal(pair.heavy.slot, 'heavy');
    assert.equal(pair.secondary.sectId, id);
    assert.equal(pair.heavy.sectId, id);

    // Secondary skill must be cheap and snappy so players weave it between combos
    assert.ok(pair.secondary.neiliCost >= 15 && pair.secondary.neiliCost <= 24);
    assert.ok(pair.secondary.cooldown >= 1.8 && pair.secondary.cooldown <= 2.8);

    // Heavy skill must be cheaper than the signature [K] skill to avoid neili starvation
    assert.ok(pair.heavy.neiliCost < SECTS[id].neiliCost);
    assert.ok(pair.heavy.cooldown >= 5.0 && pair.heavy.cooldown <= 6.8);

    // Unique IDs and names
    assert.ok(!allIds.has(pair.secondary.id));
    assert.ok(!allIds.has(pair.heavy.id));
    assert.ok(!allNames.has(pair.secondary.name));
    assert.ok(!allNames.has(pair.heavy.name));
    allIds.add(pair.secondary.id);
    allIds.add(pair.heavy.id);
    allNames.add(pair.secondary.name);
    allNames.add(pair.heavy.name);
  }
  assert.equal(Object.keys(SECT_EXTRA_SKILLS).length, 4);
});

test('computeCombatNeiliGain rewards basic attacks modestly without overshadowing skill costs', () => {
  assert.equal(computeCombatNeiliGain({ isCrit: false }), 2.0);
  assert.equal(computeCombatNeiliGain({ isCrit: true }), 3.2);
  assert.equal(computeCombatNeiliGain({ isCrit: false, isRanged: true }), 1.5);
  assert.equal(computeCombatNeiliGain({ isCrit: true, isRanged: true }), 2.4);
  assert.equal(
    computeCombatNeiliGain({ isCrit: true, bonusCritNeili: 5 }),
    8.2
  );
  // 10 non-crit melee hits reach 20 neili (enough for any secondary skill)
  assert.ok(computeCombatNeiliGain({ isCrit: false }) * 10 >= 20);
});
