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
