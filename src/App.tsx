/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { User } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import { CloudDriveModal } from './components/CloudDriveModal';
import { EndlessBoonModal } from './components/EndlessBoonModal';
import { EquipmentModal } from './components/EquipmentModal';
import { HudOverlay } from './components/HudOverlay';
import { InfoModal } from './components/InfoModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { MeridianModal } from './components/MeridianModal';
import { MobileControls } from './components/MobileControls';
import { ModModal } from './components/ModModal';
import { MultiplayerModal } from './components/MultiplayerModal';
import { QiyuModal } from './components/QiyuModal';
import { QuestModal } from './components/QuestModal';
import { RuntimeNotices } from './components/RuntimeNotices';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { EndlessBoonDef } from './game/data/endlessBoons';
import { JianghuGameLoop } from './game/engine/gameLoop';
import { getPlayerLevel } from './game/engine/levelSystem';
import { countClaimableQuests } from './game/engine/questSystem';
import { shouldAutoEnableTouchControls } from './game/engine/viewport';
import { HudSnapshot, QiyuChoice, QiyuEventDef, SectId, WuxiaModConfig } from './game/types';
import {
  ENABLE_LEADERBOARD,
  ENABLE_MULTIPLAYER,
  ENABLE_ONLINE_SERVICES,
} from './config/runtimeFeatures';
import { subscribeAuth, testConnection } from './services/firebase';
import { submitLeaderboardEntry } from './services/leaderboard';

type ActiveModal =
  | 'meridian'
  | 'quest'
  | 'multiplayer'
  | 'mod'
  | 'bag'
  | 'drive'
  | 'leaderboard'
  | 'info'
  | null;

