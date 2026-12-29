import test from 'node:test';
import assert from 'node:assert/strict';
import { computeQiyuCompassPosition } from './qiyuCompass';

test('returns null when qiyu stele is clearly on screen', () => {
  const pos = computeQiyuCompassPosition({
    targetX: 500,
    targetY: 500,
    cameraX: 500,
    cameraY: 500,
    zoom: 1,
    width: 1440,
    height: 900,
  });
  assert.equal(pos, null);
});

test('pushes compass below top-left status and quest tracker on portrait mobile', () => {
  const pos = computeQiyuCompassPosition({
    targetX: 0,
    targetY: 0,
    cameraX: 1200,
    cameraY: 1200,
    zoom: 1,
    width: 390,
    height: 844,
  });
  assert.ok(pos);
  assert.ok(pos.y - pos.radius >= 212, `expected top edge >= 212, got ${pos.y - pos.radius}`);
});

test('pushes compass below top-right wave and boss cluster on desktop', () => {
  const pos = computeQiyuCompassPosition({
    targetX: 2000,
    targetY: 0,
    cameraX: 400,
    cameraY: 1200,
    zoom: 1,
    width: 1440,
    height: 900,
  });
  assert.ok(pos);
  assert.ok(pos.y - pos.radius >= 228, `expected top edge >= 228, got ${pos.y - pos.radius}`);
});

test('pushes compass below top-left quest tracker on landscape phone', () => {
  const pos = computeQiyuCompassPosition({
    targetX: 0,
    targetY: 0,
    cameraX: 1400,
    cameraY: 1400,
    zoom: 1,
    width: 844,
    height: 390,
  });
  assert.ok(pos);
  assert.equal(pos.compactLandscape, true);
  assert.ok(pos.y - pos.radius >= 144, `expected top edge >= 144, got ${pos.y - pos.radius}`);
  assert.ok(pos.y <= 390 - 118, `expected y <= maxY, got ${pos.y}`);
});

test('pushes compass below top-right wave bar on landscape phone', () => {
  const pos = computeQiyuCompassPosition({
    targetX: 2400,
    targetY: 0,
    cameraX: 400,
    cameraY: 1200,
    zoom: 1,
    width: 844,
    height: 390,
  });
  assert.ok(pos);
  assert.ok(pos.y - pos.radius >= 156, `expected top edge >= 156, got ${pos.y - pos.radius}`);
});
