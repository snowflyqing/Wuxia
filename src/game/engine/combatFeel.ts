import type { AttackPhase, Vec2 } from '../types';

export interface FacingResolutionInput {
  currentFacing: number;
  moveDir: Vec2;
  pointerWorldX: number;
  pointerWorldY: number;
  playerX: number;
  playerY: number;
  pointerActive: boolean;
  pointerIdleAge: number;
  pointerStaleThreshold?: number;
}

/**
 * Resolves the player's facing cleanly without mouse lock-on hijack:
 * - While the pointer moved recently, aim toward the cursor.
 * - Once the pointer goes stale during keyboard play, follow movement direction.
 * - If stationary with stale pointer, hold the current facing.
 */
export function resolvePlayerFacing(input: FacingResolutionInput): number {
  const staleLimit = input.pointerStaleThreshold ?? 0.65;
  const pointerFresh = input.pointerActive && input.pointerIdleAge <= staleLimit;
  if (pointerFresh) {
    const dx = input.pointerWorldX - input.playerX;
    const dy = input.pointerWorldY - input.playerY;
    if (dx * dx + dy * dy > 144) {
      return Math.atan2(dy, dx);
    }
  }

  if (input.moveDir.x !== 0 || input.moveDir.y !== 0) {
    return Math.atan2(input.moveDir.y, input.moveDir.x);
  }

  return input.currentFacing;
}

/**
 * Allows reactive parry or qinggong leap cancels during idle, recovery,
 * or the early startup frames of an attack windup.
 */
export function canCancelForDefense(
  phase: AttackPhase,
  elapsedWindup: number,
  maxWindupCancel = 0.11
): boolean {
  if (phase === 'idle' || phase === 'recovery') return true;
  if (phase === 'windup' && elapsedWindup >= 0 && elapsedWindup <= maxWindupCancel) {
    return true;
  }
  return false;
}

export interface TextRectLike {
  x: number;
  y: number;
}

/**
 * Nudges newly spawned floating text upward when another popup is already
 * occupying nearby screen space so damage numbers and loot hints stay legible.
 */
export function computeAntiOverlapTextY(
  x: number,
  desiredY: number,
  existing: readonly TextRectLike[],
  minDx = 66,
  minDy = 26,
  maxSteps = 4
): number {
  let y = desiredY;
  for (let step = 0; step < maxSteps; step++) {
    let collides = false;
    for (let i = 0; i < existing.length; i++) {
      const item = existing[i];
      if (Math.abs(item.x - x) < minDx && Math.abs(item.y - y) < minDy) {
        collides = true;
        break;
      }
    }
    if (!collides) break;
    y -= minDy;
  }
  return y;
}
