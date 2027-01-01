import { memo, useEffect, useState } from 'react';
import { Activity, Info, Lock, Maximize, Minimize, Swords } from 'lucide-react';
import {
  isFullscreenActive,
  subscribeFullscreenChange,
  toggleFullscreen,
} from '../utils/fullscreen';
import { ARENAS } from '../game/data/arenas';
import { SECT_PASSIVES } from '../game/data/gameplayContent';
import { getSectExtraSkills } from '../game/data/sectSkills';
import { SECT_LIST } from '../game/data/sects';
import { MERIDIAN_UNLOCK_LEVEL } from '../game/data/meridians';
import {
  ARENA_LEVEL_REQUIREMENTS,
  MAX_PLAYER_LEVEL,
  getLevelProgressPct,
  getNextLevelXp,
  getPlayerLevel,
} from '../game/engine/levelSystem';
import {
  DIFFICULTY_TIER_LIST,
  DIFFICULTY_TIERS,
  getDifficultyTierConfig,
} from '../game/engine/combat';
import { DifficultyTier, GameMode, SectId } from '../game/types';
import {
  ENABLE_CLOUD_DRIVE,
  ENABLE_LEADERBOARD,
  ENABLE_MULTIPLAYER,
  ENABLE_ONLINE_SERVICES,
} from '../config/runtimeFeatures';
import { PWAInstallButton } from './PWAInstallButton';
import { SectPixelPortrait } from './SectPixelPortrait';

interface TitleScreenProps {
  selectedSect: SectId;
  selectedArenaIndex: number;
  selectedDifficulty: DifficultyTier;
  unlockedDifficulty: DifficultyTier;
  gameMode: GameMode;
  clearedArenas: string[];
  clearedArenaDifficulties: Record<string, DifficultyTier[]>;
  usedQiyuArenas: string[];
  currentXp: number;
  combatPower: number;
  combatPowerTier: string;
  bestScore: number;
  bestCombo: number;
  bestEndlessWave: number;
  claimableQuests: number;
  onSelectSect: (sectId: SectId) => void;
  onSelectArena: (arenaIndex: number) => void;
  onSelectDifficulty: (tier: DifficultyTier) => void;
  onSelectGameMode: (mode: GameMode) => void;
  onStart: () => void;
  onOpenMeridian: () => void;
  onOpenQuest: () => void;
  onOpenLeaderboard: () => void;
  onOpenMultiplayer: () => void;
  onOpenMods: () => void;
  onOpenDrive: () => void;
  onOpenInfo: () => void;
}

const TITLE_BG_SRC = '/src/assets/images/title_ukiyoe_bg_1798691495685.webp';

