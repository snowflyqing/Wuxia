import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyImpulse,
  canParryDirection,
  clampCameraToBounds,
  computeCameraLead,
  computeHarmonicCameraShake,
  integratePhysics,
  isTargetInBladeArc,
  resolveActorPairCollision,
  resolveArenaBounds,
  resolveMovementInput,
  resolveObstacleCollision,
  stepLocomotionVelocity,
  stepVerticalArc,
  stepVisualFacingScale,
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

test('stepLocomotionVelocity accelerates smoothly, boosts counter-turns, and settles to zero', () => {
  const accel = stepLocomotionVelocity(
    { vx: 0, vy: 0 },
    { targetVx: 300, targetVy: 0, moveSpeed: 300, dt: 0.05 }
  );
  assert.ok(accel.vx > 120 && accel.vx < 300);
  assert.equal(accel.reversing, false);
  assert.equal(accel.braking, false);

  const reverse = stepLocomotionVelocity(
    { vx: 260, vy: 0 },
    { targetVx: -300, targetVy: 0, moveSpeed: 300, dt: 0.05 }
  );
  assert.equal(reverse.reversing, true);
  assert.ok(reverse.vx < accel.vx * 0.5 || reverse.vx < -100);

  const braking = stepLocomotionVelocity(
    { vx: 240, vy: 0 },
    { targetVx: 0, targetVy: 0, moveSpeed: 300, dt: 0.05 }
  );
  assert.equal(braking.braking, true);
  assert.ok(braking.vx > 0 && braking.vx < 240);

  const settled = stepLocomotionVelocity(
    { vx: 4, vy: 2 },
    { targetVx: 0, targetVy: 0, moveSpeed: 300, dt: 0.05 }
  );
  assert.equal(settled.vx, 0);
  assert.equal(settled.vy, 0);
});

test('stepVerticalArc integrates rise, fall, and returns landed frame with impact speed', () => {
  const rising = stepVerticalArc({ z: 1, vz: 345 }, 0.05, 2150);
  assert.equal(rising.landed, false);
  assert.ok(rising.z > 1);
  assert.ok(rising.vz < 345);

  let state = { z: 1, vz: 345 };
  let landedFrames = 0;
  let impact = 0;
  for (let i = 0; i < 60; i++) {
    const next = stepVerticalArc(state, 1 / 60, 2150);
    if (next.landed) {
      landedFrames++;
      impact = next.impactSpeed;
    }
    state = { z: next.z, vz: next.vz };
  }
  assert.equal(landedFrames, 1);
  assert.equal(state.z, 0);
  assert.equal(state.vz, 0);
  assert.ok(impact > 250);
});

test('clampCameraToBounds clamps edges and centers small arenas', () => {
  const clampedLow = clampCameraToBounds(0, 0, 1800, 1200, 1280, 720, 1, 20);
  assert.equal(clampedLow.x, 620);
  assert.equal(clampedLow.y, 340);

  const clampedHigh = clampCameraToBounds(2000, 2000, 1800, 1200, 1280, 720, 1, 20);
  assert.equal(clampedHigh.x, 1180);
  assert.equal(clampedHigh.y, 860);

  const centered = clampCameraToBounds(100, 100, 900, 600, 1280, 720, 1, 20);
  assert.equal(centered.x, 450);
  assert.equal(centered.y, 300);
});

test('computeCameraLead returns zero when stationary and clamps high dash speeds', () => {
  assert.deepEqual(computeCameraLead(0, 0), { x: 0, y: 0 });
  assert.deepEqual(computeCameraLead(1200, -1200), { x: 72, y: -54 });
  assert.deepEqual(computeCameraLead(-1200, 1200), { x: -72, y: 54 });
});

test('computeHarmonicCameraShake is deterministic and gently bounded on desktop hits', () => {
  assert.deepEqual(computeHarmonicCameraShake(0, 1.2), { x: 0, y: 0 });
  const hitA = computeHarmonicCameraShake(1, 2.5);
  const hitB = computeHarmonicCameraShake(1, 2.5);
  assert.deepEqual(hitA, hitB);
  assert.ok(Math.abs(hitA.x) <= 5.21);
  assert.ok(Math.abs(hitA.y) <= 4.1);
});

test('resolveMovementInput preserves analog touch joystick magnitude and normalizes keyboard diagonals', () => {
  const diag = resolveMovementInput(1, 1, 0, 0);
  assert.ok(Math.abs(Math.hypot(diag.x, diag.y) - 1) < 1e-6);

  const gentle = resolveMovementInput(0, 0, 0.35, 0);
  assert.ok(Math.abs(gentle.x - 0.35) < 1e-6);
  assert.equal(gentle.y, 0);

  const over = resolveMovementInput(0, 0, 1.2, 0.9);
  assert.ok(Math.abs(Math.hypot(over.x, over.y) - 1) < 1e-6);

  assert.deepEqual(resolveMovementInput(0, 0, 0, 0), { x: 0, y: 0 });
});

test('stepVisualFacingScale smoothly pivots left/right instead of snapping instantaneously', () => {
  const mid = stepVisualFacingScale(1, false, 0.03, 24);
  assert.ok(mid < 1 && mid > -1, 'expected intermediate pivot scale mid-turn');
  let cur = 1;
  for (let i = 0; i < 20; i++) {
    cur = stepVisualFacingScale(cur, false, 0.016, 24);
  }
  assert.equal(cur, -1);
});
