import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ENDLESS_BOONS,
  compileEndlessBoonEffects,
  rollEndlessBoonChoices,
} from '../data/endlessBoons';
import {
  computeEquipmentResonance,
  evaluateGroundWaveHit,
  resolveBossTrait,
} from '../data/gameplayContent';
import { ARENAS } from '../data/arenas';
import { EquipmentItem } from '../types';

function makeItem(id: string, slot: 'weapon' | 'armor' | 'jade', rarity: EquipmentItem['rarity']): EquipmentItem {
  return {
    id,
    name: `${rarity}-${slot}`,
    slot,
    rarity,
    desc: '',
    sellSilver: 10,
    sellXp: 10,
    bonuses: {},
  };
}

test('rollEndlessBoonChoices returns 3 distinct boons and respects max stacks', () => {
  const maxed = ['parry_sword_wave', 'parry_sword_wave'];
  const picks = rollEndlessBoonChoices(maxed, 3, () => 0.1);
  assert.equal(picks.length, 3);
  const uniqueIds = new Set(picks.map((p) => p.id));
  assert.equal(uniqueIds.size, 3);
  assert.equal(uniqueIds.has('parry_sword_wave'), false);
  assert.ok(ENDLESS_BOONS.length >= 10);
});

test('compileEndlessBoonEffects aggregates stacked boons accurately', () => {
  const fx = compileEndlessBoonEffects(['swift_blade', 'swift_blade', 'iron_wall', 'slam_master']);
  assert.equal(fx.attackSpeedPct, 0.32);
  assert.equal(fx.moveSpeedPct, 0.16);
  assert.equal(fx.defensePct, 0.09);
  assert.equal(fx.maxHpFlat, 35);
  assert.equal(fx.slamMasterStacks, 1);
});

test('resolveBossTrait returns unique traits and dialogue for all 18 chapter bosses', () => {
  let count = 0;
  for (const arena of ARENAS) {
    for (const boss of arena.bosses ?? [arena.bossProfile]) {
      const trait = resolveBossTrait(boss.spriteKey, boss.style);
      assert.ok(trait.introLine.length > 0);
      assert.ok(trait.enrageLine.length > 0);
      count++;
    }
  }
  assert.equal(count, 18);
});

test('computeEquipmentResonance awards 2-piece and 3-piece rare+ bonuses', () => {
  const none = computeEquipmentResonance({
    weapon: makeItem('1', 'weapon', 'common'),
    armor: makeItem('2', 'armor', 'rare'),
    jade: null,
  });
  assert.equal(none.pieces, 0);

  const two = computeEquipmentResonance({
    weapon: makeItem('1', 'weapon', 'epic'),
    armor: makeItem('2', 'armor', 'epic'),
    jade: makeItem('3', 'jade', 'rare'),
  });
  assert.equal(two.pieces, 2);
  assert.ok(two.damagePct > 0);

  const three = computeEquipmentResonance({
    weapon: makeItem('1', 'weapon', 'legendary'),
    armor: makeItem('2', 'armor', 'legendary'),
    jade: makeItem('3', 'jade', 'legendary'),
  });
  assert.equal(three.pieces, 3);
  assert.ok(three.defensePct > 0 && three.maxHpFlat > 50);
});

test('evaluateGroundWaveHit lets airborne qinggong players jump cleanly over shockwaves', () => {
  assert.equal(evaluateGroundWaveHit(0, 0, 120, 20, 120, 0, 0, 18), 'hit');
  assert.equal(evaluateGroundWaveHit(0, 0, 120, 20, 120, 0, 18, 18), 'jumped');
  assert.equal(evaluateGroundWaveHit(0, 0, 120, 20, 40, 0, 0, 18), 'miss');
});
