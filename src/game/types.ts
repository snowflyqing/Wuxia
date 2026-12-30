export type GameState = 'title' | 'playing' | 'paused' | 'victory' | 'defeat';

export type GameMode = 'story' | 'endless';

export type SectId = 'huashan' | 'wudang' | 'gaibang' | 'emei';

export type ArenaId =
  | 'huashan_peak'
  | 'peach_blossom'
  | 'juxian_hall'
  | 'bright_summit'
  | 'black_wood_cliff'
  | 'shaolin_pavilion';

export type EnemyArchetype = 'bandit' | 'charger' | 'assassin' | 'elder_boss';

export type BossStyle = 'heavy_slash' | 'fan_darts' | 'rush_slam' | 'nova_burst';

export type DifficultyTier = 1 | 2 | 3;

export interface BossProfile {
  name: string;
  title: string;
  style: BossStyle;
  spriteKey?: string;
  colorPrimary: string;
  colorAccent: string;
  bladeColor: string;
  radius: number;
  mass: number;
  hpMult: number;
  postureMult: number;
  damageMult: number;
  speedMult: number;
  windupMult: number;
  recoveryMult: number;
  introNotice: string;
  ultimateName: string;
  ultimateCallout: string;
}

export type AttackPhase = 'idle' | 'windup' | 'active' | 'recovery' | 'parry' | 'stunned';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Obstacle {
  id: string;
  x: number;
  y: number;
  radius: number;
  kind: 'pillar' | 'lantern' | 'rock' | 'pine' | 'brazier';
}

export interface ArenaTheme {
  id: ArenaId;
  name: string;
  subtitle: string;
  chapter: number;
  bgBase: string;
  tileA: string;
  tileB: string;
  borderInk: string;
  accent: string;
  mistColor: string;
  petalColor: string;
  hasPond?: boolean;
  pond?: { x: number; y: number; rx: number; ry: number };
  width: number;
  height: number;
  obstacles: Obstacle[];
  qiyuSpot: Vec2;
  difficultyLabel: string;
  levelRange: [number, number];
  recommendedXp: number;
  recommendedNote: string;
  bossProfile: BossProfile;
  bosses?: (BossProfile & { wave: number })[];
  enemyThemes?: Partial<
    Record<
      Exclude<EnemyArchetype, 'elder_boss'>,
      {
        name: string;
        spriteKey: string;
        colorPrimary: string;
        colorAccent: string;
        bladeColor: string;
      }
    >
  >;
  spawnWaves: { archetype: EnemyArchetype; count: number }[][];
}

export interface SectConfig {
  id: SectId;
  name: string;
  title: string;
  motto: string;
  skillName: string;
  skillType: 'pierce_dash' | 'taiji_vortex' | 'dragon_palm' | 'lotus_slash';
  skillDesc: string;
  neiliCost: number;
  skillCooldown: number;
  weaponName: string;
  weaponKind: 'sword' | 'staff' | 'blade';
  attackStyle: 'melee' | 'ranged';
  robeColor: string;
  sashColor: string;
  accentColor: string;
  bladeColor: string;
  baseHp: number;
  baseNeili: number;
  baseDamage: number;
  baseDefense: number;
  baseSpeed: number;
  critChance: number;
  parryWindow: number;
  dashSpeed: number;
  knockbackMult: number;
}

export interface MeridianNode {
  id: string;
  name: string;
  meridian: 'ren' | 'du' | 'chong' | 'dai';
  meridianLabel: string;
  x: number; // SVG 0-300
  y: number; // SVG 0-420
  cost: number;
  requires?: string;
  effectLabel: string;
  bonuses: Partial<StatModifiers>;
}

export interface StatModifiers {
  maxHpFlat: number;
  maxNeiliFlat: number;
  damagePct: number;
  attackSpeedPct: number;
  moveSpeedPct: number;
  critChanceFlat: number;
  parryWindowFlat: number;
  neiliRegenFlat: number;
  knockbackPct: number;
  dashCooldownPct: number;
  lifestealPct: number;
}

