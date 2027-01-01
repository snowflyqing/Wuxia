import { memo, useEffect, useState } from 'react';
import { SECTS } from '../game/data/sects';
import {
  ARENA_LEVEL_RANGES,
  MAX_PLAYER_LEVEL,
  getLevelProgressPct,
  getNextLevelXp,
  getPlayerLevel,
} from '../game/engine/levelSystem';
import { countClaimableQuests, getActiveMainQuest } from '../game/engine/questSystem';
import { HudSnapshot } from '../game/types';
import {
  Activity,
  Backpack,
  CloudUpload,
  Gamepad2,
  Lock,
  Maximize,
  Menu,
  Minimize,
  Music,
  Pause,
  ScrollText,
  SlidersHorizontal,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { MERIDIAN_UNLOCK_LEVEL } from '../game/data/meridians';
import {
  ENABLE_CLOUD_DRIVE,
  ENABLE_LEADERBOARD,
  ENABLE_MULTIPLAYER,
} from '../config/runtimeFeatures';
import {
  isFullscreenActive,
  subscribeFullscreenChange,
  toggleFullscreen,
} from '../utils/fullscreen';

interface HudOverlayProps {
  hud: HudSnapshot;
  touchMode: boolean;
  onToggleTouchMode: () => void;
  onOpenMeridian: () => void;
  onOpenBag: () => void;
  onOpenQuest: () => void;
  onOpenMultiplayer: () => void;
  onOpenLeaderboard: () => void;
  onOpenMod: () => void;
  onOpenDrive: () => void;
  onToggleMute: () => void;
  onToggleBgm: () => void;
  onTogglePause: () => void;
  onTriggerQiyu: () => void;
  onSkillAction: (action: 'attack' | 'skill' | 'skill2' | 'skill3' | 'ultimate' | 'parry' | 'dash') => void;
}

export const HudOverlay = memo(function HudOverlay({
  hud,
  touchMode,
  onToggleTouchMode,
  onOpenMeridian,
  onOpenBag,
  onOpenQuest,
  onOpenMultiplayer,
  onOpenLeaderboard,
  onOpenMod,
  onOpenDrive,
  onToggleMute,
  onToggleBgm,
  onTogglePause,
  onTriggerQiyu,
  onSkillAction,
}: HudOverlayProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => isFullscreenActive());

  useEffect(() => {
    return subscribeFullscreenChange(setIsFullscreen);
  }, []);

  const sect = SECTS[hud.sectId];
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const ghostPct = Math.max(hpPct, Math.min(100, (hud.ghostHp / Math.max(1, hud.maxHp)) * 100));
  const neiliPct = Math.max(0, Math.min(100, (hud.neili / Math.max(1, hud.maxNeili)) * 100));
  const playerLvl = getPlayerLevel(hud.totalXp);
  const nextLvlXp = getNextLevelXp(hud.totalXp);
  const xpPct = getLevelProgressPct(hud.totalXp);
  const meridianLocked = playerLvl < MERIDIAN_UNLOCK_LEVEL;
  const arenaRange = ARENA_LEVEL_RANGES[hud.arenaId];
  const canCastSkill = hud.skillCooldown <= 0.05 && hud.neili >= hud.neiliCost;
  const canCastSecondary =
    hud.secondarySkillCooldown <= 0.05 && hud.neili >= hud.secondarySkillNeiliCost;
  const canCastHeavy =
    hud.heavySkillCooldown <= 0.05 && hud.neili >= hud.heavySkillNeiliCost;
  const canCastUltimate =
    Boolean(hud.ultimateName) &&
    hud.ultimateCooldown <= 0.05 &&
    hud.neili >= hud.ultimateNeiliCost;
  const dashReady = hud.dashCooldown <= 0.05 && hud.neili >= hud.dashNeiliCost;
  const unclaimedQuests = countClaimableQuests(hud.saveProgress.questProgress, 'all');
  const activeMainQuest = getActiveMainQuest(hud.saveProgress.questProgress);

  const handleMobileItem = (fn: () => void) => {
    setMobileMenuOpen(false);
    fn();
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-2.5 sm:p-4 landscape-phone:p-1.5"
      style={{
        paddingTop: 'max(14px, env(safe-area-inset-top, 14px))',
        paddingLeft: 'max(env(safe-area-inset-left, 12px), 12px)',
        paddingRight: 'max(env(safe-area-inset-right, 12px), 12px)',
      }}
    >
      {/* TOP BAR — Compact perimeter clusters */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2 sm:gap-4 landscape-phone:gap-2">
          {/* Top-Left: Sect Seal, HP (with trailing ghost damage bar), Neili & Cultivation + Standalone Meridian Button */}
          <div className="flex min-w-[162px] max-w-[238px] flex-1 flex-col items-start gap-1.5 sm:min-w-[244px] sm:max-w-[290px] sm:flex-none landscape-phone:min-w-[162px] landscape-phone:max-w-[205px] landscape-phone:flex-none landscape-phone:gap-1">
          <div
            className="flex w-full items-center gap-2 border border-[#c9a227]/60 px-2.5 py-1.5 text-[#f2e8d5] shadow-md sm:gap-3 sm:px-3 sm:py-2.5 landscape-phone:gap-1.5 landscape-phone:px-2 landscape-phone:py-1"
            style={{ backgroundColor: 'rgba(15, 33, 56, 0.90)' }}
          >
            {/* Level badge in the box before HP bar */}
            <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0 sm:h-11 sm:w-11 landscape-phone:h-7 landscape-phone:w-7" aria-label={`等级 Lv.${playerLvl}`}>
              <rect
                x="2"
                y="2"
                width="32"
                height="32"
                rx="3"
                fill={sect.robeColor}
                stroke="#c9a227"
                strokeWidth="2"
              />
              <text
                x="18"
                y="13"
                textAnchor="middle"
                fontFamily="system-ui, sans-serif"
                fontSize="8"
                fontWeight="700"
                fill="#e2be4c"
              >
                Lv.
              </text>
              <text
                x="18"
                y="28"
                textAnchor="middle"
                fontFamily="'Ma Shan Zheng', 'Noto Serif SC', serif"
                fontSize="16"
                fontWeight="700"
                fill="#f2e8d5"
              >
                {playerLvl}
              </text>
            </svg>

            <div className="min-w-0 flex-1 space-y-1 sm:space-y-1.5 landscape-phone:space-y-0.5">
              <div className="flex items-baseline justify-between gap-1.5 sm:gap-3">
                <span className="font-serif-wuxia truncate text-[11px] font-bold tracking-wide text-[#e2be4c] sm:text-xs landscape-phone:text-[10px]">
                  {sect.name}
                </span>
                <span className="tabular-nums shrink-0 text-[10px] text-[#f2e8d5]/85 sm:text-[11px] landscape-phone:text-[9px]">
                  <span className="hidden sm:inline landscape-phone:hidden">
                    {playerLvl >= MAX_PLAYER_LEVEL ? `修为 满级` : `经验 ${hud.totalXp}/${nextLvlXp}`} ·{' '}
                  </span>
                  银 {hud.silver}
                </span>
              </div>

              {/* HP bar with trailing ghost damage indicator */}
              <div className="relative h-2 w-full overflow-hidden border border-[#07111e] bg-[#0a1626] sm:h-2.5 landscape-phone:h-1.5">
                <div
                  className="h-full bg-[#e2be4c] transition-[width] duration-200"
                  style={{ width: `${ghostPct}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 bg-[#d64541]"
                  style={{ width: `${hpPct}%` }}
                />
              </div>

              {/* Neili bar (Prussian Wave Indigo-Blue) */}
              <div className="relative h-1.5 w-full overflow-hidden border border-[#07111e] bg-[#0a1626] landscape-phone:h-1">
                <div
                  className="h-full bg-[#3d8ea8]"
                  style={{ width: `${neiliPct}%` }}
                />
              </div>

              {/* XP bar directly underneath Neili bar */}
              <div
                className="relative h-1 w-full overflow-hidden border border-[#07111e] bg-[#0a1626]"
                title={
                  playerLvl >= MAX_PLAYER_LEVEL
                    ? `已达最高等级（可用修为 ${hud.xp}）`
                    : `等级经验 ${hud.totalXp}/${nextLvlXp}（可用修为 ${hud.xp}）`
                }
              >
                <div
                  className="h-full bg-[#e2be4c] transition-[width] duration-200"
                  style={{ width: `${xpPct}%` }}
                />
              </div>

              <div className="tabular-nums flex items-center justify-between gap-1 whitespace-nowrap text-[10px] text-[#f2e8d5]/88 sm:text-[11px] landscape-phone:text-[9px]">
                <span>
                  <span className="hidden sm:inline landscape-phone:hidden">气</span>血 {hud.hp}/{hud.maxHp}
                </span>
                <span>
                  内<span className="hidden sm:inline landscape-phone:hidden">力</span> {hud.neili}/{hud.maxNeili}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 landscape-phone:gap-1">
            <button
              type="button"
              tabIndex={-1}
              data-open-meridian="true"
              aria-label={meridianLocked ? `经脉修炼 需Lv.${MERIDIAN_UNLOCK_LEVEL} (M)` : '经脉修炼 (M)'}
              title={meridianLocked ? `经脉系统需角色达到 Lv.${MERIDIAN_UNLOCK_LEVEL} 开启 (M)` : '经脉修炼 (M)'}
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenMeridian();
              }}
              className={`pointer-events-auto flex cursor-pointer items-center gap-1.5 border px-2.5 py-1 text-xs font-bold shadow-sm transition-colors landscape-phone:gap-1 landscape-phone:px-1.5 landscape-phone:py-0.5 landscape-phone:text-[10px] ${
                meridianLocked
                  ? 'border-[#3a5573]/75 text-[#c2d0de] hover:border-[#c9a227]/65 hover:text-[#e2be4c]'
                  : 'border-[#c9a227]/65 text-[#e2be4c] hover:border-[#e2be4c] hover:bg-[#1b3a5c]'
              }`}
              style={{ backgroundColor: 'rgba(15, 33, 56, 0.90)' }}
            >
              {meridianLocked ? (
                <Lock className="h-3.5 w-3.5 text-[#9fb2c7] landscape-phone:h-3 landscape-phone:w-3" aria-hidden="true" />
              ) : (
                <Activity className="h-3.5 w-3.5 text-[#499ec2] landscape-phone:h-3 landscape-phone:w-3" aria-hidden="true" />
              )}
              <span className="font-serif-wuxia tracking-wider">经脉</span>
              <span className="hidden text-[10px] font-normal text-[#f2e8d5]/70 sm:inline landscape-phone:hidden">(M)</span>
              <span className={`tabular-nums text-[10px] landscape-phone:text-[9px] ${meridianLocked ? 'text-[#e2be4c]' : 'text-[#9bdcf5]'}`}>
                {meridianLocked
                  ? `需Lv.${MERIDIAN_UNLOCK_LEVEL}`
                  : `${hud.saveProgress.unlockedMeridians.length}/12`}
              </span>
            </button>

            <div
              data-testid="hud-combat-power"
              title={`当前综合战力评估：${hud.combatPower}（${hud.combatPowerTier}）`}
              className="tabular-nums flex items-center gap-1 border border-[#c9a227]/50 px-2 py-1 text-[11px] font-bold text-[#e2be4c] landscape-phone:px-1.5 landscape-phone:py-0.5 landscape-phone:text-[10px]"
              style={{ backgroundColor: 'rgba(15, 33, 56, 0.90)' }}
            >
              <Swords className="h-3 w-3 text-[#d64541]" aria-hidden="true" />
              <span>战力 {hud.combatPower}</span>
            </div>
          </div>

          {activeMainQuest && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-quest-tracker"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenQuest();
              }}
              aria-label={`当前主线：${activeMainQuest.def.title} ${activeMainQuest.progress}/${activeMainQuest.def.target}`}
              className={`pointer-events-auto flex w-full max-w-[238px] cursor-pointer items-center justify-between gap-2 border px-2 py-1 text-left transition-colors sm:max-w-[290px] landscape-phone:max-w-[205px] landscape-phone:px-1.5 landscape-phone:py-0.5 ${
                activeMainQuest.claimable
                  ? 'border-[#e2be4c] text-[#f2e8d5] hover:bg-[#243952]'
                  : 'border-[#c9a227]/45 text-[#dce5ee] hover:border-[#e2be4c]/75 hover:bg-[#19324f]'
              }`}
              style={{ backgroundColor: 'rgba(15, 33, 56, 0.88)' }}
            >
              <span className="flex min-w-0 items-center gap-1">
                <ScrollText
                  className={`h-3 w-3 shrink-0 landscape-phone:h-2.5 landscape-phone:w-2.5 ${
                    activeMainQuest.claimable ? 'text-[#e2be4c]' : 'text-[#499ec2]'
                  }`}
                  aria-hidden="true"
                />
                <span className="font-serif-wuxia truncate text-[11px] font-medium landscape-phone:text-[10px]">
                  {activeMainQuest.def.title}
                </span>
              </span>
              <span
                className={`tabular-nums shrink-0 text-[10px] font-bold landscape-phone:text-[9px] ${
                  activeMainQuest.claimable ? 'text-[#ffe082]' : 'text-[#e2be4c]'
                }`}
              >
                {activeMainQuest.claimable
                  ? '可领赏'
                  : `${activeMainQuest.progress}/${activeMainQuest.def.target}`}
              </span>
            </button>
          )}
          </div>

          {/* Top-Right Perimeter Cluster: Utility Icons + Arena/Wave + Boss Bar + Notice + Combo */}
          <div className="flex min-w-0 flex-col items-end gap-1.5 landscape-phone:gap-1">
            {/* Top-Right Desktop Strip */}
            <div className="pointer-events-auto hidden items-center gap-1.5 lg:flex landscape-phone:hidden">
            <HudUtilButton
              label="行囊装备 (B)"
              short={hud.bagCount > 0 ? `${hud.bagCount}` : '装'}
              onClick={onOpenBag}
              icon={<Backpack className="h-4 w-4" />}
            />
            <HudUtilButton
              label="剧情任务 (Q)"
              short={unclaimedQuests > 0 ? `${unclaimedQuests}` : '任'}
              onClick={onOpenQuest}
              icon={<ScrollText className="h-4 w-4" />}
            />
            {ENABLE_LEADERBOARD && (
              <HudUtilButton
                label="江湖排行榜 (R)"
                short="榜"
                onClick={onOpenLeaderboard}
                icon={<Trophy className="h-4 w-4" />}
              />
            )}
            {ENABLE_MULTIPLAYER && (
              <HudUtilButton
                label="联机切磋 (O)"
                short={hud.multiplayerConnected ? `${hud.multiplayerCount}` : '联'}
                active={hud.multiplayerConnected}
                onClick={onOpenMultiplayer}
                icon={<Users className="h-4 w-4" />}
              />
            )}
            <HudUtilButton
              label="MOD工坊 (X)"
              short="模"
              onClick={onOpenMod}
              icon={<SlidersHorizontal className="h-4 w-4" />}
            />
            <HudUtilButton
              label={ENABLE_CLOUD_DRIVE ? '网盘备份 (U)' : '本地存档备份 (U)'}
              short={ENABLE_CLOUD_DRIVE ? '云' : '存'}
              onClick={onOpenDrive}
              icon={<CloudUpload className="h-4 w-4" />}
            />
            <HudUtilButton
              label={touchMode ? '切换键鼠模式' : '切换手游触控'}
              active={touchMode}
              onClick={onToggleTouchMode}
              icon={<Gamepad2 className="h-4 w-4" />}
            />
            <HudUtilButton
              label={hud.bgmMuted ? '开启背景音乐 (N)' : '关闭背景音乐 (N)'}
              short={hud.bgmMuted ? '静' : '乐'}
              active={!hud.bgmMuted && !hud.muted}
              onClick={onToggleBgm}
              icon={<Music className={`h-4 w-4 ${hud.bgmMuted ? 'opacity-45' : ''}`} />}
            />
            <HudUtilButton
              label={hud.muted ? '取消静音 (V)' : '静音 (V)'}
              onClick={onToggleMute}
              icon={hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            />
            <HudUtilButton
              label={isFullscreen ? '退出全屏' : '全屏模式'}
              active={isFullscreen}
              onClick={() => void toggleFullscreen()}
              icon={isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
            />
            <HudUtilButton
              label="暂停 (Esc)"
              onClick={onTogglePause}
              icon={<Pause className="h-4 w-4" />}
            />
          </div>

          {/* Top-Right Mobile / Landscape Phone Compact Strip */}
          <div className="pointer-events-auto relative flex shrink-0 items-center gap-1 lg:hidden landscape-phone:flex">
            <HudUtilButton
              label="行囊装备 (B)"
              short={hud.bagCount > 0 ? `${hud.bagCount}` : undefined}
              compact
              onClick={onOpenBag}
              icon={<Backpack className="h-4 w-4 landscape-phone:h-3.5 landscape-phone:w-3.5" />}
            />
            <HudUtilButton
              label="更多功能"
              compact
              active={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              icon={
                mobileMenuOpen ? (
                  <X className="h-4 w-4 landscape-phone:h-3.5 landscape-phone:w-3.5" />
                ) : (
                  <Menu className="h-4 w-4 landscape-phone:h-3.5 landscape-phone:w-3.5" />
                )
              }
            />
            <HudUtilButton
              label={hud.muted ? '取消静音 (V)' : '静音 (V)'}
              compact
              onClick={onToggleMute}
              icon={
                hud.muted ? (
                  <VolumeX className="h-4 w-4 landscape-phone:h-3.5 landscape-phone:w-3.5" />
                ) : (
                  <Volume2 className="h-4 w-4 landscape-phone:h-3.5 landscape-phone:w-3.5" />
                )
              }
            />
            <HudUtilButton
              label={isFullscreen ? '退出全屏' : '全屏模式'}
              compact
              active={isFullscreen}
              onClick={() => void toggleFullscreen()}
              icon={
                isFullscreen ? (
                  <Minimize className="h-4 w-4 landscape-phone:h-3.5 landscape-phone:w-3.5" />
                ) : (
                  <Maximize className="h-4 w-4 landscape-phone:h-3.5 landscape-phone:w-3.5" />
                )
              }
            />
            <HudUtilButton
              label="暂停 (Esc)"
              compact
              onClick={onTogglePause}
              icon={<Pause className="h-4 w-4 landscape-phone:h-3.5 landscape-phone:w-3.5" />}
            />

            {mobileMenuOpen && (
              <div className="wuxia-scroll absolute right-0 top-11 z-30 max-h-[75dvh] w-44 overflow-y-auto border border-[#c9a227]/65 bg-[#0f2136]/95 p-1.5 shadow-xl landscape-phone:top-9">
                <MobileMenuItem
                  icon={
                    meridianLocked ? (
                      <Lock className="h-4 w-4 text-[#9fb2c7]" />
                    ) : (
                      <Activity className="h-4 w-4 text-[#e2be4c]" />
                    )
                  }
                  label={meridianLocked ? `经脉修炼 (Lv.${MERIDIAN_UNLOCK_LEVEL}开启)` : '经脉修炼'}
                  onClick={() => handleMobileItem(onOpenMeridian)}
                />
                <MobileMenuItem
                  icon={<ScrollText className="h-4 w-4 text-[#e2be4c]" />}
                  label={unclaimedQuests > 0 ? `剧情任务 (${unclaimedQuests})` : '剧情任务'}
                  onClick={() => handleMobileItem(onOpenQuest)}
                />
                {ENABLE_LEADERBOARD && (
                  <MobileMenuItem
                    icon={<Trophy className="h-4 w-4 text-[#e2be4c]" />}
                    label="江湖排行榜"
                    onClick={() => handleMobileItem(onOpenLeaderboard)}
                  />
                )}
                {ENABLE_MULTIPLAYER && (
                  <MobileMenuItem
                    icon={<Users className="h-4 w-4 text-[#499ec2]" />}
                    label={hud.multiplayerConnected ? `联机切磋 (${hud.multiplayerCount})` : '联机切磋'}
                    onClick={() => handleMobileItem(onOpenMultiplayer)}
                  />
                )}
                <MobileMenuItem
                  icon={<SlidersHorizontal className="h-4 w-4 text-[#e2be4c]" />}
                  label="MOD工坊"
                  onClick={() => handleMobileItem(onOpenMod)}
                />
                <MobileMenuItem
                  icon={<CloudUpload className="h-4 w-4 text-[#499ec2]" />}
                  label={ENABLE_CLOUD_DRIVE ? '网盘备份' : '本地存档备份'}
                  onClick={() => handleMobileItem(onOpenDrive)}
                />
                <MobileMenuItem
                  icon={<Music className={`h-4 w-4 ${hud.bgmMuted ? 'text-[#9fb2c7]' : 'text-[#499ec2]'}`} />}
                  label={hud.bgmMuted ? '开启背景音乐' : '关闭背景音乐'}
                  onClick={() => handleMobileItem(onToggleBgm)}
                />
                <MobileMenuItem
                  icon={<Gamepad2 className="h-4 w-4 text-[#e2be4c]" />}
                  label={touchMode ? '隐藏触控摇杆' : '显示触控摇杆'}
                  onClick={() => handleMobileItem(onToggleTouchMode)}
                />
              </div>
            )}
          </div>
            {/* Arena / Difficulty / Wave Badge (docked cleanly under top-right utility strip) */}
            <div
              data-testid="hud-arena-wave"
              className="flex max-w-[196px] flex-col items-end border border-[#c9a227]/50 px-2 py-1 text-right text-[#f2e8d5] sm:max-w-[300px] sm:px-3 lg:max-w-none lg:flex-row lg:items-center lg:gap-1.5 lg:whitespace-nowrap landscape-phone:max-w-[232px] landscape-phone:flex-row landscape-phone:items-center landscape-phone:gap-1 landscape-phone:px-2 landscape-phone:py-0.5"
              style={{ backgroundColor: 'rgba(15, 33, 56, 0.88)' }}
            >
              <div className="flex max-w-full items-center gap-1 truncate lg:gap-1.5">
                <span className="font-serif-wuxia truncate text-[11px] font-semibold tracking-wider sm:text-xs lg:text-sm landscape-phone:text-[10px]">
                  {hud.arenaName}
                </span>
                <span className="shrink-0 text-[10px] text-[#e2be4c] sm:text-[11px] landscape-phone:text-[9px]">
                  <span className="hidden lg:inline landscape-phone:hidden">
                    Lv.{arenaRange.minLevel}-{arenaRange.maxLevel} ·{' '}
                  </span>
                  [{hud.difficultyLabel}·{hud.difficultyTierLabel}]
                </span>
              </div>
              <span className="hidden text-[#c9a227]/65 lg:inline landscape-phone:inline">·</span>
              <span className="tabular-nums shrink-0 text-[10px] text-[#f2e8d5]/88 sm:text-[11px] lg:text-xs landscape-phone:text-[9px]">
                {hud.gameMode === 'endless'
                  ? `无尽 ${hud.wave}阵 · 余敌${hud.enemiesRemaining}${(hud.endlessBoonIds?.length ?? 0) > 0 ? ` · 心法${hud.endlessBoonIds?.length}` : ''}`
                  : `第${hud.wave}/${hud.totalWaves}阵 · 余敌${hud.enemiesRemaining}`}
              </span>
            </div>

            {/* Boss HP + Posture Bar (docked under top-right cluster, keeping center clear) */}
            {hud.bossName && hud.bossMaxHp && (
              <div
                data-testid="hud-boss-bar"
                className={`w-[196px] border px-2 py-1 sm:w-64 lg:w-72 lg:px-3 lg:py-1.5 landscape-phone:w-[214px] landscape-phone:px-2 landscape-phone:py-0.5 ${
                  hud.bossEnraged ? 'border-[#ff766c]' : 'border-[#d64541]/75'
                }`}
                style={{ backgroundColor: 'rgba(26, 17, 34, 0.92)' }}
              >
                <div className="mb-0.5 flex items-center justify-between gap-2 text-[10px] text-[#f2e8d5] lg:mb-1 lg:text-xs landscape-phone:text-[10px]">
                  <span className="font-serif-wuxia truncate font-bold tracking-wide text-[#ff9f99]">
                    {hud.bossName}
                    {hud.bossTitle && (
                      <span className="ml-1 hidden text-[10px] font-normal text-[#f2e8d5]/85 lg:inline landscape-phone:hidden">
                        · {hud.bossTitle}
                      </span>
                    )}
                    {hud.bossEnraged && (
                      <span className="ml-1 text-[10px] font-bold text-[#ffe082]">[狂暴]</span>
                    )}
                  </span>
                  <span className="tabular-nums shrink-0 text-[10px] lg:text-[11px]">
                    {hud.bossHp}/{hud.bossMaxHp}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden border border-black/60 bg-[#140d18] lg:h-2 landscape-phone:h-1.5">
                  <div
                    className="h-full bg-[#d64541]"
                    style={{
                      width: `${Math.max(0, Math.min(100, ((hud.bossHp ?? 0) / hud.bossMaxHp) * 100))}%`,
                    }}
                  />
                </div>
                {hud.bossMaxPosture && (
                  <div className="mt-0.5 h-1 w-full bg-[#1a131f] lg:mt-1">
                    <div
                      className="h-full bg-[#e2be4c]"
                      style={{
                        width: `${Math.max(0, Math.min(100, ((hud.bossPosture ?? 0) / hud.bossMaxPosture) * 100))}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            )}

            {/* Active Notice Banner (right-aligned, never blocks player) */}
            {hud.activeNotice && (
              <div
                data-testid="hud-notice"
                className="font-serif-wuxia max-w-[196px] border border-[#e2be4c]/55 px-2 py-0.5 text-right text-[11px] tracking-wide text-[#f2e8d5] sm:max-w-[300px] lg:max-w-none lg:px-3 lg:py-1 lg:text-xs landscape-phone:max-w-[232px] landscape-phone:truncate landscape-phone:text-[10px]"
                style={{ backgroundColor: 'rgba(15, 33, 56, 0.88)' }}
              >
                {hud.activeNotice}
              </div>
            )}

            {/* Right-Edge Calligraphy Combo Pop (stacked cleanly below wave/boss/notice) */}
            {hud.combo >= 2 && (
              <div className="pointer-events-none pt-0.5 text-right">
                <div
                  className="font-calligraphy tabular-nums text-4xl leading-none text-[#e2be4c] sm:text-5xl landscape-phone:text-3xl"
                  style={{ textShadow: '0 3px 0 #0f2136, 0 0 18px rgba(214,69,65,0.45)' }}
                >
                  {hud.combo}
                </div>
                <div className="font-serif-wuxia mt-0.5 text-xs font-bold tracking-[0.22em] text-[#f2e8d5] sm:text-sm landscape-phone:text-[10px]">
                  连击
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Desktop bottom Qiyu Prompt & 4-Slot Martial Skill Bar (hidden when touchMode renders MobileControls) */}
      {!touchMode && (
        <div className="flex flex-col items-center gap-2">
          {hud.nearQiyu && !hud.qiyuTriggered && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onTriggerQiyu();
              }}
              className="pointer-events-auto cursor-pointer border-2 border-[#c9a227] bg-[#102338]/95 px-5 py-2 text-sm font-bold tracking-wider text-[#e2be4c] shadow-lg hover:bg-[#1b3a5c]"
            >
              [E] 参悟石壁奇遇
            </button>
          )}

          <div className="pointer-events-auto flex items-end gap-1.5">
            <SkillSlot
              hotkey="J"
              name={sect.attackStyle === 'ranged' ? '玄气剑芒' : '连击剑招'}
              sub={sect.attackStyle === 'ranged' ? '远程' : '四段'}
              ready={true}
              onClick={() => onSkillAction('attack')}
              accent={sect.bladeColor}
            />
            <SkillSlot
              hotkey="H"
              name={hud.secondarySkillName}
              sub={
                hud.secondarySkillCooldown > 0.05
                  ? `${hud.secondarySkillCooldown.toFixed(1)}s`
                  : `${hud.secondarySkillNeiliCost}内力`
              }
              ready={canCastSecondary}
              cooldownPct={hud.secondarySkillCooldown / Math.max(0.1, hud.secondarySkillMaxCooldown)}
              onClick={() => onSkillAction('skill2')}
              accent={hud.secondarySkillColor}
            />
            <SkillSlot
              hotkey="K"
              name={hud.skillName}
              sub={hud.skillCooldown > 0.05 ? `${hud.skillCooldown.toFixed(1)}s` : `${hud.neiliCost}内力`}
              ready={canCastSkill}
              cooldownPct={hud.skillCooldown / Math.max(0.1, hud.skillMaxCooldown)}
              onClick={() => onSkillAction('skill')}
              accent={sect.accentColor}
            />
            <SkillSlot
              hotkey="Y"
              name={hud.heavySkillName}
              sub={
                hud.heavySkillCooldown > 0.05
                  ? `${hud.heavySkillCooldown.toFixed(1)}s`
                  : `${hud.heavySkillNeiliCost}内力`
              }
              ready={canCastHeavy}
              cooldownPct={hud.heavySkillCooldown / Math.max(0.1, hud.heavySkillMaxCooldown)}
              onClick={() => onSkillAction('skill3')}
              accent={hud.heavySkillColor}
            />
            {hud.ultimateName && (
              <SkillSlot
                hotkey="I"
                name={`绝学·${hud.ultimateName}`}
                sub={
                  hud.ultimateCooldown > 0.05
                    ? `${hud.ultimateCooldown.toFixed(1)}s`
                    : `${hud.ultimateNeiliCost}内力`
                }
                ready={canCastUltimate}
                cooldownPct={hud.ultimateCooldown / Math.max(0.1, hud.ultimateMaxCooldown)}
                onClick={() => onSkillAction('ultimate')}
                accent={hud.ultimateColor ?? '#f5d061'}
              />
            )}
            <SkillSlot
              hotkey="L"
              name="招架弹反"
              sub={hud.parryActive ? '防御中' : '破绽'}
              ready={true}
              highlight={hud.parryActive}
              onClick={() => onSkillAction('parry')}
              accent="#e8bd63"
            />
            <SkillSlot
              hotkey="空格"
              name="轻功身法"
              sub={hud.dashCooldown > 0.05 ? `${hud.dashCooldown.toFixed(1)}s` : `${hud.dashNeiliCost}内力`}
              ready={dashReady}
              cooldownPct={hud.dashCooldown / Math.max(0.1, hud.dashMaxCooldown)}
              onClick={() => onSkillAction('dash')}
              accent="#53b597"
            />
          </div>
        </div>
      )}
    </div>
  );
});

