import { DifficultyTier, EnemyArchetype } from '../types';

export const DASH_NEILI_COST = 15;

export interface ComboStageDef {
  step: number;
  label: string;
  windup: number;
  active: number;
  recovery: number;
  range: number;
  arcSpread: number; // full spread in radians
  damageMult: number;
  lungeSpeed: number;
  knockback: number;
  hitstop: number;
  shake: number;
  direction: 1 | -1;
}

export const COMBO_STAGES: ComboStageDef[] = [
  {
    step: 1,
    label: '起手式',
    windup: 0.055,
    active: 0.11,
    recovery: 0.14,
    range: 92,
    arcSpread: 1.55,
    damageMult: 0.9,
    lungeSpeed: 290,
    knockback: 260,
    hitstop: 0.032,
    shake: 0.22,
    direction: 1,
  },
  {
    step: 2,
    label: '横扫千军',
    windup: 0.055,
    active: 0.115,
    recovery: 0.14,
    range: 98,
    arcSpread: 1.75,
    damageMult: 1.05,
    lungeSpeed: 320,
    knockback: 310,
    hitstop: 0.038,
    shake: 0.28,
    direction: -1,
  },
  {
    step: 3,
    label: '流云斜挑',
    windup: 0.065,
    active: 0.12,
    recovery: 0.16,
    range: 108,
    arcSpread: 1.9,
    damageMult: 1.25,
    lungeSpeed: 380,
    knockback: 380,
    hitstop: 0.045,
    shake: 0.36,
    direction: 1,
  },
  {
    step: 4,
    label: '回风绝杀',
    windup: 0.095,
    active: 0.145,
    recovery: 0.25,
    range: 130,
    arcSpread: Math.PI * 1.45,
    damageMult: 1.78,
    lungeSpeed: 470,
    knockback: 680,
    hitstop: 0.07,
    shake: 0.62,
    direction: -1,
  },
];

export interface EnemyArchetypeDef {
  archetype: EnemyArchetype;
  name: string;
  hp: number;
  posture: number;
  speed: number;
  damage: number;
  radius: number;
  mass: number;
  attackRange: number;
  windup: number;
  recovery: number;
  colorPrimary: string;
  colorAccent: string;
  bladeColor: string;
  xpReward: number;
  silverReward: number;
  scoreReward: number;
}

export const ENEMY_ARCHETYPES: Record<EnemyArchetype, EnemyArchetypeDef> = {
  bandit: {
    archetype: 'bandit',
    name: '山贼刀客',
    hp: 68,
    posture: 45,
    speed: 148,
    damage: 13,
    radius: 20,
    mass: 1.0,
    attackRange: 80,
    windup: 0.52,
    recovery: 0.62,
    colorPrimary: '#4a3d33',
    colorAccent: '#b9382c',
    bladeColor: '#d9d2c5',
    xpReward: 22,
    silverReward: 1,
    scoreReward: 100,
  },
  charger: {
    archetype: 'charger',
    name: '铁臂力士',
    hp: 118,
    posture: 75,
    speed: 120,
    damage: 20,
    radius: 25,
    mass: 1.65,
    attackRange: 190,
    windup: 0.68,
    recovery: 0.85,
    colorPrimary: '#36323a',
    colorAccent: '#d98a36',
    bladeColor: '#c9b48d',
    xpReward: 38,
    silverReward: 2,
    scoreReward: 180,
  },
  assassin: {
    archetype: 'assassin',
    name: '暗器影卫',
    hp: 56,
    posture: 35,
    speed: 175,
    damage: 11,
    radius: 18,
    mass: 0.82,
    attackRange: 340,
    windup: 0.55,
    recovery: 0.72,
    colorPrimary: '#202b30',
    colorAccent: '#6fb3b8',
    bladeColor: '#9be7eb',
    xpReward: 32,
    silverReward: 2,
    scoreReward: 150,
  },
  elder_boss: {
    archetype: 'elder_boss',
    name: '玄霜盟主·厉寒洲',
    hp: 360,
    posture: 140,
    speed: 162,
    damage: 22,
    radius: 28,
    mass: 1.9,
    attackRange: 135,
    windup: 0.58,
    recovery: 0.68,
    colorPrimary: '#2c191f',
    colorAccent: '#df4d3f',
    bladeColor: '#ff968a',
    xpReward: 140,
    silverReward: 10,
    scoreReward: 650,
  },
};

