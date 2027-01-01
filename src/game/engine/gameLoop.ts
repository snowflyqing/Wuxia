import { ARENAS } from '../data/arenas';
import {
  ENEMY_ELIXIR_DROP_THRESHOLD,
  ENEMY_EQUIPMENT_DROP_CHANCE,
  RARITY_META,
  createEmptyEquipped,
  rebalanceEquipmentItem,
  rollEquipmentDrop,
} from '../data/equipment';
import {
  UltimateManualDef,
  getManualById,
  rollFinalBossManualFragment,
  synthesizeManual as synthesizeManualPure,
} from '../data/manuals';
import {
  MATERIAL_BY_ID,
  addMaterial,
  applyEnhancementToItem,
  canAffordMaterials,
  consumeMaterials,
  getCraftRecipe,
  getEnhanceRecipe,
  getSalvageMaterialId,
  rollCraftedRarity,
  rollMaterialDrop,
} from '../data/materials';
import {
  EMPTY_MODIFIERS,
  applyMeridianUnlock,
  mergeStatModifiers,
  sumUnlockedMeridianCosts,
} from '../data/meridians';
import {
  ENDLESS_BOON_BY_ID,
  EndlessBoonDef,
  compileEndlessBoonEffects,
  rollEndlessBoonChoices,
} from '../data/endlessBoons';
import {
  computeEquipmentResonance,
  evaluateGroundWaveHit,
  resolveBossTrait,
} from '../data/gameplayContent';
import { rollImmortalSetDrop } from '../data/immortalSets';
import { BUILT_IN_MODS } from '../data/mods';
import { QIYU_EVENTS } from '../data/quests';
import {
  claimQuestInSave,
  formatRewardMaterials,
  incrementQuestProgressList,
  normalizeQuestProgress,
  syncRetroactiveQuestProgress,
} from './questSystem';
import {
  computeCombatNeiliGain,
  getSectExtraSkills,
} from '../data/sectSkills';
import { SECTS, getRealmLabel } from '../data/sects';
import { getPlayerLevel, ARENA_LEVEL_REQUIREMENTS } from './levelSystem';
import {
  ActorEntity,
  Afterimage,
  ArenaTheme,
  BaguaArrayEffect,
  BreakableProp,
  ChatMessage,
  DeathPenaltyReport,
  DifficultyTier,
  EffectiveStats,
  EnemyArchetype,
  EquipSlot,
  EquipmentItem,
  EquippedSlots,
  FloatingText,
  GameMode,
  GameState,
  GroundWave,
  HudSnapshot,
  ItemRarity,
  LootDrop,
  Projectile,
  QiyuChoice,
  QiyuEventDef,
  RemotePlayerMeta,
  SaveProgress,
  SectId,
  ShockwaveRing,
  SilkPoint,
  SlashArcEffect,
  WuxiaModConfig,
} from '../types';
import { WuxiaAudio } from './audio';
import { applyDeathPenalty } from './deathPenalty';
import { createEmptyEndlessMaterials } from './endlessEquipment';
import {
  hasUsedArenaQiyu,
  markArenaQiyuUsed,
  pickRandomQiyuEvent,
  resolveQiyuOutcome,
} from './qiyu';
import {
  COMBO_STAGES,
  DASH_NEILI_COST,
  ENEMY_ARCHETYPES,
  buildEndlessWaveGroups,
  computeDamage,
  computeMitigatedDamage,
  getDifficultyMultiplier,
  getDifficultyTierConfig,
  getEndlessBossIndex,
  getEndlessWaveMultiplier,
  getNextComboStep,
  resolveNextDifficultyTier,
  rollEnemySilverDrop,
} from './combat';
import { EngineEventBus, compileEffectiveStats } from './modEngine';
import { computeCombatPower } from './combatPower';
import { computeHudEmitSignature, resolveAdaptiveCanvasDpr } from './hudThrottle';
import { JianghuNetworkClient } from './network';
import { ParticlePool } from './particles';
import {
  applyImpulse,
  canParryDirection,
  clamp,
  clampCameraToBounds,
  computeCameraLead,
  computeHarmonicCameraShake,
  distSq,
  integratePhysics,
  isTargetInBladeArc,
  normalizeVec,
  resolveActorPairCollision,
  resolveArenaBounds,
  resolveMovementInput,
  resolveObstacleCollision,
  stepLocomotionVelocity,
  stepVerticalArc,
} from './physics';
import {
  createTurnPivotState,
  resolveFacingRightWithHysteresis,
  stepTurnPivotState,
} from './turnPivot';
import {
  canCancelForDefense,
  computeAntiOverlapTextY,
  resolvePlayerFacing,
} from './combatFeel';
import { computeActorCombatPose } from './combatPose';
import { resolveActorSpriteKey } from './pixelSprites';
import { renderGameFrame } from './renderer';
import { computeResponsiveCameraZoom } from './viewport';
import { parseAndValidateSaveImport } from './saveCodec';

const SAVE_KEY = 'jianying_jianghu_save_v1';
const MAX_CONCURRENT_ATTACKERS = 2;

export function createDefaultSave(): SaveProgress {
  return {
    sectId: 'huashan',
    xp: 60,
    totalXp: 60,
    silver: 90,
    sectRep: 10,
    unlockedMeridians: [],
    questProgress: normalizeQuestProgress([]),
    bestCombo: 0,
    bestScore: 0,
    bestEndlessWave: 0,
    playerName: '江湖少侠',
    gameMode: 'story',
    arenaIndex: 0,
    difficulty: 1,
    unlockedDifficulty: 1,
    clearedArenas: [],
    clearedArenaDifficulties: {},
    usedQiyuArenas: [],
    qiyuCount: 0,
    totalKills: 0,
    totalParries: 0,
    qiyuBonuses: { ...EMPTY_MODIFIERS },
    activeModIds: [],
    customMods: [],
    equipped: createEmptyEquipped(),
    inventory: [
      {
        id: 'starter_sword_1',
        name: '青钢长剑',
        slot: 'weapon',
        rarity: 'common',
        level: 1,
        desc: '铸造精良的江湖制式长剑，轻便顺手。',
        bladeColor: '#dce2e6',
        sellSilver: 18,
        sellXp: 12,
        bonuses: { damagePct: 0.04 },
      },
      {
        id: 'starter_jade_1',
        name: '翡翠玲珑佩',
        slot: 'jade',
        rarity: 'rare',
        level: 1,
        desc: '色泽澄澈，行功周天事半功倍。',
        sellSilver: 36,
        sellXp: 24,
        bonuses: { maxNeiliFlat: 15, neiliRegenFlat: 1.2 },
      },
    ],
    manualFragments: {},
    ownedManualIds: [],
    equippedManualId: null,
    materials: {
      iron_sand: 4,
      cold_steel: 2,
      xuantie: 0,
      shenbing_sui: 0,
    },
  };
}

function loadSave(): SaveProgress {
  if (typeof window === 'undefined') return createDefaultSave();
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveProgress>;
    const def = createDefaultSave();
    const unlockedMeridians = Array.isArray(parsed.unlockedMeridians)
      ? parsed.unlockedMeridians.filter((id): id is string => typeof id === 'string')
      : [];
    const xp =
      typeof parsed.xp === 'number' && Number.isFinite(parsed.xp) ? Math.max(0, parsed.xp) : def.xp;
    const totalXp =
      typeof parsed.totalXp === 'number' && Number.isFinite(parsed.totalXp)
        ? Math.max(xp, parsed.totalXp)
        : xp + sumUnlockedMeridianCosts(unlockedMeridians);
    return {
      ...def,
      ...parsed,
      sectId: parsed.sectId && SECTS[parsed.sectId] ? parsed.sectId : def.sectId,
      xp,
      totalXp,
      unlockedMeridians,
      questProgress: syncRetroactiveQuestProgress({
        ...def,
        ...parsed,
        unlockedMeridians,
        questProgress: normalizeQuestProgress(parsed.questProgress),
        clearedArenas: Array.isArray(parsed.clearedArenas)
          ? parsed.clearedArenas.filter((id): id is string => typeof id === 'string')
          : [],
        clearedArenaDifficulties:
          parsed.clearedArenaDifficulties && typeof parsed.clearedArenaDifficulties === 'object'
            ? parsed.clearedArenaDifficulties
            : {},
        usedQiyuArenas: Array.isArray(parsed.usedQiyuArenas)
          ? parsed.usedQiyuArenas.filter((id): id is string => typeof id === 'string')
          : [],
      }),
      difficulty:
        parsed.difficulty === 2 || parsed.difficulty === 3 ? parsed.difficulty : 1,
      unlockedDifficulty:
        parsed.unlockedDifficulty === 2 || parsed.unlockedDifficulty === 3
          ? parsed.unlockedDifficulty
          : 1,
      clearedArenas: Array.isArray(parsed.clearedArenas)
        ? parsed.clearedArenas.filter((id): id is string => typeof id === 'string')
        : [],
      clearedArenaDifficulties:
        parsed.clearedArenaDifficulties && typeof parsed.clearedArenaDifficulties === 'object'
          ? parsed.clearedArenaDifficulties
          : {},
      usedQiyuArenas: Array.isArray(parsed.usedQiyuArenas)
        ? parsed.usedQiyuArenas.filter((id): id is string => typeof id === 'string')
        : [],
      bestEndlessWave:
        typeof parsed.bestEndlessWave === 'number' && parsed.bestEndlessWave >= 0
          ? Math.floor(parsed.bestEndlessWave)
          : 0,
      playerName:
        typeof parsed.playerName === 'string' && parsed.playerName.trim().length > 0
          ? parsed.playerName.trim().slice(0, 20)
          : '江湖少侠',
      gameMode: parsed.gameMode === 'endless' ? 'endless' : 'story',
      qiyuBonuses: { ...EMPTY_MODIFIERS, ...(parsed.qiyuBonuses ?? {}) },
      activeModIds: Array.isArray(parsed.activeModIds) ? parsed.activeModIds : [],
      customMods: Array.isArray(parsed.customMods) ? parsed.customMods : [],
      equipped: (() => {
        const merged = { ...createEmptyEquipped(), ...(parsed.equipped ?? {}) };
        return {
          weapon: merged.weapon ? rebalanceEquipmentItem(merged.weapon) : null,
          armor: merged.armor ? rebalanceEquipmentItem(merged.armor) : null,
          jade: merged.jade ? rebalanceEquipmentItem(merged.jade) : null,
        };
      })(),
      inventory: Array.isArray(parsed.inventory)
        ? parsed.inventory
            .filter((it) => (it?.slot as string) !== 'manual')
            .map((it) => rebalanceEquipmentItem(it))
        : def.inventory,
      manualFragments:
        parsed.manualFragments && typeof parsed.manualFragments === 'object'
          ? parsed.manualFragments
          : {},
      ownedManualIds: Array.isArray(parsed.ownedManualIds)
        ? parsed.ownedManualIds.filter((id): id is string => typeof id === 'string')
        : [],
      equippedManualId:
        typeof parsed.equippedManualId === 'string' && getManualById(parsed.equippedManualId)
          ? parsed.equippedManualId
          : null,
      materials: (() => {
        const raw =
          parsed.materials && typeof parsed.materials === 'object' ? parsed.materials : {};
        return {
          iron_sand: typeof raw.iron_sand === 'number' ? Math.max(0, Math.floor(raw.iron_sand)) : 0,
          cold_steel: typeof raw.cold_steel === 'number' ? Math.max(0, Math.floor(raw.cold_steel)) : 0,
          xuantie: typeof raw.xuantie === 'number' ? Math.max(0, Math.floor(raw.xuantie)) : 0,
          shenbing_sui:
            typeof raw.shenbing_sui === 'number' ? Math.max(0, Math.floor(raw.shenbing_sui)) : 0,
        };
      })(),
    };
  } catch {
    return createDefaultSave();
  }
}

function persistSave(save: SaveProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // ignore storage quota errors
  }
}

function makeSilkChain(x: number, y: number, len = 6): SilkPoint[] {
  return Array.from({ length: len }, (_, i) => ({ x: x - i * 6, y }));
}

export interface GameLoopCallbacks {
  onHudUpdate: (snap: HudSnapshot) => void;
  onQiyuOpen: (ev: QiyuEventDef) => void;
  onEndlessBoonOpen?: (choices: EndlessBoonDef[]) => void;
  onModalShortcut?: (
    modal: 'meridian' | 'quest' | 'multiplayer' | 'mod' | 'bag' | 'drive' | 'leaderboard' | null
  ) => void;
}

export class JianghuGameLoop {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cb: GameLoopCallbacks;
  private resizeObs: ResizeObserver | null = null;
  private rafId: number | null = null;
  private lastFrameTime = 0;

  readonly audio = new WuxiaAudio();
  readonly bus = new EngineEventBus();
  private particles = new ParticlePool(340);
  private network: JianghuNetworkClient;

  private save: SaveProgress;
  private stats: EffectiveStats;
  private arena: ArenaTheme;
  private gameState: GameState = 'title';
  private modalPaused = false;

  private player: ActorEntity;
  private enemies: ActorEntity[] = [];
  private remoteActors: Map<string, ActorEntity> = new Map();
  private remoteMeta: RemotePlayerMeta[] = [];
  private chatMessages: ChatMessage[] = [];
  private mpConnected = false;
  private mpRoom = '';
  private aiSparringActive = false;

  private projectiles: Projectile[] = [];
  private lootDrops: LootDrop[] = [];
  private breakableProps: BreakableProp[] = [];
  private groundWaves: GroundWave[] = [];
  private lootMagnetAll = false;
  private slashes: SlashArcEffect[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private afterimages: Afterimage[] = [];
  private floatingTexts: FloatingText[] = [];
  private endlessBoonIds: string[] = [];
  private pendingEndlessNextWave = false;
  private aerialSlamPending = false;
  private emeiHealCooldown = 0;
  private baguaArrays: BaguaArrayEffect[] = [];

  private wave = 1;
  private waveClearDelay = 0;
  private combo = 0;
  private comboTimer = 0;
  private score = 0;
  private damageTaken = 0;
  private elapsedTime = 0;
  private parryCount = 0;
  private killCount = 0;
  private ghostHp = 115;
  private qiyuTriggered = false;
  private activeNotice = '';
  private noticeTimer = 0;
  private lastUnlockedDifficulty: DifficultyTier | null = null;
  private lastDeathPenalty: DeathPenaltyReport | null = null;

  private hitstopTimer = 0;
  private trauma = 0;
  private cameraX = 740;
  private cameraY = 490;
  private camLeadX = 0;
  private camLeadY = 0;
  private camKickX = 0;
  private camKickY = 0;
  private camZoomOffset = 0;
  private afterimageTimer = 0;
  private lastBrakingDustAt = 0;
  private worldTime = 0;
  private lastHudEmit = 0;
  private lastHudSignature = '';
  private petalSpawnTimer = 0;
  private defeatDelay = 0;
  private pendingEndState: 'victory' | 'defeat' | null = null;
  private idCounter = 1;

  // Input hub
  private heldKeys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private pointerX = 720;
  private pointerY = 450;
  private pointerActive = false;
  private lastPointerMoveAge = 99;
  private lastAttackWindupTotal = 0;
  private currentSwingRiposte = false;
  private bufferedAttack = 0;
  private bufferedSkill = 0;
  private bufferedSecondarySkill = 0;
  private bufferedHeavySkill = 0;
  private bufferedUltimate = 0;
  private bufferedParry = 0;
  private bufferedDash = 0;

  private width = 1440;
  private height = 900;

  // Endless mode resource isolation: story gear, silver, materials, XP/level, and meridians cannot be brought in or out
  private endlessEquipped: EquippedSlots = createEmptyEquipped();
  private endlessInventory: EquipmentItem[] = [];
  private endlessSilver = 0;
  private endlessMaterials: Record<string, number> = createEmptyEndlessMaterials();
  private endlessXp = 0;
  private endlessTotalXp = 0;
  private endlessUnlockedMeridians: string[] = [];

  private resetEndlessState(): void {
    this.endlessEquipped = createEmptyEquipped();
    this.endlessInventory = [];
    this.endlessSilver = 0;
    this.endlessMaterials = createEmptyEndlessMaterials();
    this.endlessXp = 0;
    this.endlessTotalXp = 0;
    this.endlessUnlockedMeridians = [];
  }

  private isEndlessActive(): boolean {
    return this.save.gameMode === 'endless' && this.gameState !== 'title';
  }

  private getActiveEquipped(): EquippedSlots {
    return this.isEndlessActive() ? this.endlessEquipped : this.save.equipped;
  }

  private getActiveInventory(): EquipmentItem[] {
    return this.isEndlessActive() ? this.endlessInventory : this.save.inventory;
  }

  private getActiveSilver(): number {
    return this.isEndlessActive() ? this.endlessSilver : this.save.silver;
  }

  private getActiveMaterials(): Record<string, number> {
    return this.isEndlessActive() ? this.endlessMaterials : this.save.materials;
  }

  private getActiveXp(): number {
    return this.isEndlessActive() ? this.endlessXp : this.save.xp;
  }

  private getActiveTotalXp(): number {
    return Math.max(
      this.getActiveXp(),
      this.isEndlessActive() ? this.endlessTotalXp : (this.save.totalXp ?? this.save.xp)
    );
  }

  private getActiveUnlockedMeridians(): string[] {
    return this.isEndlessActive() ? this.endlessUnlockedMeridians : this.save.unlockedMeridians;
  }

  private getEffectiveSaveForCombat(): SaveProgress {
    return {
      ...this.save,
      xp: this.getActiveXp(),
      totalXp: this.getActiveTotalXp(),
      unlockedMeridians: this.getActiveUnlockedMeridians(),
      silver: this.getActiveSilver(),
      materials: this.getActiveMaterials(),
      equipped: this.getActiveEquipped(),
      inventory: this.getActiveInventory(),
    };
  }

  constructor(canvas: HTMLCanvasElement, cb: GameLoopCallbacks) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;
    this.cb = cb;

    this.save = loadSave();
    this.arena = ARENAS[clamp(this.save.arenaIndex, 0, ARENAS.length - 1)];
    this.qiyuTriggered = hasUsedArenaQiyu(this.save.usedQiyuArenas, this.arena.id);
    this.stats = compileEffectiveStats(this.save, this.getAllMods());
    this.player = this.createPlayerEntity();
    this.ghostHp = this.player.maxHp;
    this.cameraX = this.player.x;
    this.cameraY = this.player.y;

    this.network = new JianghuNetworkClient({
      onStatus: (connected, room, players) => {
        this.mpConnected = connected;
        this.mpRoom = room;
        this.remoteMeta = players;
        this.syncRemoteActors(players);
        this.emitHud(true);
      },
      onChat: (msg) => {
        this.chatMessages = [...this.chatMessages.slice(-24), msg];
        if (!msg.isSystem) {
          for (const actor of this.remoteActors.values()) {
            if (actor.name === msg.sender) {
              actor.emoteText = msg.text;
              actor.emoteTimer = 3.2;
            }
          }
          if (msg.sender === SECTS[this.save.sectId].name || msg.sender === '执剑侠客') {
            this.player.emoteText = msg.text;
            this.player.emoteTimer = 3.2;
          }
        }
        this.emitHud(true);
      },
      onRemoteAction: (payload) => {
        const actor = this.remoteActors.get(payload.id);
        if (!actor) return;
        actor.facing = payload.facing;
        actor.comboStep = payload.comboStep;
        if (payload.action === 'slash') {
          const st = COMBO_STAGES[(payload.comboStep - 1) % COMBO_STAGES.length];
          this.slashes.push({
            x: actor.x,
            y: actor.y,
            angle: payload.facing,
            arcSpread: st.arcSpread,
            radius: st.range,
            life: 0.2,
            maxLife: 0.2,
            color: actor.bladeColor,
            isHeavy: payload.comboStep === 4,
            direction: st.direction,
          });
        } else if (payload.action === 'parry') {
          actor.phase = 'parry';
          actor.phaseTimer = 0.24;
        }
      },
      onRemoteHit: (payload) => {
        if (payload.targetId === this.network.getClientId() && this.gameState === 'playing') {
          if (this.player.phase === 'parry') {
            this.triggerPerfectParry(this.player.x, this.player.y, payload.attackerId);
          } else if (this.player.invulnTimer <= 0) {
            this.applyPlayerDamage(payload.damage, payload.knockAngle, 320);
          }
        }
      },
    });

    this.bindEvents();
    this.syncBodyDataset();
    this.emitHud(true);
  }

  getAllMods(): WuxiaModConfig[] {
    return [...BUILT_IN_MODS, ...this.save.customMods];
  }

