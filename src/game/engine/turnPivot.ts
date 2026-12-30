export interface TurnPivotState {
  targetRight: boolean;
  headRight: boolean;
  torsoRight: boolean;
  hemRight: boolean;
  /** Elapsed time since the latest direction change (seconds). */
  elapsed: number;
  /** Direction of the active turn: +1 turning right, -1 turning left. */
  turnDir: 1 | -1;
}

export interface TurnPivotOutput {
  state: TurnPivotState;
  justFlippedTorso: boolean;
  /** 1 at turn impact, smoothly decaying to 0 over ~0.16s. */
  turnPulse: number;
  /** Slight horizontal whip shear for robe/torso follow-through. */
  turnSkewX: number;
  /** Safe volume-preserving scaleX (never collapses to a flat paper-thin card). */
  turnScaleX: number;
  /** Subtle compensating vertical poise stretch during the pivot. */
  turnScaleY: number;
}

export const TURN_HEAD_DELAY = 0;
export const TURN_TORSO_DELAY = 0.038;
export const TURN_HEM_DELAY = 0.082;
export const TURN_SETTLE_DURATION = 0.165;
export const FACING_HYSTERESIS_COS = 0.24;

/**
 * Prevents weathervane left/right flickering when moving straight up/down or
 * aiming near the vertical axis.
 */
export function resolveFacingRightWithHysteresis(
  facingRad: number,
  currentRight: boolean,
  deadzoneCos = FACING_HYSTERESIS_COS
): boolean {
  const c = Math.cos(facingRad);
  if (Math.abs(c) < deadzoneCos) {
    return currentRight;
  }
  return c >= 0;
}

/**
 * Creates an initialized turn state aligned with the actor's initial facing.
 */
export function createTurnPivotState(facingRight: boolean): TurnPivotState {
  return {
    targetRight: facingRight,
    headRight: facingRight,
    torsoRight: facingRight,
    hemRight: facingRight,
    elapsed: TURN_SETTLE_DURATION + 1,
    turnDir: facingRight ? 1 : -1,
  };
}

/**
 * Steps a 3-part staggered martial pivot (head leads -> torso follows -> robe hem whips last).
 * Preserves healthy horizontal volume (>= 0.86x) so turning never looks like a flat
 * playing card spinning edge-on in space.
 */
export function stepTurnPivotState(
  prev: TurnPivotState,
  desiredRight: boolean,
  dt: number
): TurnPivotOutput {
  const safeDt = Math.max(0, Math.min(0.1, dt));
  let targetRight = prev.targetRight;
  let elapsed = prev.elapsed;
  let turnDir = prev.turnDir;
  let headRight = prev.headRight;
  let torsoRight = prev.torsoRight;
  let hemRight = prev.hemRight;
  let justFlippedTorso = false;

  if (desiredRight !== targetRight) {
    targetRight = desiredRight;
    elapsed = 0;
    turnDir = desiredRight ? 1 : -1;
    // Head snaps first to track the new target/path immediately
    headRight = targetRight;
  } else {
    elapsed += safeDt;
  }

  if (elapsed >= TURN_HEAD_DELAY) {
    headRight = targetRight;
  }
  if (elapsed >= TURN_TORSO_DELAY && torsoRight !== targetRight) {
    torsoRight = targetRight;
    justFlippedTorso = true;
  }
  if (elapsed >= TURN_HEM_DELAY && hemRight !== targetRight) {
    hemRight = targetRight;
  }

  const norm = Math.max(0, Math.min(1, 1 - elapsed / TURN_SETTLE_DURATION));
  // Smooth bell-ish kick decaying sharply after the torso commits
  const turnPulse = norm * norm;
  // Brief athletic pivot compression instead of paper-thin card spin
  const turnScaleX = 1 - 0.12 * turnPulse;
  const turnScaleY = 1 + 0.065 * turnPulse;
  const turnSkewX = -turnDir * 0.18 * turnPulse;

  return {
    state: { targetRight, headRight, torsoRight, hemRight, elapsed, turnDir },
    justFlippedTorso,
    turnPulse,
    turnSkewX,
    turnScaleX,
    turnScaleY,
  };
}