export function getNextComboStep(
  currentStep: number,
  comboResetTimer: number
): number {
  if (comboResetTimer <= 0 || currentStep >= COMBO_STAGES.length) {
    return 1;
  }
  return currentStep + 1;
}

export function computeDamage(
  baseDamage: number,
  stageMult: number,
  comboCount: number,
  isCrit: boolean,
  targetStunned: boolean
): number {
  const comboBonus = 1 + Math.min(0.65, comboCount * 0.045);
  const critMult = isCrit ? 1.68 : 1.0;
  const stunMult = targetStunned ? 1.32 : 1.0;
  return Math.max(1, Math.round(baseDamage * stageMult * comboBonus * critMult * stunMult));
}

export function computeMitigatedDamage(rawDamage: number, defensePct: number): number {
  const clampedDefense = Math.min(0.75, Math.max(0, defensePct));
  return Math.max(1, Math.round(Math.max(1, rawDamage) * (1 - clampedDefense)));
}

export interface DifficultyTierConfig {
  tier: DifficultyTier;
  label: string;
  shortLabel: string;
  hpMult: number;
  damageMult: number;
  speedMult: number;
  dropBonus: number;
  rewardMult: number;
  desc: string;
}

export const DIFFICULTY_TIERS: Record<DifficultyTier, DifficultyTierConfig> = {
  1: {
    tier: 1,
    label: '难度一 · 初涉',
    shortLabel: '难度 1',
    hpMult: 1.0,
    damageMult: 1.0,
    speedMult: 1.0,
    dropBonus: 0,
    rewardMult: 1.0,
    desc: '常规江湖试炼，通关后解锁难度二',
  },
  2: {
    tier: 2,
    label: '难度二 · 宗师',
    shortLabel: '难度 2',
    hpMult: 1.55,
    damageMult: 1.32,
    speedMult: 1.12,
    dropBonus: 0.08,
    rewardMult: 1.45,
    desc: '敌势更凶且掉率提升，通关后解锁难度三',
  },
  3: {
    tier: 3,
    label: '难度三 · 绝世',
    shortLabel: '难度 3',
    hpMult: 2.25,
    damageMult: 1.68,
    speedMult: 1.24,
    dropBonus: 0.16,
    rewardMult: 2.0,
    desc: '巅峰死斗，修为银两翻倍且神品掉率大增',
  },
};

export const DIFFICULTY_TIER_LIST: DifficultyTier[] = [1, 2, 3];

export function getDifficultyTierConfig(tier: DifficultyTier): DifficultyTierConfig {
  return DIFFICULTY_TIERS[tier] ?? DIFFICULTY_TIERS[1];
}

export function resolveNextDifficultyTier(
  currentTier: DifficultyTier,
  unlockedDifficulty: DifficultyTier
): DifficultyTier | null {
  if (currentTier >= 3) return null;
  const candidate = (currentTier + 1) as DifficultyTier;
  return unlockedDifficulty >= candidate ? candidate : null;
}

export function getDifficultyMultiplier(
  arenaChapter: number,
  wave: number,
  tier: DifficultyTier = 1
): {
  hp: number;
  damage: number;
  speed: number;
} {
  const c = Math.max(0, arenaChapter - 1);
  const w = Math.max(0, wave - 1);
  const tc = getDifficultyTierConfig(tier);
  const hpBase = 1 + c * 0.45 + c * c * 0.1;
  const dmgBase = 1 + c * 0.25 + c * c * 0.04;
  return {
    hp: Number((hpBase * (1 + w * 0.08) * tc.hpMult).toFixed(2)),
    damage: Number((dmgBase * (1 + w * 0.045) * tc.damageMult).toFixed(2)),
    speed: Number(((1 + Math.min(0.45, c * 0.09 + w * 0.02)) * tc.speedMult).toFixed(2)),
  };
}

