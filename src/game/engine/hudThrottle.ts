export interface HudSignatureInput {
  gameState: string;
  gameMode: string;
  sectId: string;
  arenaId: string;
  wave: number;
  enemiesRemaining: number;
  hp: number;
  ghostHp: number;
  neili: number;
  maxHp: number;
  maxNeili: number;
  totalXp: number;
  silver: number;
  combo: number;
  score: number;
  skillCooldown: number;
  secondarySkillCooldown: number;
  heavySkillCooldown: number;
  ultimateCooldown: number;
  dashCooldown: number;
  parryActive: boolean;
  bossHp?: number;
  bossPosture?: number;
  bossEnraged?: boolean;
  nearQiyu: boolean;
  qiyuTriggered: boolean;
  activeNotice: string;
  bagCount: number;
  multiplayerCount: number;
  muted: boolean;
  bgmMuted: boolean;
}

/**
 * Adaptive backing-store DPR cap to keep pixel fill-rate crisp and smooth across
 * high-resolution desktop Retina and mobile screens without GPU/CPU stalling.
 */
export function resolveAdaptiveCanvasDpr(
  rawDpr: number,
  cssWidth: number,
  cssHeight: number
): number {
  const safeRaw = Number.isFinite(rawDpr) && rawDpr > 0 ? rawDpr : 1;
  const area = cssWidth * cssHeight;
  const cap = area > 850_000 ? 1.5 : 1.75;
  return Math.max(1, Math.min(safeRaw, cap));
}

/**
 * Builds a lightweight string signature representing all live HUD values
 * displayed during gameplay so identical ticks skip React reconciliation.
 */
export function computeHudEmitSignature(s: HudSignatureInput): string {
  const qCd = (v: number) => (v > 0.02 ? Math.ceil(v * 10) : 0);
  return [
    s.gameState,
    s.gameMode,
    s.sectId,
    s.arenaId,
    s.wave,
    s.enemiesRemaining,
    Math.round(s.hp),
    Math.round(s.ghostHp),
    Math.round(s.neili),
    Math.round(s.maxHp),
    Math.round(s.maxNeili),
    Math.round(s.totalXp),
    Math.round(s.silver),
    s.combo,
    Math.round(s.score),
    qCd(s.skillCooldown),
    qCd(s.secondarySkillCooldown),
    qCd(s.heavySkillCooldown),
    qCd(s.ultimateCooldown),
    qCd(s.dashCooldown),
    s.parryActive ? 1 : 0,
    s.bossHp !== undefined ? Math.round(s.bossHp) : -1,
    s.bossPosture !== undefined ? Math.round(s.bossPosture) : -1,
    s.bossEnraged ? 1 : 0,
    s.nearQiyu ? 1 : 0,
    s.qiyuTriggered ? 1 : 0,
    s.activeNotice,
    s.bagCount,
    s.multiplayerCount,
    s.muted ? 1 : 0,
    s.bgmMuted ? 1 : 0,
  ].join('|');
}
