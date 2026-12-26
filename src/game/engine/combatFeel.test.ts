import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canCancelForDefense,
  computeAntiOverlapTextY,
  resolvePlayerFacing,
} from './combatFeel';

test('resolvePlayerFacing tracks fresh pointer, then falls back to keyboard move direction once stale', () => {
  const facingCursor = resolvePlayerFacing({
    currentFacing: 0,
    moveDir: { x: 1, y: 0 },
    pointerWorldX: 0,
    pointerWorldY: 100,
    playerX: 100,
    playerY: 100,
    pointerActive: true,
    pointerIdleAge: 0.1,
  });
  assert.ok(Math.abs(facingCursor - Math.PI) < 0.01);

  const facingMove = resolvePlayerFacing({
    currentFacing: Math.PI,
    moveDir: { x: 1, y: 0 },
    pointerWorldX: 0,
    pointerWorldY: 100,
    playerX: 100,
    playerY: 100,
    pointerActive: true,
    pointerIdleAge: 1.2,
  });
  assert.ok(Math.abs(facingMove - 0) < 0.01);

  const holdFacing = resolvePlayerFacing({
    currentFacing: -Math.PI / 2,
    moveDir: { x: 0, y: 0 },
    pointerWorldX: 0,
    pointerWorldY: 100,
    playerX: 100,
    playerY: 100,
    pointerActive: true,
    pointerIdleAge: 2.0,
  });
  assert.equal(holdFacing, -Math.PI / 2);
});

test('canCancelForDefense allows idle, recovery, and early windup cancels only', () => {
  assert.equal(canCancelForDefense('idle', 0), true);
  assert.equal(canCancelForDefense('recovery', 0), true);
  assert.equal(canCancelForDefense('windup', 0.04), true);
  assert.equal(canCancelForDefense('windup', 0.11), true);
  assert.equal(canCancelForDefense('windup', 0.16), false);
  assert.equal(canCancelForDefense('active', 0.02), false);
  assert.equal(canCancelForDefense('stunned', 0.0), false);
});

test('computeAntiOverlapTextY stacks nearby floating text cleanly upward', () => {
  const existing = [
    { x: 100, y: 200 },
    { x: 112, y: 174 },
  ];
  const y = computeAntiOverlapTextY(108, 198, existing);
  assert.equal(y, 146);

  // Distant text stays at desired Y
  const farY = computeAntiOverlapTextY(280, 198, existing);
  assert.equal(farY, 198);
});
