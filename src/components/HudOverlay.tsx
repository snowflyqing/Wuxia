import { useEffect, useState } from 'react';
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
  onTogglePause: () => void;
  onTriggerQiyu: () => void;
  onSkillAction: (action: 'attack' | 'skill' | 'skill2' | 'skill3' | 'ultimate' | 'parry' | 'dash') => void;
}

export function HudOverlay({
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
            className="flex w-full items-center gap-2 border border-[#cfa041]/45 px-2.5 py-1.5 text-[#f2ebdc] sm:gap-3 sm:px-3 sm:py-2.5 landscape-phone:gap-1.5 landscape-phone:px-2 landscape-phone:py-1"
            style={{ backgroundColor: 'rgba(20, 29, 27, 0.88)' }}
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
                stroke={sect.sashColor}
                strokeWidth="2"
              />
              <text
                x="18"
                y="13"
                textAnchor="middle"
                fontFamily="system-ui, sans-serif"
                fontSize="8"
                fontWeight="700"
                fill="#e8bd63"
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
                fill="#f2ebdc"
              >
                {playerLvl}
              </text>
            </svg>

            <div className="min-w-0 flex-1 space-y-1 sm:space-y-1.5 landscape-phone:space-y-0.5">
              <div className="flex items-baseline justify-between gap-1.5 sm:gap-3">
                <span className="font-serif-wuxia truncate text-[11px] font-bold tracking-wide text-[#e8bd63] sm:text-xs landscape-phone:text-[10px]">
                  {sect.name}
                </span>
                <span className="tabular-nums shrink-0 text-[10px] text-[#f2ebdc]/80 sm:text-[11px] landscape-phone:text-[9px]">
                  <span className="hidden sm:inline landscape-phone:hidden">
                    {playerLvl >= MAX_PLAYER_LEVEL ? `修为 满级` : `经验 ${hud.totalXp}/${nextLvlXp}`} ·{' '}
                  </span>
                  银 {hud.silver}
                </span>
              </div>

              {/* HP bar with trailing ghost damage indicator */}
              <div className="relative h-2 w-full overflow-hidden border border-black/50 bg-[#101715] sm:h-2.5 landscape-phone:h-1.5">
                <div
                  className="h-full bg-[#e5a24a] transition-[width] duration-200"
                  style={{ width: `${ghostPct}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 bg-[#c83e30]"
                  style={{ width: `${hpPct}%` }}
                />
              </div>

              {/* Neili bar */}
              <div className="relative h-1.5 w-full overflow-hidden border border-black/40 bg-[#101715] landscape-phone:h-1">
                <div
                  className="h-full bg-[#4fa88b]"
                  style={{ width: `${neiliPct}%` }}
                />
              </div>

              {/* XP bar directly underneath Neili bar */}
              <div
                className="relative h-1 w-full overflow-hidden border border-black/40 bg-[#101715]"
                title={
                  playerLvl >= MAX_PLAYER_LEVEL
                    ? `已达最高等级（可用修为 ${hud.xp}）`
                    : `等级经验 ${hud.totalXp}/${nextLvlXp}（可用修为 ${hud.xp}）`
                }
              >
                <div
                  className="h-full bg-[#e8bd63] transition-[width] duration-200"
                  style={{ width: `${xpPct}%` }}
                />
              </div>

              <div className="tabular-nums flex items-center justify-between text-[10px] text-[#f2ebdc]/85 sm:text-[11px] landscape-phone:text-[9px]">
                <span>气血 {hud.hp}/{hud.maxHp}</span>
                <span>内力 {hud.neili}/{hud.maxNeili}</span>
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
                  ? 'border-[#5a6b67]/60 text-[#b7c2be] hover:border-[#cfa041]/60 hover:text-[#e8bd63]'
                  : 'border-[#cfa041]/55 text-[#e8bd63] hover:border-[#e8bd63] hover:bg-[#243330]'
              }`}
              style={{ backgroundColor: 'rgba(20, 29, 27, 0.90)' }}
            >
              {meridianLocked ? (
                <Lock className="h-3.5 w-3.5 text-[#9eb0aa] landscape-phone:h-3 landscape-phone:w-3" aria-hidden="true" />
              ) : (
                <Activity className="h-3.5 w-3.5 text-[#53b597] landscape-phone:h-3 landscape-phone:w-3" aria-hidden="true" />
              )}
              <span className="font-serif-wuxia tracking-wider">经脉</span>
              <span className="hidden text-[10px] font-normal text-[#f2ebdc]/70 sm:inline landscape-phone:hidden">(M)</span>
              <span className={`tabular-nums text-[10px] landscape-phone:text-[9px] ${meridianLocked ? 'text-[#e8bd63]' : 'text-[#a8f0dc]'}`}>
                {meridianLocked
                  ? `需Lv.${MERIDIAN_UNLOCK_LEVEL}`
                  : `${hud.saveProgress.unlockedMeridians.length}/12`}
              </span>
            </button>

            <div
              data-testid="hud-combat-power"
              title={`当前综合战力评估：${hud.combatPower}（${hud.combatPowerTier}）`}
              className="tabular-nums flex items-center gap-1 border border-[#cfa041]/40 px-2 py-1 text-[11px] font-bold text-[#e8bd63] landscape-phone:px-1.5 landscape-phone:py-0.5 landscape-phone:text-[10px]"
              style={{ backgroundColor: 'rgba(20, 29, 27, 0.90)' }}
            >
              <Swords className="h-3 w-3 text-[#53b597]" aria-hidden="true" />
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
                  ? 'border-[#e8bd63] text-[#f2d892] hover:bg-[#2d2517]'
                  : 'border-[#cfa041]/35 text-[#dce4e1] hover:border-[#cfa041]/70 hover:bg-[#1e2a27]'
              }`}
              style={{ backgroundColor: 'rgba(20, 29, 27, 0.86)' }}
            >
              <span className="flex min-w-0 items-center gap-1">
                <ScrollText
                  className={`h-3 w-3 shrink-0 landscape-phone:h-2.5 landscape-phone:w-2.5 ${
                    activeMainQuest.claimable ? 'text-[#e8bd63]' : 'text-[#53b597]'
                  }`}
                  aria-hidden="true"
                />
                <span className="font-serif-wuxia truncate text-[11px] font-medium landscape-phone:text-[10px]">
                  {activeMainQuest.def.title}
                </span>
              </span>
              <span
                className={`tabular-nums shrink-0 text-[10px] font-bold landscape-phone:text-[9px] ${
                  activeMainQuest.claimable ? 'text-[#ffdf70]' : 'text-[#e8bd63]'
                }`}
              >
                {activeMainQuest.claimable
                  ? '可领赏'
                  : `${activeMainQuest.progress}/${activeMainQuest.def.target}`}
              </span>
            </button>
          )}
          </div>

          {/* Top-Center (Desktop/Wide Tablet & Landscape Phone): Quiet Region / Wave + Boss Bar */}
          <div className="hidden min-w-0 flex-col items-center gap-2 text-center lg:flex landscape-phone:flex landscape-phone:flex-1 landscape-phone:gap-1">
            <div
              className="whitespace-nowrap border border-[#cfa041]/35 px-4 py-1 text-[#f2ebdc] landscape-phone:max-w-full landscape-phone:truncate landscape-phone:px-2.5 landscape-phone:py-0.5 landscape-phone:text-[11px]"
              style={{ backgroundColor: 'rgba(20, 29, 27, 0.82)' }}
            >
              <span className="font-serif-wuxia text-sm font-semibold tracking-wider landscape-phone:text-[11px]">
                {hud.arenaName}
              </span>
              <span className="mx-1.5 text-[11px] text-[#e8bd63] landscape-phone:mx-1 landscape-phone:text-[10px]">
                <span className="landscape-phone:hidden">Lv.{arenaRange.minLevel}-{arenaRange.maxLevel} · </span>
                [{hud.difficultyLabel} · {hud.difficultyTierLabel}]
              </span>
              <span className="mx-1.5 text-[#cfa041]/60 landscape-phone:mx-1">·</span>
              <span className="tabular-nums text-xs text-[#f2ebdc]/85 landscape-phone:text-[10px]">
                {hud.gameMode === 'endless'
                  ? `无尽 · 第 ${hud.wave} 阵 · 余敌 ${hud.enemiesRemaining}${(hud.endlessBoonIds?.length ?? 0) > 0 ? ` · 心法 ${hud.endlessBoonIds?.length}` : ''}`
                  : `第 ${hud.wave}/${hud.totalWaves} 阵 · 余敌 ${hud.enemiesRemaining}`}
              </span>
            </div>

            {hud.bossName && hud.bossMaxHp && (
              <div
                className={`w-72 border px-3 py-1.5 sm:w-96 landscape-phone:w-48 landscape-phone:max-w-full landscape-phone:px-2 landscape-phone:py-0.5 ${
                  hud.bossEnraged ? 'border-[#ff6b57]' : 'border-[#df4d3f]/65'
                }`}
                style={{ backgroundColor: 'rgba(24, 15, 17, 0.90)' }}
              >
                <div className="mb-1 flex items-center justify-between gap-2 text-xs text-[#f2ebdc] landscape-phone:mb-0.5 landscape-phone:text-[10px]">
                  <span className="font-serif-wuxia truncate font-bold tracking-wide text-[#ff968a]">
                    {hud.bossName}
                    {hud.bossTitle && (
                      <span className="ml-1.5 text-[10px] font-normal text-[#f2d892]/85 landscape-phone:hidden">
                        · {hud.bossTitle}
                      </span>
                    )}
                    {hud.bossEnraged && (
                      <span className="ml-1.5 text-[10px] font-bold text-[#ffdf70]">[狂暴]</span>
                    )}
                  </span>
                  <span className="tabular-nums shrink-0 text-[11px] landscape-phone:text-[10px]">
                    {hud.bossHp}/{hud.bossMaxHp}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden border border-black/60 bg-[#140d0e] landscape-phone:h-1.5">
                  <div
                    className="h-full bg-[#df4d3f]"
                    style={{
                      width: `${Math.max(0, Math.min(100, ((hud.bossHp ?? 0) / hud.bossMaxHp) * 100))}%`,
                    }}
                  />
                </div>
                {hud.bossMaxPosture && (
                  <div className="mt-1 h-1 w-full bg-[#1a1314] landscape-phone:mt-0.5">
                    <div
                      className="h-full bg-[#e8bd63]"
                      style={{
                        width: `${Math.max(0, Math.min(100, ((hud.bossPosture ?? 0) / hud.bossMaxPosture) * 100))}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            )}

            {hud.activeNotice && (
              <div
                className="font-serif-wuxia border border-[#e8bd63]/45 px-4 py-1 text-sm tracking-wider text-[#f2d892] landscape-phone:max-w-full landscape-phone:truncate landscape-phone:px-2.5 landscape-phone:py-0.5 landscape-phone:text-[10px]"
                style={{ backgroundColor: 'rgba(20, 29, 27, 0.78)' }}
              >
                {hud.activeNotice}
              </div>
            )}
          </div>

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
            <HudUtilButton
              label="江湖排行榜 (R)"
              short="榜"
              onClick={onOpenLeaderboard}
              icon={<Trophy className="h-4 w-4" />}
            />
            <HudUtilButton
              label="联机切磋 (O)"
              short={hud.multiplayerConnected ? `${hud.multiplayerCount}` : '联'}
              active={hud.multiplayerConnected}
              onClick={onOpenMultiplayer}
              icon={<Users className="h-4 w-4" />}
            />
            <HudUtilButton
              label="MOD工坊 (X)"
              short="模"
              onClick={onOpenMod}
              icon={<SlidersHorizontal className="h-4 w-4" />}
            />
            <HudUtilButton
              label="网盘备份 (U)"
              short="云"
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
              <div className="wuxia-scroll absolute right-0 top-11 z-30 max-h-[75dvh] w-44 overflow-y-auto border border-[#cfa041]/55 bg-[#151e1c]/95 p-1.5 shadow-xl landscape-phone:top-9">
                <MobileMenuItem
                  icon={
                    meridianLocked ? (
                      <Lock className="h-4 w-4 text-[#9eb0aa]" />
                    ) : (
                      <Activity className="h-4 w-4 text-[#e8bd63]" />
                    )
                  }
                  label={meridianLocked ? `经脉修炼 (Lv.${MERIDIAN_UNLOCK_LEVEL}开启)` : '经脉修炼'}
                  onClick={() => handleMobileItem(onOpenMeridian)}
                />
                <MobileMenuItem
                  icon={<ScrollText className="h-4 w-4 text-[#e8bd63]" />}
                  label={unclaimedQuests > 0 ? `剧情任务 (${unclaimedQuests})` : '剧情任务'}
                  onClick={() => handleMobileItem(onOpenQuest)}
                />
                <MobileMenuItem
                  icon={<Trophy className="h-4 w-4 text-[#e8bd63]" />}
                  label="江湖排行榜"
                  onClick={() => handleMobileItem(onOpenLeaderboard)}
                />
                <MobileMenuItem
                  icon={<Users className="h-4 w-4 text-[#53b597]" />}
                  label={hud.multiplayerConnected ? `联机切磋 (${hud.multiplayerCount})` : '联机切磋'}
                  onClick={() => handleMobileItem(onOpenMultiplayer)}
                />
                <MobileMenuItem
                  icon={<SlidersHorizontal className="h-4 w-4 text-[#e8bd63]" />}
                  label="MOD工坊"
                  onClick={() => handleMobileItem(onOpenMod)}
                />
                <MobileMenuItem
                  icon={<CloudUpload className="h-4 w-4 text-[#53b597]" />}
                  label="网盘备份"
                  onClick={() => handleMobileItem(onOpenDrive)}
                />
                <MobileMenuItem
                  icon={<Gamepad2 className="h-4 w-4 text-[#e8bd63]" />}
                  label={touchMode ? '隐藏触控摇杆' : '显示触控摇杆'}
                  onClick={() => handleMobileItem(onToggleTouchMode)}
                />
              </div>
            )}
          </div>
        </div>

        {/* Portrait Mobile Wave / Boss / Notice sub-row (landscape phones use top-center above) */}
        <div className="flex flex-col items-center gap-1 lg:hidden landscape-phone:hidden">
          <div
            className="whitespace-nowrap border border-[#cfa041]/30 px-2.5 py-0.5 text-[11px] text-[#f2ebdc]"
            style={{ backgroundColor: 'rgba(20, 29, 27, 0.78)' }}
          >
            <span className="font-serif-wuxia font-semibold">{hud.arenaName}</span>
            <span className="ml-1 text-[10px] text-[#e8bd63]">
              [{hud.difficultyLabel} · {hud.difficultyTierLabel}]
            </span>
            <span className="mx-1.5 text-[#cfa041]/60">·</span>
            <span className="tabular-nums text-[#f2ebdc]/85">
              {hud.gameMode === 'endless'
                ? `无尽 · 第 ${hud.wave} 阵 · 余敌 ${hud.enemiesRemaining}`
                : `第 ${hud.wave}/${hud.totalWaves} 阵 · 余敌 ${hud.enemiesRemaining}`}
            </span>
          </div>

          {hud.bossName && hud.bossMaxHp && (
            <div
              className={`w-full max-w-[280px] border px-2.5 py-1 ${
                hud.bossEnraged ? 'border-[#ff6b57]' : 'border-[#df4d3f]/65'
              }`}
              style={{ backgroundColor: 'rgba(24, 15, 17, 0.90)' }}
            >
              <div className="mb-0.5 flex items-center justify-between gap-2 text-[11px] text-[#f2ebdc]">
                <span className="font-serif-wuxia truncate font-bold text-[#ff968a]">
                  {hud.bossName}
                  {hud.bossEnraged && (
                    <span className="ml-1 text-[10px] text-[#ffdf70]">[狂暴]</span>
                  )}
                </span>
                <span className="tabular-nums shrink-0 text-[10px]">
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden border border-black/60 bg-[#140d0e]">
                <div
                  className="h-full bg-[#df4d3f]"
                  style={{
                    width: `${Math.max(0, Math.min(100, ((hud.bossHp ?? 0) / hud.bossMaxHp) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}

          {hud.activeNotice && (
            <div
              className="font-serif-wuxia border border-[#e8bd63]/45 px-3 py-0.5 text-xs tracking-wide text-[#f2d892]"
              style={{ backgroundColor: 'rgba(20, 29, 27, 0.88)' }}
            >
              {hud.activeNotice}
            </div>
          )}
        </div>
      </div>

      {/* Right-Edge Calligraphy Combo Pop (only visible at >= 2 hits) */}
      {hud.combo >= 2 && (
        <div className="pointer-events-none fixed right-4 top-28 text-right sm:right-6 sm:top-24 landscape-phone:right-3 landscape-phone:top-12">
          <div
            className="font-calligraphy tabular-nums text-4xl leading-none text-[#e8bd63] sm:text-5xl landscape-phone:text-3xl"
            style={{ textShadow: '0 3px 0 #121817, 0 0 18px rgba(232,189,99,0.45)' }}
          >
            {hud.combo}
          </div>
          <div className="font-serif-wuxia mt-0.5 text-xs font-bold tracking-[0.22em] text-[#f2ebdc] sm:text-sm landscape-phone:text-[10px]">
            连击
          </div>
        </div>
      )}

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
              className="pointer-events-auto cursor-pointer border border-[#e8bd63] bg-[#2a2417]/95 px-5 py-2 text-sm font-bold tracking-wider text-[#f2d892] hover:bg-[#3a311e]"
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
}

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
      className="flex w-full cursor-pointer items-center gap-2.5 px-2.5 py-2 text-left text-xs text-[#f2ebdc] transition-colors hover:bg-[#23312e] active:bg-[#2a3b37]"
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
          ? 'border-[#53b597] bg-[#1e3d34] text-[#a8f0dc]'
          : 'border-[#cfa041]/45 bg-[#141d1b]/90 text-[#f2ebdc] hover:border-[#e8bd63] hover:bg-[#22312e]'
      }`}
    >
      {icon}
      {short && (
        <span
          className={`absolute font-bold text-[#e8bd63] ${
            compact
              ? '-bottom-1 -right-1 rounded-sm border border-[#cfa041]/55 bg-[#141d1b] px-1 text-[8px] leading-[11px]'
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
          ? 'border-[#ffd978] bg-[#3b3019]/95 text-[#fff0c2]'
          : ready
            ? 'border-[#cfa041]/45 bg-[#141d1b]/90 text-[#f2ebdc] hover:border-[#e8bd63]'
            : 'border-[#3e4e4a]/60 bg-[#121918]/85 text-[#93a19d]'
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
      <div className="tabular-nums relative z-10 text-[10px] text-[#f2ebdc]/70">
        {sub}
      </div>
    </button>
  );
}
