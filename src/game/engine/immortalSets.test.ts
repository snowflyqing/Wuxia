import test from 'node:test';
import assert from 'node:assert/strict';
import { ARENAS } from '../data/arenas';
import { RARITY_AFFIX_COUNT, RARITY_META, rebalanceEquipmentItem, rollEquipmentDrop } from '../data/equipment';
import {
  IMMORTAL_BOSS_DROP_CHANCE,
  IMMORTAL_SETS,
  computeActiveImmortalSetBonus,
  createImmortalSetItem,
  getImmortalSetByArena,
  rollImmortalSetDrop,
} from '../data/immortalSets';
import { getSalvageMaterialId } from '../data/materials';
import { computeCombatPower } from './combatPower';
import { createDefaultSave } from './gameLoop';
import { compileEffectiveStats } from './modEngine';
import { parseAndValidateSaveImport, serializeSaveExport } from './saveCodec';

test('every arena has a unique red immortal 3-piece set with 5 affixes per piece', () => {
  assert.equal(IMMORTAL_SETS.length, ARENAS.length);
  assert.equal(RARITY_META.immortal.label, '仙品');
  assert.equal(RARITY_META.immortal.color, '#ff5247');
  assert.equal(getSalvageMaterialId('immortal'), 'shenbing_sui');

  const arenaIds = new Set(IMMORTAL_SETS.map((s) => s.arenaId));
  assert.equal(arenaIds.size, ARENAS.length);
  for (const arena of ARENAS) {
    const set = getImmortalSetByArena(arena.id);
    assert.equal(set.arenaId, arena.id);
    assert.equal(set.pieces.length, 3);
    assert.deepEqual(
      set.pieces.map((p) => p.slot).sort(),
      ['armor', 'jade', 'weapon']
    );
    for (const piece of set.pieces) {
      assert.equal(
        Object.keys(piece.bonuses).length,
        RARITY_AFFIX_COUNT.immortal,
        `${piece.name} must have 5 affixes`
      );
    }
  }
});

test('immortal drops are strictly gated to story-mode Difficulty 3 bosses at very low chance', () => {
  assert.ok(IMMORTAL_BOSS_DROP_CHANCE > 0 && IMMORTAL_BOSS_DROP_CHANCE <= 0.05);

  // Regular mob -> never drops immortal even with rng = 0
  assert.equal(
    rollImmortalSetDrop({ arenaId: 'huashan_peak', isBoss: false, difficulty: 3, isStoryMode: true, rng: () => 0 }),
    null
  );
  // Difficulty 1 or 2 boss -> never drops immortal
  assert.equal(
    rollImmortalSetDrop({ arenaId: 'huashan_peak', isBoss: true, difficulty: 1, isStoryMode: true, rng: () => 0 }),
    null
  );
  assert.equal(
    rollImmortalSetDrop({ arenaId: 'huashan_peak', isBoss: true, difficulty: 2, isStoryMode: true, rng: () => 0 }),
    null
  );
  // Endless mode boss -> never drops immortal
  assert.equal(
    rollImmortalSetDrop({ arenaId: 'huashan_peak', isBoss: true, difficulty: 3, isStoryMode: false, rng: () => 0 }),
    null
  );
  // Normal roll above threshold -> null
  assert.equal(
    rollImmortalSetDrop({
      arenaId: 'huashan_peak',
      isBoss: true,
      difficulty: 3,
      isStoryMode: true,
      rng: () => IMMORTAL_BOSS_DROP_CHANCE + 0.001,
    }),
    null
  );
  // Difficulty 3 story boss rolling below threshold -> drops map-exclusive immortal piece
  const drop = rollImmortalSetDrop({
    arenaId: 'bright_summit',
    levelRange: [26, 35],
    isBoss: true,
    difficulty: 3,
    isStoryMode: true,
    rng: () => 0.01,
  });
  assert.ok(drop);
  assert.equal(drop.rarity, 'immortal');
  assert.equal(drop.setId, 'set_bright_immortal');
  assert.equal(drop.setName, '赤霄焚仙');

  // Regular rollEquipmentDrop never rolls immortal
  for (let i = 0; i < 50; i++) {
    const r = rollEquipmentDrop({ isBoss: true, arenaChapter: 6, rng: () => i / 50 });
    assert.notEqual(r.rarity, 'immortal');
  }
});

test('3-piece immortal set bonus activates only when all 3 matching pieces are equipped', () => {
  const huashan = getImmortalSetByArena('huashan_peak');
  const peach = getImmortalSetByArena('peach_blossom');

  const w = createImmortalSetItem(huashan, huashan.pieces[0], 5);
  const a = createImmortalSetItem(huashan, huashan.pieces[1], 5);
  const j = createImmortalSetItem(huashan, huashan.pieces[2], 5);
  const wrongJade = createImmortalSetItem(peach, peach.pieces[2], 10);

  // 2 matching + 1 mismatched -> NOT complete
  const twoOnly = computeActiveImmortalSetBonus({ weapon: w, armor: a, jade: wrongJade });
  assert.ok(twoOnly);
  assert.equal(twoOnly.count, 2);
  assert.equal(twoOnly.isComplete, false);
  assert.equal(twoOnly.activeDefensePct, 0);

  // 3 matching -> ACTIVE!
  const full = computeActiveImmortalSetBonus({ weapon: w, armor: a, jade: j });
  assert.ok(full);
  assert.equal(full.count, 3);
  assert.equal(full.isComplete, true);
  assert.ok(full.activeDefensePct > 0);
  assert.equal(full.activeBonuses.damagePct, 0.18);

  // Verify compileEffectiveStats and computeCombatPower reflect the 3-piece bonus
  const saveTwo = createDefaultSave();
  saveTwo.equipped = { weapon: w, armor: a, jade: wrongJade };
  const saveFull = createDefaultSave();
  saveFull.equipped = { weapon: w, armor: a, jade: j };

  const statsTwo = compileEffectiveStats(saveTwo, []);
  const statsFull = compileEffectiveStats(saveFull, []);
  assert.ok(statsFull.defensePct > statsTwo.defensePct);
  assert.ok(computeCombatPower(saveFull).total > computeCombatPower(saveTwo).total);
});

test('save export/import and rebalance preserve immortal rarity and set membership', () => {
  const save = createDefaultSave();
  const set = getImmortalSetByArena('shaolin_pavilion');
  const sword = createImmortalSetItem(set, set.pieces[0], 60);
  save.equipped.weapon = sword;

  const json = serializeSaveExport(save);
  const imported = parseAndValidateSaveImport(json, createDefaultSave());
  assert.equal(imported.ok, true);
  if (!imported.ok) return;
  assert.equal(imported.save.equipped.weapon?.rarity, 'immortal');
  assert.equal(imported.save.equipped.weapon?.setId, 'set_shaolin_immortal');
  assert.equal(rebalanceEquipmentItem(sword).setName, '梵音金仙');
});
