import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultSave } from './gameLoop';
import {
  MAX_SAVE_FILE_BYTES,
  parseAndValidateSaveImport,
  serializeSaveExport,
} from './saveCodec';

test('save export and import round-trip preserves valid progression', () => {
  const original = createDefaultSave();
  original.playerName = '青衫剑客';
  original.sectId = 'wudang';
  original.silver = 420;
  original.xp = 3200;
  original.totalXp = 3200;
  original.unlockedDifficulty = 2;
  original.difficulty = 2;
  original.bestEndlessWave = 9;
  original.materials.xuantie = 7;

  const json = serializeSaveExport(original);
  const res = parseAndValidateSaveImport(json, createDefaultSave());
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.save.playerName, '青衫剑客');
  assert.equal(res.save.sectId, 'wudang');
  assert.equal(res.save.silver, 420);
  assert.equal(res.save.xp, 3200);
  assert.equal(res.save.difficulty, 2);
  assert.equal(res.save.bestEndlessWave, 9);
  assert.equal(res.save.materials.xuantie, 7);
});

test('save import rejects malformed, unrelated, and oversized files', () => {
  const def = createDefaultSave();
  assert.equal(parseAndValidateSaveImport('', def).ok, false);
  assert.equal(parseAndValidateSaveImport('{bad json', def).ok, false);
  assert.equal(parseAndValidateSaveImport('[]', def).ok, false);
  assert.equal(parseAndValidateSaveImport('{"hello":"world"}', def).ok, false);

  const huge = JSON.stringify({ saveProgress: { silver: 10 }, pad: 'x'.repeat(MAX_SAVE_FILE_BYTES + 10) });
  assert.equal(parseAndValidateSaveImport(huge, def).ok, false);
});

test('save import clamps invalid numbers, strips dangerous keys, and validates enums', () => {
  const raw = `{
    "__proto__": {"polluted": true},
    "sectId": "invalid_sect",
    "silver": -99,
    "xp": 500,
    "totalXp": 100,
    "difficulty": 3,
    "unlockedDifficulty": 1,
    "arenaIndex": 999,
    "equippedManualId": "non_existent",
    "materials": {"iron_sand": -5, "xuantie": 12.8}
  }`;
  const res = parseAndValidateSaveImport(raw, createDefaultSave());
  assert.equal(res.ok, true);
  if (!res.ok) return;
  assert.equal(res.save.sectId, 'huashan');
  assert.equal(res.save.silver, 0);
  assert.equal(res.save.xp, 500);
  assert.equal(res.save.totalXp, 500, 'totalXp must never be below xp');
  assert.equal(res.save.difficulty, 1, 'difficulty clamped to unlockedDifficulty');
  assert.equal(res.save.arenaIndex, 5);
  assert.equal(res.save.equippedManualId, null);
  assert.equal(res.save.materials.iron_sand, 0);
  assert.equal(res.save.materials.xuantie, 12);
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
});