  startLoop(): void {
    if (this.rafId !== null) return;
    this.handleResize();
    this.render();
    this.lastFrameTime = performance.now();
    const tick = (now: number) => {
      const rawDt = (now - this.lastFrameTime) / 1000;
      this.lastFrameTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      this.update(dt, now);
      if (this.gameState === 'playing' && !this.modalPaused) {
        this.render();
      }
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  destroy(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObs?.disconnect();
    this.unbindEvents();
    this.audio.destroy();
    this.network.disconnect();
    this.bus.clear();
  }

  private createPlayerEntity(): ActorEntity {
    const sect = SECTS[this.save.sectId];
    const startX = this.arena.width * 0.5;
    const startY = this.arena.height * 0.5 + 140;
    return {
      id: 'player',
      name: sect.name + '弟子',
      isPlayer: true,
      sectId: this.save.sectId,
      x: startX,
      y: startY,
      vx: 0,
      vy: 0,
      radius: 20,
      mass: 1.05,
      facing: -Math.PI * 0.5,
      hp: this.stats.maxHp,
      maxHp: this.stats.maxHp,
      neili: this.stats.maxNeili,
      maxNeili: this.stats.maxNeili,
      posture: 100,
      maxPosture: 100,
      phase: 'idle',
      phaseTimer: 0,
      comboStep: 0,
      comboResetTimer: 0,
      attackCooldown: 0,
      skillCooldown: 0,
      dashCooldown: 0,
      dashTimer: 0,
      invulnTimer: 0,
      hitFlashTimer: 0,
      parrySuccessTimer: 0,
      squashX: 1,
      squashY: 1,
      walkPhase: 0,
      aiTimer: 0,
      aiStrafeDir: 1,
      hasHitCurrentSwing: new Set(),
      dead: false,
      deathTimer: 0,
      colorPrimary: sect.robeColor,
      colorAccent: sect.sashColor,
      bladeColor: this.getActiveEquipped().weapon?.bladeColor ?? sect.bladeColor,
      silk: makeSilkChain(startX, startY, 7),
    };
  }

  private syncBodyDataset(): void {
    if (typeof document === 'undefined') return;
    if (this.gameState === 'victory' || this.gameState === 'defeat') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = this.gameState;
    }
  }

  startGame(arenaIndex?: number, mode?: GameMode): void {
    this.audio.unlock();
    if (typeof arenaIndex === 'number') {
      this.save.arenaIndex = clamp(arenaIndex, 0, ARENAS.length - 1);
    }
    if (mode === 'story' || mode === 'endless') {
      this.save.gameMode = mode;
    }
    if (this.save.gameMode === 'endless') {
      // Endless mode isolation: cannot bring story gear, silver, materials, XP/level, or meridians in
      this.resetEndlessState();
    }
    persistSave(this.save);
    this.arena = ARENAS[clamp(this.save.arenaIndex, 0, ARENAS.length - 1)];
    this.gameState = 'playing';
    this.audio.setBossIntensity(false);
    this.audio.setAmbientScene(this.arena.id, true, false);
    this.stats = compileEffectiveStats(this.getEffectiveSaveForCombat(), this.getAllMods());
    this.player = this.createPlayerEntity();
    this.ghostHp = this.player.maxHp;
    this.cameraX = this.player.x;
    this.cameraY = this.player.y;

    this.enemies = [];
    this.projectiles = [];
    this.lootDrops = [];
    this.slashes = [];
    this.shockwaves = [];
    this.afterimages = [];
    this.floatingTexts = [];
    this.particles.clear();

    this.wave = 1;
    this.waveClearDelay = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.score = 0;
    this.damageTaken = 0;
    this.elapsedTime = 0;
    this.parryCount = 0;
    this.killCount = 0;
    this.qiyuTriggered = hasUsedArenaQiyu(this.save.usedQiyuArenas, this.arena.id);
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.defeatDelay = 0;
    this.pendingEndState = null;
    this.lastUnlockedDifficulty = null;
    this.lastDeathPenalty = null;
    this.modalPaused = false;
    this.aiSparringActive = false;

    this.heldKeys.clear();
    this.bufferedAttack = 0;
    this.bufferedSkill = 0;
    this.bufferedSecondarySkill = 0;
    this.bufferedHeavySkill = 0;
    this.bufferedUltimate = 0;
    this.bufferedParry = 0;
    this.bufferedDash = 0;
    this.lastPointerMoveAge = 99;
    this.lastAttackWindupTotal = 0;
    this.currentSwingRiposte = false;
    this.aerialSlamPending = false;
    this.emeiHealCooldown = 0;
    this.baguaArrays = [];
    this.pendingEndlessNextWave = false;
    this.endlessBoonIds = [];
    this.breakableProps = [];
    this.groundWaves = [];
    this.player.parrySuccessTimer = 0;
    this.player.secondarySkillCooldown = 0;
    this.player.heavySkillCooldown = 0;
    this.player.hasteTimer = 0;
    this.player.ultimateCooldown = 0;

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    this.syncBodyDataset();
    this.spawnWave(this.wave);
    this.showNotice(
      this.save.gameMode === 'endless'
        ? '无尽江湖试炼开启！每三阵迎战宗师，坚守越多波次排名越高！'
        : this.qiyuTriggered
          ? '山风起处，群敌已至 · 本图石碑奇遇已探寻（每图限 1 次）'
          : '山风起处，群敌已至 · 金色罗盘指引石碑奇遇'
    );
    this.emitHud(true);
  }

  setGameMode(mode: GameMode): void {
    this.save.gameMode = mode;
    persistSave(this.save);
    this.emitHud(true);
  }

  setPlayerName(name: string): void {
    const cleaned = name.trim().slice(0, 20) || '江湖少侠';
    this.save.playerName = cleaned;
    persistSave(this.save);
    this.emitHud(true);
  }

  importSaveProgress(rawJson: string): { ok: boolean; error?: string } {
    const res = parseAndValidateSaveImport(rawJson, createDefaultSave());
    if (!res.ok) return { ok: false, error: res.error };
    this.save = res.save;
    persistSave(this.save);
    this.arena = ARENAS[clamp(this.save.arenaIndex, 0, ARENAS.length - 1)];
    this.qiyuTriggered = hasUsedArenaQiyu(this.save.usedQiyuArenas, this.arena.id);
    this.stats = compileEffectiveStats(this.getEffectiveSaveForCombat(), this.getAllMods());
    this.player.sectId = this.save.sectId;
    this.player.maxHp = this.stats.maxHp;
    this.player.maxNeili = this.stats.maxNeili;
    if (this.gameState === 'title') {
      this.player.hp = this.player.maxHp;
      this.player.neili = this.player.maxNeili;
      this.ghostHp = this.player.maxHp;
    } else {
      this.player.hp = Math.min(this.player.hp, this.player.maxHp);
      this.player.neili = Math.min(this.player.neili, this.player.maxNeili);
    }
    this.emitHud(true);
    return { ok: true };
  }

  togglePause(): void {
    if (this.gameState === 'playing') {
      this.gameState = 'paused';
      this.heldKeys.clear();
      this.audio.setAmbientScene(this.arena.id, true, true);
      this.syncBodyDataset();
      this.emitHud(true);
    } else if (this.gameState === 'paused') {
      this.gameState = 'playing';
      this.modalPaused = false;
      this.heldKeys.clear();
      this.audio.setAmbientScene(this.arena.id, true, false);
      this.syncBodyDataset();
      this.emitHud(true);
    }
  }

  setModalPaused(paused: boolean): void {
    this.modalPaused = paused;
    if (paused) {
      this.heldKeys.clear();
      this.touchMoveX = 0;
      this.touchMoveY = 0;
    }
  }

  setTouchMove(vx: number, vy: number): void {
    const cx = Number.isFinite(vx) ? Math.max(-1, Math.min(1, vx)) : 0;
    const cy = Number.isFinite(vy) ? Math.max(-1, Math.min(1, vy)) : 0;
    this.touchMoveX = cx;
    this.touchMoveY = cy;
    if (Math.abs(cx) > 0.01 || Math.abs(cy) > 0.01) {
      this.pointerActive = false;
    }
  }

  private getCameraZoom(): number {
    return computeResponsiveCameraZoom(this.width, this.height);
  }

  returnToTitle(): void {
    this.gameState = 'title';
    this.modalPaused = false;
    this.lastDeathPenalty = null;
    this.heldKeys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    // Clear temporary endless gear, silver, and materials when returning to title
    this.resetEndlessState();
    this.audio.setBossIntensity(false);
    this.audio.setAmbientScene(this.arena.id, false, false);
    this.syncBodyDataset();
    this.emitHud(true);
  }

  nextArena(): void {
    const nextIdx = (this.save.arenaIndex + 1) % ARENAS.length;
    this.startGame(nextIdx);
  }

  nextDifficulty(): boolean {
    if (this.save.gameMode === 'endless') return false;
    const nextTier = resolveNextDifficultyTier(
      this.save.difficulty,
      this.save.unlockedDifficulty
    );
    if (!nextTier) {
      this.showNotice(
        this.save.difficulty >= 3
          ? '当前已处于最高难度（难度 3）！'
          : `请先通关难度 ${this.save.difficulty} 后再挑战下一难度`
      );
      this.emitHud(true);
      return false;
    }
    this.save.difficulty = nextTier;
    persistSave(this.save);
    this.startGame(this.save.arenaIndex);
    const tierCfg = getDifficultyTierConfig(nextTier);
    this.showNotice(`已切换至「${tierCfg.label}」，再战「${this.arena.name}」！`);
    return true;
  }

  selectArena(arenaIndex: number): void {
    const idx = clamp(Math.floor(arenaIndex), 0, ARENAS.length - 1);
    const targetArena = ARENAS[idx];
    const req = ARENA_LEVEL_REQUIREMENTS[targetArena.id] ?? { level: 1, xp: 0 };
    const playerLvl = getPlayerLevel(this.save.totalXp);
    if (playerLvl < req.level) {
      this.showNotice(`「${targetArena.name}」需要角色达到 等级 ${req.level}（当前总修为 ${Math.round(this.save.totalXp)}，等级 ${playerLvl}）方可进入！`);
      this.emitHud(true);
      return;
    }
    this.save.arenaIndex = idx;
    this.arena = targetArena;
    persistSave(this.save);
    this.emitHud(true);
  }

  selectDifficulty(tier: DifficultyTier): boolean {
    if (tier > this.save.unlockedDifficulty) {
      this.showNotice(`请先通关难度 ${tier - 1} 后再挑战难度 ${tier}`);
      this.emitHud(true);
      return false;
    }
    this.save.difficulty = tier;
    persistSave(this.save);
    this.emitHud(true);
    return true;
  }

  selectSect(sectId: SectId): void {
    if (!SECTS[sectId]) return;
    this.save.sectId = sectId;
    persistSave(this.save);
    this.stats = compileEffectiveStats(this.getEffectiveSaveForCombat(), this.getAllMods());
    const sect = SECTS[sectId];
    this.player.sectId = sectId;
    this.player.colorPrimary = sect.robeColor;
    this.player.colorAccent = sect.sashColor;
    this.player.bladeColor = this.getActiveEquipped().weapon?.bladeColor ?? sect.bladeColor;
    this.player.maxHp = this.stats.maxHp;
    this.player.hp = Math.min(this.player.hp, this.stats.maxHp);
    this.player.maxNeili = this.stats.maxNeili;
    this.player.neili = Math.min(this.player.neili, this.stats.maxNeili);
    this.emitHud(true);
  }

  unlockMeridian(nodeId: string): { ok: boolean; reason?: string } {
    const activeMeridians = this.getActiveUnlockedMeridians();
    const activeXp = this.getActiveXp();
    const activeTotalXp = this.getActiveTotalXp();
    const playerLvl = getPlayerLevel(activeTotalXp);
    const res = applyMeridianUnlock(
      { xp: activeXp, totalXp: activeTotalXp, unlockedMeridians: activeMeridians },
      nodeId,
      playerLvl
    );
    if (!res.ok) return { ok: false, reason: res.reason };
    const cost = res.cost;
    if (this.isEndlessActive()) {
      this.endlessXp = res.nextState.xp;
      this.endlessUnlockedMeridians = res.nextState.unlockedMeridians;
      this.reapplyStats();
      this.showNotice(`本局经脉贯通（耗修为 ${cost}，等级不变），仅限当前无限试炼生效！`);
    } else {
      this.save.xp = res.nextState.xp;
      this.save.totalXp = res.nextState.totalXp;
      this.save.unlockedMeridians = res.nextState.unlockedMeridians;
      this.incrementQuestProgress('meridian_unlock', 1);
      persistSave(this.save);
      this.reapplyStats();
      this.showNotice(`经脉贯通（耗修为 ${cost}，等级不变），内劲大进！`);
    }
    this.emitHud(true);
    return { ok: true };
  }

  claimQuest(questId: string): boolean {
    if (this.isEndlessActive()) {
      this.showNotice('无限模式升级与奖励独立，请返回闯关模式或主界面领取任务赏赐');
      this.emitHud(true);
      return false;
    }
    const res = claimQuestInSave(this.save, questId);
    if (!res.ok) return false;
    this.save = res.nextSave;
    persistSave(this.save);
    const matLabel = formatRewardMaterials(res.def.rewardMaterials);
    this.showNotice(
      matLabel
        ? `完成「${res.def.title}」，修为 +${res.def.rewardXp} · ${matLabel}`
        : `完成「${res.def.title}」，修为 +${res.def.rewardXp}`
    );
    this.emitHud(true);
    return true;
  }

  triggerQiyu(): void {
    const nearSpot =
      distSq(this.player.x, this.player.y, this.arena.qiyuSpot.x, this.arena.qiyuSpot.y) < 92 * 92;
    if (!nearSpot) return;
    if (this.qiyuTriggered || hasUsedArenaQiyu(this.save.usedQiyuArenas, this.arena.id)) {
      this.qiyuTriggered = true;
      this.showNotice('本图石碑奇遇已探寻（每张地图仅限 1 次），可前往其他地图探索');
      this.emitHud(true);
      return;
    }
    const ev = pickRandomQiyuEvent(QIYU_EVENTS);
    this.modalPaused = true;
    this.heldKeys.clear();
    this.cb.onQiyuOpen(ev);
  }

  resolveQiyuChoice(ev: QiyuEventDef, choice: QiyuChoice): void {
    if (hasUsedArenaQiyu(this.save.usedQiyuArenas, this.arena.id)) {
      this.qiyuTriggered = true;
      this.modalPaused = false;
      this.emitHud(true);
      return;
    }

    const outcome = resolveQiyuOutcome(choice, {
      arenaChapter: this.arena.chapter,
      difficultyTier: this.save.difficulty,
    });

    this.qiyuTriggered = true;
    this.save.usedQiyuArenas = markArenaQiyuUsed(this.save.usedQiyuArenas, this.arena.id);
    this.save.qiyuCount += 1;
    if (this.isEndlessActive()) {
      this.endlessXp += choice.xpGain;
      this.endlessTotalXp += choice.xpGain;
      this.endlessSilver += choice.silverGain;
    } else {
      this.save.xp += choice.xpGain;
      this.save.totalXp += choice.xpGain;
      this.save.silver += choice.silverGain;
    }
    if (choice.permanentBonus) {
      this.save.qiyuBonuses = mergeStatModifiers(
        { ...EMPTY_MODIFIERS, ...this.save.qiyuBonuses },
        choice.permanentBonus
      );
    }
    this.incrementQuestProgress('qiyu', 1);
    persistSave(this.save);
    this.reapplyStats();

    if (outcome.hpDelta !== 0) {
      const prevHp = this.player.hp;
      this.player.hp = clamp(this.player.hp + outcome.hpDelta, 1, this.player.maxHp);
      const actualDelta = Math.round(this.player.hp - prevHp);
      if (outcome.triggeredHpLoss || outcome.hpDelta < 0) {
        this.player.hitFlashTimer = 0.28;
        this.ghostHp = Math.max(this.ghostHp, prevHp);
        this.damageTaken += Math.max(0, Math.round(prevHp - this.player.hp));
        this.trauma = Math.min(0.68, this.trauma + 0.3);
        this.particles.burstSparks(this.player.x, this.player.y, -Math.PI * 0.5, 16, '#f87171', 240);
        this.spawnFloatingText(
          this.player.x,
          this.player.y - 42,
          `${actualDelta < 0 ? actualDelta : outcome.hpDelta} 气血${outcome.triggeredHpLoss ? '（奇遇暗伤）' : ''}`,
          '#f87171',
          1.15
        );
      } else if (outcome.hpDelta > 0) {
        this.spawnFloatingText(
          this.player.x,
          this.player.y - 38,
          `+${outcome.hpDelta} 气血`,
          '#6ee7b7',
          1.1
        );
      }
    }
    if (choice.neiliRefill) {
      this.player.neili = this.player.maxNeili;
    }

    if (outcome.droppedItem) {
      const meta = RARITY_META[outcome.droppedItem.rarity];
      const ang = Math.atan2(this.player.y - this.arena.qiyuSpot.y, this.player.x - this.arena.qiyuSpot.x);
      const spd = 120;
      this.lootDrops.push({
        id: `drop_${Date.now()}_${this.idCounter++}`,
        x: this.arena.qiyuSpot.x,
        y: this.arena.qiyuSpot.y,
        z: 16,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: 215,
        kind: 'equipment',
        item: outcome.droppedItem,
        life: 40,
        bobPhase: Math.random() * Math.PI * 2,
      });
      this.particles.burstSparks(
        this.arena.qiyuSpot.x,
        this.arena.qiyuSpot.y,
        -Math.PI * 0.5,
        18,
        meta.color,
        260
      );
      this.spawnFloatingText(
        this.arena.qiyuSpot.x,
        this.arena.qiyuSpot.y - 54,
        `奇遇掉落·${outcome.droppedItem.name}`,
        meta.color,
        1.2,
        outcome.droppedItem.rarity === 'legendary'
      );
    }

    if (choice.spawnAmbush) {
      this.spawnEnemy('assassin', this.arena.qiyuSpot.x + 120, this.arena.qiyuSpot.y + 40);
      this.spawnEnemy('bandit', this.arena.qiyuSpot.x + 90, this.arena.qiyuSpot.y + 110);
    }

    if (outcome.droppedItem && outcome.triggeredHpLoss) {
      this.showNotice(
        `奇遇「${ev.title}」遭暗伤损血 ${outcome.hpLossAmount}，却惊喜掉落「${outcome.droppedItem.name}」！`
      );
    } else if (outcome.droppedItem) {
      this.showNotice(
        `奇遇「${ev.title}」大获机缘，掉落「${outcome.droppedItem.name}」（本图奇遇已用）`
      );
    } else if (outcome.triggeredHpLoss) {
      this.showNotice(
        `奇遇「${ev.title}」触动暗伤损血 ${outcome.hpLossAmount}，修为 +${choice.xpGain}`
      );
    } else if (choice.spawnAmbush) {
      this.showNotice('秘宝出世！伏兵现身！');
    } else {
      this.showNotice(`奇遇「${ev.title}」完成，修为 +${choice.xpGain}`);
    }

    this.shockwaves.push({
      x: this.arena.qiyuSpot.x,
      y: this.arena.qiyuSpot.y,
      radius: 16,
      maxRadius: 150,
      life: 0.55,
      maxLife: 0.55,
      color: outcome.triggeredHpLoss && !outcome.droppedItem ? '#df4d3f' : '#e8bd63',
      lineWidth: 4,
    });
    this.bus.emit('qiyu:resolved', { eventId: ev.id, choiceId: choice.id });
    this.modalPaused = false;
    this.emitHud(true);
  }

  toggleMod(modId: string): void {
    const set = new Set(this.save.activeModIds);
    if (set.has(modId)) set.delete(modId);
    else set.add(modId);
    this.save.activeModIds = Array.from(set);
    persistSave(this.save);
    this.reapplyStats();
    this.bus.emit('mod:changed', { activeModIds: this.save.activeModIds });
    this.emitHud(true);
  }

  addCustomMod(mod: WuxiaModConfig): void {
    const filtered = this.save.customMods.filter((m) => m.id !== mod.id);
    this.save.customMods = [...filtered, mod];
    if (!this.save.activeModIds.includes(mod.id)) {
      this.save.activeModIds = [...this.save.activeModIds, mod.id];
    }
    persistSave(this.save);
    this.reapplyStats();
    this.showNotice(`已载入自定义MOD「${mod.name}」`);
    this.emitHud(true);
  }

  removeCustomMod(modId: string): void {
    this.save.customMods = this.save.customMods.filter((m) => m.id !== modId);
    this.save.activeModIds = this.save.activeModIds.filter((id) => id !== modId);
    persistSave(this.save);
    this.reapplyStats();
    this.emitHud(true);
  }

  toggleMute(): void {
    this.audio.unlock();
    this.audio.toggleMute();
    this.emitHud(true);
  }

  toggleBgm(): void {
    this.audio.unlock();
    const bgmMuted = this.audio.toggleBgm();
    this.showNotice(bgmMuted ? '已关闭背景音乐' : '已开启古风背景音乐');
    this.emitHud(true);
  }

  connectMultiplayer(room: string, playerName: string): void {
    this.network.connect(room, playerName, this.save.sectId);
    this.showNotice(`正在连接比武房「${room}」…`);
  }

  disconnectMultiplayer(): void {
    this.network.disconnect();
    this.emitHud(true);
  }

  sendChatMessage(text: string): void {
    if (this.mpConnected) {
      this.network.sendChat(text);
    } else {
      const msg: ChatMessage = {
        id: `local_${Date.now()}`,
        sender: SECTS[this.save.sectId].name + '弟子',
        text,
        timestamp: Date.now(),
      };
      this.chatMessages = [...this.chatMessages.slice(-24), msg];
      this.player.emoteText = text;
      this.player.emoteTimer = 3.0;
      this.emitHud(true);
    }
  }

  spawnSparringMaster(): void {
    if (this.gameState !== 'playing') {
      this.startGame(0);
    }
    this.aiSparringActive = true;
    this.spawnEnemy('elder_boss', this.player.x + 190, this.player.y - 40, '切磋宗师·风清扬');
    this.showNotice('已召唤宗师陪练，切磋开始！');
    this.emitHud(true);
  }

  triggerActionFromHud(action: 'attack' | 'skill' | 'skill2' | 'skill3' | 'ultimate' | 'parry' | 'dash'): void {
    this.audio.unlock();
    if (this.gameState !== 'playing' || this.modalPaused) return;

    // Soft lock-on toward nearest enemy within range for smooth mobile touch combat
    if (
      action === 'attack' ||
      action === 'skill' ||
      action === 'skill2' ||
      action === 'skill3' ||
      action === 'ultimate'
    ) {
      const lockRadius = SECTS[this.save.sectId].attackStyle === 'ranged' ? 560 : 290;
      let nearest: ActorEntity | null = null;
      let bestDistSq = lockRadius * lockRadius;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const dSq = distSq(this.player.x, this.player.y, e.x, e.y);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          nearest = e;
        }
      }
      if (nearest && !this.pointerActive && this.player.phase === 'idle') {
        this.player.facing = Math.atan2(nearest.y - this.player.y, nearest.x - this.player.x);
      }
    }

