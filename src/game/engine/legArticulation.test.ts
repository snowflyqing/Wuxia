import test from 'node:test';
import assert from 'node:assert/strict';
import { detectLegSplitFromAlpha } from './legArticulation';

test('detectLegSplitFromAlpha finds center gap between two distinct boots', () => {
  const width = 40;
  const height = 60;
  // Two solid painted legs in x=[10..16] and x=[23..29], clear gap around x=17..22
  const alphaAt = (x: number, y: number) => {
    if (y >= 44 && ((x >= 10 && x <= 16) || (x >= 23 && x <= 29))) return 255;
    return 0;
  };

  const split = detectLegSplitFromAlpha(width, height, alphaAt);
  assert.ok(split !== null, 'should detect distinct leg separation');
  assert.ok(split.splitX >= 17 && split.splitX <= 22, `splitX (${split.splitX}) should fall in gap`);
  assert.ok(split.leftPivotXFrac > 0.2 && split.leftPivotXFrac < 0.45);
  assert.ok(split.rightPivotXFrac > 0.55 && split.rightPivotXFrac < 0.8);
});

test('detectLegSplitFromAlpha returns null for continuous floor-length robe/skirt', () => {
  const width = 40;
  const height = 60;
  const alphaAt = (x: number, y: number) => {
    if (y >= 36 && x >= 9 && x <= 31) return 255;
    return 0;
  };

  const split = detectLegSplitFromAlpha(width, height, alphaAt);
  assert.equal(split, null, 'continuous robe should not be sliced vertically down the middle');
});

test('detectLegSplitFromAlpha rejects single narrow leg or empty bottom', () => {
  const width = 40;
  const height = 60;
  const oneLeg = (x: number, y: number) => (y >= 44 && x >= 8 && x <= 14 ? 255 : 0);
  assert.equal(detectLegSplitFromAlpha(width, height, oneLeg), null);
});
