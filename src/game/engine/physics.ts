import { ActorPhysics, Obstacle, Vec2 } from '../types';

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function angleDiff(a: number, b: number): number {
  return normalizeAngle(a - b);
}

export function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  return dx * dx + dy * dy;
}

export function normalizeVec(x: number, y: number): Vec2 {
  const len = Math.hypot(x, y);
  if (len < 1e-6) return { x: 0, y: 0 };
  return { x: x / len, y: y / len };
}

/**
 * Resolves movement input while preserving analog magnitude on touch joysticks
 * (gentle thumb pushes walk smoothly instead of snapping to 100% sprint) and
 * normalizing diagonal keyboard vectors so diagonal running isn't faster.
 */
export function resolveMovementInput(
  kbX: number,
  kbY: number,
  touchX: number,
  touchY: number
): Vec2 {
  if (kbX !== 0 || kbY !== 0) {
    return normalizeVec(kbX, kbY);
  }
  const touchLen = Math.hypot(touchX, touchY);
  if (touchLen <= 0.01) {
    return { x: 0, y: 0 };
  }
  if (touchLen > 1) {
    return { x: touchX / touchLen, y: touchY / touchLen };
  }
  return { x: touchX, y: touchY };
}

/**
 * Smoothly pivots facing horizontal scale between -1 (left) and +1 (right)
 * so illustrated 2D sprites turn with a snappy 2.5D follow-through instead of
 * popping instantaneously in a single frame.
 */
export function stepVisualFacingScale(
  current: number,
  facingRight: boolean,
  dt: number,
  turnSpeed = 24
): number {
  const target = facingRight ? 1 : -1;
  const blend = 1 - Math.exp(-turnSpeed * dt);
  const next = current + (target - current) * blend;
  if (Math.abs(target - next) < 0.015) return target;
  return clamp(next, -1, 1);
}

/**
 * Integrates actor velocity with exponential drag so knockback feels heavy,
 * snappy, and frame-rate independent.
 */
export function integratePhysics(
  body: ActorPhysics,
  dt: number,
  friction: number
): void {
  body.x += body.vx * dt;
  body.y += body.vy * dt;
  const damping = Math.exp(-friction * dt);
  body.vx *= damping;
  body.vy *= damping;
  if (Math.abs(body.vx) < 0.8) body.vx = 0;
  if (Math.abs(body.vy) < 0.8) body.vy = 0;
}

/**
 * Applies a mass-scaled knockback impulse in radians.
 */
export function applyImpulse(
  body: ActorPhysics,
  angle: number,
  force: number
): void {
  const invMass = 1 / Math.max(0.25, body.mass);
  body.vx += Math.cos(angle) * force * invMass;
  body.vy += Math.sin(angle) * force * invMass;
}

/**
 * Resolves circle-vs-circle actor overlap with elastic-damped momentum exchange.
 */
export function resolveActorPairCollision(
  a: ActorPhysics,
  b: ActorPhysics,
  restitution = 0.25
): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minDist = a.radius + b.radius;
  const d2 = dx * dx + dy * dy;
  if (d2 >= minDist * minDist) return false;

  const d = Math.sqrt(Math.max(d2, 0.0001));
  const nx = dx / d;
  const ny = dy / d;
  const overlap = minDist - d;

  const invA = 1 / Math.max(0.25, a.mass);
  const invB = 1 / Math.max(0.25, b.mass);
  const invSum = invA + invB;

  a.x -= nx * overlap * (invA / invSum);
  a.y -= ny * overlap * (invA / invSum);
  b.x += nx * overlap * (invB / invSum);
  b.y += ny * overlap * (invB / invSum);

  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const velAlongNormal = rvx * nx + rvy * ny;
  if (velAlongNormal > 0) return true;

  const j = (-(1 + restitution) * velAlongNormal) / invSum;
  a.vx -= j * invA * nx;
  a.vy -= j * invA * ny;
  b.vx += j * invB * nx;
  b.vy += j * invB * ny;
  return true;
}

/**
 * Resolves actor collision against static arena obstacles (pillars, lanterns, rocks)
 * and returns impact speed so heavy wall-slam knocks deal bonus damage + sparks!
 */
