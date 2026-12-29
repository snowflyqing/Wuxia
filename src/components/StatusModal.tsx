import { ENABLE_LEADERBOARD } from '../config/runtimeFeatures';
import { RARITY_META } from '../game/data/equipment';
import { getDifficultyTierConfig, resolveNextDifficultyTier } from '../game/engine/combat';
import { HudSnapshot } from '../game/types';

interface StatusModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onNextArena: () => void;
  onNextDifficulty: () => void;
  onOpenLeaderboard: () => void;
  onReturnTitle: () => void;
}

export function StatusModal({
  hud,
  onResume,
  onRestart,
  onNextArena,
  onNextDifficulty,
  onOpenLeaderboard,
  onReturnTitle,
}: StatusModalProps) {
  const isPause = hud.gameState === 'paused';
  const isVictory = hud.gameState === 'victory';
  const isEndless = hud.gameMode === 'endless';
  const deathPenalty = !isPause && !isVictory ? hud.lastDeathPenalty : null;
  const nextDifficultyTier =
    isVictory && !isEndless
      ? resolveNextDifficultyTier(hud.difficultyTier, hud.unlockedDifficulty)
      : null;
  const nextDifficultyConfig = nextDifficultyTier
    ? getDifficultyTierConfig(nextDifficultyTier)
    : null;

  const heading = isPause ? '暂歇收剑' : isVictory ? '武林称雄' : '力竭退避';
  const sub = isPause
    ? isEndless
      ? `无尽试炼 · ${hud.arenaName}（${hud.difficultyTierLabel}）第 ${hud.wave} 阵 · 调整呼吸再战`
      : `${hud.arenaName} · ${hud.difficultyTierLabel} · 调整呼吸再战江湖`
    : isVictory
      ? `已扫平「${hud.arenaName}」（${hud.difficultyTierLabel}），声名鹊起`
      : isEndless
        ? `无尽试炼 · 坚守至「${hud.arenaName}」（${hud.difficultyTierLabel}）第 ${hud.wave} 阵`
        : `止步于「${hud.arenaName}」（${hud.difficultyTierLabel}）第 ${hud.wave} 阵，修整再战`;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 landscape-phone:p-2"
      style={{ backgroundColor: 'rgba(12, 18, 17, 0.78)' }}
      role="dialog"
      aria-modal="true"
      aria-label={heading}
    >
      <div className="wuxia-scroll max-h-[90dvh] w-full max-w-md overflow-y-auto border-2 border-[#cfa041]/60 bg-[#17201e] p-5 text-[#f2ebdc] shadow-2xl sm:p-6 landscape-phone:max-h-[95dvh] landscape-phone:max-w-lg landscape-phone:p-3.5">
        <div className="text-center">
          <h2 className="font-calligraphy text-4xl tracking-widest text-[#e8bd63] landscape-phone:text-2xl">
            {heading}
          </h2>
          <p className="mt-1.5 text-sm text-[#c8cfc9] landscape-phone:mt-0.5 landscape-phone:text-xs">{sub}</p>
          {isVictory && hud.lastUnlockedDifficulty && (
            <div className="mt-3 border border-[#e8bd63]/70 bg-[#2a2a1d] px-3 py-1.5 text-xs font-medium tracking-wider text-[#f2d892] landscape-phone:mt-1.5 landscape-phone:py-1 landscape-phone:text-[11px]">
              已解锁更高难度：难度 {hud.lastUnlockedDifficulty}
            </div>
          )}
          {isEndless ? (
            <div
              data-testid="endless-settlement-notice"
              className="mt-3 space-y-1 border border-[#79b8e6]/50 bg-[#162734]/85 px-3 py-2 text-xs text-[#b8e1ff]"
            >
              <div className="font-medium text-[#e8bd63]">
                无尽试炼结算 · 波次冲榜纪录：第 {hud.wave} 阵（历史最高：第 {hud.bestEndlessWave} 阵）
              </div>
              <div className="text-[11px] text-[#c6e4fa]">
                试炼规则：本局专属装备已清空，主线江湖行囊与所佩神兵未受任何损耗（装备不可带入、不可带出）。
              </div>
            </div>
          ) : deathPenalty && (
            <div
              data-testid="death-penalty-alert"
              className="mt-3 space-y-1 border border-[#df4d3f]/60 bg-[#2b1817] px-3 py-2 text-xs text-[#ffd2cc]"
            >
              <div className="font-medium">
                {deathPenalty.silverLost > 0
                  ? `战败掉落：身上 10% 银两已散落（-${deathPenalty.silverLost} 银）`
                  : '战败掉落：身无余银，未损失银两'}
              </div>
              {deathPenalty.droppedItem ? (
                <div className="font-bold">
                  遗落装备：
                  <span style={{ color: RARITY_META[deathPenalty.droppedItem.rarity].color }}>
                    {RARITY_META[deathPenalty.droppedItem.rarity].label}「
                    {deathPenalty.droppedItem.name}」
                  </span>
                  <span className="text-[#dcb3ad]">
                    （来自{deathPenalty.droppedFrom === 'equipped' ? '已穿戴' : '行囊'}）
                  </span>
                </div>
              ) : (
                <div className="text-[11px] text-[#c8a9a4]">本次重伤幸未遗落装备</div>
              )}
            </div>
          )}
        </div>

        {/* Stat Summary Grid */}
        <div className="tabular-nums my-6 grid grid-cols-3 gap-3 border-y border-[#cfa041]/25 py-4 text-center landscape-phone:my-2.5 landscape-phone:gap-2 landscape-phone:py-2">
          <div>
            <div className="text-xs text-[#9ba8a3] landscape-phone:text-[11px]">本局得分</div>
            <div className="font-serif-wuxia mt-1 text-2xl font-bold text-[#f2ebdc] landscape-phone:mt-0.5 landscape-phone:text-lg">
              {hud.score}
            </div>
            <div className="text-[11px] text-[#e8bd63] landscape-phone:text-[10px]">最高 {hud.bestScore}</div>
          </div>
          <div>
            <div className="text-xs text-[#9ba8a3] landscape-phone:text-[11px]">击敌 / 弹反</div>
            <div className="font-serif-wuxia mt-1 text-2xl font-bold text-[#f2ebdc] landscape-phone:mt-0.5 landscape-phone:text-lg">
              {hud.killCount}/{hud.parryCount}
            </div>
            <div className="text-[11px] text-[#53b597] landscape-phone:text-[10px]">
              {isEndless || hud.bestEndlessWave > 0
                ? `无尽最高 ${hud.bestEndlessWave} 阵`
                : `最高连击 ${hud.bestCombo}`}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#9ba8a3] landscape-phone:text-[11px]">用时</div>
            <div className="font-serif-wuxia mt-1 text-2xl font-bold text-[#f2ebdc] landscape-phone:mt-0.5 landscape-phone:text-lg">
              {Math.round(hud.elapsedTime)}s
            </div>
            <div className="text-[11px] text-[#c8cfc9] landscape-phone:text-[10px]">受创 {hud.damageTaken}</div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 landscape-phone:grid landscape-phone:grid-cols-2 landscape-phone:gap-2">
          {isPause && (
            <button
              type="button"
              onClick={onResume}
              className="font-serif-wuxia cursor-pointer border border-[#8e281f] bg-[#b9382c] py-2.5 text-base font-bold tracking-widest text-[#f2ebdc] hover:bg-[#9f2e24] landscape-phone:col-span-2 landscape-phone:py-2 landscape-phone:text-sm"
            >
              继续闯荡
            </button>
          )}
          {isVictory && (
            <button
              type="button"
              data-start="true"
              onClick={onNextArena}
              className="font-serif-wuxia cursor-pointer border border-[#8e281f] bg-[#b9382c] py-2.5 text-base font-bold tracking-widest text-[#f2ebdc] hover:bg-[#9f2e24] landscape-phone:py-2 landscape-phone:text-sm"
            >
              前往下一重境
            </button>
          )}
          {isVictory && nextDifficultyConfig && (
            <button
              type="button"
              data-testid="next-difficulty-btn"
              onClick={onNextDifficulty}
              className="font-serif-wuxia cursor-pointer border border-[#e8bd63]/75 bg-[#203830] py-2.5 text-base font-bold tracking-widest text-[#f2d892] hover:bg-[#2a493f] landscape-phone:py-2 landscape-phone:text-sm"
            >
              前往下一难度（{nextDifficultyConfig.shortLabel}）
            </button>
          )}
          <button
            type="button"
            data-start={!isVictory ? 'true' : undefined}
            onClick={onRestart}
            className={`font-serif-wuxia cursor-pointer border py-2.5 text-base font-bold tracking-widest landscape-phone:py-2 landscape-phone:text-sm ${
              !isPause && !isVictory
                ? 'border-[#8e281f] bg-[#b9382c] text-[#f2ebdc] hover:bg-[#9f2e24] landscape-phone:col-span-2'
                : 'border-[#cfa041]/45 bg-[#22302d] text-[#f2ebdc] hover:bg-[#2c3d39]'
            }`}
          >
            重新挑战
          </button>
          {!isPause && ENABLE_LEADERBOARD && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="font-serif-wuxia cursor-pointer border border-[#cfa041]/55 bg-[#222018] py-2 text-sm font-bold tracking-wider text-[#e8bd63] hover:bg-[#2e2a1f] landscape-phone:py-2 landscape-phone:text-xs"
            >
              查看江湖风云榜
            </button>
          )}
          <button
            type="button"
            onClick={onReturnTitle}
            className={`cursor-pointer border border-[#f2ebdc]/20 bg-transparent py-2 text-sm text-[#c8cfc9] hover:border-[#f2ebdc]/50 hover:text-[#f2ebdc] landscape-phone:py-2 landscape-phone:text-xs ${
              isVictory && !nextDifficultyConfig ? 'landscape-phone:col-span-2' : ''
            }`}
          >
            返回主界面
          </button>
        </div>
      </div>
    </div>
  );
}
