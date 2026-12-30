import { AttackPhase } from '../types';

export type WeaponVisualKind = 'sword' | 'staff' | 'sabre';

export interface ActorRigInput {
  phase: AttackPhase;
  phaseProgress: number; // 0..1 inside phase
  comboStep: number;
  facingRight: boolean;
  speedRatio: number; // 0 idle .. ~0.45 walk .. 1.0+ run
  vxRatio: number;
  vyRatio: number;
  walkPhase: number;
  moveBlend: number; // 0 idle .. 1 moving
  isDashing: boolean;
  isAirborne: boolean;
  isDiving: boolean;
  worldTime: number;
  seedOffset: number;
  hitFlashActive: boolean;
  isPlayer: boolean;
  isBoss: boolean;
}

export interface ActorRigPose {
  // Grounded stepping boots beneath robe hem (in sprite-local coords, facing dir = +1 right)
  frontFootX: number;
  frontFootY: number;
  frontFootTilt: number;
  backFootX: number;
  backFootY: number;
  backFootTilt: number;
  // Lower robe / hem layer
  hemOffsetX: number;
  hemOffsetY: number;
  hemSkewX: number;
  hemScaleY: number;
  // Mid torso / waist / shoulders layer
  torsoOffsetX: number;
  torsoOffsetY: number;
  torsoTilt: number;
  torsoSkewX: number;
  torsoScaleX: number;
  torsoScaleY: number;
  // Upper head / hat / hair layer
  headOffsetX: number;
  headOffsetY: number;
  headTilt: number;
  // Live articulated weapon (in actor local coords relative to waist/hand pivot)
  weaponPivotX: number;
  weaponPivotY: number;
  weaponAngle: number; // radians, 0 = pointing right
  weaponGlow: number; // 0..1
  weaponScale: number;
  showWeaponOverlay: boolean;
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
 * Computes articulated multi-part martial-arts pose (stepping boots, swaying robe hem,
 * leaning/twisting torso, stabilized head, and live swinging weapon) so static illustrated
 * sprites perform unmistakable walk, run, dash, parry, and 4-stage slash animations.
 */
export function computeActorRigPose(input: ActorRigInput): ActorRigPose {
  const dir = input.facingRight ? 1 : -1;
  const p = clamp(input.phaseProgress, 0, 1);
  const move = clamp(input.moveBlend, 0, 1);
  const runFactor = clamp((input.speedRatio - 0.15) / 0.85, 0, 1.25);
  const breath = Math.sin(input.worldTime * 3.1 + input.seedOffset);

  const strideSin = Math.sin(input.walkPhase);
  const strideCos = Math.cos(input.walkPhase);
  // Distinct two-foot gait: each foot advances when its sine > 0 and lifts off ground cleanly
  const frontLift = Math.max(0, strideCos);
  const backLift = Math.max(0, -strideCos);
  // Hip-relative offsets for the character's own painted legs/boots (0 at idle so art aligns pixel-for-pixel)
  const strideAmp = (2.6 + runFactor * 2.6) * move;
  const liftAmp = (1.6 + runFactor * 1.6) * move;

  let frontFootX = strideSin * strideAmp;
  let frontFootY = -frontLift * liftAmp;
  let frontFootTilt = strideCos * 0.14 * move;

  let backFootX = -strideSin * strideAmp;
  let backFootY = -backLift * liftAmp;
  let backFootTilt = -strideCos * 0.14 * move;

  // Lower robe/hem billows opposite velocity & pumps with stride
  const gaitBob = Math.pow(Math.abs(strideSin), 0.78);
  let hemOffsetX = -input.vxRatio * 4.5 * move + strideSin * 2.2 * move;
  let hemOffsetY = -gaitBob * (2.6 + runFactor * 1.8) * move;
  let hemSkewX = -input.vxRatio * (0.14 + runFactor * 0.1) * move - strideCos * 0.08 * move;
  let hemScaleY = 1 + breath * 0.015 * (1 - move) - (1 - gaitBob) * 0.04 * move;

  // Torso leans into motion, twists on footfalls, breathes when idle
  let torsoOffsetX = input.vxRatio * 3.2 * move + strideSin * 1.6 * move;
  let torsoOffsetY =
    breath * 1.5 * (1 - move) -
    gaitBob * (3.8 + runFactor * 2.6) * move +
    Math.max(0, input.vyRatio) * 1.5 * move;
  let torsoTilt =
    input.vxRatio * (0.09 + runFactor * 0.09) * move +
    input.vyRatio * 0.03 * dir * move +
    strideSin * (0.05 + runFactor * 0.045) * move;
  let torsoSkewX = -input.vxRatio * 0.1 * move - strideSin * 0.05 * move;
  let torsoScaleX = 1 - breath * 0.018 * (1 - move) + (1 - gaitBob) * 0.06 * move;
  let torsoScaleY = 1 + breath * 0.025 * (1 - move) - (1 - gaitBob) * 0.045 * move;

  // Head lags slightly behind torso bob for natural weight & stays locked forward
  let headOffsetX = torsoOffsetX * 1.2 + input.vxRatio * 1.8 * move;
  let headOffsetY = torsoOffsetY * 0.85 - breath * 0.6 * (1 - move) + strideCos * 1.2 * move;
  let headTilt = torsoTilt * 0.45 - input.vxRatio * 0.04 * move;

  // Live articulated weapon resting & running carry angles (facing right = 0, down = +PI/2, up = -PI/2)
  const rightBias = input.facingRight ? 0 : Math.PI;
  const mirrorAngle = (localRad: number): number =>
    input.facingRight ? localRad : Math.PI - localRad;

  // Idle: low poised sword stance; Walk/Run: brisk arm swing pumping opposite stride
  let weaponPivotX = dir * (10 + move * 2);
  let weaponPivotY = -20 + torsoOffsetY * 0.7;
  let weaponAngle = mirrorAngle(
    move > 0.08
      ? 0.48 + runFactor * 0.35 + strideSin * (0.28 + runFactor * 0.22)
      : 0.36 + breath * 0.08
  );
  let weaponGlow = move > 0.6 ? 0.18 : 0.08;
  let weaponScale = 1;
  // Only show the dynamic swinging qi-blade phantom during combat/dash moves so characters
  // never appear to hold a duplicate second sword on top of their illustrated art at rest.
  const showWeaponOverlay =
    input.phase === 'windup' ||
    input.phase === 'active' ||
    input.phase === 'recovery' ||
    input.phase === 'parry' ||
    input.isDashing ||
    input.isDiving;

  // Dash / Qinggong sprint: deep athletic crouch, trailing connected legs, blade streaming straight back
  if (input.isDashing || input.isAirborne) {
    const diveLean = input.isDiving ? 0.34 : 0.22;
    frontFootX = -dir * 2.5;
    frontFootY = -2.2;
    frontFootTilt = dir * 0.2;
    backFootX = -dir * 4.5;
    backFootY = -1.0;
    backFootTilt = dir * 0.28;
    hemOffsetX = -dir * 6;
    hemSkewX = -dir * 0.34;
    torsoOffsetX = dir * 6;
    torsoTilt = dir * diveLean;
    torsoSkewX = -dir * 0.22;
    torsoScaleX = input.isDiving ? 0.88 : 0.96;
    torsoScaleY = input.isDiving ? 1.14 : 1.04;
    headOffsetX = dir * 9;
    headTilt = dir * 0.08;
    weaponPivotX = dir * 4;
    weaponPivotY = -22;
    weaponAngle = input.isDiving ? mirrorAngle(1.35) : mirrorAngle(2.55);
    weaponGlow = 0.68;
    weaponScale = 1.06;
  }

  // Combat state machine: dramatic 4-stage martial swordplay
  const step = ((Math.max(1, input.comboStep) - 1) % 4) + 1;
  if (input.phase === 'windup') {
    const coil = easeInOutQuad(p);
    // Subtle planted split stance widens gently without detaching legs from robe hem
    frontFootX = dir * (1.8 + coil * 2.2);
    frontFootY = 0;
    backFootX = -dir * (1.8 + coil * 2.2);
    backFootY = 0;
    hemOffsetX = -dir * 3 * coil;
    hemSkewX = dir * 0.2 * coil;
    torsoOffsetX = -dir * 6 * coil;
    torsoOffsetY = 3.5 * coil;
    torsoTilt = -dir * 0.22 * coil;
    torsoSkewX = dir * 0.24 * coil;
    headOffsetX = -dir * 4 * coil;
    headOffsetY = 2.5 * coil;
    headTilt = -dir * 0.08 * coil;
    weaponPivotX = -dir * (6 + coil * 8);
    weaponPivotY = -26 - coil * 6;
    const windAngle =
      step === 1
        ? -2.35 // pulled high behind back
        : step === 2
          ? 2.25 // crouched low behind hip for rising uppercut
          : step === 3
            ? -1.85 // raised overhead for cleave
            : -2.75; // deep coiled backhand for spinning finisher
    weaponAngle = mirrorAngle(0.36 + (windAngle - 0.36) * coil);
    weaponGlow = 0.5 + coil * 0.45;
    weaponScale = 1.06;
  } else if (input.phase === 'active') {
    const snap = easeOutCubic(Math.min(1, p * 2.0));
    const heavy = step === 4;
    frontFootX = dir * (2.6 + snap * 2.4);
    frontFootY = 0;
    backFootX = -dir * (2.2 + snap * 2.0);
    backFootY = 0;
    hemOffsetX = dir * 4 * snap;
    hemSkewX = -dir * 0.28 * snap;
    torsoOffsetX = dir * (heavy ? 13 : 10) * snap;
    torsoOffsetY = step === 3 ? -4 * snap : step === 2 ? -3 * snap : 2 * snap;
    torsoTilt = dir * (heavy ? 0.28 : 0.22) * snap;
    torsoSkewX = -dir * (heavy ? 0.3 : 0.22) * snap;
    torsoScaleX = 1.12;
    torsoScaleY = 0.9;
    headOffsetX = dir * (heavy ? 15 : 11) * snap;
    headTilt = dir * 0.12 * snap;

    weaponPivotX = dir * (14 + snap * 9);
    weaponPivotY = -23 + torsoOffsetY * 0.6;
    if (step === 1) {
      // Sweeping diagonal cross cut: high back -> forward low
      weaponAngle = mirrorAngle(-2.35 + snap * 2.95);
    } else if (step === 2) {
      // Rising uppercut: low hip -> high skyward arc
      weaponAngle = mirrorAngle(2.25 - snap * 3.35);
    } else if (step === 3) {
      // Overhead mountain-cleave: straight overhead -> slammed downward forward
      weaponAngle = mirrorAngle(-1.85 + snap * 2.75);
    } else {
      // Stage 4 spinning cyclone finisher: full 360+ degree sweep!
      weaponAngle = rightBias + (input.facingRight ? 1 : -1) * (-2.6 + p * Math.PI * 2.25);
    }
    weaponGlow = 1;
    weaponScale = heavy ? 1.24 : 1.14;
  } else if (input.phase === 'recovery') {
    const settle = 1 - easeOutCubic(p);
    frontFootX = dir * (1.2 + settle * 2.4);
    backFootX = -dir * (1.2 + settle * 2.0);
    torsoOffsetX = dir * 6 * settle;
    torsoTilt = dir * 0.14 * settle;
    torsoSkewX = -dir * 0.14 * settle;
    headOffsetX = dir * 7 * settle;
    weaponPivotX = dir * (12 + settle * 6);
    weaponPivotY = -21;
    const endAngle = step === 2 ? -1.05 : step === 3 ? 0.9 : 0.62;
    weaponAngle = mirrorAngle(0.4 + (endAngle - 0.4) * settle);
    weaponGlow = 0.25 * settle;
  } else if (input.phase === 'parry') {
    frontFootX = dir * 2.4;
    backFootX = -dir * 2.4;
    hemSkewX = dir * 0.18;
    torsoOffsetX = -dir * 4;
    torsoTilt = -dir * 0.14;
    torsoSkewX = dir * 0.2;
    headOffsetX = -dir * 3;
    weaponPivotX = dir * 14;
    weaponPivotY = -24;
    weaponAngle = mirrorAngle(-1.18); // crisp angled guard across chest
    weaponGlow = 0.95;
    weaponScale = 1.08;
  } else if (input.phase === 'stunned') {
    const wobble = Math.sin(input.worldTime * 19 + input.seedOffset);
    torsoTilt = wobble * 0.16;
    torsoSkewX = -wobble * 0.14;
    headOffsetX = -dir * 3 + wobble * 3;
    headTilt = wobble * 0.22;
    weaponAngle = mirrorAngle(1.45 + wobble * 0.2);
  }

  // Crisp recoil kickback when struck
  if (input.hitFlashActive) {
    torsoOffsetX -= dir * 6;
    torsoTilt -= dir * 0.16;
    headOffsetX -= dir * 7.5;
    hemOffsetX -= dir * 2.5;
  }

  const bossScale = input.isBoss ? 1.12 : 1;
  return {
    frontFootX: frontFootX * bossScale,
    frontFootY,
    frontFootTilt,
    backFootX: backFootX * bossScale,
    backFootY,
    backFootTilt,
    hemOffsetX,
    hemOffsetY,
    hemSkewX,
    hemScaleY,
    torsoOffsetX,
    torsoOffsetY,
    torsoTilt,
    torsoSkewX,
    torsoScaleX,
    torsoScaleY,
    headOffsetX,
    headOffsetY,
    headTilt,
    weaponPivotX: weaponPivotX * bossScale,
    weaponPivotY: weaponPivotY * bossScale,
    weaponAngle,
    weaponGlow: clamp(weaponGlow, 0, 1),
    weaponScale: weaponScale * bossScale,
    showWeaponOverlay,
  };
}