function MobileMenuItem({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      onClick={(e) => {
        e.currentTarget.blur();
        onClick();
      }}
      className="flex w-full cursor-pointer items-center gap-2.5 px-2.5 py-2 text-left text-xs text-[#f2e8d5] transition-colors hover:bg-[#1b3a5c] active:bg-[#224770]"
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function HudUtilButton({
  label,
  icon,
  short,
  active,
  compact,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  short?: string;
  active?: boolean;
  compact?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.currentTarget.blur();
        onClick();
      }}
      className={`relative flex cursor-pointer items-center justify-center border transition-colors duration-150 ${
        compact ? 'h-9 w-9 landscape-phone:h-8 landscape-phone:w-8' : 'h-10 w-10'
      } ${
        active
          ? 'border-[#e2be4c] bg-[#1b3a5c] text-[#f2e8d5]'
          : 'border-[#c9a227]/55 bg-[#0f2136]/92 text-[#f2e8d5] hover:border-[#e2be4c] hover:bg-[#1b3a5c]'
      }`}
    >
      {icon}
      {short && (
        <span
          className={`absolute font-bold text-[#e2be4c] ${
            compact
              ? '-bottom-1 -right-1 rounded-sm border border-[#c9a227]/65 bg-[#0f2136] px-1 text-[8px] leading-[11px]'
              : 'bottom-0.5 right-0.5 text-[9px]'
          }`}
        >
          {short}
        </span>
      )}
    </button>
  );
}