export interface EffectiveStats {
  maxHp: number;
  maxNeili: number;
  damage: number;
  defensePct: number;
  attackSpeed: number;
  moveSpeed: number;
  critChance: number;
  parryWindow: number;
  neiliRegen: number;
  knockbackMult: number;
  dashSpeed: number;
  dashCooldown: number;
  lifestealPct: number;
  hitstopMult: number;
  friction: number;
  enemyHpMult: number;
  enemySpeedMult: number;
  enemyCountMult: number;
  rainMood: boolean;
}

export type QuestKind =
  | 'kills'
  | 'parries'
  | 'combos'
  | 'qiyu'
  | 'boss'
  | 'arena_clear'
  | 'craft_or_enhance'
  | 'meridian_unlock'
  | 'manual_own'
  | 'difficulty_clear';

export type EquipSlot = 'weapon' | 'armor' | 'jade';

export type ItemRarity = 'common' | 'rare' | 'epic' | 'legendary' | 'immortal';

export interface EquipmentItem {
  id: string;
  name: string;
  slot: EquipSlot;
  rarity: ItemRarity;
  level?: number;
  enhanceLevel?: number;
  setId?: string;
  setName?: string;
  baseBonuses?: Partial<StatModifiers>;
  desc: string;
  bladeColor?: string;
  sellSilver: number;
  sellXp: number;
  locked?: boolean;
  bonuses: Partial<StatModifiers>;
}

export interface EquippedSlots {
  weapon: EquipmentItem | null;
  armor: EquipmentItem | null;
  jade: EquipmentItem | null;
}

export interface LootDrop {
  id: string;
  x: number;
  y: number;
  z: number; // vertical bounce height above ground
  vx: number;
  vy: number;
  vz: number;
  kind: 'equipment' | 'elixir' | 'silver' | 'manual_fragment' | 'material';
  item?: EquipmentItem;
  amount?: number;
  fragmentInfo?: {
    manualId: string;
    manualName: string;
    fragmentIndex: 1 | 2 | 3 | 4 | 5;
    key: string;
  };
  materialInfo?: {
    materialId: string;
    name: string;
    short: string;
    rarity: ItemRarity;
    count: number;
    color: string;
    bg: string;
    border: string;
  };
  life: number;
  bobPhase: number;
}

export interface QuestDef {
  id: string;
  chapter: string;
  title: string;
  summary: string;
  kind: QuestKind;
  target: number;
  rewardXp: number;
  rewardSilver: number;
  rewardSectRep: number;
  arenaId?: ArenaId;
  difficultyMin?: DifficultyTier;
  rewardMaterials?: Partial<Record<'iron_sand' | 'cold_steel' | 'xuantie' | 'shenbing_sui', number>>;
  isBounty?: boolean;
}

export interface QuestProgress {
  questId: string;
  progress: number;
  claimed: boolean;
}

export interface QiyuChoice {
  id: string;
  label: string;
  detail: string;
  xpGain: number;
  silverGain: number;
  hpDelta: number;
  equipDropChance?: number;
  equipDropForgeBias?: boolean;
  hpLossChance?: number;
  hpLossRange?: [number, number];
  neiliRefill?: boolean;
  buffLabel?: string;
  spawnAmbush?: boolean;
  permanentBonus?: Partial<StatModifiers>;
}

export interface QiyuEventDef {
  id: string;
  title: string;
  location: string;
  prose: string;
  choices: QiyuChoice[];
}

export interface WuxiaModConfig {
  id: string;
  name: string;
  author: string;
  version: string;
  description: string;
  enabled?: boolean;
  builtIn?: boolean;
  physics?: {
    frictionMult?: number;
    knockbackMult?: number;
    hitstopMult?: number;
  };
  combat?: {
    playerDamageMult?: number;
    attackSpeedMult?: number;
    parryWindowBonus?: number;
    critChanceBonus?: number;
    enemyHpMult?: number;
    enemySpeedMult?: number;
    enemyCountMult?: number;
  };
  visual?: {
    rainMood?: boolean;
    petalBoost?: boolean;
  };
}

export interface ActorPhysics {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  mass: number;
  facing: number;
}