    if (action === 'attack') this.bufferedAttack = 0.16;
    if (action === 'skill') this.bufferedSkill = 0.16;
    if (action === 'skill2') this.bufferedSecondarySkill = 0.16;
    if (action === 'skill3') this.bufferedHeavySkill = 0.16;
    if (action === 'ultimate') this.bufferedUltimate = 0.16;
    if (action === 'parry') this.bufferedParry = 0.16;
    if (action === 'dash') this.bufferedDash = 0.16;
  }

  synthesizeManual(manualId: string): {
    ok: boolean;
    manual?: UltimateManualDef;
    reason?: string;
  } {
    const res = synthesizeManualPure(
      this.save.manualFragments,
      this.save.ownedManualIds,
      manualId
    );
    if (!res.ok) {
      return { ok: false, reason: res.reason };
    }
    this.save.manualFragments = res.fragments;
    this.save.ownedManualIds = res.ownedIds;
    if (!this.save.equippedManualId && res.manual) {
      this.save.equippedManualId = res.manual.id;
    }
    this.incrementQuestProgress('manual_own', 1);
    persistSave(this.save);
    if (res.manual) {
      this.showNotice(`合成绝学秘笈「${res.manual.name}」！`);
    }
    this.emitHud(true);
    return { ok: true, manual: res.manual };
  }

  equipManual(manualId: string | null): void {
    if (manualId === null) {
      this.save.equippedManualId = null;
      this.player.ultimateCooldown = 0;
      persistSave(this.save);
      this.showNotice('已卸下秘笈绝学');
      this.emitHud(true);
      return;
    }
    if (!this.save.ownedManualIds.includes(manualId)) return;
    const def = getManualById(manualId);
    if (!def) return;
    this.save.equippedManualId = def.id;
    this.player.ultimateCooldown = 0;
    persistSave(this.save);
    this.showNotice(`已装备绝学「${def.name}」（按 I 施展）`);
    this.emitHud(true);
  }

  equipItem(itemId: string): void {
    const inv = this.getActiveInventory();
    const idx = inv.findIndex((i) => i.id === itemId);
    if (idx === -1) return;
    const item = inv[idx];
    const reqLevel = item.level ?? 1;
    const playerLvl = getPlayerLevel(this.getActiveTotalXp());
    if (playerLvl < reqLevel) {
      this.showNotice(`「${item.name}」需要等级 Lv.${reqLevel}（当前 Lv.${playerLvl}）方可穿戴`);
      this.emitHud(true);
      return;
    }
    const equipped = this.getActiveEquipped();
    const prev = equipped[item.slot];
    const nextInv = inv.filter((_, i) => i !== idx);
    if (prev) nextInv.unshift(prev);
    const nextEquipped = { ...equipped, [item.slot]: item };

    if (this.isEndlessActive()) {
      this.endlessEquipped = nextEquipped;
      this.endlessInventory = nextInv;
    } else {
      this.save.equipped = nextEquipped;
      this.save.inventory = nextInv;
      persistSave(this.save);
    }
    this.reapplyStats();
    this.showNotice(`已装备「${item.name}」`);
    this.emitHud(true);
  }

  unequipSlot(slot: EquipSlot): void {
    const equipped = this.getActiveEquipped();
    const cur = equipped[slot];
    if (!cur) return;
    const nextEquipped = { ...equipped, [slot]: null };
    const nextInv = [cur, ...this.getActiveInventory()];

    if (this.isEndlessActive()) {
      this.endlessEquipped = nextEquipped;
      this.endlessInventory = nextInv;
    } else {
      this.save.equipped = nextEquipped;
      this.save.inventory = nextInv;
      persistSave(this.save);
    }
    this.reapplyStats();
    this.emitHud(true);
  }

  toggleLockItem(itemId: string): boolean {
    const inv = this.getActiveInventory();
    const idx = inv.findIndex((i) => i.id === itemId);
    if (idx === -1) return false;
    const item = inv[idx];
    const nextLocked = !item.locked;
    const nextInv = inv.map((it) =>
      it.id === itemId ? { ...it, locked: nextLocked } : it
    );

    if (this.isEndlessActive()) {
      this.endlessInventory = nextInv;
    } else {
      this.save.inventory = nextInv;
      persistSave(this.save);
    }
    this.showNotice(nextLocked ? `已锁定「${item.name}」` : `已解锁「${item.name}」`);
    this.emitHud(true);
    return nextLocked;
  }

  salvageItem(itemId: string): void {
    const inv = this.getActiveInventory();
    const item = inv.find((i) => i.id === itemId);
    if (!item) return;
    if (item.locked) {
      this.showNotice(`「${item.name}」已锁定，请先解锁再分解`);
      this.emitHud(true);
      return;
    }
    const nextInv = inv.filter((i) => i.id !== itemId);
    const isWhite = item.rarity === 'common';
    const matId = getSalvageMaterialId(item.rarity);
    const matDef = matId ? MATERIAL_BY_ID[matId] : null;
    const xpGain = isWhite ? 0 : item.sellXp;
    if (this.isEndlessActive()) {
      this.endlessInventory = nextInv;
      this.endlessSilver += item.sellSilver;
      this.endlessXp += xpGain;
      this.endlessTotalXp += xpGain;
      if (matId) {
        this.endlessMaterials = addMaterial(this.endlessMaterials, matId, 1);
      }
    } else {
      this.save.inventory = nextInv;
      this.save.silver += item.sellSilver;
      this.save.xp += xpGain;
      this.save.totalXp += xpGain;
      if (matId) {
        this.save.materials = addMaterial(this.save.materials, matId, 1);
      }
      persistSave(this.save);
    }
    this.audio.playHit(false);
    if (isWhite) {
      this.showNotice(
        this.isEndlessActive()
          ? `分解「${item.name}」：本局碎银 +${item.sellSilver}`
          : `分解「${item.name}」：碎银 +${item.sellSilver}`
      );
    } else {
      this.showNotice(
        this.isEndlessActive()
          ? `分解「${item.name}」：本局碎银 +${item.sellSilver} · 本局修为 +${xpGain}${matDef ? ` · ${matDef.name}×1` : ''}（仅限本局使用）`
          : !matDef
            ? `分解「${item.name}」：碎银 +${item.sellSilver} · 修为 +${xpGain}`
            : `分解「${item.name}」：碎银 +${item.sellSilver} · 修为 +${xpGain} · ${matDef.name}×1`
      );
    }
    this.emitHud(true);
  }

  salvageCommonItems(): number {
    return this.salvageUpToRarity('common');
  }

  salvageUpToRarity(maxRarity: 'common' | 'rare'): number {
    const canSalvage = (item: EquipmentItem) => {
      if (item.locked) return false;
      if (maxRarity === 'common') return item.rarity === 'common';
      return item.rarity === 'common' || item.rarity === 'rare';
    };
    const inv = this.getActiveInventory();
    const targets = inv.filter(canSalvage);
    if (targets.length === 0) return 0;
    const totalSilver = targets.reduce((s, i) => s + i.sellSilver, 0);
    const totalXp = targets.reduce((s, i) => s + (i.rarity === 'common' ? 0 : i.sellXp), 0);
    const nextInv = inv.filter((i) => !canSalvage(i));
    let matGainCount = 0;

    if (this.isEndlessActive()) {
      this.endlessInventory = nextInv;
      this.endlessSilver += totalSilver;
      this.endlessXp += totalXp;
      this.endlessTotalXp += totalXp;
      let mats = this.endlessMaterials;
      for (const item of targets) {
        const matId = getSalvageMaterialId(item.rarity);
        if (matId) {
          mats = addMaterial(mats, matId, 1);
          matGainCount += 1;
        }
      }
      this.endlessMaterials = mats;
    } else {
      this.save.inventory = nextInv;
      this.save.silver += totalSilver;
      this.save.xp += totalXp;
      this.save.totalXp += totalXp;
      let mats = this.save.materials;
      for (const item of targets) {
        const matId = getSalvageMaterialId(item.rarity);
        if (matId) {
          mats = addMaterial(mats, matId, 1);
          matGainCount += 1;
        }
      }
      this.save.materials = mats;
      persistSave(this.save);
    }
    const label = maxRarity === 'common' ? '凡品' : '良品及以下';
    if (maxRarity === 'common') {
      this.showNotice(
        this.isEndlessActive()
          ? `分解 ${targets.length} 件${label}：本局碎银 +${totalSilver}`
          : `分解 ${targets.length} 件${label}：碎银 +${totalSilver}`
      );
    } else {
      this.showNotice(
        this.isEndlessActive()
          ? `分解 ${targets.length} 件${label}：本局碎银 +${totalSilver} · 本局修为 +${totalXp}${matGainCount > 0 ? ` · 低一阶材料×${matGainCount}` : ''}（仅限本局使用）`
          : matGainCount === 0
            ? `分解 ${targets.length} 件${label}：碎银 +${totalSilver} · 修为 +${totalXp}`
            : `分解 ${targets.length} 件${label}：碎银 +${totalSilver} · 修为 +${totalXp} · 低一阶材料×${matGainCount}`
      );
    }
    this.emitHud(true);
    return targets.length;
  }

  craftEquipment(
    tier: ItemRarity,
    slot: EquipSlot | 'random' = 'random',
    targetLevel?: number
  ): { ok: boolean; item?: EquipmentItem; reason?: string } {
    const maxAllowedLevel = Math.max(5, this.arena.levelRange[1]);
    const effectiveLevel =
      targetLevel !== undefined
        ? Math.max(1, Math.floor(targetLevel))
        : maxAllowedLevel;
    if (effectiveLevel > maxAllowedLevel) {
      return { ok: false, reason: `当前章节最高可打造 Lv.${maxAllowedLevel} 装备` };
    }
    const recipe = getCraftRecipe(tier, effectiveLevel);
    const activeSilver = this.getActiveSilver();
    const activeMaterials = this.getActiveMaterials();
    if (activeSilver < recipe.silverCost) {
      return { ok: false, reason: `碎银不足（${activeSilver}/${recipe.silverCost}）` };
    }
    const matCheck = canAffordMaterials(activeMaterials, recipe.materials);
    if (!matCheck.ok) {
      return { ok: false, reason: matCheck.missingLabel ?? '材料不足' };
    }
    const rolledRarity = rollCraftedRarity(tier);
    const item = rollEquipmentDrop({
      isForge: true,
      arenaChapter: this.arena.chapter,
      levelRange: [effectiveLevel, effectiveLevel],
      rarityBonus: (this.save.difficulty - 1) * 0.03,
      forcedRarity: rolledRarity,
      slot: slot === 'random' ? undefined : slot,
    });
    if (this.isEndlessActive()) {
      this.endlessSilver -= recipe.silverCost;
      this.endlessMaterials = consumeMaterials(this.endlessMaterials, recipe.materials);
      this.endlessInventory = [item, ...this.endlessInventory];
    } else {
      this.save.silver -= recipe.silverCost;
      this.save.materials = consumeMaterials(this.save.materials, recipe.materials);
      this.save.inventory = [item, ...this.save.inventory];
      this.incrementQuestProgress('craft_or_enhance', 1);
      persistSave(this.save);
    }
    this.audio.playParry();
    this.showNotice(`打造成功：Lv.${item.level ?? 1} ${RARITY_META[item.rarity].label}「${item.name}」！`);
    this.emitHud(true);
    return { ok: true, item };
  }

  enhanceEquipment(itemId: string): { ok: boolean; item?: EquipmentItem; reason?: string } {
    const equipped = this.getActiveEquipped();
    const inv = this.getActiveInventory();

    let foundSlot: EquipSlot | null = null;
    for (const s of ['weapon', 'armor', 'jade'] as EquipSlot[]) {
      if (equipped[s]?.id === itemId) {
        foundSlot = s;
        break;
      }
    }
    const invIdx = foundSlot ? -1 : inv.findIndex((i) => i.id === itemId);
    const target = foundSlot ? equipped[foundSlot]! : invIdx >= 0 ? inv[invIdx] : null;
    if (!target) {
      return { ok: false, reason: '未找到目标装备' };
    }

    const curEnhance = target.enhanceLevel ?? 0;
    const recipe = getEnhanceRecipe(curEnhance, target.level ?? 1);
    if (!recipe) {
      return { ok: false, reason: '已达最高强化等级 +5' };
    }
    const activeSilver = this.getActiveSilver();
    const activeMaterials = this.getActiveMaterials();
    if (activeSilver < recipe.silverCost) {
      return { ok: false, reason: `碎银不足（${activeSilver}/${recipe.silverCost}）` };
    }
    const matCheck = canAffordMaterials(activeMaterials, recipe.materials);
    if (!matCheck.ok) {
      return { ok: false, reason: matCheck.missingLabel ?? '材料不足' };
    }

    if (this.isEndlessActive()) {
      this.endlessSilver -= recipe.silverCost;
      this.endlessMaterials = consumeMaterials(this.endlessMaterials, recipe.materials);
    } else {
      this.save.silver -= recipe.silverCost;
      this.save.materials = consumeMaterials(this.save.materials, recipe.materials);
    }
    const upgraded = applyEnhancementToItem(target, recipe.toLevel);

    if (foundSlot) {
      const nextEquipped = { ...equipped, [foundSlot]: upgraded };
      if (this.isEndlessActive()) {
        this.endlessEquipped = nextEquipped;
      } else {
        this.save.equipped = nextEquipped;
        this.incrementQuestProgress('craft_or_enhance', 1);
        persistSave(this.save);
      }
      this.reapplyStats();
    } else {
      const nextInv = inv.map((it, idx) => (idx === invIdx ? upgraded : it));
      if (this.isEndlessActive()) {
        this.endlessInventory = nextInv;
      } else {
        this.save.inventory = nextInv;
        this.incrementQuestProgress('craft_or_enhance', 1);
        persistSave(this.save);
      }
    }

    this.audio.playParry();
    this.showNotice(`强化成功：「${upgraded.name}」已升至 +${upgraded.enhanceLevel}！`);
    this.emitHud(true);
    return { ok: true, item: upgraded };
  }

  forgeEquipment(): { ok: boolean; item?: EquipmentItem; reason?: string } {
    return this.craftEquipment('common', 'random');
  }

  pickEndlessBoon(boonId: string): void {
    const def = ENDLESS_BOON_BY_ID[boonId];
    if (def) {
      this.endlessBoonIds.push(boonId);
      this.reapplyStats();
      this.showNotice(`习得无尽心法「${def.name}」：${def.desc}`);
      this.spawnFloatingText(this.player.x, this.player.y - 54, `心法 · ${def.name}`, def.color, 1.24, true);
      this.audio.playParry();
    }
    this.modalPaused = false;
    if (this.pendingEndlessNextWave) {
      this.pendingEndlessNextWave = false;
      this.advanceEndlessWave();
    }
    this.emitHud(true);
  }

  private advanceEndlessWave(): void {
    this.wave += 1;
    this.player.hp = Math.min(this.player.maxHp, this.player.hp + 28);
    this.player.neili = Math.min(this.player.maxNeili, this.player.neili + 18);
    this.spawnWave(this.wave);
    this.showNotice(
      this.wave % 3 === 0
        ? `无尽第 ${this.wave} 阵 · 宗师镇关！`
        : `无尽第 ${this.wave} 阵 · 群敌更盛！`
    );
  }

  private reapplyStats(): void {
    const oldMaxHp = this.stats.maxHp;
    const base = compileEffectiveStats(this.getEffectiveSaveForCombat(), this.getAllMods());
    const res = computeEquipmentResonance(this.getActiveEquipped());
    const boons = this.isEndlessActive() ? compileEndlessBoonEffects(this.endlessBoonIds) : null;

    this.stats = {
      ...base,
      damage: Math.round(base.damage * (1 + res.damagePct)),
      maxHp: Math.round(base.maxHp + res.maxHpFlat + (boons?.maxHpFlat ?? 0)),
      defensePct: clamp(base.defensePct + res.defensePct + (boons?.defensePct ?? 0), 0, 0.72),
      attackSpeed: base.attackSpeed * (1 + (boons?.attackSpeedPct ?? 0)),
      moveSpeed: base.moveSpeed * (1 + (boons?.moveSpeedPct ?? 0)),
      neiliRegen: base.neiliRegen * (1 + (boons?.neiliRegenPct ?? 0)),
      maxNeili: Math.round(base.maxNeili + (boons?.maxNeiliFlat ?? 0)),
      lifestealPct: Math.min(0.35, base.lifestealPct + (boons?.lifestealPct ?? 0)),
    };

    const sect = SECTS[this.save.sectId];
    this.player.bladeColor = this.getActiveEquipped().weapon?.bladeColor ?? sect.bladeColor;
    this.player.maxHp = this.stats.maxHp;
    if (this.stats.maxHp > oldMaxHp) {
      this.player.hp += this.stats.maxHp - oldMaxHp;
    }
    this.player.hp = Math.min(this.player.hp, this.player.maxHp);
    this.player.maxNeili = this.stats.maxNeili;
    this.player.neili = Math.min(this.player.neili, this.player.maxNeili);
  }

  private incrementQuestProgress(
    kind:
      | 'kills'
      | 'parries'
      | 'combos'
      | 'qiyu'
      | 'boss'
      | 'arena_clear'
      | 'craft_or_enhance'
      | 'meridian_unlock'
      | 'manual_own'
      | 'difficulty_clear',
    value: number
  ): void {
    this.save.questProgress = incrementQuestProgressList(this.save.questProgress, kind, value);
  }

  private isNearQiyu(): boolean {
    if (this.qiyuTriggered) return false;
    return distSq(this.player.x, this.player.y, this.arena.qiyuSpot.x, this.arena.qiyuSpot.y) < 92 * 92;
  }

  private getActiveWaveDiff(): { hp: number; damage: number; speed: number } {
    if (this.save.gameMode === 'endless') {
      return getEndlessWaveMultiplier(this.wave, this.save.difficulty);
    }
    return getDifficultyMultiplier(this.arena.chapter, this.wave, this.save.difficulty);
  }

  private spawnWave(waveNum: number): void {
    const waveDef =
      this.save.gameMode === 'endless'
        ? buildEndlessWaveGroups(waveNum)
        : this.arena.spawnWaves[waveNum - 1];
    if (!waveDef) return;
    const countMult = this.stats.enemyCountMult;
    for (const group of waveDef) {
      const n =
        group.archetype === 'elder_boss'
          ? group.count
          : Math.max(1, Math.round(group.count * countMult));
      for (let i = 0; i < n; i++) {
        const angle = (Math.PI * 2 * (this.enemies.length + i)) / Math.max(1, n + 2) + Math.random() * 0.6;
        const rad = 375 + Math.random() * 145;
        const ex = clamp(this.arena.width * 0.5 + Math.cos(angle) * rad, 110, this.arena.width - 110);
        const ey = clamp(this.arena.height * 0.5 + Math.sin(angle) * (rad * 0.7), 110, this.arena.height - 110);
        this.spawnEnemy(group.archetype, ex, ey);
      }
    }
    this.spawnWaveProps();
  }

  private spawnWaveProps(): void {
    // Keep 2–3 destructible crates/wine jars per wave for tactical healing/silver drops
    const target = 3;
    let attempts = 0;
    while (this.breakableProps.length < target && attempts < 18) {
      attempts++;
      const ang = Math.random() * Math.PI * 2;
      const rad = 210 + Math.random() * 210;
      const px = clamp(this.arena.width * 0.5 + Math.cos(ang) * rad, 130, this.arena.width - 130);
      const py = clamp(this.arena.height * 0.5 + Math.sin(ang) * (rad * 0.65), 130, this.arena.height - 130);
      const tooCloseObs = this.arena.obstacles.some((o) => distSq(px, py, o.x, o.y) < (o.radius + 36) ** 2);
      const tooCloseProp = this.breakableProps.some((pr) => distSq(px, py, pr.x, pr.y) < 90 * 90);
      if (tooCloseObs || tooCloseProp) continue;
      this.breakableProps.push({
        id: `prop_${this.idCounter++}`,
        x: px,
        y: py,
        radius: 17,
        kind: Math.random() > 0.48 ? 'jar' : 'crate',
        hp: 1,
      });
    }
  }

  private spawnEnemy(archetype: EnemyArchetype, x: number, y: number, customName?: string): void {
    const def = ENEMY_ARCHETYPES[archetype];
    const diff = this.getActiveWaveDiff();
    const bp =
      archetype === 'elder_boss' && !customName
        ? this.save.gameMode === 'endless'
          ? ARENAS[getEndlessBossIndex(this.wave)].bossProfile
          : this.arena.bosses?.find((b) => b.wave === this.wave) ?? this.arena.bossProfile
        : null;
    const et = archetype !== 'elder_boss' ? this.arena.enemyThemes?.[archetype] : undefined;
    const maxHp = Math.round(def.hp * (bp?.hpMult ?? 1) * diff.hp * this.stats.enemyHpMult);
    const maxPosture = Math.round(def.posture * (bp?.postureMult ?? 1));
    const accentColor = bp?.colorAccent ?? et?.colorAccent ?? def.colorAccent;
    const e: ActorEntity = {
      id: `enemy_${this.idCounter++}`,
      name: customName ?? bp?.name ?? et?.name ?? def.name,
      isPlayer: false,
      archetype,
      x,
      y,
      vx: 0,
      vy: 0,
      radius: bp?.radius ?? def.radius,
      mass: bp?.mass ?? def.mass,
      facing: Math.atan2(this.player.y - y, this.player.x - x),
      hp: maxHp,
      maxHp,
      neili: 0,
      maxNeili: 0,
      posture: maxPosture,
      maxPosture,
      phase: 'idle',
      phaseTimer: 0,
      comboStep: 0,
      comboResetTimer: 0,
      attackCooldown: 1.45 + Math.random() * 1.1,
      skillCooldown: 0,
      dashCooldown: 0,
      dashTimer: 0,
      invulnTimer: 0,
      hitFlashTimer: 0,
      parrySuccessTimer: 0,
      squashX: 1,
      squashY: 1,
      walkPhase: Math.random() * Math.PI * 2,
      aiTimer: 0.95 + Math.random() * 0.85,
      aiStrafeDir: Math.random() > 0.5 ? 1 : -1,
      hasHitCurrentSwing: new Set(),
      dead: false,
      deathTimer: 0,
      colorPrimary: bp?.colorPrimary ?? et?.colorPrimary ?? def.colorPrimary,
      colorAccent: accentColor,
      bladeColor: bp?.bladeColor ?? et?.bladeColor ?? def.bladeColor,
      silk: makeSilkChain(x, y, archetype === 'elder_boss' ? 8 : 5),
      bossStyle: bp?.style ?? (archetype === 'elder_boss' ? 'heavy_slash' : undefined),
      bossSpriteKey: bp?.spriteKey,
      enemySpriteKey: et?.spriteKey,
      bossPatternIndex: 0,
      bossEnraged: false,
      bossDamageMult: bp?.damageMult ?? 1,
      bossSpeedMult: bp?.speedMult ?? 1,
      bossWindupMult: bp?.windupMult ?? 1,
      bossRecoveryMult: bp?.recoveryMult ?? 1,
      bossUltimateStepsLeft: 0,
      bossUltimateTimer: 0,
      bossUltimateName: bp?.ultimateName,
      bossTitle: bp?.title,
    };
    this.enemies.push(e);
    if (bp) {
      const trait = resolveBossTrait(bp.spriteKey, bp.style);
      e.emoteText = trait.introLine;
      e.emoteTimer = 3.2;
      this.showNotice(bp.introNotice);
      this.trauma = Math.min(1, this.trauma + 0.35);
    }
    this.shockwaves.push({
      x,
      y,
      radius: 8,
      maxRadius: bp ? 110 : 56,
      life: bp ? 0.52 : 0.35,
      maxLife: bp ? 0.52 : 0.35,
      color: accentColor,
      lineWidth: bp ? 4 : 2.5,
    });
  }

  private syncRemoteActors(players: RemotePlayerMeta[]): void {
    const selfId = this.network.getClientId();
    const seen = new Set<string>();
    for (const p of players) {
      if (p.id === selfId) continue;
      seen.add(p.id);
      const sect = SECTS[p.sectId] ?? SECTS.huashan;
      let actor = this.remoteActors.get(p.id);
      if (!actor) {
        actor = {
          id: p.id,
          name: p.name,
          isPlayer: false,
          isRemote: true,
          sectId: p.sectId,
          x: p.x,
          y: p.y,
          vx: 0,
          vy: 0,
          radius: 20,
          mass: 1.0,
          facing: p.facing,
          hp: p.hp,
          maxHp: p.maxHp,
          neili: 100,
          maxNeili: 100,
          posture: 100,
          maxPosture: 100,
          phase: p.phase,
          phaseTimer: 0,
          comboStep: p.comboStep,
          comboResetTimer: 0,
          attackCooldown: 0,
          skillCooldown: 0,
          dashCooldown: 0,
          dashTimer: 0,
          invulnTimer: 0,
          hitFlashTimer: 0,
          parrySuccessTimer: 0,
          squashX: 1,
          squashY: 1,
          walkPhase: 0,
          aiTimer: 0,
          aiStrafeDir: 1,
          hasHitCurrentSwing: new Set(),
          dead: false,
          deathTimer: 0,
          colorPrimary: sect.robeColor,
          colorAccent: sect.sashColor,
          bladeColor: sect.bladeColor,
          silk: makeSilkChain(p.x, p.y, 6),
        };
        this.remoteActors.set(p.id, actor);
      } else {
        actor.x += (p.x - actor.x) * 0.35;
        actor.y += (p.y - actor.y) * 0.35;
        actor.facing = p.facing;
        actor.hp = p.hp;
        actor.maxHp = p.maxHp;
        actor.phase = p.phase;
        actor.colorPrimary = sect.robeColor;
        actor.colorAccent = sect.sashColor;
        actor.bladeColor = sect.bladeColor;
      }
    }
    for (const id of Array.from(this.remoteActors.keys())) {
      if (!seen.has(id)) {
        this.remoteActors.delete(id);
      }
    }
  }

  private showNotice(text: string): void {
    this.activeNotice = text;
    this.noticeTimer = 2.6;
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string, scale = 1, isCrit = false): void {
    const tx = x + (Math.random() - 0.5) * 16;
    const ty = computeAntiOverlapTextY(tx, y, this.floatingTexts);
    this.floatingTexts.push({
      x: tx,
      y: ty,
      vy: -68 - Math.random() * 20,
      text,
      color,
      life: 0.78,
      maxLife: 0.78,
      scale,
      isCrit,
    });
  }

  private addCameraKick(angle: number, strength: number): void {
    const s = strength * 0.42;
    this.camKickX = clamp(this.camKickX + Math.cos(angle) * s, -8, 8);
    this.camKickY = clamp(this.camKickY + Math.sin(angle) * s, -6, 6);
  }

  private stepActorVisualMotion(a: ActorEntity, dt: number, isPlayer: boolean): void {
    // Spring-damper squash & stretch recovery for crisp, juicy martial-arts recoil
    const stiffness = isPlayer ? 240 : 190;
    const damping = isPlayer ? 19 : 16;
    let vx = a.squashVelX ?? 0;
    let vy = a.squashVelY ?? 0;
    vx += ((1 - a.squashX) * stiffness - vx * damping) * dt;
    vy += ((1 - a.squashY) * stiffness - vy * damping) * dt;
    a.squashX = clamp(a.squashX + vx * dt, 0.62, 1.48);
    a.squashY = clamp(a.squashY + vy * dt, 0.62, 1.48);
    a.squashVelX = vx;
    a.squashVelY = vy;

    // Smooth locomotion blend (0 = idle breathe, 1 = full stride)
    const speed = Math.hypot(a.vx, a.vy);
    const z = a.z ?? 0;
    const targetMoveBlend = z > 1.5 ? 0 : clamp((speed - 14) / 140, 0, 1);
    const moveBlendRate = 1 - Math.exp(-12 * dt);
    a.moveBlend = (a.moveBlend ?? 0) + (targetMoveBlend - (a.moveBlend ?? 0)) * moveBlendRate;

    // Automatically track phase duration so windup/active/recovery animate smoothly along eased curves
    if (a.visualPhaseName !== a.phase) {
      a.visualPhaseName = a.phase;
      a.visualPhaseTotal = Math.max(0.05, a.phaseTimer > 0 ? a.phaseTimer : 0.14);
    }
    const phaseTotal = Math.max(0.05, a.visualPhaseTotal ?? 0.14);
    const phaseProgress =
      a.phase === 'idle' ? 0 : clamp(1 - a.phaseTimer / phaseTotal, 0, 1);

    // Fluid martial-arts pose: shear (skewX), anticipation pull-back, directional lunge, spin pulse, recoil
    const facingRight = Math.cos(a.facing) >= 0;
    const refSpeed = isPlayer ? Math.max(120, this.stats.moveSpeed) : 220;
    const pose = computeActorCombatPose({
      phase: a.phase,
      phaseProgress,
      comboStep: a.comboStep,
      facingRight,
      speedRatio: speed / refSpeed,
      vxRatio: clamp(a.vx / (refSpeed * 1.35), -1, 1),
      vyRatio: clamp(a.vy / (refSpeed * 1.35), -1, 1),
      walkPhase: a.walkPhase,
      moveBlend: a.moveBlend ?? 0,
      z,
      vz: a.vz ?? 0,
      hitFlashActive: a.hitFlashTimer > 0,
      worldTime: this.worldTime,
      seedOffset: a.x * 0.017 + (a.isPlayer ? 0 : 1.7),
      isDiving: isPlayer && this.aerialSlamPending,
      isBoss: a.archetype === 'elder_boss',
    });

    const poseRate = 1 - Math.exp(-(a.phase === 'active' ? 32 : 20) * dt);
    a.visualTilt = (a.visualTilt ?? 0) + (pose.tilt - (a.visualTilt ?? 0)) * poseRate;
    a.visualSkewX = (a.visualSkewX ?? 0) + (pose.skewX - (a.visualSkewX ?? 0)) * poseRate;
    a.visualOffsetX = (a.visualOffsetX ?? 0) + (pose.offsetX - (a.visualOffsetX ?? 0)) * poseRate;
    a.visualOffsetY = (a.visualOffsetY ?? 0) + (pose.offsetY - (a.visualOffsetY ?? 0)) * poseRate;
    a.visualScaleX = (a.visualScaleX ?? 1) + (pose.scaleX - (a.visualScaleX ?? 1)) * poseRate;
    a.visualScaleY = (a.visualScaleY ?? 1) + (pose.scaleY - (a.visualScaleY ?? 1)) * poseRate;
    // 3-part staggered martial turn (head -> torso -> robe hem) with vertical facing hysteresis
    const initRight = a.turnTargetRight ?? Math.cos(a.facing) >= 0;
    const desiredRight = resolveFacingRightWithHysteresis(a.facing, initRight);
    const prevTurn =
      a.turnTargetRight !== undefined
        ? {
            targetRight: a.turnTargetRight,
            headRight: a.turnHeadRight ?? a.turnTargetRight,
            torsoRight: a.turnTorsoRight ?? a.turnTargetRight,
            hemRight: a.turnHemRight ?? a.turnTargetRight,
            elapsed: a.turnElapsed ?? 1,
            turnDir: a.turnDir ?? (a.turnTargetRight ? 1 : -1),
          }
        : createTurnPivotState(desiredRight);
    const turnOut = stepTurnPivotState(prevTurn, desiredRight, dt);
    a.turnTargetRight = turnOut.state.targetRight;
    a.turnHeadRight = turnOut.state.headRight;
    a.turnTorsoRight = turnOut.state.torsoRight;
    a.turnHemRight = turnOut.state.hemRight;
    a.turnElapsed = turnOut.state.elapsed;
    a.turnDir = turnOut.state.turnDir;
    a.turnPulse = turnOut.turnPulse;
    a.turnSkewX = turnOut.turnSkewX;
    a.turnScaleX = turnOut.turnScaleX;
    a.turnScaleY = turnOut.turnScaleY;
    a.visualFacingScale = turnOut.state.torsoRight ? 1 : -1;

    if (
      turnOut.justFlippedTorso &&
      isPlayer &&
      z <= 2 &&
      speed > 55 &&
      this.worldTime - this.lastBrakingDustAt > 0.1
    ) {
      this.lastBrakingDustAt = this.worldTime;
      const dustAngle = turnOut.state.turnDir > 0 ? Math.PI : 0;
      this.particles.burstDirectionalDust(a.x, a.y + 11, dustAngle, 3, '#d4c6aa', 76);
    }

    a.visualPoseArc = pose.poseArc;
    a.isDiving = isPlayer && this.aerialSlamPending;
    // Unified vertical lift lives in visualOffsetY so tilt, squash, and bob stay perfectly in phase
    a.visualBob = 0;
  }

  private spawnSmearAfterimage(a: ActorEntity, tintColor?: string, life = 0.2): void {
    this.afterimages.push({
      x: a.x + (a.visualOffsetX ?? 0) * 0.4,
      y: a.y + (a.visualOffsetY ?? 0) * 0.4,
      z: a.z ?? 0,
      facing: a.facing,
      facingRight: Math.cos(a.facing) >= 0,
      spriteKey: resolveActorSpriteKey(a),
      color: tintColor ?? a.bladeColor ?? a.colorPrimary,
      life,
      maxLife: life,
      scale: 1,
    });
  }

  private update(dt: number, now: number): void {
    this.worldTime += dt;

    // Smooth camera shake trauma, kick, and zoom-punch decay in real dt (even during hitstop!)
    this.trauma = Math.max(0, this.trauma - dt * 2.2);
    const kickDecay = Math.exp(-14 * dt);
    this.camKickX *= kickDecay;
    this.camKickY *= kickDecay;
    if (Math.abs(this.camKickX) < 0.08) this.camKickX = 0;
    if (Math.abs(this.camKickY) < 0.08) this.camKickY = 0;
    this.camZoomOffset *= Math.exp(-7.5 * dt);
    if (Math.abs(this.camZoomOffset) < 0.0005) this.camZoomOffset = 0;

    // Hit flashes tick even in hitstop for razor-sharp impact readability
    if (this.player.hitFlashTimer > 0) this.player.hitFlashTimer -= dt;
    for (const e of this.enemies) {
      if (e.hitFlashTimer > 0) e.hitFlashTimer -= dt;
    }

    // Notice timer
    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) this.activeNotice = '';
    }

    // Ambient floating plum blossom petals only while actively visible (skip on title overlay)
    if (this.gameState !== 'title') {
      this.petalSpawnTimer -= dt;
      if (this.petalSpawnTimer <= 0) {
        this.petalSpawnTimer = this.stats.rainMood ? 0.14 : 0.24;
        this.particles.spawn(
          'petal',
          this.cameraX - this.width * 0.5 + Math.random() * (this.width + 160),
          this.cameraY - this.height * 0.5 - 30,
          -35 - Math.random() * 40,
          42 + Math.random() * 38,
          3.5 + Math.random() * 3.5,
          6.5,
          this.arena.petalColor,
          0.78
        );
      }
    }

    if (this.gameState !== 'playing' || this.modalPaused) {
      if (this.gameState !== 'title' && !this.modalPaused) {
        this.particles.update(dt * 0.6);
      }
      return;
    }

    // Defeat/Victory brief final beat
    if (this.pendingEndState) {
      this.defeatDelay -= dt;
      this.particles.update(dt);
      this.updateVisualEffects(dt);
      if (this.defeatDelay <= 0) {
        this.gameState = this.pendingEndState;
        this.pendingEndState = null;
        this.syncBodyDataset();
        persistSave(this.save);
        this.emitHud(true);
      }
      return;
    }

    // Sim-level hitstop freeze (renders shake + hitflash while physics pause)
    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    this.elapsedTime += dt;

    // Input buffer decay & pointer idle clock
    this.lastPointerMoveAge = Math.min(99, this.lastPointerMoveAge + dt);
    if (this.bufferedAttack > 0) this.bufferedAttack -= dt;
    if (this.bufferedSkill > 0) this.bufferedSkill -= dt;
    if (this.bufferedSecondarySkill > 0) this.bufferedSecondarySkill -= dt;
    if (this.bufferedHeavySkill > 0) this.bufferedHeavySkill -= dt;
    if (this.bufferedUltimate > 0) this.bufferedUltimate -= dt;
    if (this.bufferedParry > 0) this.bufferedParry -= dt;
    if (this.bufferedDash > 0) this.bufferedDash -= dt;

    // Combo decay
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Trailing ghost HP bar
    if (this.ghostHp > this.player.hp) {
      this.ghostHp = Math.max(this.player.hp, this.ghostHp - dt * 52);
    } else {
      this.ghostHp = this.player.hp;
    }

    this.updatePlayer(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.updateLootDrops(dt);
    this.resolveAllActorCollisions();
    this.updateSilkChains(dt);
    this.updateVisualEffects(dt);
    this.particles.update(dt);

    // Smooth velocity-only camera follow (mouse turning never yanks the viewport)
    const targetLead = computeCameraLead(this.player.vx, this.player.vy);
    const leadDamp = 1 - Math.exp(-5.5 * dt);
    this.camLeadX += (targetLead.x - this.camLeadX) * leadDamp;
    this.camLeadY += (targetLead.y - this.camLeadY) * leadDamp;

    const rawCamX = this.player.x + this.camLeadX;
    const rawCamY = this.player.y + this.camLeadY;
    const clampedCam = clampCameraToBounds(
      rawCamX,
      rawCamY,
      this.arena.width,
      this.arena.height,
      this.width,
      this.height,
      this.getCameraZoom(),
      0
    );
    const camDamp = 1 - Math.exp(-9.2 * dt);
    this.cameraX += (clampedCam.x - this.cameraX) * camDamp;
    this.cameraY += (clampedCam.y - this.cameraY) * camDamp;

    // Check wave completion
    const aliveEnemies = this.enemies.filter((e) => !e.dead).length;
    this.lootMagnetAll = aliveEnemies === 0 && !this.pendingEndState && this.lootDrops.length > 0;
    if (aliveEnemies === 0 && !this.pendingEndState) {
      this.waveClearDelay += dt;
      if (this.waveClearDelay >= 1.2) {
        this.waveClearDelay = 0;
        if (this.save.gameMode === 'endless') {
          this.collectAllRemainingLoot(false);
          this.save.bestEndlessWave = Math.max(this.save.bestEndlessWave, this.wave);
          this.save.bestScore = Math.max(this.save.bestScore, this.score);
          this.save.bestCombo = Math.max(this.save.bestCombo, this.combo);
          persistSave(this.save);

          if (this.wave % 3 === 0 && this.cb.onEndlessBoonOpen) {
            const choices = rollEndlessBoonChoices(this.endlessBoonIds, 3);
            this.pendingEndlessNextWave = true;
            this.modalPaused = true;
            this.heldKeys.clear();
            this.cb.onEndlessBoonOpen(choices);
            this.emitHud(true);
          } else {
            this.advanceEndlessWave();
          }
        } else if (this.wave < this.arena.spawnWaves.length) {
          this.collectAllRemainingLoot(false);
          this.wave += 1;
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 24);
          this.player.neili = Math.min(this.player.maxNeili, this.player.neili + 12);
          const nextWaveDef = this.arena.spawnWaves[this.wave - 1];
          const hasBoss = nextWaveDef?.some((g) => g.archetype === 'elder_boss');
          this.spawnWave(this.wave);
          this.showNotice(
            hasBoss
              ? `第 ${this.wave}/${this.arena.spawnWaves.length} 阵 · 首领降临！`
              : `第 ${this.wave}/${this.arena.spawnWaves.length} 阵 · 强敌来袭`
          );
        } else {
          this.collectAllRemainingLoot(true);
          this.save.bestScore = Math.max(this.save.bestScore, this.score);
          this.save.bestCombo = Math.max(this.save.bestCombo, this.combo);
          if (!this.save.clearedArenas.includes(this.arena.id)) {
            this.save.clearedArenas = [...this.save.clearedArenas, this.arena.id];
          }
          const prevTiers = this.save.clearedArenaDifficulties[this.arena.id] ?? [];
          if (!prevTiers.includes(this.save.difficulty)) {
            this.save.clearedArenaDifficulties = {
              ...this.save.clearedArenaDifficulties,
              [this.arena.id]: [...prevTiers, this.save.difficulty].sort() as DifficultyTier[],
            };
          }
          if (this.save.difficulty === 1 && this.save.unlockedDifficulty < 2) {
            this.save.unlockedDifficulty = 2;
            this.lastUnlockedDifficulty = 2;
          } else if (this.save.difficulty === 2 && this.save.unlockedDifficulty < 3) {
            this.save.unlockedDifficulty = 3;
            this.lastUnlockedDifficulty = 3;
          }
          this.save.questProgress = syncRetroactiveQuestProgress(this.save);
          persistSave(this.save);
          this.pendingEndState = 'victory';
          this.defeatDelay = 0.55;
          this.showNotice(
            this.lastUnlockedDifficulty
              ? `武林称雄！已解锁「难度 ${this.lastUnlockedDifficulty}」！`
              : '武林称雄 · 此战告捷！'
          );
        }
        this.emitHud(true);
      }
    }

    // Multiplayer state delta sync (20 Hz)
    if (this.mpConnected) {
      this.network.sendState({
        x: Math.round(this.player.x),
        y: Math.round(this.player.y),
        facing: Number(this.player.facing.toFixed(2)),
        hp: Math.round(this.player.hp),
        maxHp: Math.round(this.player.maxHp),
        phase: this.player.phase,
        comboStep: this.player.comboStep,
        sectId: this.save.sectId,
      });
    }

    // Throttled HUD emit (~10 Hz max, skipped when displayed HUD state is unchanged)
    if (now - this.lastHudEmit > 96) {
      this.emitHud(false);
      this.lastHudEmit = now;
    }
  }

  private updatePlayer(dt: number): void {
    const p = this.player;

    // Timers
    p.neili = Math.min(p.maxNeili, p.neili + this.stats.neiliRegen * dt);
    if (p.attackCooldown > 0) p.attackCooldown -= dt;
    if (p.skillCooldown > 0) p.skillCooldown -= dt;
    if ((p.secondarySkillCooldown ?? 0) > 0) {
      p.secondarySkillCooldown = Math.max(0, (p.secondarySkillCooldown ?? 0) - dt);
    }
    if ((p.heavySkillCooldown ?? 0) > 0) {
      p.heavySkillCooldown = Math.max(0, (p.heavySkillCooldown ?? 0) - dt);
    }
    if ((p.hasteTimer ?? 0) > 0) {
      p.hasteTimer = Math.max(0, (p.hasteTimer ?? 0) - dt);
    }
    if (p.ultimateCooldown && p.ultimateCooldown > 0) {
      p.ultimateCooldown = Math.max(0, p.ultimateCooldown - dt);
    }
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.invulnTimer > 0) p.invulnTimer -= dt;
    if (p.parrySuccessTimer > 0) p.parrySuccessTimer = Math.max(0, p.parrySuccessTimer - dt);
    if (this.emeiHealCooldown > 0) this.emeiHealCooldown = Math.max(0, this.emeiHealCooldown - dt);
    if (p.comboResetTimer > 0) p.comboResetTimer -= dt;
    if (p.emoteTimer && p.emoteTimer > 0) p.emoteTimer -= dt;

    // Spring-damper squash/stretch, smooth lean tilt, and locomotion blend
    this.stepActorVisualMotion(p, dt, true);

    // Movement vector from held keys blended with mobile virtual joystick
    let mx = 0;
    let my = 0;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) my -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) my += 1;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) mx -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) mx += 1;
    const moveDir = resolveMovementInput(mx, my, this.touchMoveX, this.touchMoveY);

    // Resolve facing cleanly: track fresh mouse cursor, fall back to movement dir when keyboard-only
    const zoom = this.getCameraZoom();
    const worldPtrX = (this.pointerX - this.width * 0.5) / zoom + this.cameraX;
    const worldPtrY = (this.pointerY - this.height * 0.5) / zoom + this.cameraY;
    if (p.phase === 'idle') {
      p.facing = resolvePlayerFacing({
        currentFacing: p.facing,
        moveDir,
        pointerWorldX: worldPtrX,
        pointerWorldY: worldPtrY,
        playerX: p.x,
        playerY: p.y,
        pointerActive: this.pointerActive,
        pointerIdleAge: this.lastPointerMoveAge,
      });
    }

    const elapsedWindup =
      p.phase === 'windup' ? Math.max(0, this.lastAttackWindupTotal - p.phaseTimer) : 0;
    const canDefenseCancel = canCancelForDefense(p.phase, elapsedWindup, 0.11);

    // Qinggong leap/dash can cancel recovery or early attack windup frames and consumes Neili!
    if (this.bufferedDash > 0 && p.dashCooldown <= 0 && canDefenseCancel) {
      this.bufferedDash = 0;
      this.currentSwingRiposte = false;
      if (p.neili < DASH_NEILI_COST) {
        this.spawnFloatingText(p.x, p.y - 34, '内力不足', '#79b8e6', 0.95);
      } else {
        p.neili = Math.max(0, p.neili - DASH_NEILI_COST);
        const dashAngle =
          moveDir.x !== 0 || moveDir.y !== 0 ? Math.atan2(moveDir.y, moveDir.x) : p.facing;
        p.facing = dashAngle;
        p.dashTimer = 0.2;
        p.invulnTimer = 0.26;
        p.dashCooldown = this.stats.dashCooldown;
        p.phase = 'idle';
        p.phaseTimer = 0;
        p.vx = Math.cos(dashAngle) * this.stats.dashSpeed;
        p.vy = Math.sin(dashAngle) * this.stats.dashSpeed;
        // Parabolic 2.5D qinggong leap arc (~28px peak, ~0.32s hangtime)
        p.z = Math.max(p.z ?? 0, 1);
        p.vz = 345;
        p.squashX = 0.82;
        p.squashY = 1.24;
        this.camZoomOffset = Math.max(-0.012, this.camZoomOffset - 0.008);
        this.addCameraKick(dashAngle, 4.5);
        this.afterimageTimer = 0;
        this.particles.burstDirectionalDust(p.x, p.y + 8, dashAngle + Math.PI, 9, '#d8cbb0', 165);
        this.shockwaves.push({
          x: p.x,
          y: p.y + 8,
          radius: 8,
          maxRadius: 46,
          life: 0.24,
          maxLife: 0.24,
          color: 'rgba(232, 224, 200, 0.72)',
          lineWidth: 2.5,
        });
        this.audio.playDash();
      }
    }

    // Qinggong / dash silhouette afterimages & airborne wind streaks
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      this.afterimageTimer -= dt;
      if (this.afterimageTimer <= 0) {
        this.afterimageTimer = 0.036;
        this.afterimages.push({
          x: p.x,
          y: p.y,
          z: p.z ?? 0,
          facing: p.facing,
          facingRight: Math.cos(p.facing) >= 0,
          spriteKey: resolveActorSpriteKey(p),
          color: p.colorPrimary,
          life: 0.26,
          maxLife: 0.26,
          scale: 1,
        });
        this.particles.burstWindStreaks(
          p.x,
          p.y,
          p.z ?? 0,
          p.facing + Math.PI,
          2,
          p.bladeColor || '#e6f2ed'
        );
      }
    }

    // Parry input (can also cancel early attack windup frames for crisp reactive defense!)
    if (this.bufferedParry > 0 && canDefenseCancel) {
      this.bufferedParry = 0;
      this.currentSwingRiposte = false;
      p.phase = 'parry';
      p.phaseTimer = this.stats.parryWindow;
      p.squashX = 0.92;
      p.squashY = 1.08;
      this.audio.playSwing(1);
      if (this.mpConnected) this.network.sendAction('parry', p.facing, p.comboStep);
    }

    // Sect Fast Secondary Skill (KeyH / Digit1)
    const extraSkills = getSectExtraSkills(this.save.sectId);
    if (
      this.bufferedSecondarySkill > 0 &&
      (p.secondarySkillCooldown ?? 0) <= 0 &&
      (p.phase === 'idle' || p.phase === 'recovery')
    ) {
      this.bufferedSecondarySkill = 0;
      if (p.neili < extraSkills.secondary.neiliCost) {
        this.spawnFloatingText(p.x, p.y - 34, '内力不足', '#79b8e6', 0.95);
      } else {
        this.executeSecondarySkill();
      }
    }

    // Sect Heavy Control/AoE Skill (KeyY / Digit2)
    if (
      this.bufferedHeavySkill > 0 &&
      (p.heavySkillCooldown ?? 0) <= 0 &&
      (p.phase === 'idle' || p.phase === 'recovery')
    ) {
      this.bufferedHeavySkill = 0;
      if (p.neili < extraSkills.heavy.neiliCost) {
        this.spawnFloatingText(p.x, p.y - 34, '内力不足', '#79b8e6', 0.95);
      } else {
        this.executeHeavySkill();
      }
    }

    // Sect Normal Skill (KeyK)
    const sect = SECTS[this.save.sectId];
    if (
      this.bufferedSkill > 0 &&
      p.skillCooldown <= 0 &&
      (p.phase === 'idle' || p.phase === 'recovery')
    ) {
      this.bufferedSkill = 0;
      if (p.neili < sect.neiliCost) {
        this.spawnFloatingText(p.x, p.y - 34, '内力不足', '#79b8e6', 0.95);
      } else {
        this.executeSectSkill();
      }
    }

    // Equipped Supreme Manual Ultimate Skill (KeyI) — only available when a manual is equipped
    const equippedManual = getManualById(this.save.equippedManualId);
    if (
      equippedManual &&
      this.bufferedUltimate > 0 &&
      (p.ultimateCooldown ?? 0) <= 0 &&
      p.neili >= equippedManual.neiliCost &&
      (p.phase === 'idle' || p.phase === 'recovery')
    ) {
      this.bufferedUltimate = 0;
      this.executeUltimateManual(equippedManual);
    }

    // Qinggong Aerial Slam ("凌空重斩") when pressing attack while airborne!
    if (
      this.bufferedAttack > 0 &&
      (p.z ?? 0) > 6 &&
      !this.aerialSlamPending &&
      p.attackCooldown <= 0
    ) {
      this.bufferedAttack = 0;
      this.aerialSlamPending = true;
      p.phase = 'active';
      p.phaseTimer = 0.24;
      p.vz = -740;
      p.squashX = 0.8;
      p.squashY = 1.28;
      this.audio.playSwing(4);
      this.spawnSmearAfterimage(p, '#ffd470', 0.24);
      this.particles.burstWindStreaks(p.x, p.y, p.z ?? 0, -Math.PI * 0.5, 4, '#ffd470');
      this.spawnFloatingText(p.x, p.y - 44, '凌空重斩！', '#ffd470', 1.18, true);
    }

    // Light 4-Stage Combo Attack (with Perfect-Parry Riposte "破招" counter!)
    if (
      this.bufferedAttack > 0 &&
      p.attackCooldown <= 0 &&
      (p.phase === 'idle' || p.phase === 'recovery')
    ) {
      this.bufferedAttack = 0;
      const isRiposte = p.parrySuccessTimer > 0;
      this.currentSwingRiposte = isRiposte;
      if (isRiposte) {
        p.parrySuccessTimer = 0;
      }
      const nextStep = isRiposte ? 4 : getNextComboStep(p.comboStep, p.comboResetTimer);
      p.comboStep = nextStep;
      const st = COMBO_STAGES[nextStep - 1];
      const windup = (st.windup * (isRiposte ? 0.58 : 1)) / this.stats.attackSpeed;
      p.phase = 'windup';
      p.phaseTimer = windup;
      this.lastAttackWindupTotal = windup;
      p.hasHitCurrentSwing.clear();
      p.comboResetTimer = 0.95;
      p.squashX = isRiposte ? 0.84 : 0.88;
      p.squashY = isRiposte ? 1.18 : 1.14;
      if (moveDir.x !== 0 || moveDir.y !== 0) {
        p.facing = Math.atan2(moveDir.y, moveDir.x);
      } else if (this.lastPointerMoveAge > 0.65) {
        // Gentle soft lock-on toward nearest enemy when attacking purely by keyboard while stationary
        let nearest: ActorEntity | null = null;
        let bestDist = 320 * 320;
        for (const e of this.enemies) {
          if (e.dead) continue;
          const d2 = distSq(p.x, p.y, e.x, e.y);
          if (d2 < bestDist) {
            bestDist = d2;
            nearest = e;
          }
        }
        if (nearest) {
          p.facing = Math.atan2(nearest.y - p.y, nearest.x - p.x);
        }
      }
      if (isRiposte) {
        this.spawnFloatingText(p.x, p.y - 48, '破招反击！', '#ffd978', 1.24, true);
        this.particles.burstSparks(p.x, p.y, p.facing, 12, '#ffd978', 360);
      }
      if (this.mpConnected) this.network.sendAction('slash', p.facing, nextStep);
    }

    // Advance player combat state machine
    if (p.phase !== 'idle') {
      p.phaseTimer -= dt;
      const isRangedSect = sect.attackStyle === 'ranged';
      const isRiposte = this.currentSwingRiposte;
      if (p.phase === 'windup' && p.phaseTimer <= 0) {
        const st = COMBO_STAGES[Math.max(0, p.comboStep - 1) % COMBO_STAGES.length];
        p.phase = 'active';
        p.phaseTimer = st.active / this.stats.attackSpeed;
        applyImpulse(
          p,
          p.facing,
          st.lungeSpeed * (isRangedSect ? 0.16 : isRiposte ? 1.22 : 1) * p.mass
        );
        p.squashX = isRiposte ? 1.26 : 1.2;
        p.squashY = isRiposte ? 0.78 : 0.84;
        if (p.comboStep >= 3 || isRiposte) {
          this.spawnSmearAfterimage(p, isRiposte ? '#ffd978' : p.bladeColor, isRiposte ? 0.26 : 0.19);
        }
        this.audio.playSwing(p.comboStep);
        this.slashes.push({
          x: p.x,
          y: p.y,
          angle: p.facing,
          arcSpread: isRangedSect ? st.arcSpread * 0.72 : st.arcSpread * (isRiposte ? 1.15 : 1),
          radius: isRangedSect ? st.range * 0.65 : st.range * (isRiposte ? 1.16 : 1),
          life: isRiposte ? 0.28 : 0.22,
          maxLife: isRiposte ? 0.28 : 0.22,
          color: isRiposte ? '#ffd978' : p.bladeColor,
          isHeavy: p.comboStep === 4 || isRiposte,
          direction: st.direction,
        });
        if (isRangedSect) {
          this.spawnSectRangedProjectiles(p.comboStep, st);
        }
      } else if (p.phase === 'active') {
        if (this.aerialSlamPending) {
          if (p.phaseTimer <= 0) {
            p.phase = 'recovery';
            p.phaseTimer = 0.08;
          }
        } else {
          const st = COMBO_STAGES[Math.max(0, p.comboStep - 1) % COMBO_STAGES.length];
          this.checkPlayerBladeHits(
            isRangedSect ? st.range * 0.62 : st.range * (isRiposte ? 1.16 : 1),
            st.arcSpread * (isRiposte ? 0.58 : 0.5),
            (isRangedSect ? st.damageMult * 0.45 : st.damageMult) * (isRiposte ? 1.38 : 1),
            (isRangedSect ? st.knockback * 0.7 : st.knockback) * (isRiposte ? 1.25 : 1),
            isRiposte ? Math.max(st.hitstop, 0.085) : st.hitstop,
            isRiposte ? Math.max(st.shake, 0.42) : st.shake,
            isRiposte
          );
          if (p.phaseTimer <= 0) {
            p.phase = 'recovery';
            p.phaseTimer = (st.recovery * (isRiposte ? 0.72 : 1)) / this.stats.attackSpeed;
            p.attackCooldown = isRiposte ? 0.04 : 0.06;
            this.currentSwingRiposte = false;
          }
        }
      } else if ((p.phase === 'recovery' || p.phase === 'parry' || p.phase === 'stunned') && p.phaseTimer <= 0) {
        p.phase = 'idle';
        this.currentSwingRiposte = false;
      }
    }

    // Crisp asymmetric acceleration / snappy turn reversal / grounded stop (no double-damping!)
    const effectiveMoveSpeed = this.stats.moveSpeed * ((p.hasteTimer ?? 0) > 0 ? 1.24 : 1);
    const curSpeed = Math.hypot(p.vx, p.vy);
    const inControlledRun =
      p.phase === 'idle' && p.dashTimer <= 0 && curSpeed <= effectiveMoveSpeed * 1.15;

    if (inControlledRun) {
      const targetVx = moveDir.x * effectiveMoveSpeed;
      const targetVy = moveDir.y * effectiveMoveSpeed;
      const step = stepLocomotionVelocity(p, {
        targetVx,
        targetVy,
        moveSpeed: effectiveMoveSpeed,
        dt,
        accelRate: 22,
        decelRate: 17,
        turnBoostRate: 32,
      });
      p.vx = step.vx;
      p.vy = step.vy;

      // Subtle grounded dust puff on sharp reversal or hard stop
      if ((step.reversing || step.braking) && (p.z ?? 0) <= 0.5 && this.worldTime - this.lastBrakingDustAt > 0.14) {
        this.lastBrakingDustAt = this.worldTime;
        const dustAngle = Math.atan2(p.vy, p.vx);
        this.particles.burstDirectionalDust(p.x, p.y + 10, dustAngle, step.reversing ? 4 : 3, '#cfc1a6', 92);
        if (step.reversing) {
          p.squashX = 1.12;
          p.squashY = 0.9;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
    } else {
      // Dash, lunge, attack recovery steering, or knockback momentum
      if (p.phase === 'recovery' && (moveDir.x !== 0 || moveDir.y !== 0) && curSpeed < this.stats.moveSpeed * 0.7) {
        const steer = 1 - Math.exp(-8 * dt);
        p.vx += (moveDir.x * this.stats.moveSpeed * 0.35 - p.vx) * steer;
        p.vy += (moveDir.y * this.stats.moveSpeed * 0.35 - p.vy) * steer;
      }
      integratePhysics(p, dt, p.dashTimer > 0 ? 2.8 : this.stats.friction);
    }

    // Integrate 2.5D vertical qinggong arc & juicy landing feedback
    const arc = stepVerticalArc({ z: p.z ?? 0, vz: p.vz ?? 0 }, dt, 2150);
    p.z = arc.z;
    p.vz = arc.vz;
    if (arc.landed && arc.impactSpeed > 120) {
      const intensity = clamp(arc.impactSpeed / 360, 0.45, 1.15);
      p.squashX = 1 + 0.24 * intensity;
      p.squashY = 1 - 0.22 * intensity;
      p.squashVelX = 0;
      p.squashVelY = 0;
      this.trauma = Math.min(1, this.trauma + 0.14 * intensity);
      this.addCameraKick(Math.PI * 0.5, 4.2 * intensity);
      this.particles.burstLandingRing(p.x, p.y + 10, 12, '#d5c7ab');
      this.shockwaves.push({
        x: p.x,
        y: p.y + 10,
        radius: 10,
        maxRadius: 56 * intensity,
        life: 0.28,
        maxLife: 0.28,
        color: 'rgba(232, 224, 200, 0.78)',
        lineWidth: 2.6,
      });

      const boons = this.isEndlessActive() ? compileEndlessBoonEffects(this.endlessBoonIds) : null;
      // Trigger Qinggong Aerial Slam impact or "踏云震地" boon wave
      if (this.aerialSlamPending || (boons && boons.qinggongBlastStacks > 0)) {
        const isSlam = this.aerialSlamPending;
        this.aerialSlamPending = false;
        const slamStacks = boons?.slamMasterStacks ?? 0;
        const blastStacks = boons?.qinggongBlastStacks ?? 0;
        const slamRadius =
          (isSlam ? 128 : 96) * (1 + slamStacks * 0.25) + blastStacks * 18;
        const slamMult =
          (isSlam ? 1.55 : 0.72 * blastStacks) * (1 + slamStacks * 0.4);
        this.trauma = Math.min(0.85, this.trauma + (isSlam ? 0.34 : 0.18));
        this.camZoomOffset = Math.min(0.016, this.camZoomOffset + (isSlam ? 0.012 : 0.006));
        this.shockwaves.push({
          x: p.x,
          y: p.y + 6,
          radius: 14,
          maxRadius: slamRadius,
          life: 0.36,
          maxLife: 0.36,
          color: isSlam ? '#ffd470' : '#e8bd63',
          lineWidth: isSlam ? 5.5 : 3.5,
        });
        this.particles.burstSparks(p.x, p.y, 0, isSlam ? 22 : 12, '#ffd470', 380);
        this.audio.playHit(isSlam);
        if (p.phase === 'active') {
          p.phase = 'recovery';
          p.phaseTimer = 0.14;
          p.attackCooldown = 0.08;
        }
        for (const e of this.enemies) {
          if (e.dead) continue;
          if (distSq(p.x, p.y, e.x, e.y) <= (slamRadius + e.radius) ** 2) {
            this.registerHitOnEnemy(e, slamMult, isSlam ? 420 : 280, isSlam ? 0.075 : 0.03, isSlam ? 0.3 : 0.12, isSlam);
          }
        }
        this.smashPropsInCircle(p.x, p.y, slamRadius);
      }
    }

    resolveArenaBounds(p, this.arena.width, this.arena.height);
    for (const obs of this.arena.obstacles) {
      resolveObstacleCollision(p, obs);
    }

    // Sync walk cycle & footstep dust puffs to actual foot-plant zero-crossings
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > 18 && (p.z ?? 0) <= 1) {
      const distStep = speed * dt;
      p.walkPhase += distStep * 0.062;
      const strideSign = Math.sin(p.walkPhase) >= 0 ? 1 : -1;
      const prevSign = p.lastStrideSign ?? strideSign;
      p.lastStrideSign = strideSign;
      if (strideSign !== prevSign && speed > 72) {
        const backAng = Math.atan2(-p.vy, -p.vx);
        this.particles.burstDirectionalDust(p.x, p.y + 11, backAng, 2, '#cfc2a6', 64);
      }
    } else {
      p.lastStrideSign = undefined;
    }
  }

  private spawnSectRangedProjectiles(
    comboStep: number,
    st: { damageMult: number; knockback: number }
  ): void {
    const p = this.player;
    const sect = SECTS[this.save.sectId];
    const offsets =
      comboStep === 3
        ? [-0.1, 0.1]
        : comboStep === 4
          ? [-0.22, 0, 0.22]
          : [0];
    const perProjMult =
      comboStep === 3 ? 0.68 : comboStep === 4 ? 0.62 : 1.0;
    const speed = comboStep === 4 ? 690 : comboStep === 3 ? 650 : 610;
    const radius = comboStep === 4 ? 21 : comboStep === 2 ? 17 : 15;
    const life = comboStep === 4 ? 0.88 : 0.74;
    const projDmg = Math.max(1, Math.round(this.stats.damage * st.damageMult * perProjMult));

    for (const off of offsets) {
      const ang = p.facing + off;
      this.projectiles.push({
        id: `sect_qi_${this.idCounter++}`,
        ownerId: p.id,
        isPlayer: true,
        x: p.x + Math.cos(ang) * 26,
        y: p.y + Math.sin(ang) * 26,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        radius,
        damage: projDmg,
        life,
        color: p.bladeColor || sect.bladeColor,
        kind: 'qi_wave',
        knockback: Math.round(st.knockback * 0.72),
        hitIds: new Set<string>(),
      });
    }
  }

  private executeSectSkill(): void {
    const p = this.player;
    const sect = SECTS[this.save.sectId];
    p.neili -= sect.neiliCost;
    p.skillCooldown = sect.skillCooldown;
    p.phase = 'recovery';
    p.phaseTimer = 0.28;
    p.invulnTimer = 0.34;
    p.squashX = 1.28;
    p.squashY = 0.76;
    this.spawnSmearAfterimage(p, sect.accentColor, 0.24);
    this.audio.playSkill(sect.skillType);
    this.trauma = Math.min(1, this.trauma + 0.58);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.055 * this.stats.hitstopMult);

    if (sect.skillType === 'pierce_dash') {
      applyImpulse(p, p.facing, 980 * p.mass);
      this.slashes.push({
        x: p.x + Math.cos(p.facing) * 65,
        y: p.y + Math.sin(p.facing) * 65,
        angle: p.facing,
        arcSpread: 1.15,
        radius: 170,
        life: 0.3,
        maxLife: 0.3,
        color: sect.bladeColor,
        isHeavy: true,
        direction: 1,
      });
      p.hasHitCurrentSwing.clear();
      this.checkPlayerBladeHits(210, 0.85, 2.35, 620, 0.065, 0.65, true, true);
    } else if (sect.skillType === 'taiji_vortex') {
      this.shockwaves.push({
        x: p.x,
        y: p.y,
        radius: 20,
        maxRadius: 195,
        life: 0.45,
        maxLife: 0.45,
        color: '#53b597',
        lineWidth: 6,
      });
      // Reflect all nearby projectiles!
      for (const proj of this.projectiles) {
        if (!proj.isPlayer && distSq(proj.x, proj.y, p.x, p.y) < 195 * 195) {
          proj.isPlayer = true;
          proj.vx = -proj.vx * 1.4;
          proj.vy = -proj.vy * 1.4;
          proj.color = '#a8f0dc';
          this.audio.playParry();
        }
      }
      p.hasHitCurrentSwing.clear();
      this.checkPlayerBladeHits(195, Math.PI, 1.9, 760, 0.06, 0.55, true, true);
      p.neili = Math.min(p.maxNeili, p.neili + 14);
    } else if (sect.skillType === 'dragon_palm') {
      this.shockwaves.push({
        x: p.x + Math.cos(p.facing) * 75,
        y: p.y + Math.sin(p.facing) * 75,
        radius: 24,
        maxRadius: 215,
        life: 0.48,
        maxLife: 0.48,
        color: '#ffd470',
        lineWidth: 7,
      });
      this.projectiles.push({
        id: `qi_${this.idCounter++}`,
        ownerId: p.id,
        isPlayer: true,
        isSkill: true,
        x: p.x + Math.cos(p.facing) * 32,
        y: p.y + Math.sin(p.facing) * 32,
        vx: Math.cos(p.facing) * 560,
        vy: Math.sin(p.facing) * 560,
        radius: 28,
        damage: Math.round(this.stats.damage * 2.1),
        life: 0.85,
        color: '#ffd470',
        kind: 'qi_wave',
      });
      p.hasHitCurrentSwing.clear();
      this.checkPlayerBladeHits(220, 1.45, 2.45, 920, 0.072, 0.72, true, true);
    } else {
      // Emei Lotus Slash — wide healing sweep
      this.slashes.push({
        x: p.x,
        y: p.y,
        angle: p.facing,
        arcSpread: Math.PI * 1.95,
        radius: 165,
        life: 0.34,
        maxLife: 0.34,
        color: '#ffdde3',
        isHeavy: true,
        direction: 1,
      });
      const heal = 18;
      p.hp = Math.min(p.maxHp, p.hp + heal);
      this.spawnFloatingText(p.x, p.y - 36, `+${heal} 绯莲`, '#fda4af', 1.05);
      p.hasHitCurrentSwing.clear();
      this.checkPlayerBladeHits(175, Math.PI, 2.05, 580, 0.06, 0.56, true, true);
    }

    this.spawnFloatingText(p.x, p.y - 52, sect.skillName.split('·')[1] ?? sect.skillName, sect.accentColor, 1.25, true);
    this.particles.burstSparks(p.x, p.y, p.facing, 20, sect.bladeColor, 420);
    if (this.mpConnected) this.network.sendAction('skill', p.facing, 4);
    this.emitHud(true);
  }

  private executeSecondarySkill(): void {
    const p = this.player;
    const def = getSectExtraSkills(this.save.sectId).secondary;
    p.neili = Math.max(0, p.neili - def.neiliCost);
    p.secondarySkillCooldown = def.cooldown;
    p.phase = 'recovery';
    p.phaseTimer = 0.16;
    p.squashX = 1.2;
    p.squashY = 0.84;
    this.spawnSmearAfterimage(p, def.accentColor, 0.2);
    this.audio.playSwing(3);
    this.trauma = Math.min(1, this.trauma + 0.28);
    this.addCameraKick(p.facing, 4.5);

    if (this.save.sectId === 'huashan') {
      // 惊鸿三刺: 3 crisp piercing sword waves in tight fan
      for (const offset of [-0.14, 0, 0.14]) {
        const ang = p.facing + offset;
        this.projectiles.push({
          id: `qi_${this.idCounter++}`,
          ownerId: p.id,
          isPlayer: true,
          isSkill: true,
          x: p.x + Math.cos(ang) * 26,
          y: p.y + Math.sin(ang) * 26,
          vx: Math.cos(ang) * 760,
          vy: Math.sin(ang) * 760,
          radius: 13,
          damage: Math.round(this.stats.damage * 0.92),
          life: 0.62,
          color: '#7bc3ef',
          kind: 'qi_wave',
          knockback: 260,
          postureMult: 1.5,
          bonusVsStunned: 1.28,
          hitIds: new Set<string>(),
        });
      }
      this.slashes.push({
        x: p.x + Math.cos(p.facing) * 28,
        y: p.y + Math.sin(p.facing) * 28,
        angle: p.facing,
        arcSpread: 0.72,
        radius: 120,
        life: 0.2,
        maxLife: 0.2,
        color: '#a8d9ff',
        isHeavy: false,
        direction: 1,
      });
    } else if (this.save.sectId === 'wudang') {
      // 清浊双波: dual yin-yang piercing waves that slow enemies
      for (const side of [-1, 1]) {
        const perp = p.facing + Math.PI * 0.5 * side;
        const ox = Math.cos(perp) * 14;
        const oy = Math.sin(perp) * 14;
        this.projectiles.push({
          id: `qi_${this.idCounter++}`,
          ownerId: p.id,
          isPlayer: true,
          isSkill: true,
          x: p.x + Math.cos(p.facing) * 24 + ox,
          y: p.y + Math.sin(p.facing) * 24 + oy,
          vx: Math.cos(p.facing) * 610,
          vy: Math.sin(p.facing) * 610,
          radius: 16,
          damage: Math.round(this.stats.damage * 1.05),
          life: 0.85,
          color: side < 0 ? '#a8f0dc' : '#53b597',
          kind: 'qi_wave',
          knockback: 310,
          slowDuration: 1.65,
          hitIds: new Set<string>(),
        });
      }
    } else if (this.save.sectId === 'gaibang') {
      // 绊马棍势: wide sweeping knockback arc + short stun
      applyImpulse(p, p.facing, 340 * p.mass);
      this.slashes.push({
        x: p.x,
        y: p.y,
        angle: p.facing,
        arcSpread: 2.35,
        radius: 155,
        life: 0.26,
        maxLife: 0.26,
        color: '#f2b85b',
        isHeavy: true,
        direction: -1,
      });
      p.hasHitCurrentSwing.clear();
      this.checkPlayerBladeHits(160, 1.18, 1.38, 690, 0.048, 0.34, true, true);
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (isTargetInBladeArc(p.x, p.y, p.facing, 160, 1.18, e.x, e.y, e.radius)) {
          e.phase = 'stunned';
          e.phaseTimer = Math.max(e.phaseTimer, 1.1);
        }
      }
    } else {
      // 穿花飞针: 5 fast icy petals + brief move speed haste
      for (let k = -2; k <= 2; k++) {
        const ang = p.facing + k * 0.14;
        this.projectiles.push({
          id: `qi_${this.idCounter++}`,
          ownerId: p.id,
          isPlayer: true,
          isSkill: true,
          x: p.x + Math.cos(ang) * 20,
          y: p.y + Math.sin(ang) * 20,
          vx: Math.cos(ang) * 800,
          vy: Math.sin(ang) * 800,
          radius: 9,
          damage: Math.round(this.stats.damage * 0.62),
          life: 0.56,
          color: '#ffd4dc',
          kind: 'qi_wave',
          knockback: 180,
          postureMult: 1.4,
          hitIds: new Set<string>(),
        });
      }
      p.hasteTimer = 0.95;
      this.spawnFloatingText(p.x, p.y - 34, '莲步生风', '#ffd4dc', 0.92);
    }

    this.spawnFloatingText(p.x, p.y - 50, def.name, def.accentColor, 1.08, true);
    this.particles.burstSparks(p.x, p.y, p.facing, 12, def.accentColor, 320);
    if (this.mpConnected) this.network.sendAction('skill', p.facing, 2);
    this.emitHud(true);
  }

  private executeHeavySkill(): void {
    const p = this.player;
    const def = getSectExtraSkills(this.save.sectId).heavy;
    p.neili = Math.max(0, p.neili - def.neiliCost);
    p.heavySkillCooldown = def.cooldown;
    p.phase = 'recovery';
    p.phaseTimer = 0.24;
    p.invulnTimer = Math.max(p.invulnTimer, 0.36);
    p.squashX = 1.24;
    p.squashY = 0.78;
    this.spawnSmearAfterimage(p, def.accentColor, 0.26);
    this.audio.playSkill(SECTS[this.save.sectId].skillType);
    this.trauma = Math.min(1, this.trauma + 0.52);

    if (this.save.sectId === 'huashan') {
      // 飞花千刃: leap back slightly and launch 8 radial azure swords
      p.z = Math.max(p.z ?? 0, 2);
      p.vz = Math.max(p.vz ?? 0, 240);
      applyImpulse(p, p.facing + Math.PI, 360 * p.mass);
      for (let i = 0; i < 8; i++) {
        const ang = p.facing + (Math.PI * 2 * i) / 8;
        this.projectiles.push({
          id: `qi_${this.idCounter++}`,
          ownerId: p.id,
          isPlayer: true,
          isSkill: true,
          x: p.x + Math.cos(ang) * 24,
          y: p.y + Math.sin(ang) * 24,
          vx: Math.cos(ang) * 650,
          vy: Math.sin(ang) * 650,
          radius: 14,
          damage: Math.round(this.stats.damage * 1.25),
          life: 0.72,
          color: '#a8d9ff',
          kind: 'qi_wave',
          knockback: 380,
          bonusVsStunned: 1.3,
          hitIds: new Set<string>(),
        });
      }
      this.shockwaves.push({
        x: p.x,
        y: p.y,
        radius: 16,
        maxRadius: 175,
        life: 0.36,
        maxLife: 0.36,
        color: '#a8d9ff',
        lineWidth: 4.5,
      });
    } else if (this.save.sectId === 'wudang') {
      // 天枢星阵: stationary spinning array firing 3 pulsing waves + projectile reflect
      this.baguaArrays.push({
        x: p.x,
        y: p.y,
        radius: 185,
        life: 2.55,
        maxLife: 2.55,
        pulseTimer: 0.08,
        pulsesLeft: 3,
        rotation: 0,
        color: '#67d4b3',
      });
    } else if (this.save.sectId === 'gaibang') {
      // 怒龙裂地: double expanding golden earth-shatter rings + heavy stun/crate smash
      for (const cfg of [
        { maxR: 175, lineW: 7, life: 0.34, color: '#ffd470' },
        { maxR: 255, lineW: 5, life: 0.5, color: '#f29e3b' },
      ]) {
        this.shockwaves.push({
          x: p.x,
          y: p.y,
          radius: 18,
          maxRadius: cfg.maxR,
          life: cfg.life,
          maxLife: cfg.life,
          color: cfg.color,
          lineWidth: cfg.lineW,
        });
      }
      this.particles.burstLandingRing(p.x, p.y + 8, 22, '#f2b85b');
      p.hasHitCurrentSwing.clear();
      this.checkPlayerBladeHits(240, Math.PI, 1.95, 860, 0.065, 0.58, true, true);
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (distSq(p.x, p.y, e.x, e.y) <= (240 + e.radius) ** 2) {
          e.phase = 'stunned';
          e.phaseTimer = Math.max(e.phaseTimer, 0.95);
        }
      }
      this.smashPropsInCircle(p.x, p.y, 240);
    } else {
      // 绯莲净华: radiant lotus burst healing 14% HP + stun + 6 radial lotus waves
      const heal = Math.max(12, Math.round(p.maxHp * 0.14));
      p.hp = Math.min(p.maxHp, p.hp + heal);
      this.spawnFloatingText(p.x, p.y - 36, `+${heal} 净华`, '#ffd4dc', 1.08);
      this.shockwaves.push({
        x: p.x,
        y: p.y,
        radius: 18,
        maxRadius: 215,
        life: 0.44,
        maxLife: 0.44,
        color: '#ffd4dc',
        lineWidth: 6,
      });
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (distSq(p.x, p.y, e.x, e.y) <= (205 + e.radius) ** 2) {
          e.phase = 'stunned';
          e.phaseTimer = Math.max(e.phaseTimer, 1.0);
        }
      }
      p.hasHitCurrentSwing.clear();
      this.checkPlayerBladeHits(205, Math.PI, 1.55, 520, 0.055, 0.46, true, true);
      for (let i = 0; i < 6; i++) {
        const ang = p.facing + (Math.PI * 2 * i) / 6;
        this.projectiles.push({
          id: `qi_${this.idCounter++}`,
          ownerId: p.id,
          isPlayer: true,
          isSkill: true,
          x: p.x + Math.cos(ang) * 26,
          y: p.y + Math.sin(ang) * 26,
          vx: Math.cos(ang) * 580,
          vy: Math.sin(ang) * 580,
          radius: 16,
          damage: Math.round(this.stats.damage * 1.15),
          life: 0.72,
          color: '#f28fa0',
          kind: 'qi_wave',
          knockback: 360,
          hitIds: new Set<string>(),
        });
      }
    }

    this.spawnFloatingText(p.x, p.y - 54, def.name, def.accentColor, 1.2, true);
    this.particles.burstSparks(p.x, p.y, p.facing, 20, def.accentColor, 400);
    if (this.mpConnected) this.network.sendAction('skill', p.facing, 3);
    this.emitHud(true);
  }

  private executeUltimateManual(manual: UltimateManualDef): void {
    const p = this.player;
    p.neili = Math.max(0, p.neili - manual.neiliCost);
    p.ultimateCooldown = manual.cooldown;
    p.phase = 'recovery';
    p.phaseTimer = 0.34;
    p.invulnTimer = 0.5;
    p.squashX = 1.32;
    p.squashY = 0.72;
    this.audio.playUltimate();
    this.trauma = Math.min(1, this.trauma + 0.78);
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.075 * this.stats.hitstopMult);

    this.shockwaves.push({
      x: p.x,
      y: p.y,
      radius: 26,
      maxRadius: 270,
      life: 0.58,
      maxLife: 0.58,
      color: manual.color,
      lineWidth: 8,
    });

    switch (manual.effectType) {
      case 'purple_aura': {
        const heal = 28;
        p.hp = Math.min(p.maxHp, p.hp + heal);
        this.spawnFloatingText(p.x, p.y - 40, `+${heal} 烟岚`, '#f0b8ff', 1.15);
        this.checkPlayerBladeHits(250, Math.PI, 2.8, 860, 0.07, 0.7, true);
        break;
      }
      case 'nine_swords': {
        applyImpulse(p, p.facing, 1180 * p.mass);
        this.slashes.push({
          x: p.x + Math.cos(p.facing) * 80,
          y: p.y + Math.sin(p.facing) * 80,
          angle: p.facing,
          arcSpread: 1.5,
          radius: 235,
          life: 0.36,
          maxLife: 0.36,
          color: manual.accentColor,
          isHeavy: true,
          direction: 1,
        });
        this.checkPlayerBladeHits(265, 1.05, 3.3, 740, 0.08, 0.75, true);
        break;
      }
      case 'finger_fan': {
        for (let i = -2; i <= 2; i++) {
          const ang = p.facing + i * 0.2;
          this.projectiles.push({
            id: `ult_${this.idCounter++}`,
            ownerId: p.id,
            isPlayer: true,
            x: p.x + Math.cos(ang) * 28,
            y: p.y + Math.sin(ang) * 28,
            vx: Math.cos(ang) * 760,
            vy: Math.sin(ang) * 760,
            radius: 18,
            damage: Math.round(this.stats.damage * 2.2),
            life: 0.9,
            color: manual.color,
            kind: 'qi_wave',
            hitIds: new Set<string>(),
          });
        }
        break;
      }
      case 'petal_burst': {
        this.slashes.push({
          x: p.x,
          y: p.y,
          angle: p.facing,
          arcSpread: Math.PI * 2,
          radius: 220,
          life: 0.42,
          maxLife: 0.42,
          color: manual.accentColor,
          isHeavy: true,
          direction: 1,
        });
        this.checkPlayerBladeHits(245, Math.PI, 2.95, 920, 0.075, 0.72, true);
        break;
      }
      case 'dragon_burst': {
        for (const offset of [-0.18, 0.18]) {
          const ang = p.facing + offset;
          this.projectiles.push({
            id: `ult_${this.idCounter++}`,
            ownerId: p.id,
            isPlayer: true,
            x: p.x + Math.cos(ang) * 34,
            y: p.y + Math.sin(ang) * 34,
            vx: Math.cos(ang) * 620,
            vy: Math.sin(ang) * 620,
            radius: 34,
            damage: Math.round(this.stats.damage * 2.7),
            life: 0.95,
            color: manual.color,
            kind: 'qi_wave',
            hitIds: new Set<string>(),
          });
        }
        this.checkPlayerBladeHits(250, 1.5, 3.1, 1080, 0.085, 0.85, true);
        break;
      }
      case 'star_reflect': {
        for (const proj of this.projectiles) {
          if (!proj.isPlayer && distSq(proj.x, proj.y, p.x, p.y) < 320 * 320) {
            proj.isPlayer = true;
            proj.vx = -proj.vx * 1.6;
            proj.vy = -proj.vy * 1.6;
            proj.color = manual.accentColor;
            this.audio.playParry();
          }
        }
        this.checkPlayerBladeHits(265, Math.PI, 2.9, 980, 0.07, 0.78, true);
        break;
      }
      case 'solar_nova': {
        const heal = 40;
        p.hp = Math.min(p.maxHp, p.hp + heal);
        p.neili = Math.min(p.maxNeili, p.neili + 25);
        this.spawnFloatingText(p.x, p.y - 40, `+${heal} 气血 +25 内力`, '#ffe0a3', 1.15);
        this.checkPlayerBladeHits(275, Math.PI, 3.05, 920, 0.08, 0.8, true);
        break;
      }
      case 'cosmos_vortex': {
        for (const e of this.enemies) {
          if (e.dead) continue;
          const d2 = distSq(e.x, e.y, p.x, p.y);
          if (d2 < 360 * 360) {
            const ang = Math.atan2(p.y - e.y, p.x - e.x);
            applyImpulse(e, ang, 760 * e.mass);
          }
        }
        this.checkPlayerBladeHits(260, Math.PI, 3.15, 420, 0.08, 0.82, true);
        break;
      }
      case 'sunflower_rush': {
        applyImpulse(p, p.facing, 1280 * p.mass);
        for (let i = -3; i <= 3; i++) {
          const ang = p.facing + i * 0.16;
          this.projectiles.push({
            id: `ult_${this.idCounter++}`,
            ownerId: p.id,
            isPlayer: true,
            x: p.x + Math.cos(ang) * 24,
            y: p.y + Math.sin(ang) * 24,
            vx: Math.cos(ang) * 860,
            vy: Math.sin(ang) * 860,
            radius: 14,
            damage: Math.round(this.stats.damage * 2.1),
            life: 0.85,
            color: manual.color,
            kind: 'dart',
            hitIds: new Set<string>(),
          });
        }
        this.checkPlayerBladeHits(240, 1.35, 3.2, 680, 0.08, 0.78, true);
        break;
      }
      case 'star_absorb': {
        let hitCount = 0;
        for (const e of this.enemies) {
          if (e.dead) continue;
          if (distSq(e.x, e.y, p.x, p.y) < 300 * 300) {
            const ang = Math.atan2(p.y - e.y, p.x - e.x);
            applyImpulse(e, ang, 640 * e.mass);
            hitCount += 1;
          }
        }
        const heal = Math.min(72, 18 + hitCount * 14);
        p.hp = Math.min(p.maxHp, p.hp + heal);
        this.spawnFloatingText(p.x, p.y - 40, `+${heal} 噬元`, manual.accentColor, 1.15);
        this.checkPlayerBladeHits(255, Math.PI, 2.95, 520, 0.075, 0.78, true);
        break;
      }
      case 'diamond_shield': {
        const heal = 65;
        p.hp = Math.min(p.maxHp, p.hp + heal);
        p.invulnTimer = 1.1;
        this.spawnFloatingText(p.x, p.y - 40, `+${heal} 金刚`, manual.accentColor, 1.2);
        this.checkPlayerBladeHits(280, Math.PI, 3.1, 1100, 0.085, 0.86, true);
        break;
      }
      case 'six_veins': {
        for (let i = 0; i < 6; i++) {
          const ang = p.facing + (i - 2.5) * 0.16;
          this.projectiles.push({
            id: `ult_${this.idCounter++}`,
            ownerId: p.id,
            isPlayer: true,
            x: p.x + Math.cos(ang) * 32,
            y: p.y + Math.sin(ang) * 32,
            vx: Math.cos(ang) * 820,
            vy: Math.sin(ang) * 820,
            radius: 20,
            damage: Math.round(this.stats.damage * 2.55),
            life: 1.0,
            color: manual.accentColor,
            kind: 'qi_wave',
            hitIds: new Set<string>(),
          });
        }
        break;
      }
    }

    this.spawnFloatingText(p.x, p.y - 62, `绝学 · ${manual.name}`, manual.accentColor, 1.45, true);
    this.particles.burstSparks(p.x, p.y, p.facing, 34, manual.color, 540);
    if (this.mpConnected) this.network.sendAction('skill', p.facing, 4);
  }

  private checkPlayerBladeHits(
    range: number,
    halfSpread: number,
    dmgMult: number,
    knockback: number,
    hitstop: number,
    shake: number,
    forceCrit = false,
    isSkill = false
  ): void {
    const p = this.player;
    for (const e of this.enemies) {
      if (e.dead || p.hasHitCurrentSwing.has(e.id)) continue;
      if (isTargetInBladeArc(p.x, p.y, p.facing, range, halfSpread, e.x, e.y, e.radius)) {
        p.hasHitCurrentSwing.add(e.id);
        this.registerHitOnEnemy(e, dmgMult, knockback, hitstop, shake, forceCrit, isSkill);
      }
    }
    this.smashPropsInArc(p.x, p.y, p.facing, range, halfSpread);

    // Online sparring hit against remote players
    if (this.mpConnected) {
      for (const rp of this.remoteActors.values()) {
        if (p.hasHitCurrentSwing.has(rp.id)) continue;
        if (isTargetInBladeArc(p.x, p.y, p.facing, range, halfSpread, rp.x, rp.y, rp.radius)) {
          p.hasHitCurrentSwing.add(rp.id);
          const ang = Math.atan2(rp.y - p.y, rp.x - p.x);
          const dmg = computeDamage(this.stats.damage, dmgMult, this.combo, forceCrit, false);
          this.network.sendHit(rp.id, dmg, ang);
          this.particles.burstSparks(rp.x, rp.y, ang, 10, '#ffd978');
          this.audio.playHit(true);
        }
      }
    }
  }

  private registerHitOnEnemy(
    e: ActorEntity,
    dmgMult: number,
    knockback: number,
    hitstop: number,
    shake: number,
    forceCrit: boolean,
    isSkill = false
  ): void {
    const p = this.player;
    const isCrit = forceCrit || Math.random() < this.stats.critChance;
    this.combo += 1;
    this.comboTimer = 2.6;
    this.save.bestCombo = Math.max(this.save.bestCombo, this.combo);
    this.incrementQuestProgress('combos', this.combo);

    const boons = this.isEndlessActive() ? compileEndlessBoonEffects(this.endlessBoonIds) : null;
    const isFourthHit = p.comboStep === 4;
    let effectiveDmgMult = dmgMult;
    // Boon: 连环破势 boosts 4th combo hit
    if (isFourthHit && boons && boons.thunderComboStacks > 0) {
      effectiveDmgMult *= 1 + boons.thunderComboStacks * 0.35;
    }
    // Sect passive: 苍岳剑宗 · 烟岚剑意 (+28% vs stunned/broken-posture enemies)
    if (this.save.sectId === 'huashan' && e.phase === 'stunned') {
      effectiveDmgMult *= 1.28;
    }
    // Sect passive: 四海帮 · 铁骨烈酒 (+25% damage below 50% HP)
    if (this.save.sectId === 'gaibang' && p.hp < p.maxHp * 0.5) {
      effectiveDmgMult *= 1.25;
    }

    const dmg = computeDamage(this.stats.damage, effectiveDmgMult, this.combo, isCrit, e.phase === 'stunned');
    e.hp -= dmg;
    const postureBreakMult = isFourthHit && boons ? 1 + boons.thunderComboStacks * 0.65 : 1;
    e.posture -= (isCrit ? 22 : 12) * postureBreakMult;
    e.hitFlashTimer = 0.085;
    e.squashX = 0.78;
    e.squashY = 1.24;

    // Sect passive: 绯莲阁 · 绯莲生机 (4th combo hit heals 6% max HP)
    if (this.save.sectId === 'emei' && isFourthHit && this.emeiHealCooldown <= 0) {
      this.emeiHealCooldown = 1.2;
      const heal = Math.max(4, Math.round(p.maxHp * 0.06));
      p.hp = Math.min(p.maxHp, p.hp + heal);
      this.spawnFloatingText(p.x, p.y - 44, `+${heal} 绯莲`, '#fda4af', 1.0);
    }

    // Boon: 飞星余劲 launches piercing dart on swing hits
    if (boons && boons.flyingDartStacks > 0 && isFourthHit) {
      for (let d = 0; d < boons.flyingDartStacks; d++) {
        const ang = Math.atan2(e.y - p.y, e.x - p.x) + (d === 0 ? 0 : (Math.random() - 0.5) * 0.25);
        this.projectiles.push({
          id: `boon_dart_${this.idCounter++}`,
          ownerId: p.id,
          isPlayer: true,
          x: p.x + Math.cos(ang) * 20,
          y: p.y + Math.sin(ang) * 20,
          vx: Math.cos(ang) * 560,
          vy: Math.sin(ang) * 560,
          radius: 9,
          damage: Math.round(this.stats.damage * 0.7),
          life: 1.4,
          color: '#b8a8ff',
          kind: 'dart',
        });
      }
    }

    // Boss counter-stance shock burst if struck head-on during counter flash
    if ((e.counterFlashTimer ?? 0) > 0 && !e.dead && p.invulnTimer <= 0) {
      e.counterFlashTimer = 0;
      const backAng = Math.atan2(p.y - e.y, p.x - e.x);
      this.spawnFloatingText(e.x, e.y - 52, '反震！', '#ffd978', 1.22, true);
      this.applyPlayerDamage(Math.max(8, Math.round(this.stats.damage * 0.45)), backAng, 360);
    }

    const hitAngle = Math.atan2(e.y - p.y, e.x - p.x);
    applyImpulse(e, hitAngle, knockback * this.stats.knockbackMult);

    // Lifesteal from meridian nodes & Endless boon
    if (this.stats.lifestealPct > 0) {
      const heal = Math.round(dmg * this.stats.lifestealPct);
      if (heal > 0) p.hp = Math.min(p.maxHp, p.hp + heal);
    }

    // Active-combat neili regen on basic attacks only (skills never refund their own cost)
    if (!isSkill) {
      const bonusCritNeili = isCrit && boons ? boons.critNeiliStacks * 8 : 0;
      const neiliGain = computeCombatNeiliGain({ isCrit, isRanged: false, bonusCritNeili });
      p.neili = Math.min(p.maxNeili, p.neili + neiliGain);
    }

    // Posture break stuns the enemy & opens a punish window
    if (e.posture <= 0 && e.phase !== 'stunned') {
      e.posture = e.maxPosture;
      e.phase = 'stunned';
      e.phaseTimer = 1.4;
      this.spawnFloatingText(e.x, e.y - 46, '破绽！', '#ffd470', 1.2, true);
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 10,
        maxRadius: 72,
        life: 0.35,
        maxLife: 0.35,
        color: '#ffd470',
        lineWidth: 3.5,
      });
    }

    // Micro-hop enemies on crits or heavy finishers for visceral weight
    if (isCrit || p.comboStep === 4 || knockback >= 420) {
      e.z = Math.max(e.z ?? 0, 1);
      e.vz = Math.max(e.vz ?? 0, isCrit ? 220 : 165);
    }

    // Juice: sparks, ink drop splatter, hitstop, camera trauma, directional kick, zoom punch
    this.particles.burstSparks(e.x, e.y, hitAngle, isCrit ? 18 : 10, isCrit ? '#ffd470' : '#ffffff');
    this.particles.burstInk(e.x, e.y, hitAngle, isCrit ? 9 : 5, '#17201e');
    this.spawnFloatingText(
      e.x,
      e.y - e.radius - 12,
      isCrit ? `暴 ${dmg}` : `${dmg}`,
      isCrit ? '#ffd470' : '#f2ebdc',
      isCrit ? 1.18 : 1,
      isCrit
    );
    this.hitstopTimer = Math.max(this.hitstopTimer, hitstop * this.stats.hitstopMult);
    this.trauma = Math.min(0.8, this.trauma + shake * 0.55);
    this.addCameraKick(hitAngle, isCrit ? 6.0 : 3.2);
    if (isCrit || p.comboStep === 4) {
      this.camZoomOffset = Math.min(0.015, this.camZoomOffset + (isCrit ? 0.008 : 0.005));
    }
    this.audio.playHit(isCrit || p.comboStep === 4);
    this.bus.emit('combat:hit', { attackerId: p.id, targetId: e.id, damage: dmg, isCrit, combo: this.combo });

    if (e.hp <= 0 && !e.dead) {
      this.handleEnemyKill(e);
    }
  }

  private handleEnemyKill(e: ActorEntity): void {
    e.dead = true;
    e.deathTimer = 0.45;
    const def = e.archetype ? ENEMY_ARCHETYPES[e.archetype] : ENEMY_ARCHETYPES.bandit;
    const isBoss = e.archetype === 'elder_boss';

    const tierCfg = getDifficultyTierConfig(this.save.difficulty);
    const chapterXpScale = 1 + (this.arena.chapter - 1) * 0.5;
    const xpGain = Math.round(def.xpReward * chapterXpScale * tierCfg.rewardMult);
    this.killCount += 1;
    this.save.totalKills += 1;
    this.player.neili = Math.min(this.player.maxNeili, this.player.neili + 5);
    if (this.isEndlessActive()) {
      this.endlessXp += xpGain;
      this.endlessTotalXp += xpGain;
    } else {
      this.save.xp += xpGain;
      this.save.totalXp += xpGain;
    }
    this.score += Math.round((def.scoreReward + this.combo * 12) * tierCfg.rewardMult);
    this.save.bestScore = Math.max(this.save.bestScore, this.score);

    this.incrementQuestProgress('kills', 1);
    if (isBoss) {
      this.incrementQuestProgress('boss', 1);
      this.showNotice(
        this.isEndlessActive()
          ? `击破「${e.name}」！本局修为 +${xpGain}`
          : `击破「${e.name}」！修为 +${xpGain}`
      );
    }

    this.hitstopTimer = Math.max(this.hitstopTimer, (isBoss ? 0.1 : 0.055) * this.stats.hitstopMult);
    this.trauma = Math.min(1, this.trauma + (isBoss ? 0.85 : 0.42));
    this.particles.burstInk(e.x, e.y, 0, isBoss ? 28 : 14, '#111715');
    this.shockwaves.push({
      x: e.x,
      y: e.y,
      radius: 12,
      maxRadius: isBoss ? 140 : 68,
      life: 0.45,
      maxLife: 0.45,
      color: e.colorAccent,
      lineWidth: 4,
    });
    this.bus.emit('combat:kill', { targetId: e.id, isBoss });
    const isFinalWaveBoss =
      isBoss &&
      this.save.gameMode === 'story' &&
      this.wave >= this.arena.spawnWaves.length;
    this.spawnLootFromEnemy(e.x, e.y, isBoss, isFinalWaveBoss);
    persistSave(this.save);
  }

  private spawnLootFromEnemy(
    x: number,
    y: number,
    isBoss: boolean,
    isFinalWaveBoss = false
  ): void {
    const pop = (
      kind: LootDrop['kind'],
      item?: EquipmentItem,
      amount?: number,
      fragmentInfo?: LootDrop['fragmentInfo'],
      materialInfo?: LootDrop['materialInfo']
    ) => {
      const ang = Math.random() * Math.PI * 2;
      const spd = 75 + Math.random() * 125;
      this.lootDrops.push({
        id: `drop_${Date.now()}_${this.idCounter++}`,
        x,
        y,
        z: 10,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: 185 + Math.random() * 75,
        kind,
        item,
        amount,
        fragmentInfo,
        materialInfo,
        life: 32,
        bobPhase: Math.random() * Math.PI * 2,
      });
      if (kind === 'equipment' && item) {
        if (item.rarity === 'immortal') this.audio.playLootChime('immortal');
        else if (item.rarity === 'legendary') this.audio.playLootChime('legendary');
        else if (item.rarity === 'epic') this.audio.playLootChime('epic');
      } else if (kind === 'manual_fragment') {
        this.audio.playLootChime('legendary');
      } else if (kind === 'material' && materialInfo) {
        if (materialInfo.rarity === 'legendary') this.audio.playLootChime('legendary');
        else if (materialInfo.rarity === 'epic') this.audio.playLootChime('epic');
      }
    };

    const popMaterial = (isBossDrop: boolean, isFinalBossDrop: boolean) => {
      const drop = rollMaterialDrop({
        isBoss: isBossDrop,
        isFinalBoss: isFinalBossDrop,
        arenaChapter: this.arena.chapter,
        difficulty: this.save.difficulty,
      });
      if (!drop) return;
      const def = MATERIAL_BY_ID[drop.materialId];
      pop('material', undefined, undefined, undefined, {
        materialId: def.id,
        name: def.name,
        short: def.short,
        rarity: def.rarity,
        count: drop.count,
        color: def.color,
        bg: def.bg,
        border: def.border,
      });
    };

    const tierCfg = getDifficultyTierConfig(this.save.difficulty);
    const effectiveChapter = this.isEndlessActive()
      ? Math.min(6, 1 + Math.floor((this.wave - 1) / 3))
      : this.arena.chapter;

    if (isBoss) {
      // Drastically lowered boss drop rates while keeping final boss rewarding
      const bossGearChance = isFinalWaveBoss ? 0.72 : 0.42;
      if (Math.random() < bossGearChance) {
        pop(
          'equipment',
          rollEquipmentDrop({
            isBoss: true,
            arenaChapter: this.arena.chapter,
            levelRange: this.arena.levelRange,
            rarityBonus: (this.save.difficulty - 1) * 0.04,
          })
        );
      }
      // Extremely rare map-exclusive red Immortal set piece (Difficulty 3 story bosses only)
      const immortalDrop = rollImmortalSetDrop({
        arenaId: this.arena.id,
        levelRange: this.arena.levelRange,
        isBoss: true,
        difficulty: this.save.difficulty,
        isStoryMode: this.save.gameMode === 'story',
      });
      if (immortalDrop) {
        pop('equipment', immortalDrop);
        this.showNotice(`天地异象！首领掉落仙品「${immortalDrop.name}」！`);
      }
      popMaterial(true, isFinalWaveBoss);
      if (isFinalWaveBoss) {
        const frag = rollFinalBossManualFragment(this.arena.id);
        pop('manual_fragment', undefined, undefined, frag);
        if (this.save.difficulty >= 2 && Math.random() < 0.30 * (this.save.difficulty - 1)) {
          const bonusFrag = rollFinalBossManualFragment(this.arena.id);
          pop('manual_fragment', undefined, undefined, bonusFrag);
        }
      }
      const bossSilver = rollEnemySilverDrop({
        isBoss: true,
        isFinalBoss: isFinalWaveBoss || (this.isEndlessActive() && this.wave % 9 === 0),
        arenaChapter: effectiveChapter,
        difficulty: this.save.difficulty,
      });
      if (bossSilver > 0) {
        pop('silver', undefined, bossSilver);
      }
      pop('elixir', undefined, 45);
      return;
    }

    // Regular enemies: tiered silver drop (1-2 on Ch1 Diff1, scaling by map & difficulty)
    const mobSilver = rollEnemySilverDrop({
      isBoss: false,
      arenaChapter: effectiveChapter,
      difficulty: this.save.difficulty,
    });
    if (mobSilver > 0) {
      pop('silver', undefined, mobSilver);
    }
    popMaterial(false, false);
    const r = Math.random();
    const gearChance = ENEMY_EQUIPMENT_DROP_CHANCE + tierCfg.dropBonus * 0.5;
    if (r < gearChance) {
      pop(
        'equipment',
        rollEquipmentDrop({
          arenaChapter: this.arena.chapter,
          levelRange: this.arena.levelRange,
          rarityBonus: (this.save.difficulty - 1) * 0.03,
        })
      );
    } else if (r < gearChance + (ENEMY_ELIXIR_DROP_THRESHOLD - ENEMY_EQUIPMENT_DROP_CHANCE)) {
      pop('elixir', undefined, 28);
    }
  }

  private updateLootDrops(dt: number): void {
    const p = this.player;
    for (let i = this.lootDrops.length - 1; i >= 0; i--) {
      const d = this.lootDrops[i];
      d.life -= dt;
      if (d.life <= 0) {
        this.lootDrops.splice(i, 1);
        continue;
      }

      // 2.5D vertical bounce gravity physics
      if (d.z > 0 || d.vz > 0) {
        d.vz -= 680 * dt;
        d.z += d.vz * dt;
        if (d.z <= 0) {
          d.z = 0;
          d.vz = Math.abs(d.vz) > 55 ? -d.vz * 0.42 : 0;
        }
      }

      d.x = clamp(d.x + d.vx * dt, 70, this.arena.width - 70);
      d.y = clamp(d.y + d.vy * dt, 70, this.arena.height - 70);
      const drag = Math.exp(-5.4 * dt);
      d.vx *= drag;
      d.vy *= drag;

      // Gentle magnetism toward player when close, or full-arena sweep when wave is cleared
      const d2 = distSq(d.x, d.y, p.x, p.y);
      if (this.lootMagnetAll || d2 < 120 * 120) {
        const pull = normalizeVec(p.x - d.x, p.y - d.y);
        const speed = this.lootMagnetAll ? 720 : 260;
        d.vx += pull.x * speed * dt * 7;
        d.vy += pull.y * speed * dt * 7;
      }

      // Pickup!
      if (d2 < 46 * 46) {
        this.collectLootDrop(d);
        this.lootDrops.splice(i, 1);
      }
    }
  }

  private collectAllRemainingLoot(isVictory: boolean): void {
    if (this.lootDrops.length === 0) return;
    const count = this.lootDrops.length;
    const remaining = [...this.lootDrops];
    this.lootDrops = [];
    for (const d of remaining) {
      this.collectLootDrop(d);
    }
    if (!isVictory && count > 0) {
      this.showNotice(`收齐战场遗落物 · 共 ${count} 件`);
    }
  }

  private collectLootDrop(d: LootDrop): void {
    const p = this.player;
    if (d.kind === 'silver') {
      const amt = d.amount ?? 1;
      if (this.isEndlessActive()) {
        this.endlessSilver += amt;
      } else {
        this.save.silver += amt;
      }
      this.spawnFloatingText(p.x, p.y - 34, `+${amt} 碎银`, '#e8bd63', 0.96);
    } else if (d.kind === 'elixir') {
      const heal = d.amount ?? 28;
      p.hp = Math.min(p.maxHp, p.hp + heal);
      p.neili = Math.min(p.maxNeili, p.neili + 24);
      this.spawnFloatingText(p.x, p.y - 40, `+${heal} 气血`, '#53b597', 1.08);
      this.particles.burstSparks(p.x, p.y, -Math.PI * 0.5, 10, '#53b597', 180);
    } else if (d.kind === 'equipment' && d.item) {
      if (this.isEndlessActive()) {
        this.endlessInventory = [d.item, ...this.endlessInventory];
      } else {
        this.save.inventory = [d.item, ...this.save.inventory];
        persistSave(this.save);
      }
      const meta = RARITY_META[d.item.rarity];
      const isImmortal = d.item.rarity === 'immortal';
      const isLegendOrImmortal = isImmortal || d.item.rarity === 'legendary';
      this.spawnFloatingText(
        p.x,
        p.y - 48,
        isImmortal ? `获得仙品 ${d.item.name}` : `获得 ${d.item.name}`,
        meta.color,
        isImmortal ? 1.38 : d.item.rarity === 'legendary' ? 1.25 : 1.08,
        isLegendOrImmortal
      );
      this.showNotice(
        this.isEndlessActive()
          ? `拾获试炼专属${meta.label}「${d.item.name}」（按 B 打开行囊）`
          : `拾获${meta.label}「${d.item.name}」（按 B 打开行囊）`
      );
      this.particles.burstSparks(
        p.x,
        p.y,
        -Math.PI * 0.5,
        isImmortal ? 32 : d.item.rarity === 'legendary' ? 20 : 12,
        meta.color,
        isImmortal ? 320 : 260
      );
    } else if (d.kind === 'material' && d.materialInfo) {
      const m = d.materialInfo;
      if (this.isEndlessActive()) {
        this.endlessMaterials = addMaterial(
          this.endlessMaterials,
          m.materialId as Parameters<typeof addMaterial>[1],
          m.count
        );
      } else {
        this.save.materials = addMaterial(
          this.save.materials,
          m.materialId as Parameters<typeof addMaterial>[1],
          m.count
        );
        persistSave(this.save);
      }
      this.spawnFloatingText(
        p.x,
        p.y - 46,
        `+${m.count} ${m.name}`,
        m.color,
        m.rarity === 'legendary' ? 1.2 : 1.05,
        m.rarity === 'legendary'
      );
      this.particles.burstSparks(
        p.x,
        p.y,
        -Math.PI * 0.5,
        m.rarity === 'legendary' ? 16 : 9,
        m.color,
        220
      );
    } else if (d.kind === 'manual_fragment' && d.fragmentInfo) {
      const f = d.fragmentInfo;
      this.save.manualFragments = {
        ...this.save.manualFragments,
        [f.key]: (this.save.manualFragments[f.key] ?? 0) + 1,
      };
      persistSave(this.save);
      this.spawnFloatingText(
        p.x,
        p.y - 56,
        `残卷 · ${f.manualName}(${f.fragmentIndex}/5)`,
        '#f2d892',
        1.25,
        true
      );
      this.showNotice(
        `获得秘笈残卷「${f.manualName}·残卷${f.fragmentIndex}」！集齐1-5可按 B 前往「武林秘笈」合成`
      );
      this.particles.burstSparks(p.x, p.y, -Math.PI * 0.5, 22, '#f2d892', 300);
    }
    if (!this.isEndlessActive()) {
      persistSave(this.save);
    }
    this.emitHud(true);
  }

  private triggerPerfectParry(x: number, y: number, attackerId: string): void {
    this.parryCount += 1;
    this.save.totalParries += 1;
    this.incrementQuestProgress('parries', 1);
    this.player.neili = Math.min(this.player.maxNeili, this.player.neili + 24);
    this.player.invulnTimer = 0.45;
    this.player.parrySuccessTimer = 0.9;
    this.player.phase = 'idle';
    this.score += 120;
    this.hitstopTimer = Math.max(this.hitstopTimer, 0.08 * this.stats.hitstopMult);
    this.trauma = Math.min(0.85, this.trauma + 0.32);
    this.camZoomOffset = Math.min(0.016, this.camZoomOffset + 0.012);

    this.shockwaves.push({
      x,
      y,
      radius: 14,
      maxRadius: 120,
      life: 0.4,
      maxLife: 0.4,
      color: '#ffd978',
      lineWidth: 5,
    });
    this.particles.burstSparks(x, y, 0, 24, '#ffd978', 460);
    this.spawnFloatingText(x, y - 44, '招架弹反！', '#ffd978', 1.32, true);
    this.audio.playParry();

    const attacker = this.enemies.find((en) => en.id === attackerId);
    if (attacker && !attacker.dead) {
      attacker.phase = 'stunned';
      attacker.phaseTimer = 1.65;
      attacker.posture = 0;
      const pushAng = Math.atan2(attacker.y - this.player.y, attacker.x - this.player.x);
      applyImpulse(attacker, pushAng, 520);
    }

    // Sect passive: 栖云观 · 太虚借力 (+18 extra neili + auto counter qi_wave!)
    const boons = this.isEndlessActive() ? compileEndlessBoonEffects(this.endlessBoonIds) : null;
    if (this.save.sectId === 'wudang') {
      this.player.neili = Math.min(this.player.maxNeili, this.player.neili + 18);
    }
    const waveCount =
      (this.save.sectId === 'wudang' ? 1 : 0) + (boons?.parryWaveStacks ?? 0);
    if (waveCount > 0) {
      const aimAng =
        attacker && !attacker.dead
          ? Math.atan2(attacker.y - this.player.y, attacker.x - this.player.x)
          : this.player.facing;
      for (let w = 0; w < waveCount; w++) {
        const ang = aimAng + (w - (waveCount - 1) * 0.5) * 0.18;
        this.projectiles.push({
          id: `parry_wave_${this.idCounter++}`,
          ownerId: this.player.id,
          isPlayer: true,
          x: this.player.x + Math.cos(ang) * 26,
          y: this.player.y + Math.sin(ang) * 26,
          vx: Math.cos(ang) * 520,
          vy: Math.sin(ang) * 520,
          radius: 15,
          damage: Math.round(this.stats.damage * 1.15),
          life: 1.5,
          color: '#a8f0dc',
          kind: 'qi_wave',
        });
      }
    }

    this.bus.emit('combat:parry', { actorId: this.player.id, sourceId: attackerId });
    persistSave(this.save);
  }

  private applyPlayerDamage(rawDmg: number, knockAngle: number, knockForce: number): void {
    const p = this.player;
    const dmg = computeMitigatedDamage(rawDmg, this.stats.defensePct);
    p.hp = Math.max(0, p.hp - dmg);
    this.damageTaken += dmg;
    p.invulnTimer = 0.48;
    p.hitFlashTimer = 0.14;
    p.squashX = 0.8;
    p.squashY = 1.2;
    this.combo = 0;
    this.comboTimer = 0;

    applyImpulse(p, knockAngle, knockForce);
    this.trauma = Math.min(1, this.trauma + 0.52);
    this.particles.burstSparks(p.x, p.y, knockAngle, 12, '#df4d3f');
    this.spawnFloatingText(p.x, p.y - 36, `-${dmg}`, '#ff786b', 1.12);
    this.audio.playHit(true);

    if (p.hp <= 0 && !this.pendingEndState) {
      this.pendingEndState = 'defeat';
      this.defeatDelay = 0.58;

      this.save.bestScore = Math.max(this.save.bestScore, this.score);
      this.save.bestCombo = Math.max(this.save.bestCombo, this.combo);
      if (this.save.gameMode === 'endless') {
        this.save.bestEndlessWave = Math.max(this.save.bestEndlessWave, this.wave);
        // In Endless Mode, gear, materials, and silver cannot be brought in nor brought out.
        // Permanent story resources are completely protected and untouched.
        this.lastDeathPenalty = {
          silverLost: 0,
          droppedItem: null,
          droppedFrom: null,
        };
        this.resetEndlessState();
        persistSave(this.save);
        this.showNotice(`无尽试炼力竭！止步第 ${this.wave} 阵，主线等级、经脉、装备、材料与碎银完好无损`);
      } else {
        const penalty = applyDeathPenalty(this.save);
        this.save.silver = penalty.nextSilver;
        this.save.inventory = penalty.nextInventory;
        this.save.equipped = penalty.nextEquipped;
        this.lastDeathPenalty = penalty.report;
        if (penalty.report.droppedFrom === 'equipped') {
          this.reapplyStats();
        }
        persistSave(this.save);

        const { silverLost, droppedItem } = penalty.report;
        if (silverLost > 0) {
          this.spawnFloatingText(p.x, p.y - 54, `掉落 ${silverLost} 碎银`, '#e8bd63', 1.15);
        }
        if (droppedItem) {
          const meta = RARITY_META[droppedItem.rarity];
          this.spawnFloatingText(
            p.x,
            p.y - 78,
            `遗落装备·${droppedItem.name}`,
            meta.color,
            1.25,
            true
          );
        }

        if (silverLost > 0 && droppedItem) {
          const meta = RARITY_META[droppedItem.rarity];
          this.showNotice(
            `力竭倒地！掉落 ${silverLost} 碎银（10%）并遗落${meta.label}「${droppedItem.name}」`
          );
        } else if (silverLost > 0) {
          this.showNotice(`力竭倒地！掉落身上 10% 碎银（-${silverLost} 银）`);
        } else if (droppedItem) {
          const meta = RARITY_META[droppedItem.rarity];
          this.showNotice(`力竭倒地！遗落${meta.label}「${droppedItem.name}」`);
        } else {
          this.showNotice('力竭倒地 · 重整旗鼓');
        }
      }
      this.emitHud(true);
    }
  }

  private updateEnemies(dt: number): void {
    const p = this.player;
    const diff = this.getActiveWaveDiff();

    // Crowd attack token pool limits simultaneous attacking enemies to keep fights fair
    let activeAttackers = 0;
    for (const e of this.enemies) {
      if (!e.dead && (e.phase === 'windup' || e.phase === 'active')) {
        activeAttackers++;
      }
    }

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.dead) {
        e.deathTimer -= dt;
        integratePhysics(e, dt, 6.5);
        if (e.deathTimer <= 0) this.enemies.splice(i, 1);
        continue;
      }

      const def = e.archetype ? ENEMY_ARCHETYPES[e.archetype] : ENEMY_ARCHETYPES.bandit;
      if (e.attackCooldown > 0) e.attackCooldown -= dt;
      if (e.aiTimer > 0) e.aiTimer -= dt;
      this.stepActorVisualMotion(e, dt, false);

      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy);
      const toPlayerAngle = Math.atan2(dy, dx);

      // Boss 55% HP enrage phase trigger + unique signature trait activation!
      if (
        e.archetype === 'elder_boss' &&
        !e.bossEnraged &&
        e.hp > 0 &&
        e.hp <= e.maxHp * 0.55
      ) {
        e.bossEnraged = true;
        const trait = resolveBossTrait(e.bossSpriteKey, e.bossStyle);
        e.emoteText = trait.enrageLine;
        e.emoteTimer = 3.2;
        this.trauma = Math.min(1, this.trauma + 0.45);
        this.shockwaves.push({
          x: e.x,
          y: e.y,
          radius: 16,
          maxRadius: 185,
          life: 0.55,
          maxLife: 0.55,
          color: e.colorAccent,
          lineWidth: 5,
        });
        this.spawnFloatingText(e.x, e.y - 46, '狂暴！', e.colorAccent, 1.38);
        this.showNotice(`「${e.name}」真气暴走：${trait.enrageLine}`);
        this.audio.playTelegraph();

        if (trait.trait === 'phantom_clone') {
          this.spawnEnemy('assassin', clamp(e.x + 88, 120, this.arena.width - 120), clamp(e.y + 42, 120, this.arena.height - 120), trait.cloneName ?? '宗师幻影');
          const clone = this.enemies[this.enemies.length - 1];
          if (clone) {
            clone.isPhantomClone = true;
            clone.hp = Math.round(e.maxHp * 0.22);
            clone.maxHp = clone.hp;
            clone.colorPrimary = e.colorPrimary;
            clone.colorAccent = e.colorAccent;
            clone.bladeColor = e.bladeColor;
          }
        } else if (trait.trait === 'counter_stance') {
          e.counterFlashTimer = 2.2;
        } else if (trait.trait === 'shockwave_ring') {
          this.spawnGroundWave(e.x, e.y, Math.max(14, Math.round(def.damage * 0.9)), e.colorAccent, 320);
        }
      }

      // Tick burn DoT, slow debuff & counter-stance visual timer
      if ((e.slowTimer ?? 0) > 0) {
        e.slowTimer = Math.max(0, (e.slowTimer ?? 0) - dt);
      }
      if ((e.counterFlashTimer ?? 0) > 0) {
        e.counterFlashTimer = Math.max(0, (e.counterFlashTimer ?? 0) - dt);
      }
      if ((e.burnTimer ?? 0) > 0 && !e.dead) {
        e.burnTimer = Math.max(0, (e.burnTimer ?? 0) - dt);
        e.burnTickTimer = (e.burnTickTimer ?? 0) - dt;
        if (e.burnTickTimer <= 0) {
          e.burnTickTimer = 0.55;
          const burnDmg = Math.max(4, Math.round(this.stats.damage * 0.25));
          e.hp -= burnDmg;
          this.particles.burstSparks(e.x, e.y - 6, -Math.PI * 0.5, 4, '#ff9944', 110);
          this.spawnFloatingText(e.x, e.y - 34, `灼 ${burnDmg}`, '#ff944d', 0.92);
          if (e.hp <= 0) {
            this.handleEnemyKill(e);
            continue;
          }
        }
      }

      const dmgScale = diff.damage * (e.bossDamageMult ?? 1) * (e.bossEnraged ? 1.18 : 1);
      const slowMult = (e.slowTimer ?? 0) > 0 ? 0.58 : 1;
      const spdScale = diff.speed * (e.bossSpeedMult ?? 1) * (e.bossEnraged ? 1.14 : 1) * this.stats.enemySpeedMult * slowMult;
      const windupScale = (e.bossWindupMult ?? 1) * (e.bossEnraged ? 0.82 : 1);
      const recoveryScale = (e.bossRecoveryMult ?? 1) * (e.bossEnraged ? 0.76 : 1);

      if (e.phase === 'stunned') {
        e.phaseTimer -= dt;
        if (e.phaseTimer <= 0) e.phase = 'idle';
      } else if (e.phase === 'windup') {
        e.phaseTimer -= dt;
        // Active Boss Ultimate follow-up pulses (multi-hit skills)
        if (e.archetype === 'elder_boss' && (e.bossUltimateStepsLeft ?? 0) > 0) {
          e.bossUltimateTimer = (e.bossUltimateTimer ?? 0) - dt;
          if (e.bossUltimateTimer <= 0) {
            this.stepBossUltimateFollowUp(e, toPlayerAngle, dist, def.damage * dmgScale);
          }
        }
        if (e.phaseTimer <= 0) {
          e.phase = 'active';
          e.phaseTimer = 0.22;
          const baseAng = e.telegraphTargetAngle ?? toPlayerAngle;
          if (e.telegraphType === 'ultimate' && e.archetype === 'elder_boss') {
            this.fireBossUltimate(e, baseAng, toPlayerAngle, dist, def.damage * dmgScale);
          } else if (e.telegraphType === 'charge') {
            applyImpulse(e, baseAng, (e.archetype === 'elder_boss' ? 980 : 860) * e.mass);
            if (e.archetype === 'elder_boss') {
              this.shockwaves.push({
                x: e.x,
                y: e.y,
                radius: 16,
                maxRadius: 120,
                life: 0.35,
                maxLife: 0.35,
                color: e.colorAccent,
                lineWidth: 4,
              });
            }
            this.audio.playSwing(3);
          } else if (e.telegraphType === 'ranged') {
            if (e.archetype === 'elder_boss' && e.bossStyle === 'fan_darts') {
              // 柳青煞: 扇形 3 针 / 狂暴 5 针
              const count = e.bossEnraged ? 5 : 3;
              const spread = e.bossEnraged ? 0.24 : 0.26;
              for (let k = 0; k < count; k++) {
                const offset = (k - (count - 1) * 0.5) * spread;
                const ang = baseAng + offset;
                this.projectiles.push({
                  id: `dart_${this.idCounter++}`,
                  ownerId: e.id,
                  isPlayer: false,
                  x: e.x + Math.cos(ang) * 22,
                  y: e.y + Math.sin(ang) * 22,
                  vx: Math.cos(ang) * 470,
                  vy: Math.sin(ang) * 470,
                  radius: 10,
                  damage: Math.round(def.damage * dmgScale * 0.78),
                  life: 2.3,
                  color: e.bladeColor,
                  kind: 'dart',
                });
              }
              this.audio.playSwing(3);
            } else {
              this.projectiles.push({
                id: `dart_${this.idCounter++}`,
                ownerId: e.id,
                isPlayer: false,
                x: e.x + Math.cos(baseAng) * 20,
                y: e.y + Math.sin(baseAng) * 20,
                vx: Math.cos(baseAng) * 440,
                vy: Math.sin(baseAng) * 440,
                radius: 9,
                damage: Math.round(def.damage * dmgScale),
                life: 2.2,
                color: '#ff968a',
                kind: 'dart',
              });
              this.audio.playSwing(2);
            }
          } else if (e.telegraphType === 'slam') {
            // 雷吼天: 狮吼震八方环形气劲 + 冲击波
            const count = e.bossEnraged ? 8 : 5;
            const ringR = e.telegraphRadius ?? 155;
            this.shockwaves.push({
              x: e.x,
              y: e.y,
              radius: 18,
              maxRadius: ringR + 40,
              life: 0.45,
              maxLife: 0.45,
              color: e.colorAccent,
              lineWidth: 5,
            });
            for (let k = 0; k < count; k++) {
              const ang = baseAng + (Math.PI * 2 * k) / count;
              this.projectiles.push({
                id: `qi_${this.idCounter++}`,
                ownerId: e.id,
                isPlayer: false,
                x: e.x + Math.cos(ang) * 26,
                y: e.y + Math.sin(ang) * 26,
                vx: Math.cos(ang) * 340,
                vy: Math.sin(ang) * 340,
                radius: 13,
                damage: Math.round(def.damage * dmgScale * 0.85),
                life: 1.9,
                color: e.bladeColor,
                kind: 'qi_wave',
              });
            }
            this.trauma = Math.min(1, this.trauma + 0.42);
            this.audio.playSwing(3);
          } else {
            this.slashes.push({
              x: e.x,
              y: e.y,
              angle: e.facing,
              arcSpread: e.archetype === 'elder_boss' ? 2.5 : 1.75,
              radius: e.telegraphRadius ?? 88,
              life: 0.24,
              maxLife: 0.24,
              color: e.colorAccent,
              isHeavy: e.archetype === 'elder_boss',
              direction: 1,
            });
            // 厉寒洲狂暴追加一道寒冰剑气
            if (e.archetype === 'elder_boss' && e.bossStyle === 'heavy_slash' && e.bossEnraged) {
              this.projectiles.push({
                id: `qi_${this.idCounter++}`,
                ownerId: e.id,
                isPlayer: false,
                x: e.x + Math.cos(baseAng) * 26,
                y: e.y + Math.sin(baseAng) * 26,
                vx: Math.cos(baseAng) * 400,
                vy: Math.sin(baseAng) * 400,
                radius: 12,
                damage: Math.round(def.damage * dmgScale * 0.8),
                life: 1.8,
                color: e.bladeColor,
                kind: 'qi_wave',
              });
            }
            this.audio.playSwing(2);
          }
        }
      } else if (e.phase === 'active') {
        e.phaseTimer -= dt;
        // Melee / charge / slam contact check
        if (e.telegraphType !== 'ranged' && !e.hasHitCurrentSwing.has('player')) {
          const hitRange =
            e.telegraphType === 'charge'
              ? e.radius + p.radius + 16
              : (e.telegraphRadius ?? 86);
          if (dist <= hitRange + p.radius * 0.4) {
            e.hasHitCurrentSwing.add('player');
            if (p.phase === 'parry' && canParryDirection(p.x, p.y, p.facing, e.x, e.y)) {
              this.triggerPerfectParry(p.x, p.y, e.id);
            } else if (p.invulnTimer <= 0) {
              this.applyPlayerDamage(
                Math.round(def.damage * dmgScale),
                toPlayerAngle,
                e.telegraphType === 'charge' ? 460 : 340
              );
            }
          }
        }
        if (e.phaseTimer <= 0) {
          // 石震岳 rush_slam triggers a ground shockwave burst at end of charge!
          if (e.archetype === 'elder_boss' && e.bossStyle === 'rush_slam' && e.telegraphType === 'charge') {
            this.shockwaves.push({
              x: e.x,
              y: e.y,
              radius: 14,
              maxRadius: e.bossEnraged ? 150 : 120,
              life: 0.4,
              maxLife: 0.4,
              color: e.colorAccent,
              lineWidth: 4.5,
            });
            if (dist < (e.bossEnraged ? 142 : 112) && p.invulnTimer <= 0) {
              this.applyPlayerDamage(Math.round(def.damage * dmgScale * 0.72), toPlayerAngle, 420);
            }
          }
          e.phase = 'recovery';
          e.phaseTimer = def.recovery * recoveryScale;
          e.attackCooldown = (0.95 + Math.random() * 0.7) * recoveryScale;
        }
      } else if (e.phase === 'recovery') {
        e.phaseTimer -= dt;
        if (e.phaseTimer <= 0) e.phase = 'idle';
      } else {
        // Distinct movement policies per enemy archetype
        e.facing = toPlayerAngle;

        if (e.archetype === 'assassin' || (e.archetype === 'elder_boss' && e.bossStyle === 'fan_darts' && (e.bossPatternIndex ?? 0) % 2 === 1)) {
          // Kiter / Ranged Flanker keeps 220-310px distance
          if (e.aiTimer <= 0) {
            e.aiStrafeDir = e.aiStrafeDir === 1 ? -1 : 1;
            e.aiTimer = 1.3;
          }
          const strafeAng = toPlayerAngle + (Math.PI * 0.5) * e.aiStrafeDir;
          let dirX = Math.cos(strafeAng) * 0.85;
          let dirY = Math.sin(strafeAng) * 0.85;
          if (dist < 190) {
            dirX -= Math.cos(toPlayerAngle) * 1.1;
            dirY -= Math.sin(toPlayerAngle) * 1.1;
          } else if (dist > 340) {
            dirX += Math.cos(toPlayerAngle) * 0.9;
            dirY += Math.sin(toPlayerAngle) * 0.9;
          }
          const n = normalizeVec(dirX, dirY);
          e.vx += (n.x * def.speed * spdScale - e.vx) * (1 - Math.exp(-8 * dt));
          e.vy += (n.y * def.speed * spdScale - e.vy) * (1 - Math.exp(-8 * dt));
        } else {
          // Chaser / Charger / Boss close distance with light strafing
          const desired = e.archetype === 'charger' ? 145 : e.archetype === 'elder_boss' ? 98 : 58;
          if (dist > desired) {
            const speed = def.speed * spdScale;
            e.vx += (Math.cos(toPlayerAngle) * speed - e.vx) * (1 - Math.exp(-7 * dt));
            e.vy += (Math.sin(toPlayerAngle) * speed - e.vy) * (1 - Math.exp(-7 * dt));
          }
        }

        const effectiveRange =
          e.archetype === 'elder_boss'
            ? e.bossStyle === 'fan_darts' && (e.bossPatternIndex ?? 0) % 2 === 1
              ? 360
              : e.bossStyle === 'rush_slam' && (e.bossPatternIndex ?? 0) % 2 === 1
                ? 250
                : e.bossStyle === 'nova_burst' && (e.bossPatternIndex ?? 0) % 2 === 1
                  ? 220
                  : 145
            : def.attackRange;

        // Start telegraphed attack if in range & token available
        if (
          e.attackCooldown <= 0 &&
          dist <= effectiveRange &&
          activeAttackers < MAX_CONCURRENT_ATTACKERS
        ) {
          activeAttackers++;
          e.phase = 'windup';
          e.phaseTimer = def.windup * windupScale;
          e.hasHitCurrentSwing.clear();
          e.telegraphTargetAngle = toPlayerAngle;

          if (e.archetype === 'charger') {
            e.telegraphType = 'charge';
            e.telegraphLength = 250;
          } else if (e.archetype === 'assassin') {
            e.telegraphType = 'ranged';
          } else if (e.archetype === 'elder_boss') {
            const step = e.bossPatternIndex ?? 0;
            e.bossPatternIndex = step + 1;
            const triggerUltimate = step > 0 && step % 3 === 2;
            if (triggerUltimate) {
              e.telegraphType = 'ultimate';
              e.telegraphRadius = e.bossStyle === 'nova_burst' ? 230 : 190;
              e.phaseTimer = def.windup * windupScale * 1.38;
              const callout = e.bossUltimateName
                ? `绝招 · ${e.bossUltimateName}！`
                : '绝招蓄势！';
              this.spawnFloatingText(e.x, e.y - 54, callout, '#ffe082', 1.32, true);
              this.showNotice(`「${e.name}」施展绝招：${e.bossUltimateName ?? '护体绝学'}！`);
              this.trauma = Math.min(1, this.trauma + 0.3);
            } else if (e.bossStyle === 'fan_darts' && step % 3 === 1) {
              e.telegraphType = 'ranged';
            } else if (e.bossStyle === 'rush_slam' && step % 3 === 1) {
              e.telegraphType = 'charge';
              e.telegraphLength = 290;
            } else if (e.bossStyle === 'nova_burst' && step % 3 === 1) {
              e.telegraphType = 'slam';
              e.telegraphRadius = e.bossEnraged ? 180 : 150;
            } else {
              e.telegraphType = 'slash';
              e.telegraphRadius = e.bossEnraged ? 142 : 128;
            }
          } else {
            e.telegraphType = 'slash';
            e.telegraphRadius = 84;
          }
          this.audio.playTelegraph();
        }
      }

      integratePhysics(e, dt, this.stats.friction * 0.92);
      const eArc = stepVerticalArc({ z: e.z ?? 0, vz: e.vz ?? 0 }, dt, 1850);
      e.z = eArc.z;
      e.vz = eArc.vz;
      if (eArc.landed && eArc.impactSpeed > 90) {
        e.squashX = 1.18;
        e.squashY = 0.84;
        this.particles.burstDust(e.x, e.y + 10, 4, '#cbbda2');
      }
      const wallImpact = resolveArenaBounds(e, this.arena.width, this.arena.height);
      let obsImpact = 0;
      let hitBrazier = false;
      for (const obs of this.arena.obstacles) {
        const imp = resolveObstacleCollision(e, obs);
        if (imp > 0 && obs.kind === 'brazier') {
          hitBrazier = true;
        }
        obsImpact = Math.max(obsImpact, imp);
      }

      // Environmental hazard: knocking enemies into a burning brazier ignites them!
      if (hitBrazier && !e.dead && obsImpact > 140) {
        e.burnTimer = 3.0;
        e.burnTickTimer = 0.2;
        const fireDmg = Math.max(10, Math.round(this.stats.damage * 0.55));
        e.hp -= fireDmg;
        this.particles.burstSparks(e.x, e.y, -Math.PI * 0.5, 14, '#ff944d', 260);
        this.spawnFloatingText(e.x, e.y - 42, `烈火焚身 -${fireDmg}`, '#ff944d', 1.12, true);
        if (e.hp <= 0) this.handleEnemyKill(e);
      }

      // Real physics wall-slam bonus damage when knocked hard into stone pillars!
      const slamSpeed = Math.max(wallImpact, obsImpact);
      if (slamSpeed > 320 && !e.dead) {
        const slamDmg = Math.round(slamSpeed * 0.045);
        e.hp -= slamDmg;
        e.hitFlashTimer = 0.09;
        this.trauma = Math.min(1, this.trauma + 0.3);
        this.particles.burstDust(e.x, e.y, 8);
        this.spawnFloatingText(e.x, e.y - 34, `撞壁 ${slamDmg}`, '#e8bd63', 1.05);
        if (e.hp <= 0) this.handleEnemyKill(e);
      }

      const spd = Math.hypot(e.vx, e.vy);
      if (spd > 15 && (e.z ?? 0) <= 1) e.walkPhase += spd * dt * 0.05;
    }
  }

  private fireBossUltimate(
    e: ActorEntity,
    baseAng: number,
    toPlayerAngle: number,
    dist: number,
    scaledDmg: number
  ): void {
    const p = this.player;
    this.trauma = Math.min(1, this.trauma + 0.62);
    this.audio.playSwing(3);
    this.audio.playTelegraph();

    if (e.bossStyle === 'heavy_slash') {
      // 厉寒洲 · 玄霜剑阵·寒星裂空: 12-way radial frost blade wave + follow-up 6-way burst
      const count = 12;
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 18,
        maxRadius: 215,
        life: 0.56,
        maxLife: 0.56,
        color: e.bladeColor,
        lineWidth: 6,
      });
      for (let k = 0; k < count; k++) {
        const ang = baseAng + (Math.PI * 2 * k) / count;
        this.projectiles.push({
          id: `ult_ice_${this.idCounter++}`,
          ownerId: e.id,
          isPlayer: false,
          x: e.x + Math.cos(ang) * 28,
          y: e.y + Math.sin(ang) * 28,
          vx: Math.cos(ang) * 380,
          vy: Math.sin(ang) * 380,
          radius: 13,
          damage: Math.round(scaledDmg * 0.9),
          life: 2.1,
          color: e.bladeColor,
          kind: 'qi_wave',
        });
      }
      e.bossUltimateStepsLeft = 1;
      e.bossUltimateTimer = 0.28;
      e.phaseTimer = 0.62;
    } else if (e.bossStyle === 'fan_darts') {
      // 柳青煞 · 冥寒鬼爪·漫天毒雨: blink behind player + 2 spiral waves of 7 toxic needles
      const behindAng = toPlayerAngle + Math.PI;
      e.x = clamp(p.x + Math.cos(behindAng) * 190, 95, this.arena.width - 95);
      e.y = clamp(p.y + Math.sin(behindAng) * 190, 95, this.arena.height - 95);
      this.particles.burstInk(e.x, e.y, 0, 18, e.colorAccent);
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 12,
        maxRadius: 150,
        life: 0.42,
        maxLife: 0.42,
        color: e.colorAccent,
        lineWidth: 4.5,
      });
      const aim = Math.atan2(p.y - e.y, p.x - e.x);
      for (let k = 0; k < 7; k++) {
        const ang = aim + (k - 3) * 0.19;
        this.projectiles.push({
          id: `ult_dart_${this.idCounter++}`,
          ownerId: e.id,
          isPlayer: false,
          x: e.x + Math.cos(ang) * 24,
          y: e.y + Math.sin(ang) * 24,
          vx: Math.cos(ang) * 490,
          vy: Math.sin(ang) * 490,
          radius: 10,
          damage: Math.round(scaledDmg * 0.8),
          life: 2.3,
          color: e.bladeColor,
          kind: 'dart',
        });
      }
      e.bossUltimateStepsLeft = 1;
      e.bossUltimateTimer = 0.28;
      e.phaseTimer = 0.6;
    } else if (e.bossStyle === 'rush_slam') {
      // 石震岳 · 铁拳崩山·震地三连: 3 consecutive ground-cracking dash slams!
      applyImpulse(e, toPlayerAngle, 1080 * e.mass);
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 18,
        maxRadius: 165,
        life: 0.45,
        maxLife: 0.45,
        color: e.colorAccent,
        lineWidth: 5.5,
      });
      if (dist < 145 && p.invulnTimer <= 0) {
        this.applyPlayerDamage(Math.round(scaledDmg * 0.85), toPlayerAngle, 460);
      }
      e.bossUltimateStepsLeft = 2;
      e.bossUltimateTimer = 0.34;
      e.phaseTimer = 0.92;
    } else {
      // 雷吼天 · 震脉吼·金环震岳: massive roar shockwave + 16-way golden burst + knockback
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 22,
        maxRadius: 295,
        life: 0.65,
        maxLife: 0.65,
        color: '#ffe082',
        lineWidth: 8,
      });
      const count = 16;
      for (let k = 0; k < count; k++) {
        const ang = baseAng + (Math.PI * 2 * k) / count;
        this.projectiles.push({
          id: `ult_roar_${this.idCounter++}`,
          ownerId: e.id,
          isPlayer: false,
          x: e.x + Math.cos(ang) * 30,
          y: e.y + Math.sin(ang) * 30,
          vx: Math.cos(ang) * 360,
          vy: Math.sin(ang) * 360,
          radius: 14,
          damage: Math.round(scaledDmg * 0.92),
          life: 2.0,
          color: '#ffe082',
          kind: 'qi_wave',
        });
      }
      if (dist < 225) {
        if (p.phase === 'parry') {
          this.triggerPerfectParry(p.x, p.y, e.id);
        } else if (p.invulnTimer <= 0) {
          this.applyPlayerDamage(Math.round(scaledDmg), toPlayerAngle, 620);
        }
      }
      // Spawn expanding jumpable ground shockwave ring (Qinggong leaps right over!)
      this.spawnGroundWave(e.x, e.y, Math.max(14, Math.round(scaledDmg * 0.85)), e.colorAccent, 360);
      e.bossUltimateStepsLeft = 0;
      e.phaseTimer = 0.45;
    }
  }

  private stepBossUltimateFollowUp(
    e: ActorEntity,
    toPlayerAngle: number,
    dist: number,
    scaledDmg: number
  ): void {
    const left = (e.bossUltimateStepsLeft ?? 1) - 1;
    e.bossUltimateStepsLeft = left;
    e.bossUltimateTimer = 0.34;
    const p = this.player;

    if (e.bossStyle === 'heavy_slash') {
      // Secondary staggered frost ring
      for (let k = 0; k < 6; k++) {
        const ang = toPlayerAngle + (Math.PI * 2 * k) / 6 + 0.25;
        this.projectiles.push({
          id: `ult_ice2_${this.idCounter++}`,
          ownerId: e.id,
          isPlayer: false,
          x: e.x + Math.cos(ang) * 24,
          y: e.y + Math.sin(ang) * 24,
          vx: Math.cos(ang) * 430,
          vy: Math.sin(ang) * 430,
          radius: 12,
          damage: Math.round(scaledDmg * 0.78),
          life: 1.9,
          color: '#cfefff',
          kind: 'qi_wave',
        });
      }
      this.audio.playSwing(2);
    } else if (e.bossStyle === 'fan_darts') {
      // Second spiral needle volley
      for (let k = 0; k < 7; k++) {
        const ang = toPlayerAngle + (k - 3) * 0.23 + 0.1;
        this.projectiles.push({
          id: `ult_dart2_${this.idCounter++}`,
          ownerId: e.id,
          isPlayer: false,
          x: e.x + Math.cos(ang) * 22,
          y: e.y + Math.sin(ang) * 22,
          vx: Math.cos(ang) * 510,
          vy: Math.sin(ang) * 510,
          radius: 9.5,
          damage: Math.round(scaledDmg * 0.72),
          life: 2.2,
          color: '#f5b8d8',
          kind: 'dart',
        });
      }
      this.audio.playSwing(2);
    } else if (e.bossStyle === 'rush_slam') {
      // Follow-up slam charges
      applyImpulse(e, toPlayerAngle, 1020 * e.mass);
      this.shockwaves.push({
        x: e.x,
        y: e.y,
        radius: 16,
        maxRadius: 155,
        life: 0.42,
        maxLife: 0.42,
        color: e.colorAccent,
        lineWidth: 5,
      });
      this.particles.burstDust(e.x, e.y, 12);
      if (dist < 140 && p.invulnTimer <= 0) {
        this.applyPlayerDamage(Math.round(scaledDmg * 0.78), toPlayerAngle, 440);
      }
      this.trauma = Math.min(1, this.trauma + 0.35);
      this.audio.playSwing(3);
    }
  }

  private updateProjectiles(dt: number): void {
    const p = this.player;
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.life -= dt;
      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;

      if (
        proj.life <= 0 ||
        proj.x < 30 ||
        proj.x > this.arena.width - 30 ||
        proj.y < 30 ||
        proj.y > this.arena.height - 30
      ) {
        this.projectiles.splice(i, 1);
        continue;
      }

      // Obstacle hit
      let hitObs = false;
      for (const obs of this.arena.obstacles) {
        if (distSq(proj.x, proj.y, obs.x, obs.y) < (proj.radius + obs.radius) ** 2) {
          this.particles.burstSparks(proj.x, proj.y, 0, 5, proj.color);
          hitObs = true;
          break;
        }
      }
      if (hitObs) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (proj.isPlayer) {
        proj.hitIds ??= new Set<string>();
        // Player qi wave hits enemies (each enemy once per wave)
        for (const e of this.enemies) {
          if (e.dead || proj.hitIds.has(e.id)) continue;
          if (distSq(proj.x, proj.y, e.x, e.y) < (proj.radius + e.radius) ** 2) {
            proj.hitIds.add(e.id);
            const isCrit = Math.random() < this.stats.critChance;
            this.combo += 1;
            this.comboTimer = 2.6;
            this.save.bestCombo = Math.max(this.save.bestCombo, this.combo);
            this.incrementQuestProgress('combos', this.combo);

            const baseProjDmg = computeDamage(
              proj.damage,
              1.0,
              Math.min(10, this.combo),
              isCrit,
              e.phase === 'stunned'
            );
            const hitDmg = Math.round(
              baseProjDmg * (e.phase === 'stunned' && proj.bonusVsStunned ? proj.bonusVsStunned : 1)
            );
            e.hp -= hitDmg;
            e.posture -= (isCrit ? 18 : 10) * (proj.postureMult ?? 1);
            e.hitFlashTimer = 0.09;
            if (proj.slowDuration) {
              e.slowTimer = Math.max(e.slowTimer ?? 0, proj.slowDuration);
            }
            const ang = Math.atan2(proj.vy, proj.vx);
            applyImpulse(e, ang, (proj.knockback ?? 360) * this.stats.knockbackMult);
            if (this.stats.lifestealPct > 0) {
              const heal = Math.round(hitDmg * this.stats.lifestealPct);
              if (heal > 0) p.hp = Math.min(p.maxHp, p.hp + heal);
            }
            if (!proj.isSkill) {
              const projNeili = computeCombatNeiliGain({ isCrit, isRanged: true });
              p.neili = Math.min(p.maxNeili, p.neili + projNeili);
            }

            if (e.posture <= 0 && e.phase !== 'stunned') {
              e.posture = e.maxPosture;
              e.phase = 'stunned';
              e.phaseTimer = 1.4;
              this.spawnFloatingText(e.x, e.y - 46, '破绽！', '#ffd470', 1.2, true);
            }

            this.particles.burstSparks(e.x, e.y, ang, isCrit ? 14 : 9, proj.color);
            this.spawnFloatingText(
              e.x,
              e.y - 28,
              isCrit ? `暴 ${hitDmg}` : `${hitDmg}`,
              isCrit ? '#ffd470' : proj.color,
              isCrit ? 1.18 : 1.05,
              isCrit
            );
            this.audio.playHit(isCrit);
            this.bus.emit('combat:hit', {
              attackerId: p.id,
              targetId: e.id,
              damage: hitDmg,
              isCrit,
              combo: this.combo,
            });
            if (e.hp <= 0 && !e.dead) this.handleEnemyKill(e);
            if (proj.kind === 'dart') {
              this.projectiles.splice(i, 1);
              break;
            }
          }
        }
      } else {
        // Enemy dart hits player (or gets parried & reflected!)
        if (distSq(proj.x, proj.y, p.x, p.y) < (proj.radius + p.radius + 4) ** 2) {
          if (p.phase === 'parry') {
            proj.isPlayer = true;
            proj.vx = -proj.vx * 1.45;
            proj.vy = -proj.vy * 1.45;
            proj.damage = Math.round(proj.damage * 2.2);
            proj.color = '#ffd978';
            this.triggerPerfectParry(p.x, p.y, proj.ownerId);
          } else if (p.invulnTimer <= 0) {
            const ang = Math.atan2(proj.vy, proj.vx);
            this.applyPlayerDamage(proj.damage, ang, 210);
            this.projectiles.splice(i, 1);
          }
        }
      }
    }
  }

  private resolveAllActorCollisions(): void {
    const alive: ActorEntity[] = [this.player];
    for (const e of this.enemies) {
      if (!e.dead) alive.push(e);
    }
    for (let i = 0; i < alive.length; i++) {
      for (let j = i + 1; j < alive.length; j++) {
        resolveActorPairCollision(alive[i], alive[j], 0.25);
      }
    }
  }

  private updateSilkChains(dt: number): void {
    const all = [this.player, ...this.enemies, ...Array.from(this.remoteActors.values())];
    const windX = Math.sin(this.worldTime * 2.4) * 28 - 22;
    const windY = Math.cos(this.worldTime * 1.9) * 18 + 8;
    for (const a of all) {
      if (a.silk.length === 0) continue;
      // Pin head segment behind shoulders and follow 2.5D leap height
      const anchorX = a.x - Math.cos(a.facing) * (a.radius * 0.65);
      const anchorY = a.y - (a.z ?? 0) * 0.72 - Math.sin(a.facing) * (a.radius * 0.65);
      a.silk[0].x = anchorX;
      a.silk[0].y = anchorY;
      for (let i = 1; i < a.silk.length; i++) {
        const prev = a.silk[i - 1];
        const curr = a.silk[i];
        curr.x += (windX - a.vx * 0.14) * dt;
        curr.y += (windY - a.vy * 0.12) * dt;
        const dx = curr.x - prev.x;
        const dy = curr.y - prev.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const segLen = 7.5;
        if (d > segLen) {
          curr.x = prev.x + (dx / d) * segLen;
          curr.y = prev.y + (dy / d) * segLen;
        }
      }
    }
  }

  private spawnGroundWave(x: number, y: number, damage: number, color: string, maxRadius = 340): void {
    this.groundWaves.push({
      id: `gw_${this.idCounter++}`,
      x,
      y,
      radius: 26,
      maxRadius,
      speed: 235,
      thickness: 22,
      damage,
      color,
      hitPlayer: false,
      jumpedOver: false,
    });
  }

  private smashPropsInArc(x: number, y: number, angle: number, range: number, halfSpread: number): void {
    for (let i = this.breakableProps.length - 1; i >= 0; i--) {
      const pr = this.breakableProps[i];
      if (isTargetInBladeArc(x, y, angle, range, halfSpread, pr.x, pr.y, pr.radius)) {
        this.shatterPropAtIndex(i);
      }
    }
  }

  private smashPropsInCircle(x: number, y: number, radius: number): void {
    for (let i = this.breakableProps.length - 1; i >= 0; i--) {
      const pr = this.breakableProps[i];
      if (distSq(x, y, pr.x, pr.y) <= (radius + pr.radius) ** 2) {
        this.shatterPropAtIndex(i);
      }
    }
  }

  private shatterPropAtIndex(idx: number): void {
    const pr = this.breakableProps[idx];
    this.breakableProps.splice(idx, 1);
    this.particles.burstDust(pr.x, pr.y, 10, pr.kind === 'crate' ? '#a67b52' : '#b8684b');
    this.particles.burstInk(pr.x, pr.y, 0, 5, '#2b2016');
    this.audio.playHit(false);
    const roll = Math.random();
    if (roll < 0.45) {
      this.lootDrops.push({
        id: `prop_elixir_${this.idCounter++}`,
        x: pr.x,
        y: pr.y,
        z: 10,
        vx: (Math.random() - 0.5) * 90,
        vy: (Math.random() - 0.5) * 90,
        vz: 180,
        kind: 'elixir',
        amount: 26,
        life: 25,
        bobPhase: Math.random() * 6,
      });
    } else if (roll < 0.8) {
      this.lootDrops.push({
        id: `prop_silver_${this.idCounter++}`,
        x: pr.x,
        y: pr.y,
        z: 10,
        vx: (Math.random() - 0.5) * 90,
        vy: (Math.random() - 0.5) * 90,
        vz: 180,
        kind: 'silver',
        amount: 6 + Math.floor(Math.random() * 6),
        life: 25,
        bobPhase: Math.random() * 6,
      });
    } else {
      this.player.neili = Math.min(this.player.maxNeili, this.player.neili + 25);
      this.spawnFloatingText(pr.x, pr.y - 24, '+25 内力', '#79b8e6', 1.0);
    }
  }

  private updateVisualEffects(dt: number): void {
    for (let i = this.baguaArrays.length - 1; i >= 0; i--) {
      const b = this.baguaArrays[i];
      b.life -= dt;
      b.rotation += dt * 1.9;
      b.pulseTimer -= dt;
      if (b.pulseTimer <= 0 && b.pulsesLeft > 0) {
        b.pulsesLeft -= 1;
        b.pulseTimer = 0.82;
        this.shockwaves.push({
          x: b.x,
          y: b.y,
          radius: 22,
          maxRadius: b.radius,
          life: 0.42,
          maxLife: 0.42,
          color: b.color,
          lineWidth: 4.5,
        });
        // Reflect enemy projectiles entering the Bagua array
        for (const proj of this.projectiles) {
          if (!proj.isPlayer && distSq(proj.x, proj.y, b.x, b.y) <= b.radius * b.radius) {
            proj.isPlayer = true;
            proj.vx = -proj.vx * 1.4;
            proj.vy = -proj.vy * 1.4;
            proj.color = '#a8f0dc';
            this.audio.playParry();
          }
        }
        // Damage, slow, and push enemies inside the array
        for (const e of this.enemies) {
          if (e.dead) continue;
          if (distSq(b.x, b.y, e.x, e.y) <= (b.radius + e.radius) ** 2) {
            const pulseDmg = Math.round(this.stats.damage * 1.05);
            e.hp -= pulseDmg;
            e.posture -= 18;
            e.slowTimer = Math.max(e.slowTimer ?? 0, 1.4);
            e.hitFlashTimer = 0.1;
            const ang = Math.atan2(e.y - b.y, e.x - b.x);
            applyImpulse(e, ang, 460 * this.stats.knockbackMult);
            this.spawnFloatingText(e.x, e.y - 30, `${pulseDmg}`, '#98f5d8', 1.02);
            this.particles.burstSparks(e.x, e.y, ang, 8, '#67d4b3', 240);
            if (e.hp <= 0 && !e.dead) this.handleEnemyKill(e);
          }
        }
        this.smashPropsInCircle(b.x, b.y, b.radius);
      }
      if (b.life <= 0) this.baguaArrays.splice(i, 1);
    }
    for (let i = this.breakableProps.length - 1; i >= 0; i--) {
      const pr = this.breakableProps[i];
      if ((pr.hitFlashTimer ?? 0) > 0) pr.hitFlashTimer = Math.max(0, (pr.hitFlashTimer ?? 0) - dt);
    }
    for (let i = this.groundWaves.length - 1; i >= 0; i--) {
      const w = this.groundWaves[i];
      w.radius += w.speed * dt;
      if (!w.hitPlayer && !w.jumpedOver) {
        const res = evaluateGroundWaveHit(
          w.x,
          w.y,
          w.radius,
          w.thickness,
          this.player.x,
          this.player.y,
          this.player.z ?? 0,
          this.player.radius
        );
        if (res === 'jumped') {
          w.jumpedOver = true;
          this.player.neili = Math.min(this.player.maxNeili, this.player.neili + 14);
          this.score += 60;
          this.spawnFloatingText(this.player.x, this.player.y - 52, '凌空闪避！', '#a8f0dc', 1.15, true);
        } else if (res === 'hit' && this.player.invulnTimer <= 0) {
          w.hitPlayer = true;
          const pushAng = Math.atan2(this.player.y - w.y, this.player.x - w.x);
          this.applyPlayerDamage(w.damage, pushAng, 340);
        }
      }
      if (w.radius >= w.maxRadius) {
        this.groundWaves.splice(i, 1);
      }
    }
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }
    if (this.slashes.length > 20) this.slashes.splice(0, this.slashes.length - 20);
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      this.shockwaves[i].life -= dt;
      if (this.shockwaves[i].life <= 0) this.shockwaves.splice(i, 1);
    }
    if (this.shockwaves.length > 18) this.shockwaves.splice(0, this.shockwaves.length - 18);
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }
    if (this.afterimages.length > 26) this.afterimages.splice(0, this.afterimages.length - 26);
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.life -= dt;
      f.y += f.vy * dt;
      f.vy *= Math.exp(-3.5 * dt);
      if (f.life <= 0) this.floatingTexts.splice(i, 1);
    }
    if (this.floatingTexts.length > 30) this.floatingTexts.splice(0, this.floatingTexts.length - 30);
  }

  private render(): void {
    const shake = computeHarmonicCameraShake(this.trauma, this.worldTime);
    const shakeX = shake.x + this.camKickX;
    const shakeY = shake.y + this.camKickY;

    renderGameFrame(this.ctx, this.width, this.height, {
      arena: this.arena,
      player: this.player,
      enemies: this.enemies,
      remotePlayers: Array.from(this.remoteActors.values()),
      obstacles: this.arena.obstacles,
      breakableProps: this.breakableProps,
      groundWaves: this.groundWaves,
      baguaArrays: this.baguaArrays,
      lootDrops: this.lootDrops,
      projectiles: this.projectiles,
      slashes: this.slashes,
      shockwaves: this.shockwaves,
      afterimages: this.afterimages,
      floatingTexts: this.floatingTexts,
      particles: this.particles,
      cameraX: this.cameraX,
      cameraY: this.cameraY,
      zoom: this.getCameraZoom() + this.camZoomOffset,
      shakeX,
      shakeY,
      time: this.worldTime,
      rainMood: this.stats.rainMood,
      qiyuAvailable: !this.qiyuTriggered,
      nearQiyu: this.isNearQiyu(),
      showMinimap: this.gameState === 'playing',
      comboCount: this.combo,
    });
  }

  private emitHud(force: boolean): void {
    if (!force && this.gameState === 'title') return;
    let aliveCount = 0;
    let boss: ActorEntity | undefined;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (!e.dead) {
        aliveCount++;
        if (e.archetype === 'elder_boss') boss = e;
      }
    }
    this.audio.setBossIntensity(Boolean(boss) && this.gameState === 'playing');

    const activeTotalXp = this.getActiveTotalXp();
    const activeSilver = this.getActiveSilver();
    const nearQiyu = this.isNearQiyu();
    const bagCount = this.getActiveInventory().length;
    const muted = this.audio.isMuted();
    const bgmMuted = this.audio.isBgmMuted();

    const sig = computeHudEmitSignature({
      gameState: this.gameState,
      gameMode: this.save.gameMode,
      sectId: this.save.sectId,
      arenaId: this.arena.id,
      wave: this.wave,
      enemiesRemaining: aliveCount,
      hp: this.player.hp,
      ghostHp: this.ghostHp,
      neili: this.player.neili,
      maxHp: this.player.maxHp,
      maxNeili: this.player.maxNeili,
      totalXp: activeTotalXp,
      silver: activeSilver,
      combo: this.combo,
      score: this.score,
      skillCooldown: Math.max(0, this.player.skillCooldown),
      secondarySkillCooldown: Math.max(0, this.player.secondarySkillCooldown ?? 0),
      heavySkillCooldown: Math.max(0, this.player.heavySkillCooldown ?? 0),
      ultimateCooldown: Math.max(0, this.player.ultimateCooldown ?? 0),
      dashCooldown: Math.max(0, this.player.dashCooldown),
      parryActive: this.player.phase === 'parry',
      bossHp: boss ? Math.max(0, boss.hp) : undefined,
      bossPosture: boss ? Math.max(0, boss.posture) : undefined,
      bossEnraged: boss?.bossEnraged,
      nearQiyu,
      qiyuTriggered: this.qiyuTriggered,
      activeNotice: this.activeNotice,
      bagCount,
      multiplayerCount: this.remoteMeta.length,
      muted,
      bgmMuted,
    });
    if (!force && sig === this.lastHudSignature) {
      return;
    }
    this.lastHudSignature = sig;

    const sect = SECTS[this.save.sectId];
    const powerEval = computeCombatPower(this.getEffectiveSaveForCombat());
    const extra = getSectExtraSkills(this.save.sectId);
    const um = getManualById(this.save.equippedManualId);

    this.cb.onHudUpdate({
      gameState: this.gameState,
      gameMode: this.save.gameMode,
      sectId: this.save.sectId,
      arenaId: this.arena.id,
      arenaName: this.arena.name,
      arenaSubtitle: this.arena.subtitle,
      wave: this.wave,
      totalWaves: this.save.gameMode === 'endless' ? 9999 : this.arena.spawnWaves.length,
      enemiesRemaining: aliveCount,
      hp: Math.round(this.player.hp),
      maxHp: Math.round(this.player.maxHp),
      ghostHp: Math.round(this.ghostHp),
      neili: Math.round(this.player.neili),
      maxNeili: Math.round(this.player.maxNeili),
      xp: Math.round(this.getActiveXp()),
      totalXp: Math.round(activeTotalXp),
      silver: Math.round(activeSilver),
      sectRep: Math.round(this.save.sectRep),
      realmLabel: getRealmLabel(activeTotalXp, this.getActiveUnlockedMeridians().length),
      combatPower: powerEval.total,
      combatPowerTier: powerEval.tierLabel,
      combo: this.combo,
      bestCombo: this.save.bestCombo,
      score: Math.round(this.score),
      bestScore: Math.round(this.save.bestScore),
      bestEndlessWave: this.save.bestEndlessWave,
      damageTaken: Math.round(this.damageTaken),
      elapsedTime: this.elapsedTime,
      parryCount: this.parryCount,
      killCount: this.killCount,
      skillCooldown: Math.max(0, this.player.skillCooldown),
      skillMaxCooldown: sect.skillCooldown,
      secondarySkillName: extra.secondary.name,
      secondarySkillCooldown: Math.max(0, this.player.secondarySkillCooldown ?? 0),
      secondarySkillMaxCooldown: extra.secondary.cooldown,
      secondarySkillNeiliCost: extra.secondary.neiliCost,
      secondarySkillColor: extra.secondary.accentColor,
      heavySkillName: extra.heavy.name,
      heavySkillCooldown: Math.max(0, this.player.heavySkillCooldown ?? 0),
      heavySkillMaxCooldown: extra.heavy.cooldown,
      heavySkillNeiliCost: extra.heavy.neiliCost,
      heavySkillColor: extra.heavy.accentColor,
      ultimateName: um ? um.name : null,
      ultimateDesc: um ? um.desc : null,
      ultimateColor: um ? um.color : null,
      ultimateNeiliCost: um ? um.neiliCost : 0,
      ultimateCooldown: um ? Math.max(0, this.player.ultimateCooldown ?? 0) : 0,
      ultimateMaxCooldown: um ? um.cooldown : 1,
      dashCooldown: Math.max(0, this.player.dashCooldown),
      dashMaxCooldown: this.stats.dashCooldown,
      dashNeiliCost: DASH_NEILI_COST,
      parryActive: this.player.phase === 'parry',
      neiliCost: sect.neiliCost,
      skillName: sect.skillName,
      difficultyLabel: this.arena.difficultyLabel,
      difficultyTier: this.save.difficulty,
      difficultyTierLabel: getDifficultyTierConfig(this.save.difficulty).shortLabel,
      unlockedDifficulty: this.save.unlockedDifficulty,
      lastUnlockedDifficulty: this.lastUnlockedDifficulty,
      lastDeathPenalty: this.lastDeathPenalty,
      bossName: boss?.name,
      bossTitle: boss
        ? boss.bossTitle ??
          (this.save.gameMode === 'endless'
            ? ARENAS[getEndlessBossIndex(this.wave)].bossProfile.title
            : this.arena.bossProfile.title)
        : undefined,
      bossEnraged: boss?.bossEnraged,
      bossHp: boss ? Math.round(Math.max(0, boss.hp)) : undefined,
      bossMaxHp: boss ? Math.round(boss.maxHp) : undefined,
      bossPosture: boss ? Math.round(Math.max(0, boss.posture)) : undefined,
      bossMaxPosture: boss ? Math.round(boss.maxPosture) : undefined,
      nearQiyu,
      qiyuTriggered: this.qiyuTriggered,
      activeNotice: this.activeNotice,
      muted,
      bgmMuted,
      multiplayerConnected: this.mpConnected,
      multiplayerRoom: this.mpRoom,
      multiplayerCount: this.remoteMeta.length,
      multiplayerPlayers: this.remoteMeta,
      chatMessages: this.chatMessages,
      aiSparringActive: this.aiSparringActive,
      saveProgress: {
        ...this.save,
        xp: Math.round(this.getActiveXp()),
        totalXp: Math.round(activeTotalXp),
        unlockedMeridians: [...this.getActiveUnlockedMeridians()],
        silver: Math.round(activeSilver),
        materials: { ...this.getActiveMaterials() },
        equipped: this.getActiveEquipped(),
        inventory: this.getActiveInventory(),
      },
      bagCount,
      endlessBoonIds: [...this.endlessBoonIds],
    });
  }

  private handleResize = (): void => {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width));
    const h = Math.max(240, Math.round(rect.height));
    const dpr = resolveAdaptiveCanvasDpr(window.devicePixelRatio || 1, w, h);
    const bufW = Math.round(w * dpr);
    const bufH = Math.round(h * dpr);
    if (this.width === w && this.height === h && this.canvas.width === bufW && this.canvas.height === bufH) {
      return;
    }
    this.width = w;
    this.height = h;
    this.canvas.width = bufW;
    this.canvas.height = bufH;
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
    ) {
      return;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      if (this.modalPaused) {
        this.cb.onModalShortcut?.(null);
      } else if (this.gameState !== 'title') {
        this.togglePause();
      }
      return;
    }

    if (e.code === 'KeyV') {
      this.toggleMute();
      return;
    }

    if (e.code === 'KeyN') {
      this.toggleBgm();
      return;
    }

    if (e.code === 'KeyM') {
      this.cb.onModalShortcut?.('meridian');
      return;
    }
    if (e.code === 'KeyQ') {
      this.cb.onModalShortcut?.('quest');
      return;
    }
    if (e.code === 'KeyO') {
      this.cb.onModalShortcut?.('multiplayer');
      return;
    }
    if (e.code === 'KeyX') {
      this.cb.onModalShortcut?.('mod');
      return;
    }
    if (e.code === 'KeyB') {
      this.cb.onModalShortcut?.('bag');
      return;
    }
    if (e.code === 'KeyU') {
      this.cb.onModalShortcut?.('drive');
      return;
    }
    if (e.code === 'KeyR') {
      this.cb.onModalShortcut?.('leaderboard');
      return;
    }

    if (this.gameState === 'title') {
      if (!this.modalPaused && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        this.startGame();
      }
      return;
    }

    if (this.gameState !== 'playing' || this.modalPaused) return;

    this.audio.unlock();
    const isRepeat = e.repeat;
    this.heldKeys.add(e.code);

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }

    if (!isRepeat) {
      if (e.code === 'KeyJ') this.bufferedAttack = 0.14;
      if (e.code === 'KeyH' || e.code === 'Digit1') this.bufferedSecondarySkill = 0.14;
      if (e.code === 'KeyY' || e.code === 'Digit2') this.bufferedHeavySkill = 0.14;
      if (e.code === 'KeyK') this.bufferedSkill = 0.14;
      if (e.code === 'KeyI' && this.save.equippedManualId) this.bufferedUltimate = 0.14;
      if (e.code === 'KeyL' || e.code === 'KeyF' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        this.bufferedParry = 0.14;
      }
      if (e.code === 'Space') this.bufferedDash = 0.14;
      if (e.code === 'KeyE') this.triggerQiyu();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private orientationTimer: number | null = null;

  private handleOrientationChange = (): void => {
    this.handleResize();
    if (this.orientationTimer !== null) {
      window.clearTimeout(this.orientationTimer);
    }
    this.orientationTimer = window.setTimeout(() => {
      this.orientationTimer = null;
      this.handleResize();
    }, 140);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    const rect = this.canvas.getBoundingClientRect();
    this.pointerX = e.clientX - rect.left;
    this.pointerY = e.clientY - rect.top;
    this.pointerActive = true;
    this.lastPointerMoveAge = 0;
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.gameState !== 'playing' || this.modalPaused) return;
    if (e.target !== this.canvas) return;
    this.audio.unlock();
    if (e.pointerType === 'touch') return;
    const rect = this.canvas.getBoundingClientRect();
    this.pointerX = e.clientX - rect.left;
    this.pointerY = e.clientY - rect.top;
    this.pointerActive = true;
    this.lastPointerMoveAge = 0;
    if (e.button === 0) this.bufferedAttack = 0.14;
    if (e.button === 2) this.bufferedSkill = 0.14;
  };

  private handleContextMenu = (e: MouseEvent): void => {
    if (this.gameState === 'playing') e.preventDefault();
  };

  private handleBlur = (): void => {
    this.heldKeys.clear();
    this.bufferedAttack = 0;
    this.bufferedSkill = 0;
    this.bufferedSecondarySkill = 0;
    this.bufferedHeavySkill = 0;
    this.bufferedParry = 0;
    this.bufferedDash = 0;
  };

  private handleVisibilityChange = (): void => {
    this.handleBlur();
    this.audio.setTabHidden(document.hidden);
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
    if (this.canvas.parentElement && typeof ResizeObserver !== 'undefined') {
      this.resizeObs = new ResizeObserver(this.handleResize);
      this.resizeObs.observe(this.canvas.parentElement);
    }
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleOrientationChange);
  }

  private unbindEvents(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleOrientationChange);
    if (this.orientationTimer !== null) {
      window.clearTimeout(this.orientationTimer);
      this.orientationTimer = null;
    }
  }
}