function detectTouchPreferred(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  return shouldAutoEnableTouchControls({
    width: window.innerWidth,
    height: window.innerHeight,
    coarsePointer: coarse,
    maxTouchPoints: navigator.maxTouchPoints ?? 0,
  });
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loopRef = useRef<JianghuGameLoop | null>(null);
  const lastSyncedRunKeyRef = useRef<string | null>(null);
  const manualTouchOverrideRef = useRef<boolean>(false);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [qiyuEvent, setQiyuEvent] = useState<QiyuEventDef | null>(null);
  const [endlessBoonChoices, setEndlessBoonChoices] = useState<EndlessBoonDef[] | null>(null);
  const [touchMode, setTouchMode] = useState<boolean>(() => detectTouchPreferred());
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);

  useEffect(() => {
    if (!ENABLE_ONLINE_SERVICES) return;
    void testConnection();
    const unsubAuth = subscribeAuth((user) => {
      setFirebaseUser(user);
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    let orientTimer: number | null = null;
    const syncTouchMode = () => {
      if (manualTouchOverrideRef.current) return;
      setTouchMode(detectTouchPreferred());
    };
    const onOrientationChange = () => {
      syncTouchMode();
      if (orientTimer !== null) window.clearTimeout(orientTimer);
      orientTimer = window.setTimeout(() => {
        orientTimer = null;
        syncTouchMode();
      }, 150);
    };
    window.addEventListener('resize', syncTouchMode);
    window.addEventListener('orientationchange', onOrientationChange);
    return () => {
      window.removeEventListener('resize', syncTouchMode);
      window.removeEventListener('orientationchange', onOrientationChange);
      if (orientTimer !== null) window.clearTimeout(orientTimer);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const loop = new JianghuGameLoop(canvas, {
      onHudUpdate: (snap) => setHud(snap),
      onQiyuOpen: (ev) => setQiyuEvent(ev),
      onEndlessBoonOpen: (choices) => setEndlessBoonChoices(choices),
      onModalShortcut: (target) => {
        if (target === 'leaderboard' && !ENABLE_LEADERBOARD) return;
        if (target === 'multiplayer' && !ENABLE_MULTIPLAYER) return;
        setActiveModal((prev) => {
          const next = target === null ? null : prev === target ? null : target;
          loop.setModalPaused(next !== null);
          return next;
        });
      },
    });
    loopRef.current = loop;
    loop.startLoop();

    // Support ?autostart=1 to skip directly into gameplay
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        loop.startGame();
      }
    }

    return () => {
      loop.destroy();
      loopRef.current = null;
    };
  }, []);

  // Quietly sync personal best records to Firestore leaderboard after a completed run
  useEffect(() => {
    if (!ENABLE_LEADERBOARD || !hud) return;
    if (hud.gameState !== 'victory' && hud.gameState !== 'defeat') {
      if (hud.gameState === 'playing') {
        lastSyncedRunKeyRef.current = null;
      }
      return;
    }
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    if (hud.bestScore <= 0 && hud.bestEndlessWave <= 0) return;

    const runKey = `${hud.gameState}:${hud.gameMode}:${hud.wave}:${hud.score}:${hud.bestScore}:${hud.bestEndlessWave}:${getPlayerLevel(hud.totalXp)}:${hud.combatPower}`;
    if (lastSyncedRunKeyRef.current === runKey) return;
    lastSyncedRunKeyRef.current = runKey;

    void submitLeaderboardEntry({
      playerName: hud.saveProgress.playerName,
      sectId: hud.sectId,
      bestScore: hud.bestScore,
      bestEndlessWave: hud.bestEndlessWave,
      bestCombo: hud.bestCombo,
      difficultyTier: hud.difficultyTier,
      level: getPlayerLevel(hud.totalXp),
      combatPower: hud.combatPower,
    }).catch(() => {
      // Auto-sync stays non-intrusive; explicit errors are surfaced in LeaderboardModal
    });
  }, [hud, firebaseUser]);

  const openModal = (modal: ActiveModal) => {
    if (modal === 'leaderboard' && !ENABLE_LEADERBOARD) return;
    if (modal === 'multiplayer' && !ENABLE_MULTIPLAYER) return;
    setActiveModal(modal);
    loopRef.current?.setModalPaused(modal !== null);
  };

  const handleSelectSect = (sectId: SectId) => {
    loopRef.current?.selectSect(sectId);
  };

  const handleStart = () => {
    openModal(null);
    setQiyuEvent(null);
    setEndlessBoonChoices(null);
    loopRef.current?.startGame();
  };

  const handlePickEndlessBoon = (boon: EndlessBoonDef) => {
    loopRef.current?.pickEndlessBoon(boon.id);
    setEndlessBoonChoices(null);
  };

  const handleQiyuChoose = (choice: QiyuChoice) => {
    if (!qiyuEvent) return;
    loopRef.current?.resolveQiyuChoice(qiyuEvent, choice);
    setQiyuEvent(null);
  };

  const handleToggleMod = (modId: string) => {
    loopRef.current?.toggleMod(modId);
  };

  const handleAddCustomMod = (mod: WuxiaModConfig) => {
    loopRef.current?.addCustomMod(mod);
  };

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#161f1d]">
      <RuntimeNotices />
      {/* Isolated full-viewport game canvas mount */}
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        className="block h-full w-full cursor-crosshair touch-none"
        aria-label="剑影江湖录比武场景"
      />

      {/* Title Screen */}
      {hud && hud.gameState === 'title' && (
        <TitleScreen
          selectedSect={hud.sectId}
          selectedArenaIndex={hud.saveProgress.arenaIndex}
          selectedDifficulty={hud.difficultyTier}
          unlockedDifficulty={hud.unlockedDifficulty}
          gameMode={hud.gameMode}
          clearedArenas={hud.saveProgress.clearedArenas}
          clearedArenaDifficulties={hud.saveProgress.clearedArenaDifficulties}
          usedQiyuArenas={hud.saveProgress.usedQiyuArenas}
          currentXp={hud.totalXp}
          combatPower={hud.combatPower}
          combatPowerTier={hud.combatPowerTier}
          bestScore={hud.bestScore}
          bestCombo={hud.bestCombo}
          bestEndlessWave={hud.bestEndlessWave}
          claimableQuests={countClaimableQuests(hud.saveProgress.questProgress, 'all')}
          onSelectSect={handleSelectSect}
          onSelectArena={(idx) => loopRef.current?.selectArena(idx)}
          onSelectDifficulty={(tier) => loopRef.current?.selectDifficulty(tier)}
          onSelectGameMode={(mode) => loopRef.current?.setGameMode(mode)}
          onStart={handleStart}
          onOpenMeridian={() => openModal('meridian')}
          onOpenQuest={() => openModal('quest')}
          onOpenLeaderboard={() => openModal('leaderboard')}
          onOpenMultiplayer={() => openModal('multiplayer')}
          onOpenMods={() => openModal('mod')}
          onOpenDrive={() => openModal('drive')}
          onOpenInfo={() => openModal('info')}
        />
      )}

      {/* Active Gameplay HUD */}
      {hud && hud.gameState === 'playing' && (
        <HudOverlay
          hud={hud}
          touchMode={touchMode}
          onToggleTouchMode={() => {
            manualTouchOverrideRef.current = true;
            setTouchMode((v) => {
              if (v) loopRef.current?.setTouchMove(0, 0);
              return !v;
            });
          }}
          onOpenMeridian={() => openModal('meridian')}
          onOpenBag={() => openModal('bag')}
          onOpenQuest={() => openModal('quest')}
          onOpenMultiplayer={() => openModal('multiplayer')}
          onOpenLeaderboard={() => openModal('leaderboard')}
          onOpenMod={() => openModal('mod')}
          onOpenDrive={() => openModal('drive')}
          onToggleMute={() => loopRef.current?.toggleMute()}
          onToggleBgm={() => loopRef.current?.toggleBgm()}
          onTogglePause={() => loopRef.current?.togglePause()}
          onTriggerQiyu={() => loopRef.current?.triggerQiyu()}
          onSkillAction={(action) => loopRef.current?.triggerActionFromHud(action)}
        />
      )}

      {/* Mobile Touch Joystick & Action Arc */}
      {hud && hud.gameState === 'playing' && touchMode && !activeModal && !qiyuEvent && !endlessBoonChoices && (
        <MobileControls
          hud={hud}
          onMoveVector={(vx, vy) => loopRef.current?.setTouchMove(vx, vy)}
          onAction={(action) => loopRef.current?.triggerActionFromHud(action)}
          onTriggerQiyu={() => loopRef.current?.triggerQiyu()}
        />
      )}

      {/* Pause / Victory / Defeat Status Modal */}
      {hud &&
        (hud.gameState === 'paused' ||
          hud.gameState === 'victory' ||
          hud.gameState === 'defeat') && (
          <StatusModal
            hud={hud}
            onResume={() => loopRef.current?.togglePause()}
            onRestart={() => loopRef.current?.startGame()}
            onNextArena={() => loopRef.current?.nextArena()}
            onNextDifficulty={() => loopRef.current?.nextDifficulty()}
            onOpenLeaderboard={() => openModal('leaderboard')}
            onReturnTitle={() => {
              openModal(null);
              loopRef.current?.returnToTitle();
            }}
          />
        )}

      {/* Interactive Meridian Cultivation Modal */}
      {hud && activeModal === 'meridian' && (
        <MeridianModal
          hud={hud}
          onUnlock={(id) => loopRef.current?.unlockMeridian(id) ?? { ok: false }}
          onClose={() => openModal(null)}
        />
      )}

      {/* Story Quests Modal */}
      {hud && activeModal === 'quest' && (
        <QuestModal
          hud={hud}
          onClaim={(id) => loopRef.current?.claimQuest(id)}
          onClose={() => openModal(null)}
        />
      )}

      {/* Real-Time WebSocket Multiplayer Sparring Modal */}
      {ENABLE_MULTIPLAYER && hud && activeModal === 'multiplayer' && (
        <MultiplayerModal
          hud={hud}
          onConnect={(room, name) => loopRef.current?.connectMultiplayer(room, name)}
          onDisconnect={() => loopRef.current?.disconnectMultiplayer()}
          onSendChat={(text) => loopRef.current?.sendChatMessage(text)}
          onSummonSparBot={() => loopRef.current?.spawnSparringMaster()}
          onClose={() => openModal(null)}
        />
      )}

      {/* Modular Engine MOD Workshop Modal */}
      {hud && activeModal === 'mod' && (
        <ModModal
          hud={hud}
          onToggleMod={handleToggleMod}
          onAddCustomMod={handleAddCustomMod}
          onRemoveCustomMod={(id) => loopRef.current?.removeCustomMod(id)}
          onClose={() => openModal(null)}
        />
      )}

      {/* Equipment Bag & Forge Modal */}
      {hud && activeModal === 'bag' && (
        <EquipmentModal
          hud={hud}
          onEquip={(id) => loopRef.current?.equipItem(id)}
          onUnequip={(slot) => loopRef.current?.unequipSlot(slot)}
          onToggleLock={(id) => loopRef.current?.toggleLockItem(id)}
          onSalvage={(id) => loopRef.current?.salvageItem(id)}
          onSalvageCommon={() => loopRef.current?.salvageCommonItems() ?? 0}
          onSalvageRareAndBelow={() => loopRef.current?.salvageUpToRarity('rare') ?? 0}
          onForge={() => loopRef.current?.forgeEquipment() ?? { ok: false }}
          onCraft={(tier, slot, targetLevel) =>
            loopRef.current?.craftEquipment(tier, slot, targetLevel) ?? { ok: false }
          }
          onEnhance={(id) => loopRef.current?.enhanceEquipment(id) ?? { ok: false }}
          onSynthesizeManual={(id) => loopRef.current?.synthesizeManual(id) ?? { ok: false }}
          onEquipManual={(id) => loopRef.current?.equipManual(id)}
          onClose={() => openModal(null)}
        />
      )}

      {/* Google Drive Cloud Backup & Local Save Import/Export Modal */}
      {hud && activeModal === 'drive' && (
        <CloudDriveModal
          hud={hud}
          onImportSave={(rawJson) =>
            loopRef.current?.importSaveProgress(rawJson) ?? { ok: false, error: '游戏尚未就绪。' }
          }
          onClose={() => openModal(null)}
        />
      )}

      {/* Shared Global Leaderboard Modal */}
      {ENABLE_LEADERBOARD && hud && activeModal === 'leaderboard' && (
        <LeaderboardModal
          hud={hud}
          firebaseUser={firebaseUser}
          onChangePlayerName={(name) => loopRef.current?.setPlayerName(name)}
          onClose={() => openModal(null)}
        />
      )}

      {/* Privacy Policy, Terms & Changelog Modal */}
      {activeModal === 'info' && (
        <InfoModal onClose={() => openModal(null)} />
      )}

      {/* Branching Qiyu Chance Encounter Modal */}
      {qiyuEvent && (
        <QiyuModal event={qiyuEvent} onChoose={handleQiyuChoose} />
      )}

      {/* Endless Mode 3-Choice Boon Modal */}
      {hud && endlessBoonChoices && endlessBoonChoices.length > 0 && (
        <EndlessBoonModal
          wave={hud.wave}
          choices={endlessBoonChoices}
          currentBoonIds={hud.endlessBoonIds ?? []}
          onPick={handlePickEndlessBoon}
        />
      )}
    </div>
  );
}