export function resolveObstacleCollision(
  body: ActorPhysics,
  obs: Obstacle,
  restitution = 0.42
): number {
  const dx = body.x - obs.x;
  const dy = body.y - obs.y;
  const minDist = body.radius + obs.radius;
  const d2 = dx * dx + dy * dy;
  if (d2 >= minDist * minDist) return 0;

  const d = Math.sqrt(Math.max(d2, 0.0001));
  const nx = dx / d;
  const ny = dy / d;
  const overlap = minDist - d;

  body.x += nx * overlap;
  body.y += ny * overlap;

  const vn = body.vx * nx + body.vy * ny;
  if (vn < 0) {
    body.vx -= (1 + restitution) * vn * nx;
    body.vy -= (1 + restitution) * vn * ny;
    return -vn;
  }
  return 0;
}

/**
 * Keeps an actor inside courtyard walls with mild bounce and returns wall impact speed.
 */
export function resolveArenaBounds(
  body: ActorPhysics,
  width: number,
  height: number,
  margin = 44
): number {
  let maxImpact = 0;
  const minX = margin + body.radius;
  const maxX = width - margin - body.radius;
  const minY = margin + body.radius;
  const maxY = height - margin - body.radius;

  if (body.x < minX) {
    body.x = minX;
    if (body.vx < 0) {
      maxImpact = Math.max(maxImpact, -body.vx);
      body.vx = -body.vx * 0.35;
    }
  } else if (body.x > maxX) {
    body.x = maxX;
    if (body.vx > 0) {
      maxImpact = Math.max(maxImpact, body.vx);
      body.vx = -body.vx * 0.35;
    }
  }

  if (body.y < minY) {
    body.y = minY;
    if (body.vy < 0) {
      maxImpact = Math.max(maxImpact, -body.vy);
      body.vy = -body.vy * 0.35;
    }
  } else if (body.y > maxY) {
    body.y = maxY;
    if (body.vy > 0) {
      maxImpact = Math.max(maxImpact, body.vy);
      body.vy = -body.vy * 0.35;
    }
  }

  return maxImpact;
}

/**
 * Swept-arc blade hit detection — checks if target circle intersects attacker's
 * forward sword arc sector.
 */
export function isTargetInBladeArc(
  attackerX: number,
  attackerY: number,
  attackAngle: number,
  range: number,
  arcHalfSpread: number,
  targetX: number,
  targetY: number,
  targetRadius: number
): boolean {
  const dx = targetX - attackerX;
  const dy = targetY - attackerY;
  const d = Math.hypot(dx, dy);
  if (d > range + targetRadius) return false;
  if (d <= targetRadius + 8) return true; // point-blank overlap always connects
  const angleToTarget = Math.atan2(dy, dx);
  const diff = Math.abs(angleDiff(angleToTarget, attackAngle));
  return diff <= arcHalfSpread;
}

/**
 * Checks if a defender facing `defenderFacing` can parry an incoming strike from `attackerX, attackerY`.
 */
export function canParryDirection(
  defenderX: number,
  defenderY: number,
  defenderFacing: number,
  attackerX: number,
  attackerY: number,
  maxHalfAngle = Math.PI * 0.72
): boolean {
  const toAttacker = Math.atan2(attackerY - defenderY, attackerX - defenderX);
  return Math.abs(angleDiff(toAttacker, defenderFacing)) <= maxHalfAngle;
}

export interface LocomotionParams {
  targetVx: number;
  targetVy: number;
  moveSpeed: number;
  dt: number;
  accelRate?: number;
  decelRate?: number;
  turnBoostRate?: number;
}

/**
 * Smooth asymmetric acceleration, snappy counter-turn reversal, and grounded deceleration.
 * When velocity exceeds moveSpeed (e.g., from dash or knockback), preserves excess speed
 * so external drag handles it cleanly without fighting player control.
 */