export const TitleScreen = memo(function TitleScreen({
  selectedSect,
  selectedArenaIndex,
  selectedDifficulty,
  unlockedDifficulty,
  gameMode,
  clearedArenas,
  clearedArenaDifficulties,
  usedQiyuArenas,
  currentXp,
  combatPower,
  combatPowerTier,
  bestScore,
  bestCombo,
  bestEndlessWave,
  claimableQuests,
  onSelectSect,
  onSelectArena,
  onSelectDifficulty,
  onSelectGameMode,
  onStart,
  onOpenMeridian,
  onOpenQuest,
  onOpenLeaderboard,
  onOpenMultiplayer,
  onOpenMods,
  onOpenDrive,
  onOpenInfo,
}: TitleScreenProps) {
  const activeSect = SECT_LIST.find((s) => s.id === selectedSect) ?? SECT_LIST[0];
  const activeArena = ARENAS[selectedArenaIndex] ?? ARENAS[0];
  const activeTier = getDifficultyTierConfig(selectedDifficulty);
  const playerLvl = getPlayerLevel(currentXp);
  const activeArenaReq = ARENA_LEVEL_REQUIREMENTS[activeArena.id] ?? { level: 1, xp: 0 };
  const lockedByLevel = playerLvl < activeArenaReq.level;
  const underLeveled = currentXp < activeArena.recommendedXp;
  const activeArenaQiyuUsed = usedQiyuArenas.includes(activeArena.id);
  const meridianLocked = playerLvl < MERIDIAN_UNLOCK_LEVEL;
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => isFullscreenActive());
  const [fullscreenHint, setFullscreenHint] = useState<string | null>(null);

  useEffect(() => {
    return subscribeFullscreenChange(setIsFullscreen);
  }, []);

  const handleToggleFullscreen = async () => {
    const res = await toggleFullscreen();
    if (res === 'unsupported') {
      setFullscreenHint('此浏览器不支持网页全屏，可点「分享 → 添加到主屏幕」全屏游玩');
      window.setTimeout(() => setFullscreenHint(null), 4200);
    } else {
      setFullscreenHint(null);
    }
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between overflow-y-auto overflow-x-hidden touch-pan-y bg-[#e7dac0]">
      {/* 05 Ukiyo-e Woodblock Key-Art Backdrop */}
      <img
        src={TITLE_BG_SRC}
        alt="浮世绘海浪红日苍岳剑客画卷"
        decoding="async"
        referrerPolicy="no-referrer"
        className="pointer-events-none fixed inset-0 h-full w-full transform-gpu object-cover object-right will-change-transform"
      />

      {/* Aged Washi Paper scrim on mobile portrait for razor-sharp ink readability */}
      <div
        className="pointer-events-none fixed inset-0 sm:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(242,232,213,0.93) 0%, rgba(242,232,213,0.90) 64%, rgba(14,31,51,0.78) 100%)',
        }}
      />
      {/* Aged Washi Paper full-width scrim on landscape phones */}
      <div
        className="pointer-events-none fixed inset-0 hidden landscape-phone:block"
        style={{
          background:
            'linear-gradient(90deg, rgba(242,232,213,0.96) 0%, rgba(242,232,213,0.92) 56%, rgba(242,232,213,0.78) 100%)',
        }}
      />
      {/* Seamless Washi-to-Indigo-Waves gradient scrim on tablet/desktop */}
      <div
        className="pointer-events-none fixed inset-0 hidden sm:block landscape-phone:hidden"
        style={{
          background:
            'linear-gradient(90deg, rgba(242,232,213,0.98) 0%, rgba(242,232,213,0.95) 30%, rgba(242,232,213,0.74) 42%, rgba(242,232,213,0.18) 54%, rgba(242,232,213,0) 64%)',
        }}
      />
      {/* Deep Indigo woodblock bottom gradient grounding control hint footer */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 h-28 landscape-phone:hidden"
        style={{
          background:
            'linear-gradient(0deg, rgba(14,31,51,0.84) 0%, rgba(14,31,51,0.28) 56%, rgba(14,31,51,0) 100%)',
        }}
      />

      {/* Ukiyo-e Vertical Calligraphy Cartouche on Desktop Far-Right Margin */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-5 top-16 z-10 hidden flex-col items-center gap-2 border border-[#1b3a5c]/45 bg-[#f2e8d5]/88 px-2 py-3 shadow-md lg:flex landscape-phone:hidden"
      >
        <span className="h-1.5 w-1.5 bg-[#d64541]" />
        <span
          className="font-serif-wuxia text-xs font-bold tracking-[0.28em] text-[#122338]"
          style={{ writingMode: 'vertical-rl' }}
        >
          剑出苍岳 · 浮世绘卷
        </span>
        <span className="border border-[#d64541] bg-[#d64541] px-1 py-0.5 text-[9px] font-bold text-[#f2e8d5]">
          印
        </span>
      </div>

      {/* Top-Right Quick Utility Strip (Install App + Landscape Phone Fullscreen Toggle) */}
      <div
        className="pointer-events-auto fixed right-3 top-2 z-30 flex items-center gap-2"
        style={{
          top: 'max(8px, env(safe-area-inset-top))',
          right: 'max(10px, env(safe-area-inset-right))',
        }}
      >
        <button
          type="button"
          data-open-info="true"
          onClick={onOpenInfo}
          aria-label="隐私说明、用户条款与更新日志"
          title="隐私说明 · 用户条款 · 更新日志"
          className="flex cursor-pointer items-center gap-1 border border-[#1b3a5c]/45 bg-[#f2e8d5]/92 px-2 py-1 text-[11px] font-bold text-[#122338] shadow-sm transition-colors hover:border-[#1b3a5c] hover:bg-[#f2e8d5]"
        >
          <Info className="h-3.5 w-3.5 text-[#d64541]" aria-hidden="true" />
          <span className="landscape-phone:hidden">隐私与说明</span>
          <span className="hidden landscape-phone:inline">说明</span>
        </button>
        <PWAInstallButton compact />
        <div className="hidden items-center gap-2 landscape-phone:flex">
          {fullscreenHint && (
            <span className="max-w-[230px] border border-[#c9a227]/60 bg-[#0f2136]/95 px-2 py-1 text-[10px] text-[#e2be4c] shadow-md">
              {fullscreenHint}
            </span>
          )}
          <button
            type="button"
            onClick={() => void handleToggleFullscreen()}
            aria-label={isFullscreen ? '退出全屏' : '全屏模式'}
            title={isFullscreen ? '退出全屏' : '全屏模式'}
            className={`flex cursor-pointer items-center gap-1 border px-2 py-1 text-[11px] font-bold shadow-sm transition-colors ${
              isFullscreen
                ? 'border-[#c9a227] bg-[#1b3a5c] text-[#f2e8d5]'
                : 'border-[#1b3a5c]/45 bg-[#f2e8d5]/92 text-[#122338] hover:border-[#1b3a5c]'
            }`}
          >
            {isFullscreen ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
            <span>{isFullscreen ? '退出全屏' : '全屏'}</span>
          </button>
        </div>
      </div>

      {/* Main Left-Third Editorial Handscroll Composition (2-col cockpit on landscape phone) */}
      <main
        className="relative z-10 flex flex-1 items-center px-5 py-6 sm:px-14 lg:px-20 landscape-phone:items-center landscape-phone:px-4 landscape-phone:py-2"
        style={{
          paddingTop: 'max(10px, env(safe-area-inset-top, 10px))',
          paddingBottom: 'max(10px, env(safe-area-inset-bottom, 10px))',
          paddingLeft: 'max(env(safe-area-inset-left, 16px), 16px)',
          paddingRight: 'max(env(safe-area-inset-right, 16px), 16px)',
        }}
      >
        <div className="w-full max-w-lg text-[#122338] landscape-phone:grid landscape-phone:max-w-none landscape-phone:grid-cols-12 landscape-phone:items-start landscape-phone:gap-3.5">
          <div className="landscape-phone:col-span-7">
          {/* Bespoke SVG Title Lockup + Sun Red Woodblock Seal */}
          <div className="mb-3 flex items-end gap-3 sm:mb-4 sm:gap-4 landscape-phone:mb-1.5 landscape-phone:items-center landscape-phone:gap-2.5">
            <svg
              viewBox="0 0 360 96"
              className="h-14 w-auto sm:h-24 landscape-phone:h-9"
              role="img"
              aria-label="剑影江湖录"
            >
              {/* Sun-Red brush stroke underline */}
              <path
                d="M8 82 Q 110 74, 210 80 T 330 76"
                fill="none"
                stroke="#d64541"
                strokeWidth="3.8"
                strokeLinecap="round"
                opacity="0.88"
              />
              {/* Indigo sword silhouette accent behind lettering */}
              <path
                d="M12 18 L 325 18 L 348 21 L 325 24 L 12 24 Z"
                fill="#1b3a5c"
                opacity="0.18"
              />
              <text
                x="4"
                y="68"
                fontFamily="'Ma Shan Zheng', 'Noto Serif SC', Georgia, serif"
                fontSize="66"
                letterSpacing="4"
                fill="#122338"
              >
                剑影江湖录
              </text>
            </svg>

            {/* Traditional Ukiyo-e vermilion square stamp */}
            <svg
              viewBox="0 0 48 48"
              className="mb-2 h-11 w-11 shrink-0 landscape-phone:mb-0 landscape-phone:h-8 landscape-phone:w-8"
              aria-hidden="true"
            >
              <rect
                x="2"
                y="2"
                width="44"
                height="44"
                rx="3"
                fill="#d64541"
                stroke="#8e281f"
                strokeWidth="2"
              />
              <rect
                x="6"
                y="6"
                width="36"
                height="36"
                rx="1.5"
                fill="none"
                stroke="#f2e8d5"
                strokeWidth="1.2"
                opacity="0.78"
              />
              <text
                x="24"
                y="22"
                textAnchor="middle"
                fontFamily="'Noto Serif SC', serif"
                fontSize="13"
                fontWeight="700"
                fill="#f2e8d5"
              >
                武林
              </text>
              <text
                x="24"
                y="37"
                textAnchor="middle"
                fontFamily="'Noto Serif SC', serif"
                fontSize="13"
                fontWeight="700"
                fill="#f2e8d5"
              >
                正宗
              </text>
            </svg>
          </div>

          {/* Character Level, Experience Progress & Combat Power Banner */}
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border border-[#c9a227]/65 bg-[#102338] px-3 py-2 text-xs text-[#f2e8d5] shadow-md landscape-phone:mb-2 landscape-phone:px-2.5 landscape-phone:py-1">
            <div className="flex items-center gap-2">
              <span className="font-serif-wuxia border border-[#e2be4c]/60 bg-[#c9a227] px-2 py-0.5 text-xs font-bold text-[#0f2136] landscape-phone:px-1.5 landscape-phone:text-[11px]">
                等级 Lv.{playerLvl}
              </span>
              <span className="tabular-nums text-[#cfd8e3] landscape-phone:text-[11px]">
                修为 <strong className="text-[#e2be4c]">{Math.round(currentXp)}</strong>
                {playerLvl < MAX_PLAYER_LEVEL ? ` / 下级 ${getNextLevelXp(currentXp)}` : ' (已臻化境)'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                data-testid="title-combat-power"
                className="tabular-nums flex items-center gap-1 border border-[#c9a227]/45 bg-[#0b1827] px-2 py-0.5 text-[11px] font-bold text-[#e2be4c] landscape-phone:px-1.5 landscape-phone:text-[10px]"
                title={`当前门派与配置综合战力评估：${combatPowerTier}`}
              >
                <Swords className="h-3 w-3 text-[#d64541]" aria-hidden="true" />
                <span>战力 {combatPower}</span>
                <span className="text-[10px] font-normal text-[#f2e8d5]/85">· {combatPowerTier}</span>
              </span>
              <div className="w-16 overflow-hidden rounded-full bg-[#091522] sm:w-20 landscape-phone:hidden">
                <div
                  className="h-2 bg-gradient-to-r from-[#c9a227] to-[#d64541] transition-all duration-300"
                  style={{
                    width: `${playerLvl >= MAX_PLAYER_LEVEL ? 100 : Math.max(4, getLevelProgressPct(currentXp))}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <p className="font-serif-wuxia mb-4 text-sm tracking-wider text-[#1b3a5c] sm:text-base landscape-phone:hidden">
            {ENABLE_ONLINE_SERVICES
              ? '真实物理击退 · 四段连击招架 · 经脉奇遇 · 实时联机切磋'
              : '真实物理击退 · 四段连击招架 · 经脉奇遇 · 纯净单机畅玩'}
          </p>

          {/* Compact Sect Quick Selection */}
          <div className="mb-4 landscape-phone:mb-2">
            <div className="mb-2 flex items-center gap-3 text-xs font-medium text-[#2c4a6b] landscape-phone:mb-1 landscape-phone:text-[11px]">
              <span>择一门派入世</span>
              <span aria-hidden="true">·</span>
              <span className="font-serif-wuxia font-bold text-[#122338]">{activeSect.skillName}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 landscape-phone:gap-1.5">
              {SECT_LIST.map((sect) => {
                const isActive = sect.id === selectedSect;
                return (
                  <button
                    key={sect.id}
                    type="button"
                    data-sect-id={sect.id}
                    onClick={() => onSelectSect(sect.id)}
                    aria-pressed={isActive}
                    className={`flex min-w-0 cursor-pointer items-center gap-1.5 overflow-hidden border px-2 py-1.5 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d64541] landscape-phone:gap-1 landscape-phone:px-1 landscape-phone:py-1 ${
                      isActive
                        ? 'border-[#c9a227] bg-[#1b3a5c] text-[#f2e8d5] shadow-md'
                        : 'border-[#1b3a5c]/28 bg-[#f2e8d5]/84 text-[#122338] hover:border-[#1b3a5c]/70 hover:bg-[#f2e8d5]'
                    }`}
                  >
                    <span
                      className={`flex shrink-0 items-center justify-center overflow-hidden border p-0.5 landscape-phone:h-6 landscape-phone:w-6 landscape-phone:p-0 landscape-phone:[&>*]:scale-[0.62] ${
                        isActive
                          ? 'border-[#c9a227]/75 bg-[#e7dac0]'
                          : 'border-[#1b3a5c]/20 bg-[#e7dac0]/75'
                      }`}
                    >
                      <SectPixelPortrait sectId={sect.id} size={38} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-serif-wuxia truncate text-sm font-bold landscape-phone:text-[11px] landscape-phone:leading-tight">
                        {sect.name}
                      </div>
                      <div
                        className={`truncate text-[11px] landscape-phone:text-[9px] landscape-phone:leading-tight ${
                          isActive ? 'text-[#e2be4c]' : 'text-[#2c4a6b]'
                        }`}
                      >
                        {sect.title}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-[#1b3a5c] landscape-phone:mt-1 landscape-phone:truncate landscape-phone:text-[11px]">
              {activeSect.skillDesc}
            </p>
            {(() => {
              const extra = getSectExtraSkills(activeSect.id);
              return (
                <p className="mt-0.5 text-[11px] font-medium text-[#1b3a5c] landscape-phone:hidden">
                  进阶招式：[H] {extra.secondary.name}（{extra.secondary.shortDesc}） · [Y] {extra.heavy.name}（{extra.heavy.shortDesc}）
                </p>
              );
            })()}
            <p className="mt-0.5 text-[11px] font-medium text-[#9e332e] landscape-phone:hidden">
              门派被动 · {SECT_PASSIVES[activeSect.id].title}：{SECT_PASSIVES[activeSect.id].desc}
            </p>
            <p className="tabular-nums mt-1 text-[11px] font-medium text-[#2c4a6b] landscape-phone:mt-0.5 landscape-phone:text-[10px]">
              {activeSect.attackStyle === 'ranged' ? '远程剑气' : '近战交锋'}
              {' · '}气血 {activeSect.baseHp}
              {' · '}内力 {activeSect.baseNeili}
              {' · '}攻击 {activeSect.baseDamage}
              {' · '}防御 {Math.round(activeSect.baseDefense * 100)}%
            </p>
          </div>

          {/* Chapter & Boss Selector */}
          <div className="mb-3.5 landscape-phone:mb-0">
            <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-[#2c4a6b] landscape-phone:mb-1 landscape-phone:text-[11px]">
              <span>选择关卡</span>
              <span aria-hidden="true">·</span>
              <span className="font-serif-wuxia truncate font-bold text-[#122338]">
                {activeArena.bosses && activeArena.bosses.length > 0
                  ? `${activeArena.bosses.map((b) => b.name.split('·').pop()).join(' → ')}（${activeArena.difficultyLabel}）`
                  : `${activeArena.bossProfile.name}（${activeArena.difficultyLabel}）`}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6 landscape-phone:gap-1">
              {ARENAS.map((arena, idx) => {
                const isSelected = idx === selectedArenaIndex;
                const clearedTiers = clearedArenaDifficulties[arena.id] ?? [];
                const maxTier = clearedTiers.length > 0 ? Math.max(...clearedTiers) : 0;
                const isCleared = maxTier > 0 || clearedArenas.includes(arena.id);
                const arenaReq = ARENA_LEVEL_REQUIREMENTS[arena.id] ?? { level: 1, xp: 0 };
                const isLockedByLevel = playerLvl < arenaReq.level;
                return (
                  <button
                    key={arena.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectArena(idx)}
                    title={isLockedByLevel ? `需要角色达到 等级 ${arenaReq.level}` : arena.recommendedNote}
                    className={`relative cursor-pointer border px-2 py-1.5 text-center transition-colors ${
                      isLockedByLevel
                        ? 'border-[#1b3a5c]/18 bg-[#dcd0ba]/70 text-[#5d6e80]'
                        : isSelected
                          ? 'border-[#c9a227] bg-[#1b3a5c] text-[#f2e8d5] shadow-sm'
                          : 'border-[#1b3a5c]/28 bg-[#f2e8d5]/82 text-[#122338] hover:border-[#1b3a5c]/70'
                    }`}
                  >
                    {isLockedByLevel && (
                      <span
                        className="absolute -top-1.5 -left-1 border border-[#4f647a] bg-[#2a4057] px-1 text-[9px] leading-tight font-bold text-[#f2e8d5]"
                      >
                        Lv.{arenaReq.level}
                      </span>
                    )}
                    {isCleared && !isLockedByLevel && (
                      <span
                        title={maxTier > 0 ? `已破难度 ${maxTier}` : '已通关'}
                        className="absolute -top-1.5 -right-1 border border-[#8e281f] bg-[#d64541] px-1 text-[9px] leading-tight font-bold text-[#f2e8d5]"
                      >
                        {maxTier > 0 ? `破${maxTier}` : '破'}
                      </span>
                    )}
                    <div className="font-serif-wuxia text-[11px] font-bold whitespace-nowrap">
                      {arena.name.slice(0, 2)}
                    </div>
                    <div
                      className={`text-[9px] tabular-nums whitespace-nowrap ${
                        isLockedByLevel ? 'text-[#6c7b8a]' : isSelected ? 'text-[#e2be4c]' : 'text-[#2c4a6b]'
                      }`}
                    >
                      Lv.{arena.levelRange[0]}-{arena.levelRange[1]}
                    </div>
                    <div
                      className={`text-[9px] whitespace-nowrap ${
                        isLockedByLevel ? 'text-[#6c7b8a]' : isSelected ? 'text-[#f2c4bf]' : 'text-[#395978]'
                      }`}
                    >
                      {isLockedByLevel ? `需Lv.${arenaReq.level}` : arena.difficultyLabel}
                    </div>
                  </button>
                );
              })}
            </div>
            <p
              className={`mt-1 text-[11px] landscape-phone:leading-tight landscape-phone:text-[10px] ${
                underLeveled ? 'font-medium text-[#b5332d]' : 'text-[#1b3a5c]'
              }`}
            >
              <span className="landscape-phone:hidden">
                {activeArena.recommendedNote}
                {underLeveled ? `（当前修为 ${currentXp}，挑战偏险）` : ''}
                {' · '}
              </span>
              <span className="hidden landscape-phone:inline">
                Lv.{activeArena.levelRange[0]}-{activeArena.levelRange[1]} · 掉落同级神兵 ·{' '}
              </span>
              <span className={activeArenaQiyuUsed ? 'text-[#5b6f82]' : 'font-semibold text-[#9a6e11]'}>
                {activeArenaQiyuUsed ? '本图奇遇已探寻' : '本图奇遇未探（限1次）'}
              </span>
            </p>
          </div>
          </div>

          {/* Right Column on Landscape Phone: Mode, Difficulty & Actions */}
          <div className="landscape-phone:col-span-5 landscape-phone:pt-1">
          {/* Story vs Endless Mode Selector */}
          <div className="mb-3.5 landscape-phone:mb-2">
            <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-[#2c4a6b] landscape-phone:mb-1 landscape-phone:text-[11px]">
              <span>试炼模式</span>
              <span aria-hidden="true">·</span>
              <span className="font-serif-wuxia truncate font-bold text-[#122338]">
                {gameMode === 'endless' ? '无尽阵法（每三阵战宗师 · 资源独立）' : '江湖闯关（十阵三帅）'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                data-game-mode="story"
                aria-pressed={gameMode === 'story'}
                onClick={() => onSelectGameMode('story')}
                className={`cursor-pointer border px-2.5 py-1.5 text-left transition-colors landscape-phone:px-2 landscape-phone:py-1 ${
                  gameMode === 'story'
                    ? 'border-[#c9a227] bg-[#0f2136] text-[#e2be4c]'
                    : 'border-[#1b3a5c]/28 bg-[#f2e8d5]/82 text-[#122338] hover:border-[#1b3a5c]/70'
                }`}
              >
                <div className="font-serif-wuxia text-xs font-bold">闯关模式</div>
                <div
                  className={`truncate text-[10px] ${
                    gameMode === 'story' ? 'text-[#f2e8d5]/82' : 'text-[#2c4a6b]'
                  }`}
                >
                  <span className="landscape-phone:hidden">十阵三帅 · 破关解锁高阶难度</span>
                  <span className="hidden landscape-phone:inline">十阵三帅 · 解锁高阶</span>
                </div>
              </button>
              <button
                type="button"
                data-game-mode="endless"
                aria-pressed={gameMode === 'endless'}
                onClick={() => onSelectGameMode('endless')}
                className={`cursor-pointer border px-2.5 py-1.5 text-left transition-colors landscape-phone:px-2 landscape-phone:py-1 ${
                  gameMode === 'endless'
                    ? 'border-[#c9a227] bg-[#0f2136] text-[#e2be4c]'
                    : 'border-[#1b3a5c]/28 bg-[#f2e8d5]/82 text-[#122338] hover:border-[#1b3a5c]/70'
                }`}
              >
                <div className="font-serif-wuxia text-xs font-bold">无限模式</div>
                <div
                  className={`truncate text-[10px] ${
                    gameMode === 'endless' ? 'text-[#f2e8d5]/82' : 'text-[#2c4a6b]'
                  }`}
                >
                  <span className="landscape-phone:hidden">无限阵波 · 等级/装备/银两/材料全独立</span>
                  <span className="hidden landscape-phone:inline">无限阵波 · 资源独立</span>
                </div>
              </button>
            </div>
          </div>

          {/* Difficulty Tier 1 / 2 / 3 Progression Selector */}
          <div className="mb-4 landscape-phone:mb-2">
            <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-[#2c4a6b] landscape-phone:mb-1 landscape-phone:text-[11px]">
              <span>选择难度</span>
              <span aria-hidden="true">·</span>
              <span className="font-serif-wuxia font-bold text-[#122338]">{activeTier.label}</span>
              <span className="text-[11px] text-[#2c4a6b] landscape-phone:text-[10px]">
                奖励 ×{activeTier.rewardMult.toFixed(2).replace(/\.00$/, '')}
                {activeTier.dropBonus > 0 ? ` · 掉落+${Math.round(activeTier.dropBonus * 100)}%` : ''}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {DIFFICULTY_TIER_LIST.map((tier) => {
                const cfg = DIFFICULTY_TIERS[tier];
                const locked = cfg.tier > unlockedDifficulty;
                const isActive = cfg.tier === selectedDifficulty && !locked;
                const subLabel = cfg.label.split('·')[1]?.trim() ?? '';
                return (
                  <button
                    key={cfg.tier}
                    type="button"
                    disabled={locked}
                    aria-pressed={isActive}
                    data-difficulty-tier={cfg.tier}
                    onClick={() => onSelectDifficulty(cfg.tier)}
                    title={cfg.desc}
                    className={`flex min-w-0 items-center justify-center gap-1 border px-2 py-1.5 text-center transition-colors landscape-phone:gap-0.5 landscape-phone:px-1 landscape-phone:py-1 ${
                      locked
                        ? 'cursor-not-allowed border-[#1b3a5c]/18 bg-[#dcd0ba]/70 text-[#5d6e80]'
                        : isActive
                          ? 'cursor-pointer border-[#c9a227] bg-[#0f2136] text-[#e2be4c]'
                          : 'cursor-pointer border-[#1b3a5c]/28 bg-[#f2e8d5]/82 text-[#122338] hover:border-[#1b3a5c]/70'
                    }`}
                  >
                    {locked && <Lock className="h-3 w-3 shrink-0 landscape-phone:h-2.5 landscape-phone:w-2.5" aria-hidden="true" />}
                    <span className="font-serif-wuxia text-xs font-bold whitespace-nowrap landscape-phone:text-[10px]">
                      {cfg.shortLabel}
                    </span>
                    <span
                      className={`text-[10px] whitespace-nowrap landscape-phone:text-[9px] ${
                        locked ? 'text-[#6c7b8a]' : isActive ? 'text-[#f2e8d5]/88' : 'text-[#2c4a6b]'
                      }`}
                    >
                      {locked ? `需破${cfg.tier - 1}` : subLabel}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-1 text-[11px] text-[#1b3a5c] landscape-phone:truncate landscape-phone:text-[10px]">
              {activeTier.desc}
              {selectedDifficulty === 3 ? (
                <span className="ml-1 font-bold text-[#d64541]">· 首领极低概率掉落红色仙品套装</span>
              ) : (
                <span className="ml-1 text-[#b5332d] landscape-phone:hidden">· 难度 3 首领概率掉落仙品套装</span>
              )}
            </p>
          </div>

          {/* Primary Sun-Red Embossed CTA + Woodblock Secondary Triggers */}
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5 landscape-phone:flex-col landscape-phone:items-stretch landscape-phone:gap-1.5">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2.5 landscape-phone:grid landscape-phone:grid-cols-2 landscape-phone:gap-1.5">
              <button
                type="button"
                data-start="true"
                onClick={onStart}
                className="font-serif-wuxia relative w-full cursor-pointer border-2 border-[#c9a227] bg-gradient-to-b from-[#e0524d] to-[#b8322e] px-6 py-2.5 text-center text-base font-bold tracking-widest text-[#f2e8d5] shadow-[0_6px_18px_rgba(142,40,31,0.42)] transition-all duration-150 hover:from-[#eb605b] hover:to-[#c93833] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#122338] sm:w-auto sm:px-7 sm:py-3 sm:text-lg whitespace-nowrap landscape-phone:w-full landscape-phone:px-3 landscape-phone:py-2 landscape-phone:text-sm"
              >
                <span className="pointer-events-none absolute left-1 top-1 h-1.5 w-1.5 border-l border-t border-[#e2be4c]" aria-hidden="true" />
                <span className="pointer-events-none absolute bottom-1 right-1 h-1.5 w-1.5 border-b border-r border-[#e2be4c]" aria-hidden="true" />
                {gameMode === 'endless' ? '开启无尽试炼' : '踏入江湖'}
              </button>
              <button
                type="button"
                data-open-meridian="true"
                onClick={onOpenMeridian}
                title={
                  meridianLocked
                    ? `需角色达到 Lv.${MERIDIAN_UNLOCK_LEVEL} 开启经脉修炼（可先预览穴位图）`
                    : '开启经脉修炼'
                }
                className={`font-serif-wuxia flex w-full cursor-pointer items-center justify-center gap-1.5 border-2 px-5 py-2.5 text-center text-base font-bold tracking-wider shadow-md transition-colors duration-150 sm:w-auto sm:py-3 sm:text-base whitespace-nowrap landscape-phone:w-full landscape-phone:px-2 landscape-phone:py-2 landscape-phone:text-xs ${
                  meridianLocked
                    ? 'border-[#3a5573] bg-[#13263d] text-[#c5d2e0] hover:border-[#c9a227]/75 hover:text-[#e2be4c]'
                    : 'border-[#c9a227] bg-[#1b3a5c] text-[#e2be4c] hover:border-[#e2be4c] hover:bg-[#224770]'
                }`}
              >
                {meridianLocked ? (
                  <Lock className="h-4 w-4 text-[#9fb2c7] landscape-phone:h-3.5 landscape-phone:w-3.5" aria-hidden="true" />
                ) : (
                  <Activity className="h-4 w-4 text-[#499ec2] landscape-phone:h-3.5 landscape-phone:w-3.5" aria-hidden="true" />
                )}
                <span>经脉修炼</span>
                {meridianLocked && (
                  <span className="border border-[#c9a227]/45 bg-[#0b1827] px-1.5 py-0.5 text-[10px] font-medium tracking-normal text-[#e2be4c] landscape-phone:px-1 landscape-phone:text-[9px]">
                    Lv.{MERIDIAN_UNLOCK_LEVEL}开启
                  </span>
                )}
              </button>
            </div>
            <div
              className={`grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:gap-2 landscape-phone:grid landscape-phone:gap-1.5 ${
                ENABLE_LEADERBOARD && ENABLE_MULTIPLAYER
                  ? 'landscape-phone:grid-cols-5'
                  : ENABLE_LEADERBOARD || ENABLE_MULTIPLAYER
                    ? 'landscape-phone:grid-cols-4'
                    : 'landscape-phone:grid-cols-3'
              }`}
            >
              <button
                type="button"
                data-open-quest="true"
                onClick={onOpenQuest}
                className="relative cursor-pointer border border-[#c9a227]/70 bg-[#102338] px-2 py-2.5 text-center text-xs font-bold text-[#e2be4c] transition-colors duration-150 hover:bg-[#1b3a5c] sm:px-3.5 sm:py-3 sm:text-sm whitespace-nowrap landscape-phone:px-1 landscape-phone:py-1.5 landscape-phone:text-[11px]"
              >
                <span className="landscape-phone:hidden">主线</span>任务
                {claimableQuests > 0 && (
                  <span
                    data-testid="title-quest-badge"
                    className="tabular-nums absolute -right-1.5 -top-1.5 border border-[#8e281f] bg-[#d64541] px-1 text-[9px] leading-[14px] font-bold text-[#f2e8d5]"
                  >
                    {claimableQuests}
                  </span>
                )}
              </button>
              {ENABLE_LEADERBOARD && (
                <button
                  type="button"
                  data-open-leaderboard="true"
                  onClick={onOpenLeaderboard}
                  className="cursor-pointer border border-[#d64541]/60 bg-[#2a1a24] px-2 py-2.5 text-center text-xs font-bold text-[#e2be4c] transition-colors duration-150 hover:bg-[#3a2431] sm:px-3.5 sm:py-3 sm:text-sm whitespace-nowrap landscape-phone:px-1 landscape-phone:py-1.5 landscape-phone:text-[11px]"
                >
                  排行<span className="landscape-phone:hidden">榜</span>
                </button>
              )}
              {ENABLE_MULTIPLAYER && (
                <button
                  type="button"
                  onClick={onOpenMultiplayer}
                  className="cursor-pointer border border-[#1b3a5c]/40 bg-[#f2e8d5]/88 px-2 py-2.5 text-center text-xs font-medium text-[#122338] transition-colors duration-150 hover:border-[#1b3a5c] hover:bg-[#f2e8d5] sm:px-3.5 sm:py-3 sm:text-sm whitespace-nowrap landscape-phone:px-1 landscape-phone:py-1.5 landscape-phone:text-[11px]"
                >
                  联机<span className="landscape-phone:hidden">切磋</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenMods}
                className="cursor-pointer border border-[#1b3a5c]/40 bg-[#f2e8d5]/88 px-2 py-2.5 text-center text-xs font-medium text-[#122338] transition-colors duration-150 hover:border-[#1b3a5c] hover:bg-[#f2e8d5] sm:px-3.5 sm:py-3 sm:text-sm whitespace-nowrap landscape-phone:px-1 landscape-phone:py-1.5 landscape-phone:text-[11px]"
              >
                MOD<span className="landscape-phone:hidden">工坊</span>
              </button>
              <button
                type="button"
                onClick={onOpenDrive}
                className="cursor-pointer border border-[#1b3a5c]/40 bg-[#f2e8d5]/88 px-2 py-2.5 text-center text-xs font-medium text-[#122338] transition-colors duration-150 hover:border-[#1b3a5c] hover:bg-[#f2e8d5] sm:px-3.5 sm:py-3 sm:text-sm whitespace-nowrap landscape-phone:px-1 landscape-phone:py-1.5 landscape-phone:text-[11px]"
              >
                <span className="landscape-phone:hidden">{ENABLE_CLOUD_DRIVE ? '网盘' : '本地'}</span>备份
              </button>
            </div>
          </div>

          {/* Quiet record line when player has prior runs */}
          {(bestScore > 0 || bestCombo > 0 || bestEndlessWave > 0) && (
            <div className="tabular-nums mt-3.5 flex flex-wrap items-center gap-2 text-xs text-[#2c4a6b] landscape-phone:mt-1.5 landscape-phone:text-[11px]">
              <span>最高战绩 {Math.round(bestScore)}</span>
              <span aria-hidden="true">·</span>
              <span>最高连击 {bestCombo}</span>
              {bestEndlessWave > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>无尽最高 第 {bestEndlessWave} 阵</span>
                </>
              )}
            </div>
          )}
          </div>
        </div>
      </main>

      {/* Control Hint Line adapted for mobile vs desktop */}
      <footer
        className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-5 pb-4 text-[11px] tracking-wide text-[#f2e8d5]/92 sm:px-14 sm:pb-5 sm:text-xs lg:px-20 landscape-phone:hidden"
        style={{ paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}
      >
        <div>
          <span className="sm:hidden">触屏支持：左摇杆移动 · 右弧键出招/技能/绝学/招架/轻功</span>
          <span className="hidden sm:inline">
            WASD 移动 · J/左键 连击 · K/右键 技能 · I 绝学(需装备秘笈) · L/Shift 招架 · 空格 轻功 · B 装备/秘笈 · U {ENABLE_CLOUD_DRIVE ? '网盘' : '存档'} · E 奇遇 · Esc 暂停
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenInfo}
          className="cursor-pointer underline decoration-[#c9a227]/75 underline-offset-4 transition-colors hover:text-[#e2be4c]"
        >
          v1.0.0 · 隐私政策与用户条款
        </button>
      </footer>
    </div>
  );
});