export function getEndlessWaveMultiplier(
  wave: number,
  tier: DifficultyTier = 1
): {
  hp: number;
  damage: number;
  speed: number;
} {
  const w = Math.max(0, wave - 1);
  const tc = getDifficultyTierConfig(tier);
  const hpScale = 1 + w * 0.16 + Math.floor(w / 3) * 0.18;
  const dmgScale = 1 + w * 0.09 + Math.floor(w / 4) * 0.08;
  const spdScale = 1 + Math.min(0.45, w * 0.032);
  return {
    hp: Number((hpScale * tc.hpMult).toFixed(2)),
    damage: Number((dmgScale * tc.damageMult).toFixed(2)),
    speed: Number((spdScale * tc.speedMult).toFixed(2)),
  };
}

export function getEndlessBossIndex(wave: number, arenaCount = 6): number {
  const w = Math.max(1, Math.floor(wave));
  const bossCycle = Math.max(0, Math.floor((w - 1) / 3));
  return bossCycle % arenaCount;
}

export function buildEndlessWaveGroups(
  wave: number
): { archetype: EnemyArchetype; count: number }[] {
  const w = Math.max(1, Math.floor(wave));
  const isBossWave = w % 3 === 0;
  const bandits = Math.min(6, 2 + Math.floor(w / 2));
  const assassins = w >= 2 ? Math.min(4, 1 + Math.floor((w - 1) / 2)) : 0;
  const chargers = w >= 3 ? Math.min(4, 1 + Math.floor((w - 3) / 3)) : 0;

  const groups: { archetype: EnemyArchetype; count: number }[] = [];
  if (bandits > 0) groups.push({ archetype: 'bandit', count: bandits });
  if (assassins > 0) groups.push({ archetype: 'assassin', count: assassins });
  if (chargers > 0) groups.push({ archetype: 'charger', count: chargers });
  if (isBossWave) groups.push({ archetype: 'elder_boss', count: 1 });
  return groups;
}

export const CHAPTER_MOB_SILVER_RANGE: readonly [number, number][] = [
  [1, 2],
  [2, 4],
  [4, 7],
  [7, 11],
  [11, 16],
  [16, 24],
];

export const CHAPTER_MINIBOSS_SILVER_RANGE: readonly [number, number][] = [
  [6, 8],
  [12, 16],
  [20, 26],
  [30, 40],
  [44, 58],
  [62, 82],
];

export const CHAPTER_FINAL_BOSS_SILVER_RANGE: readonly [number, number][] = [
  [8, 10],
  [16, 22],
  [28, 36],
  [42, 54],
  [60, 76],
  [85, 110],
];

export const ENEMY_SILVER_DROP_CHANCE = 0.68;

export function rollEnemySilverDrop(opts: {
  isBoss: boolean;
  isFinalBoss?: boolean;
  arenaChapter?: number;
  difficulty?: DifficultyTier;
  rng?: () => number;
}): number {
  const rand = opts.rng ?? Math.random;
  const chapterIdx = Math.max(
    0,
    Math.min(CHAPTER_MOB_SILVER_RANGE.length - 1, Math.floor(opts.arenaChapter ?? 1) - 1)
  );
  const tierCfg = getDifficultyTierConfig(opts.difficulty ?? 1);

  if (!opts.isBoss) {
    if (rand() >= ENEMY_SILVER_DROP_CHANCE) return 0;
    const [minRaw, maxRaw] = CHAPTER_MOB_SILVER_RANGE[chapterIdx];
    const min = Math.max(1, Math.round(minRaw * tierCfg.rewardMult));
    const max = Math.max(min, Math.round(maxRaw * tierCfg.rewardMult));
    return min + Math.floor(rand() * (max - min + 1));
  }

  const [minRaw, maxRaw] = opts.isFinalBoss
    ? CHAPTER_FINAL_BOSS_SILVER_RANGE[chapterIdx]
    : CHAPTER_MINIBOSS_SILVER_RANGE[chapterIdx];
  const min = Math.max(1, Math.round(minRaw * tierCfg.rewardMult));
  const max = Math.max(min, Math.round(maxRaw * tierCfg.rewardMult));
  return min + Math.floor(rand() * (max - min + 1));
}