export function stepLocomotionVelocity(
  body: Pick<ActorPhysics, 'vx' | 'vy'>,
  params: LocomotionParams
): { vx: number; vy: number; braking: boolean; reversing: boolean } {
  const {
    targetVx,
    targetVy,
    moveSpeed,
    dt,
    accelRate = 18,
    decelRate = 15,
    turnBoostRate = 28,
  } = params;

  const hasInput = Math.abs(targetVx) > 0.01 || Math.abs(targetVy) > 0.01;
  const curSpeed = Math.hypot(body.vx, body.vy);

  let rate = decelRate;
  let braking = false;
  let reversing = false;

  if (hasInput) {
    const dot = body.vx * targetVx + body.vy * targetVy;
    if (curSpeed > 45 && dot < -0.25 * curSpeed * moveSpeed) {
      rate = turnBoostRate;
      reversing = true;
    } else {
      rate = accelRate;
    }
  } else {
    braking = curSpeed > moveSpeed * 0.42;
    rate = decelRate;
  }

  const blend = 1 - Math.exp(-rate * dt);
  let vx = body.vx + (targetVx - body.vx) * blend;
  let vy = body.vy + (targetVy - body.vy) * blend;

  // Clean settle to zero when stopping so characters never micro-creep.
  if (!hasInput && Math.hypot(vx, vy) < 3.5) {
    vx = 0;
    vy = 0;
  }

  return { vx, vy, braking, reversing };
}

/**
 * Integrates 2.5D vertical leap elevation (qinggong jumps, heavy hit hops, knockback bounces).
 * Returns `landed: true` on the exact frame the actor touches down from above ground.
 */
export function stepVerticalArc(
  state: { z: number; vz: number },
  dt: number,
  gravity = 2150
): { z: number; vz: number; landed: boolean; impactSpeed: number } {
  if (state.z <= 0 && state.vz <= 0) {
    return { z: 0, vz: 0, landed: false, impactSpeed: 0 };
  }

  const nextVz = state.vz - gravity * dt;
  const nextZ = state.z + nextVz * dt;

  if (nextZ <= 0) {
    return {
      z: 0,
      vz: 0,
      landed: true,
      impactSpeed: Math.abs(nextVz),
    };
  }

  return { z: nextZ, vz: nextVz, landed: false, impactSpeed: 0 };
}

/**
 * Clamps camera center smoothly inside the arena so edges don't expose excess void.
 * If the arena is smaller than the visible viewport, centers cleanly along that axis.
 */
export function clampCameraToBounds(
  camX: number,
  camY: number,
  arenaWidth: number,
  arenaHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  zoom = 1,
  pad = 36
): { x: number; y: number } {
  const halfViewW = viewportWidth / (2 * Math.max(0.25, zoom));
  const halfViewH = viewportHeight / (2 * Math.max(0.25, zoom));

  const minX = halfViewW - pad;
  const maxX = arenaWidth - halfViewW + pad;
  const x = minX > maxX ? arenaWidth * 0.5 : clamp(camX, minX, maxX);

  const minY = halfViewH - pad;
  const maxY = arenaHeight - halfViewH + pad;
  const y = minY > maxY ? arenaHeight * 0.5 : clamp(camY, minY, maxY);

  return { x, y };
}

/**
 * Velocity-only camera lookahead so hovering/turning with the mouse never yanks
 * the viewport or creates cursor-to-camera oscillation feedback loops.
 */
export function computeCameraLead(vx: number, vy: number): { x: number; y: number } {
  return {
    x: clamp(vx * 0.14, -72, 72),
    y: clamp(vy * 0.11, -54, 54),
  };
}

/**
 * Smooth harmonic micro-shake (no chaotic per-frame random jitter) capped gently
 * so hits still feel impactful on large desktop monitors without screen jumping.
 */
export function computeHarmonicCameraShake(
  trauma: number,
  worldTime: number
): { x: number; y: number } {
  const clamped = clamp(trauma, 0, 1);
  if (clamped <= 0.01) return { x: 0, y: 0 };
  const mag = clamped * clamped * 5.2;
  return {
    x: Math.sin(worldTime * 42) * mag,
    y: Math.cos(worldTime * 47 + 0.8) * mag * 0.78,
  };
}