export interface SlashArcEffect {
  x: number;
  y: number;
  angle: number;
  arcSpread: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  isHeavy: boolean;
  direction: 1 | -1;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

export interface BreakableProp {
  id: string;
  x: number;
  y: number;
  radius: number;
  kind: 'crate' | 'jar';
  hp: number;
  hitFlashTimer?: number;
}

export interface GroundWave {
  id: string;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  speed: number;
  thickness: number;
  damage: number;
  color: string;
  hitPlayer: boolean;
  jumpedOver: boolean;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
  isCrit?: boolean;
}

export interface Projectile {
  id: string;
  ownerId: string;
  isPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  color: string;
  kind: 'dart' | 'qi_wave';
  knockback?: number;
  hitIds?: Set<string>;
  slowDuration?: number;
  postureMult?: number;
  bonusVsStunned?: number;
  isSkill?: boolean;
}

export interface BaguaArrayEffect {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  pulseTimer: number;
  pulsesLeft: number;
  rotation: number;
  color: string;
}

export interface Afterimage {
  x: number;
  y: number;
  z?: number;
  facing: number;
  facingRight?: boolean;
  spriteKey?: string;
  color: string;
  life: number;
  maxLife: number;
  scale?: number;
}

export interface SilkPoint {
  x: number;
  y: number;
}

export interface ActorEntity extends ActorPhysics {
  name: string;
  isPlayer: boolean;
  isRemote?: boolean;
  archetype?: EnemyArchetype;
  sectId?: SectId;
  hp: number;
  maxHp: number;
  neili: number;
  maxNeili: number;
  posture: number;
  maxPosture: number;
  phase: AttackPhase;
  phaseTimer: number;
  comboStep: number;
  comboResetTimer: number;
  attackCooldown: number;
  skillCooldown: number;
  secondarySkillCooldown?: number;
  heavySkillCooldown?: number;
  ultimateCooldown?: number;
  dashCooldown: number;
  dashTimer: number;
  invulnTimer: number;
  hitFlashTimer: number;
  parrySuccessTimer: number;
  squashX: number;
  squashY: number;
  squashVelX?: number;
  squashVelY?: number;
  z?: number;
  vz?: number;
  visualTilt?: number;
  visualSkewX?: number;
  visualOffsetX?: number;
  visualOffsetY?: number;
  visualPhaseTotal?: number;
  visualPhaseName?: AttackPhase;
  visualPoseArc?: 'none' | 'overhead' | 'cross' | 'rising' | 'spin' | 'parry';
  isDiving?: boolean;
  visualBob?: number;
  visualScaleX?: number;
  visualScaleY?: number;
  visualFacingScale?: number;
  turnTargetRight?: boolean;
  turnHeadRight?: boolean;
  turnTorsoRight?: boolean;
  turnHemRight?: boolean;
  turnElapsed?: number;
  turnDir?: 1 | -1;
  turnPulse?: number;
  turnSkewX?: number;
  turnScaleX?: number;
  turnScaleY?: number;
  lastStrideSign?: number;
  moveBlend?: number;
  stepDustAccum?: number;
  walkPhase: number;
  aiTimer: number;
  aiStrafeDir: 1 | -1;
  hasHitCurrentSwing: Set<string>;
  dead: boolean;
  deathTimer: number;
  colorPrimary: string;
  colorAccent: string;
  bladeColor: string;
  silk: SilkPoint[];
  telegraphType?: 'slash' | 'charge' | 'ranged' | 'slam' | 'ultimate';
  telegraphTargetAngle?: number;
  telegraphLength?: number;
  telegraphRadius?: number;
  bossStyle?: BossStyle;
  bossSpriteKey?: string;
  enemySpriteKey?: string;
  bossPatternIndex?: number;
  bossEnraged?: boolean;
  bossDamageMult?: number;
  bossSpeedMult?: number;
  bossWindupMult?: number;
  bossRecoveryMult?: number;
  bossUltimateStepsLeft?: number;
  bossUltimateTimer?: number;
  bossUltimateName?: string;
  bossTitle?: string;
  emoteText?: string;
  emoteTimer?: number;
  burnTimer?: number;
  burnTickTimer?: number;
  counterFlashTimer?: number;
  isPhantomClone?: boolean;
  slowTimer?: number;
  hasteTimer?: number;
}

export interface SaveProgress {
  sectId: SectId;
  xp: number;
  totalXp: number;
  silver: number;
  sectRep: number;
  unlockedMeridians: string[];
  questProgress: QuestProgress[];
  bestCombo: number;
  bestScore: number;
  bestEndlessWave: number;
  playerName: string;
  gameMode: GameMode;
  arenaIndex: number;
  difficulty: DifficultyTier;
  unlockedDifficulty: DifficultyTier;
  clearedArenas: string[];
  clearedArenaDifficulties: Record<string, DifficultyTier[]>;
  usedQiyuArenas: string[];
  qiyuCount: number;
  totalKills: number;
  totalParries: number;
  qiyuBonuses: Partial<StatModifiers>;
  activeModIds: string[];
  customMods: WuxiaModConfig[];
  equipped: EquippedSlots;
  inventory: EquipmentItem[];
  manualFragments: Record<string, number>;
  ownedManualIds: string[];
  equippedManualId: string | null;
  materials: Record<string, number>;
}

export interface DeathPenaltyReport {
  silverLost: number;
  droppedItem: EquipmentItem | null;
  droppedFrom: 'inventory' | 'equipped' | null;
}

export interface HudSnapshot {
  gameState: GameState;
  gameMode: GameMode;
  sectId: SectId;
  arenaId: ArenaId;
  arenaName: string;
  arenaSubtitle: string;
  wave: number;
  totalWaves: number;
  enemiesRemaining: number;
  hp: number;
  maxHp: number;
  ghostHp: number;
  neili: number;
  maxNeili: number;
  xp: number;
  totalXp: number;
  silver: number;
  sectRep: number;
  realmLabel: string;
  combatPower: number;
  combatPowerTier: string;
  combo: number;
  bestCombo: number;
  score: number;
  bestScore: number;
  bestEndlessWave: number;
  damageTaken: number;
  elapsedTime: number;
  parryCount: number;
  killCount: number;
  skillCooldown: number;
  skillMaxCooldown: number;
  secondarySkillName: string;
  secondarySkillCooldown: number;
  secondarySkillMaxCooldown: number;
  secondarySkillNeiliCost: number;
  secondarySkillColor: string;
  heavySkillName: string;
  heavySkillCooldown: number;
  heavySkillMaxCooldown: number;
  heavySkillNeiliCost: number;
  heavySkillColor: string;
  ultimateName: string | null;
  ultimateDesc: string | null;
  ultimateColor: string | null;
  ultimateNeiliCost: number;
  ultimateCooldown: number;
  ultimateMaxCooldown: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  dashNeiliCost: number;
  parryActive: boolean;
  neiliCost: number;
  skillName: string;
  difficultyLabel: string;
  difficultyTier: DifficultyTier;
  difficultyTierLabel: string;
  unlockedDifficulty: DifficultyTier;
  lastUnlockedDifficulty?: DifficultyTier | null;
  lastDeathPenalty?: DeathPenaltyReport | null;
  bossName?: string;
  bossTitle?: string;
  bossEnraged?: boolean;
  bossHp?: number;
  bossMaxHp?: number;
  bossPosture?: number;
  bossMaxPosture?: number;
  nearQiyu: boolean;
  qiyuTriggered: boolean;
  activeNotice: string;
  muted: boolean;
  bgmMuted: boolean;
  multiplayerConnected: boolean;
  multiplayerRoom: string;
  multiplayerCount: number;
  multiplayerPlayers: RemotePlayerMeta[];
  chatMessages: ChatMessage[];
  aiSparringActive: boolean;
  saveProgress: SaveProgress;
  bagCount: number;
  endlessBoonIds?: string[];
}

export interface RemotePlayerMeta {
  id: string;
  name: string;
  sectId: SectId;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  facing: number;
  phase: AttackPhase;
  comboStep: number;
  isBot?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  timestamp: number;
  isSystem?: boolean;
}
