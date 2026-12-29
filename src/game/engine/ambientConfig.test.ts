import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AMBIENT_MOODS,
  buildAmbientPhrase,
  getAmbientMood,
  getAmbientNextGapMs,
} from './ambientConfig';

test('all six arenas define valid pentatonic ambient moods', () => {
  const expectedIds = [
    'huashan_peak',
    'peach_blossom',
    'juxian_hall',
    'bright_summit',
    'black_wood_cliff',
    'shaolin_pavilion',
  ];
  assert.deepEqual(Object.keys(AMBIENT_MOODS).sort(), [...expectedIds].sort());

  for (const id of expectedIds) {
    const mood = getAmbientMood(id);
    assert.equal(mood.arenaId, id);
    assert.ok(mood.droneHz >= 70 && mood.droneHz <= 200);
    assert.ok(mood.fifthHz > mood.droneHz);
    assert.ok(mood.scaleHz.length >= 5);
    assert.ok(mood.phraseGapMs[0] < mood.phraseGapMs[1]);
    assert.ok(mood.windGain > 0 && mood.windGain < 0.2);
    assert.ok(mood.droneGain > 0 && mood.droneGain < 0.1);
  }
  assert.equal(AMBIENT_MOODS.shaolin_pavilion.hasBell, true);
});

test('getAmbientMood falls back cleanly to huashan_peak for unknown ids', () => {
  assert.equal(getAmbientMood('unknown_stage').arenaId, 'huashan_peak');
  assert.equal(getAmbientMood(null).arenaId, 'huashan_peak');
});

test('buildAmbientPhrase produces ordered in-scale notes and boss mode tightens cadence', () => {
  const mood = getAmbientMood('peach_blossom');
  let seed = 0.25;
  const deterministicRand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };

  const calm = buildAmbientPhrase(mood, false, deterministicRand);
  assert.ok(calm.length >= 2 && calm.length <= 3);
  for (let i = 0; i < calm.length; i++) {
    assert.ok(mood.scaleHz.includes(calm[i].freqHz));
    assert.ok(calm[i].durationSec > 1);
    if (i > 0) assert.ok(calm[i].offsetSec > calm[i - 1].offsetSec);
  }

  const boss = buildAmbientPhrase(mood, true, deterministicRand);
  assert.equal(boss.length, 3);

  const calmGap = getAmbientNextGapMs(mood, false, 0.5);
  const bossGap = getAmbientNextGapMs(mood, true, 0.5);
  assert.ok(bossGap < calmGap);
});
