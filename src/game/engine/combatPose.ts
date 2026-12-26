import { AttackPhase } from '../types';

export type CombatPoseArc = 'none' | 'overhead' | 'cross' | 'rising' | 'spin' | 'parry';

export interface CombatPoseInput {
  phase: AttackPhase;
  phaseProgress: number; // 0 -> 1 inside current phase
  comboStep: number;
  facingRight: boolean;
  speedRatio: number; // 0..1+ normalized horizontal speed
  vxRatio: number; // -1..1 signed vx / moveSpeed
  walkPhase: number;
  moveBlend: number; // 0 idle .. 1 full run
  z: number; // 2.5D vertical height
  vz: number;
  hitFlashActive: boolean;
  worldTime: number;
  seedOffset: number;
  isDiving?: boolean;
  isBoss?: boolean;
}

export interface CombatPoseResult {
  tilt: number;
  skewX: number;
  offsetX: number;
  offsetY: number;
  scaleX: number;
  scaleY: number;
  poseArc: CombatPoseArc;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function easeOutCubic(t: number): number {
  const inv = 1 - clamp(t, 0, 1);
  return 1 - inv * inv * inv;
}

function easeInOutQuad(t: number): number {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

/**
 * Pure pose synthesizer turning static illustrated 2D Wuxia sprites into fluid,
 * snappy martial-arts animation frames via shear (skewX), anticipation pull-back,
 * directional strike lunge, combo-varied spin/stretch, and hit recoil.
 */
export function computeActorCombatPose(input: CombatPoseInput): CombatPoseResult {
  const dir = input.facingRight ? 1 : -1;
  const p = clamp(input.phaseProgress, 0, 1);
  const weight = input.isBoss ? 1.15 : 1.0;

  let tilt = input.vxRatio * 0.13 + Math.sin(input.walkPhase) * 0.048 * input.moveBlend;
  let skewX = -input.vxRatio * 0.12 - Math.sin(input.walkPhase) * 0.03 * input.moveBlend;
  let offsetX = 0;
  let offsetY = 0;
  let scaleX = 1;
  let scaleY = 1;
  let poseArc: CombatPoseArc = 'none';

  // Idle martial breathing vs crisp running stance
  const idleBreath = Math.sin(input.worldTime * 3.1 + input.seedOffset);
  scaleY += idleBreath * 0.018 * (1 - input.moveBlend);
  scaleX -= idleBreath * 0.012 * (1 - input.moveBlend);

  if (input.moveBlend > 0.05 && input.phase === 'idle') {
    const stride = Math.sin(input.walkPhase);
    offsetY -= Math.abs(stride) * 2.2 * input.moveBlend;
    // Slight athletic squash when foot plants
    scaleX += Math.abs(stride) * 0.045 * input.moveBlend;
    scaleY -= Math.abs(stride) * 0.038 * input.moveBlend;
  }

  // Airborne Qinggong & dive-slam posture
  if (input.z > 1.5) {
    if (input.isDiving) {
      tilt = 0.28 * dir;
      skewX = -0.22 * dir;
      offsetY += 4;
      scaleX = 0.84;
      scaleY = 1.2;
      poseArc = 'overhead';
    } else {
      const airLean = clamp(input.vz / 420, -1, 1);
      tilt = clamp(input.vxRatio * 0.18 + 0.11 * dir, -0.32, 0.32);
      skewX = clamp(-input.vxRatio * 0.18 - 0.08 * dir, -0.26, 0.26);
      scaleX = 0.92 - Math.abs(airLean) * 0.06;
      scaleY = 1.1 + Math.abs(airLean) * 0.08;
    }
  }

  // Combat state machine poses (anticipation -> explosive snap -> overshoot recovery)
  const step = ((Math.max(1, input.comboStep) - 1) % 4) + 1;
  if (input.phase === 'windup') {
    const coil = easeInOutQuad(p);
    // Stage-varied anticipation height and twist
    const coilDir = step === 2 ? -0.9 : step === 4 ? -1.18 : -1.0;
    tilt = 0.14 * coilDir * coil * dir;
    skewX = 0.18 * coil * dir; // lean back like drawing bowstring / pulling shoulder back
    offsetX = -7.5 * coil * dir * weight;
    offsetY = (step === 3 ? 4.5 : 2.5) * coil;
    scaleX = 1 - 0.08 * coil;
    scaleY = 1 - 0.05 * coil;
    poseArc = step === 1 ? 'cross' : step === 2 ? 'rising' : step === 3 ? 'overhead' : 'spin';
  } else if (input.phase === 'active') {
    const snap = easeOutCubic(Math.min(1, p * 2.1));
    const heavy = step === 4;
    const lungeDist = heavy ? 17 : step === 3 ? 13 : 10;
    tilt = (heavy ? 0.2 : step === 2 ? 0.14 : 0.17) * snap * dir;
    skewX = (heavy ? -0.23 : -0.17) * snap * dir;
    offsetX = lungeDist * snap * dir * weight;
    offsetY = step === 2 ? -3.5 * snap : step === 3 ? -5.0 * snap : 1.5 * snap;
    // Brief dynamic spin-narrowing pulse on Stage 4 spinning finisher
    if (heavy) {
      const spinPulse = Math.sin(clamp(p, 0, 1) * Math.PI);
      scaleX = 1.15 - spinPulse * 0.24;
      scaleY = 0.9 + spinPulse * 0.12;
      poseArc = 'spin';
    } else if (step === 2) {
      scaleX = 1.13;
      scaleY = 0.9;
      poseArc = 'rising';
    } else if (step === 3) {
      scaleX = 1.1;
      scaleY = 0.93;
      poseArc = 'overhead';
    } else {
      scaleX = 1.13;
      scaleY = 0.91;
      poseArc = 'cross';
    }
  } else if (input.phase === 'recovery') {
    // Damped follow-through settling gracefully from lunge back to neutral guard
    const settle = 1 - easeOutCubic(p);
    tilt = 0.12 * settle * dir;
    skewX = -0.12 * settle * dir;
    offsetX = (step === 4 ? 10 : 6.5) * settle * dir * weight;
    offsetY = 1.5 * settle;
    scaleX = 1 + 0.05 * settle;
    scaleY = 1 - 0.03 * settle;
  } else if (input.phase === 'parry') {
    tilt = -0.11 * dir;
    skewX = 0.18 * dir;
    offsetX = -3.5 * dir;
    scaleX = 0.94;
    scaleY = 1.07;
    poseArc = 'parry';
  } else if (input.phase === 'stunned') {
    const wobble = Math.sin(input.worldTime * 17 + input.seedOffset);
    tilt = wobble * 0.12;
    skewX = -wobble * 0.1;
    offsetY = 3.0;
    scaleX = 1.04;
    scaleY = 0.93;
  }

  // Crisp recoil kickback when taking a blow
  if (input.hitFlashActive) {
    offsetX -= 6.5 * dir;
    tilt -= 0.14 * dir;
    skewX += 0.16 * dir;
  }

  return {
    tilt: clamp(tilt, -0.42, 0.42),
    skewX: clamp(skewX, -0.38, 0.38),
    offsetX: clamp(offsetX, -22, 22),
    offsetY: clamp(offsetY, -12, 10),
    scaleX: clamp(scaleX, 0.72, 1.32),
    scaleY: clamp(scaleY, 0.76, 1.32),
    poseArc,
  };
}