function SkillSlot({
  hotkey,
  name,
  sub,
  ready,
  highlight,
  cooldownPct = 0,
  accent,
  onClick,
}: {
  hotkey: string;
  name: string;
  sub: string;
  ready: boolean;
  highlight?: boolean;
  cooldownPct?: number;
  accent: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      onClick={(e) => {
        e.currentTarget.blur();
        onClick();
      }}
      className={`relative flex w-[88px] cursor-pointer flex-col items-center overflow-hidden border px-1.5 py-2 text-center transition-colors ${
        highlight
          ? 'border-[#ffe082] bg-[#362b16]/95 text-[#fff0c2]'
          : ready
            ? 'border-[#c9a227]/55 bg-[#0f2136]/92 text-[#f2e8d5] hover:border-[#e2be4c] hover:bg-[#17304d]'
            : 'border-[#334b66]/65 bg-[#0b1827]/88 text-[#8ea1b5]'
      }`}
    >
      {cooldownPct > 0.01 && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55"
          style={{ height: `${Math.min(100, cooldownPct * 100)}%` }}
        />
      )}
      <div
        className="relative z-10 mb-0.5 text-[10px] font-bold"
        style={{ color: accent }}
      >
        [{hotkey}]
      </div>
      <div className="font-serif-wuxia relative z-10 text-xs font-semibold whitespace-nowrap">
        {name}
      </div>
      <div className="tabular-nums relative z-10 text-[10px] text-[#f2e8d5]/75">
        {sub}
      </div>
    </button>
  );
}
