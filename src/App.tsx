/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { CloudDriveModal } from './components/CloudDriveModal';
import { EquipmentModal } from './components/EquipmentModal';
import { HudOverlay } from './components/HudOverlay';
import { MeridianModal } from './components/MeridianModal';
import { MobileControls } from './components/MobileControls';
import { ModModal } from './components/ModModal';
import { MultiplayerModal } from './components/MultiplayerModal';
import { QiyuModal } from './components/QiyuModal';
import { QuestModal } from './components/QuestModal';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { JianghuGameLoop } from './game/engine/gameLoop';
import { HudSnapshot, QiyuChoice, QiyuEventDef, SectId, WuxiaModConfig } from './game/types';

type ActiveModal = 'meridian' | 'quest' | 'multiplayer' | 'mod' | 'bag' | 'drive' | null;

function detectTouchPreferred(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  return coarse || window.innerWidth < 768 || navigator.maxTouchPoints > 0;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loopRef = useRef<JianghuGameLoop | null>(null);

  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [qiyuEvent, setQiyuEvent] = useState<QiyuEventDef | null>(null);
  const [touchMode, setTouchMode] = useState<boolean>(() => detectTouchPreferred());

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 768) {
        setTouchMode(true);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const loop = new JianghuGameLoop(canvas, {
      onHudUpdate: (snap) => setHud(snap),
      onQiyuOpen: (ev) => setQiyuEvent(ev),
      onModalShortcut: (target) => {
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

  const openModal = (modal: ActiveModal) => {
    setActiveModal(modal);
    loopRef.current?.setModalPaused(modal !== null);
  };

  const handleSelectSect = (sectId: SectId) => {
    loopRef.current?.selectSect(sectId);
  };

  const handleStart = () => {
    openModal(null);
    setQiyuEvent(null);
    loopRef.current?.startGame();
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
          clearedArenas={hud.saveProgress.clearedArenas}
          clearedArenaDifficulties={hud.saveProgress.clearedArenaDifficulties}
          usedQiyuArenas={hud.saveProgress.usedQiyuArenas}
          currentXp={hud.xp}
          bestScore={hud.bestScore}
          bestCombo={hud.bestCombo}
          onSelectSect={handleSelectSect}
          onSelectArena={(idx) => loopRef.current?.selectArena(idx)}
          onSelectDifficulty={(tier) => loopRef.current?.selectDifficulty(tier)}
          onStart={handleStart}
          onOpenMultiplayer={() => openModal('multiplayer')}
          onOpenMods={() => openModal('mod')}
          onOpenDrive={() => openModal('drive')}
        />
      )}

      {/* Active Gameplay HUD */}
      {hud && hud.gameState === 'playing' && (
        <HudOverlay
          hud={hud}
          touchMode={touchMode}
          onToggleTouchMode={() => {
            setTouchMode((v) => {
              if (v) loopRef.current?.setTouchMove(0, 0);
              return !v;
            });
          }}
          onOpenMeridian={() => openModal('meridian')}
          onOpenBag={() => openModal('bag')}
          onOpenQuest={() => openModal('quest')}
          onOpenMultiplayer={() => openModal('multiplayer')}
          onOpenMod={() => openModal('mod')}
          onOpenDrive={() => openModal('drive')}
          onToggleMute={() => loopRef.current?.toggleMute()}
          onTogglePause={() => loopRef.current?.togglePause()}
          onTriggerQiyu={() => loopRef.current?.triggerQiyu()}
          onSkillAction={(action) => loopRef.current?.triggerActionFromHud(action)}
        />
      )}

      {/* Mobile Touch Joystick & Action Arc */}
      {hud && hud.gameState === 'playing' && touchMode && !activeModal && !qiyuEvent && (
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
      {hud && activeModal === 'multiplayer' && (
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
          onClose={() => openModal(null)}
        />
      )}

      {/* Google Drive Cloud Backup Modal */}
      {hud && activeModal === 'drive' && (
        <CloudDriveModal hud={hud} onClose={() => openModal(null)} />
      )}

      {/* Branching Qiyu Chance Encounter Modal */}
      {qiyuEvent && (
        <QiyuModal event={qiyuEvent} onChoose={handleQiyuChoose} />
      )}
    </div>
  );
}
