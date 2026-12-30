import test from 'node:test';
import assert from 'node:assert/strict';
import { computeActorRigPose } from './actorRig';

function baseRig(overrides: Partial<Parameters<typeof computeActorRigPose>[0]> = {}) {
  return {
    phase: 'idle' as const,
    phaseProgress: 0,
    comboStep: 1,
    facingRight: true,
    speedRatio: 0,
    vxRatio: 0,
    vyRatio: 0,
    walkPhase: 0,
    moveBlend: 0,
    isDashing: false,
    isAirborne: false,
    isDiving: false,
    worldTime: 0,
    seedOffset: 0,
    hitFlashActive: false,
    isPlayer: true,
    isBoss: false,
    ...overrides,
  };
}

test('walking and running separate boots cleanly and scale motion intensity with speed', () => {
  const idle = computeActorRigPose(baseRig());
  const walk = computeActorRigPose(
    baseRig({ speedRatio: 0.45, vxRatio: 0.45, moveBlend: 1, walkPhase: Math.PI * 0.5 })
  );
  const run = computeActorRigPose(
    baseRig({ speedRatio: 1.0, vxRatio: 1.0, moveBlend: 1, walkPhase: Math.PI * 0.5 })
  );

  const walkSpread = Math.abs(walk.frontFootX - walk.backFootX);
  const runSpread = Math.abs(run.frontFootX - run.backFootX);
  const idleSpread = Math.abs(idle.frontFootX - idle.backFootX);

  assert.ok(idle.frontFootX === 0, 'idle front leg should stay pixel-aligned with artwork');
  assert.ok(idle.backFootX === 0, 'idle back leg should stay pixel-aligned with artwork');
  assert.ok(walkSpread > idleSpread + 4, 'walking should visibly alternate painted legs');
  assert.ok(runSpread > walkSpread + 2, 'running should widen stride beyond walking');
  assert.ok(runSpread <= 12, 'leg stride should stay tightly connected to the knee/hem pivot');
  assert.ok(run.torsoTilt > walk.torsoTilt, 'running should lean torso forward more than walking');
  assert.equal(idle.showWeaponOverlay, false, 'idle should not draw duplicate sword overlay');
  assert.equal(walk.showWeaponOverlay, false, 'walk should not draw duplicate sword overlay');
  assert.equal(run.showWeaponOverlay, false, 'run should not draw duplicate sword overlay');
});

test('slash combo sweeps the live weapon through a dramatic arc from windup to active', () => {
  const wind = computeActorRigPose(baseRig({ phase: 'windup', phaseProgress: 1, comboStep: 1 }));
  const active = computeActorRigPose(baseRig({ phase: 'active', phaseProgress: 0.85, comboStep: 1 }));
  const risingWind = computeActorRigPose(baseRig({ phase: 'windup', phaseProgress: 1, comboStep: 2 }));
  const risingActive = computeActorRigPose(baseRig({ phase: 'active', phaseProgress: 0.85, comboStep: 2 }));

  assert.equal(wind.showWeaponOverlay, true);
  assert.equal(active.showWeaponOverlay, true);
  assert.ok(Math.abs(active.weaponAngle - wind.weaponAngle) > 1.8, 'slash should whip over 100 degrees');
  assert.ok(active.weaponGlow > 0.9, 'active strike should brighten blade glow');
  assert.ok(
    Math.abs(risingActive.weaponAngle - risingWind.weaponAngle) > 1.8,
    'rising uppercut should sweep dramatically upward'
  );
});

test('parry holds defensive diagonal guard and dash crouches with trailing blade', () => {
  const parry = computeActorRigPose(baseRig({ phase: 'parry', phaseProgress: 0.5 }));
  const dash = computeActorRigPose(baseRig({ isDashing: true, facingRight: true }));

  assert.equal(parry.showWeaponOverlay, true);
  assert.equal(dash.showWeaponOverlay, true);
  assert.ok(parry.weaponGlow > 0.85, 'parry stance should illuminate defensive guard');
  assert.ok(parry.weaponAngle < -0.5, 'parry should hold blade angled upright across chest');
  assert.ok(dash.torsoTilt > 0.18, 'dash should lean hero aggressively forward');
  assert.ok(dash.frontFootX < 0 && dash.backFootX < 0, 'dash feet should trail behind body');
});
