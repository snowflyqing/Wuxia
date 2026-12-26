import test from 'node:test';
import assert from 'node:assert/strict';
import { computeActorCombatPose } from './combatPose';

function makeBaseInput(overrides: Partial<Parameters<typeof computeActorCombatPose>[0]> = {}) {
  return {
    phase: 'idle' as const,
    phaseProgress: 0,
    comboStep: 1,
    facingRight: true,
    speedRatio: 0,
    vxRatio: 0,
    walkPhase: 0,
    moveBlend: 0,
    z: 0,
    vz: 0,
    hitFlashActive: false,
    worldTime: 0,
    seedOffset: 0,
    ...overrides,
  };
}

test('windup coils backward with negative offset and positive skewX', () => {
  const wind = computeActorCombatPose(
    makeBaseInput({ phase: 'windup', phaseProgress: 1, comboStep: 1, facingRight: true })
  );
  assert.ok(wind.offsetX < -4, 'expected windup anticipation pull-back');
  assert.ok(wind.skewX > 0.15, 'expected backward shoulder shear on windup');
  assert.ok(wind.tilt < -0.1, 'expected backward tilt on windup');
  assert.equal(wind.poseArc, 'cross');
});

test('active strike snaps forward and mirrors cleanly for left-facing actors', () => {
  const right = computeActorCombatPose(
    makeBaseInput({ phase: 'active', phaseProgress: 0.5, comboStep: 4, facingRight: true })
  );
  const left = computeActorCombatPose(
    makeBaseInput({ phase: 'active', phaseProgress: 0.5, comboStep: 4, facingRight: false })
  );
  assert.ok(right.offsetX > 12, 'expected explosive forward lunge on Stage 4');
  assert.ok(right.skewX < -0.2, 'expected forward shear on active strike');
  assert.equal(right.poseArc, 'spin');
  assert.ok(Math.abs(right.offsetX + left.offsetX) < 0.01, 'offsetX should mirror symmetrically');
  assert.ok(Math.abs(right.skewX + left.skewX) < 0.01, 'skewX should mirror symmetrically');
});

test('recovery eases smoothly back toward neutral stance', () => {
  const early = computeActorCombatPose(
    makeBaseInput({ phase: 'recovery', phaseProgress: 0.05, comboStep: 3, facingRight: true })
  );
  const late = computeActorCombatPose(
    makeBaseInput({ phase: 'recovery', phaseProgress: 0.98, comboStep: 3, facingRight: true })
  );
  assert.ok(Math.abs(early.offsetX) > Math.abs(late.offsetX), 'lunge offset should settle over recovery');
  assert.ok(Math.abs(early.skewX) > Math.abs(late.skewX), 'shear should settle over recovery');
});

test('hit flash applies recoil kickback and dive slam adopts overhead pose', () => {
  const base = computeActorCombatPose(makeBaseInput({ facingRight: true }));
  const hit = computeActorCombatPose(makeBaseInput({ facingRight: true, hitFlashActive: true }));
  assert.ok(hit.offsetX < base.offsetX - 4, 'hit recoil should kick character backward');

  const dive = computeActorCombatPose(
    makeBaseInput({ z: 22, vz: -700, isDiving: true, facingRight: true })
  );
  assert.equal(dive.poseArc, 'overhead');
  assert.ok(dive.scaleY > 1.1 && dive.scaleX < 0.9, 'dive slam should stretch vertically');
});
