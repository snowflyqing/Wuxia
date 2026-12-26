import { useState } from 'react';
import { SECTS } from '../game/data/sects';
import {
  ARENA_LEVEL_RANGES,
  MAX_PLAYER_LEVEL,
  getLevelProgressPct,
  getNextLevelXp,
  getPlayerLevel,
} from '../game/engine/levelSystem';
import { HudSnapshot } from '../game/types';
import {
  Activity,
  Backpack,
  CloudUpload,
  Gamepad2,
  Menu,
  Pause,
  ScrollText,
  SlidersHorizontal,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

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

  const sect = SECTS[hud.sectId];
  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const ghostPct = Math.max(hpPct, Math.min(100, (hud.ghostHp / Math.max(1, hud.maxHp)) * 100));
  const neiliPct = Math.max(0, Math.min(100, (hud.neili / Math.max(1, hud.maxNeili)) * 100));
  const playerLvl = getPlayerLevel(hud.xp);
  const nextLvlXp = getNextLevelXp(hud.xp);
  const xpPct = getLevelProgressPct(hud.xp);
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
  const unclaimedQuests = hud.saveProgress.questProgress.filter((p) => {
    return !p.claimed && p.progress > 0;
  }).length;

  const handleMobileItem = (fn: () => void) => {
    setMobileMenuOpen(false);
    fn();
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-2.5 sm:p-4"
      style={{
        paddingTop: 'max(10px, env(safe-area-inset-top))',
        paddingLeft: 'max(10px, env(safe-area-inset-left))',
        paddingRight: 'max(10px, env(safe-area-inset-right))',
      }}
    >
      {/* TOP BAR — Compact perimeter clusters */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2 sm:gap-4">
          {/* Top-Left: Sect Seal, HP (with trailing ghost damage bar), Neili & Cultivation + Standalone Meridian Button */}
          <div className="flex min-w-[162px] max-w-[238px] flex-1 flex-col items-start gap-1.5 sm:min-w-[244px] sm:max-w-[290px] sm:flex-none">
          <div
            className="flex w-full items-center gap-2 border border-[#cfa041]/45 px-2.5 py-1.5 text-[#f2ebdc] sm:gap-3 sm:px-3 sm:py-2.5"
            style={{ backgroundColor: 'rgba(20, 29, 27, 0.88)' }}
          >
            {/* Level badge in the box before HP bar */}
            <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0 sm:h-11 sm:w-11" aria-label={`等级 Lv.${playerLvl}`}>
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

            <div className="min-w-0 flex-1 space-y-1 sm:space-y-1.5">
              <div className="flex items-baseline justify-between gap-1.5 sm:gap-3">
                <span className="font-serif-wuxia truncate text-[11px] font-bold tracking-wide text-[#e8bd63] sm:text-xs">
                  {sect.name}
                </span>
                <span className="tabular-nums shrink-0 text-[10px] text-[#f2ebdc]/80 sm:text-[11px]">
                  <span className="hidden sm:inline">
                    {playerLvl >= MAX_PLAYER_LEVEL ? `修为 满级` : `修为 ${hud.xp}/${nextLvlXp}`} ·{' '}
                  </span>
                  银 {hud.silver}
                </span>
              </div>

              {/* HP bar with trailing ghost damage indicator */}
              <div className="relative h-2 w-full overflow-hidden border border-black/50 bg-[#101715] sm:h-2.5">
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
              <div className="relative h-1.5 w-full overflow-hidden border border-black/40 bg-[#101715]">
                <div
                  className="h-full bg-[#4fa88b]"
                  style={{ width: `${neiliPct}%` }}
                />
              </div>

              {/* XP bar directly underneath Neili bar */}
              <div
                className="relative h-1 w-full overflow-hidden border border-black/40 bg-[#101715]"
                title={playerLvl >= MAX_PLAYER_LEVEL ? '已达最高等级' : `经验 ${hud.xp}/${nextLvlXp}`}
              >
                <div
                  className="h-full bg-[#e8bd63] transition-[width] duration-200"
                  style={{ width: `${xpPct}%` }}
                />
              </div>

              <div className="tabular-nums flex items-center justify-between text-[10px] text-[#f2ebdc]/85 sm:text-[11px]">
                <span>气血 {hud.hp}/{hud.maxHp}</span>
                <span>内力 {hud.neili}/{hud.maxNeili}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            tabIndex={-1}
            data-open-meridian="true"
            aria-label="经脉修炼 (M)"
            title="经脉修炼 (M)"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenMeridian();
            }}
            className="pointer-events-auto flex cursor-pointer items-center gap-1.5 border border-[#cfa041]/55 px-2.5 py-1 text-xs font-bold text-[#e8bd63] shadow-sm transition-colors hover:border-[#e8bd63] hover:bg-[#243330]"
            style={{ backgroundColor: 'rgba(20, 29, 27, 0.90)' }}
          >
            <Activity className="h-3.5 w-3.5 text-[#53b597]" />
            <span className="font-serif-wuxia tracking-wider">经脉</span>
            <span className="hidden text-[10px] font-normal text-[#f2ebdc]/70 sm:inline">(M)</span>
            <span className="tabular-nums text-[10px] text-[#a8f0dc]">
              {hud.saveProgress.unlockedMeridians.length}/12
            </span>
          </button>
          </div>

          {/* Top-Center (Desktop/Wide Tablet): Quiet Region / Wave + Boss Bar */}
          <div className="hidden flex-col items-center gap-2 text-center lg:flex">
            <div
              className="whitespace-nowrap border border-[#cfa041]/35 px-4 py-1 text-[#f2ebdc]"
              style={{ backgroundColor: 'rgba(20, 29, 27, 0.82)' }}
            >
              <span className="font-serif-wuxia text-sm font-semibold tracking-wider">
                {hud.arenaName}
              </span>
              <span className="mx-1.5 text-[11px] text-[#e8bd63]">
                [Lv.{arenaRange.minLevel}-{arenaRange.maxLevel} · {hud.difficultyLabel} · {hud.difficultyTierLabel}]
              </span>
              <span className="mx-1.5 text-[#cfa041]/60">·</span>
              <span className="tabular-nums text-xs text-[#f2ebdc]/85">
                {hud.gameMode === 'endless'
                  ? `无尽 · 第 ${hud.wave} 阵 · 余敌 ${hud.enemiesRemaining}${(hud.endlessBoonIds?.length ?? 0) > 0 ? ` · 心法 ${hud.endlessBoonIds?.length}` : ''}`
                  : `第 ${hud.wave}/${hud.totalWaves} 阵 · 余敌 ${hud.enemiesRemaining}`}
              </span>
            </div>

            {hud.bossName && hud.bossMaxHp && (
              <div
                className={`w-72 border px-3 py-1.5 sm:w-96 ${
                  hud.bossEnraged ? 'border-[#ff6b57]' : 'border-[#df4d3f]/65'
                }`}
                style={{ backgroundColor: 'rgba(24, 15, 17, 0.90)' }}
              >
                <div className="mb-1 flex items-center justify-between gap-2 text-xs text-[#f2ebdc]">
                  <span className="font-serif-wuxia truncate font-bold tracking-wide text-[#ff968a]">
                    {hud.bossName}
                    {hud.bossTitle && (
                      <span className="ml-1.5 text-[10px] font-normal text-[#f2d892]/85">
                        · {hud.bossTitle}
                      </span>
                    )}
                    {hud.bossEnraged && (
                      <span className="ml-1.5 text-[10px] font-bold text-[#ffdf70]">[狂暴]</span>
                    )}
                  </span>
                  <span className="tabular-nums shrink-0 text-[11px]">
                    {hud.bossHp}/{hud.bossMaxHp}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden border border-black/60 bg-[#140d0e]">
                  <div
                    className="h-full bg-[#df4d3f]"
                    style={{
                      width: `${Math.max(0, Math.min(100, ((hud.bossHp ?? 0) / hud.bossMaxHp) * 100))}%`,
                    }}
                  />
                </div>
                {hud.bossMaxPosture && (
                  <div className="mt-1 h-1 w-full bg-[#1a1314]">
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
                className="font-serif-wuxia border border-[#e8bd63]/50 px-4 py-1 text-sm tracking-wider text-[#f2d892]"
                style={{ backgroundColor: 'rgba(20, 29, 27, 0.88)' }}
              >
                {hud.activeNotice}
              </div>
            )}
          </div>

          {/* Top-Right Desktop Strip */}
          <div className="pointer-events-auto hidden items-center gap-1.5 lg:flex">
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
              label="暂停 (Esc)"
              onClick={onTogglePause}
              icon={<Pause className="h-4 w-4" />}
            />
          </div>

          {/* Top-Right Mobile / Landscape Phone Compact Strip */}
          <div className="pointer-events-auto relative flex items-center gap-1 lg:hidden">
            <HudUtilButton
              label="行囊装备 (B)"
              short={hud.bagCount > 0 ? `${hud.bagCount}` : '装'}
              compact
              onClick={onOpenBag}
              icon={<Backpack className="h-4 w-4" />}
            />
            <HudUtilButton
              label="更多功能"
              compact
              active={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((v) => !v)}
              icon={mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            />
            <HudUtilButton
              label={hud.muted ? '取消静音 (V)' : '静音 (V)'}
              compact
              onClick={onToggleMute}
              icon={hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            />
            <HudUtilButton
              label="暂停 (Esc)"
              compact
              onClick={onTogglePause}
              icon={<Pause className="h-4 w-4" />}
            />

            {mobileMenuOpen && (
              <div className="absolute right-0 top-11 z-30 w-44 border border-[#cfa041]/55 bg-[#151e1c]/95 p-1.5 shadow-xl">
                <MobileMenuItem
                  icon={<Activity className="h-4 w-4 text-[#e8bd63]" />}
                  label="经脉修炼"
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

        {/* Mobile & Landscape Wave / Boss / Notice sub-row */}
        <div className="flex flex-col items-center gap-1 lg:hidden">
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
        <div className="pointer-events-none fixed right-4 top-28 text-right sm:right-6 sm:top-24">
          <div
            className="font-calligraphy tabular-nums text-4xl leading-none text-[#e8bd63] sm:text-5xl"
            style={{ textShadow: '0 3px 0 #121817, 0 0 18px rgba(232,189,99,0.45)' }}
          >
            {hud.combo}
          </div>
          <div className="font-serif-wuxia mt-0.5 text-xs font-bold tracking-[0.22em] text-[#f2ebdc] sm:text-sm">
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
              name={sect.attackStyle === 'ranged' ? '太极剑气' : '连击剑招'}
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
        compact ? 'h-9 w-9' : 'h-10 w-10'
      } ${
        active
          ? 'border-[#53b597] bg-[#1e3d34] text-[#a8f0dc]'
          : 'border-[#cfa041]/45 bg-[#141d1b]/90 text-[#f2ebdc] hover:border-[#e8bd63] hover:bg-[#22312e]'
      }`}
    >
      {icon}
      {short && (
        <span className="absolute bottom-0.5 right-0.5 text-[9px] font-bold text-[#e8bd63]">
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
