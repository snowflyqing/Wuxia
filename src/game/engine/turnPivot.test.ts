import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createTurnPivotState,
  resolveFacingRightWithHysteresis,
  stepTurnPivotState,
  TURN_HEM_DELAY,
  TURN_TORSO_DELAY,
} from './turnPivot';

test('resolveFacingRightWithHysteresis avoids flickering when moving straight up/down', () => {
  assert.equal(resolveFacingRightWithHysteresis(Math.PI * 0.5, true), true);
  assert.equal(resolveFacingRightWithHysteresis(Math.PI * 0.5 + 0.12, true), true);
  assert.equal(resolveFacingRightWithHysteresis(-Math.PI * 0.5 - 0.1, false), false);
  assert.equal(resolveFacingRightWithHysteresis(Math.PI, true), false);
  assert.equal(resolveFacingRightWithHysteresis(0, false), true);
});

test('stepTurnPivotState staggers head, torso, and hem cleanly without paper-thin card scaling', () => {
  let state = createTurnPivotState(true);

  // Frame 0: turn left triggered -> head leads immediately, torso & hem follow behind
  const t0 = stepTurnPivotState(state, false, 0.016);
  state = t0.state;
  assert.equal(state.headRight, false);
  assert.equal(state.torsoRight, true);
  assert.equal(state.hemRight, true);
  assert.ok(t0.turnScaleX >= 0.85, 'must preserve volume and never collapse like a flat card');
  assert.ok(t0.turnPulse > 0.8);

  // Past torso delay: torso commits & fires justFlippedTorso once
  const tTorso = stepTurnPivotState(state, false, TURN_TORSO_DELAY + 0.01);
  state = tTorso.state;
  assert.equal(tTorso.justFlippedTorso, true);
  assert.equal(state.torsoRight, false);
  assert.equal(state.hemRight, true);

  // Past hem delay: lower robe sweeps across last
  const tHem = stepTurnPivotState(state, false, TURN_HEM_DELAY);
  state = tHem.state;
  assert.equal(state.hemRight, false);
  assert.equal(tHem.justFlippedTorso, false);

  // After settling: back to exact neutral 1:1 scale
  const settled = stepTurnPivotState(state, false, 0.1);
  assert.equal(settled.turnPulse, 0);
  assert.equal(settled.turnScaleX, 1);
  assert.equal(settled.turnScaleY, 1);
});
