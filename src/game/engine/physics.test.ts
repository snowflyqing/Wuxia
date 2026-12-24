import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyImpulse,
  canParryDirection,
  integratePhysics,
  isTargetInBladeArc,
  resolveActorPairCollision,
  resolveArenaBounds,
  resolveObstacleCollision,
} from './physics';

test('applyImpulse scales knockback by inverse mass', () => {
  const light = { id: 'a', x: 0, y: 0, vx: 0, vy: 0, radius: 20, mass: 1, facing: 0 };
  const heavy = { id: 'b', x: 0, y: 0, vx: 0, vy: 0, radius: 20, mass: 2, facing: 0 };
  applyImpulse(light, 0, 400);
  applyImpulse(heavy, 0, 400);
  assert.equal(light.vx, 400);
  assert.equal(heavy.vx, 200);
});

test('integratePhysics moves body and damps velocity exponentially', () => {
  const body = { id: 'a', x: 100, y: 100, vx: 500, vy: 0, radius: 20, mass: 1, facing: 0 };
  integratePhysics(body, 0.05, 10);
  assert.ok(body.x > 120);
  assert.ok(body.vx < 500 && body.vx > 200);
});

test('resolveActorPairCollision separates overlapping actors and bounces momentum', () => {
  const a = { id: 'a', x: 100, y: 100, vx: 200, vy: 0, radius: 20, mass: 1, facing: 0 };
  const b = { id: 'b', x: 120, y: 100, vx: -100, vy: 0, radius: 20, mass: 1, facing: Math.PI };
  const hit = resolveActorPairCollision(a, b, 0.4);
  assert.equal(hit, true);
  assert.ok(b.x - a.x >= 39.9);
  assert.ok(a.vx < 200);
  assert.ok(b.vx > -100);
});

test('resolveObstacleCollision returns slam speed and ejects actor from stone pillar', () => {
  const actor = { id: 'a', x: 130, y: 100, vx: -420, vy: 0, radius: 20, mass: 1, facing: 0 };
  const pillar = { id: 'p1', x: 100, y: 100, radius: 34, kind: 'pillar' as const };
  const impact = resolveObstacleCollision(actor, pillar, 0.4);
  assert.ok(impact >= 400);
  assert.ok(actor.x - pillar.x >= 53.9);
  assert.ok(actor.vx > 0);
});

test('resolveArenaBounds keeps actor within courtyard wall', () => {
  const actor = { id: 'a', x: 10, y: 500, vx: -500, vy: 0, radius: 20, mass: 1, facing: 0 };
  const impact = resolveArenaBounds(actor, 1000, 800, 44);
  assert.ok(actor.x >= 64);
  assert.equal(impact, 500);
  assert.ok(actor.vx > 0);
});

test('isTargetInBladeArc detects forward sweep hits and ignores rear actors', () => {
  assert.equal(isTargetInBladeArc(0, 0, 0, 100, 0.9, 80, 10, 20), true);
  assert.equal(isTargetInBladeArc(0, 0, 0, 100, 0.9, -80, 0, 20), false);
  assert.equal(isTargetInBladeArc(0, 0, 0, 100, 0.9, 150, 0, 20), false);
});

test('canParryDirection allows front/flank parry and rejects direct backstab', () => {
  assert.equal(canParryDirection(0, 0, 0, 90, 20), true);
  assert.equal(canParryDirection(0, 0, 0, -90, 0), false);
});
