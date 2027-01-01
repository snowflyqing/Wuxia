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
      style={{ backgroundColor: 'rgba(10, 21, 36, 0.80)' }}
      role="dialog"
      aria-modal="true"
      aria-label={heading}
    >
      <div className="wuxia-scroll max-h-[90dvh] w-full max-w-md overflow-y-auto border-2 border-[#c9a227]/65 bg-[#102238] p-5 text-[#f2e8d5] shadow-2xl sm:p-6 landscape-phone:max-h-[95dvh] landscape-phone:max-w-lg landscape-phone:p-3.5">
        <div className="text-center">
          <h2 className="font-calligraphy text-4xl tracking-widest text-[#e2be4c] landscape-phone:text-2xl">
            {heading}
          </h2>
          <p className="mt-1.5 text-sm text-[#cbd6e2] landscape-phone:mt-0.5 landscape-phone:text-xs">{sub}</p>
          {isVictory && hud.lastUnlockedDifficulty && (
            <div className="mt-3 border border-[#e2be4c]/70 bg-[#1b3a5c] px-3 py-1.5 text-xs font-medium tracking-wider text-[#f2e8d5] landscape-phone:mt-1.5 landscape-phone:py-1 landscape-phone:text-[11px]">
              已解锁更高难度：难度 {hud.lastUnlockedDifficulty}
            </div>
          )}
          {isEndless ? (
            <div
              data-testid="endless-settlement-notice"
              className="mt-3 space-y-1 border border-[#499ec2]/55 bg-[#142c47]/85 px-3 py-2 text-xs text-[#c2e4f5]"
            >
              <div className="font-medium text-[#e2be4c]">
                无尽试炼结算 · 波次冲榜纪录：第 {hud.wave} 阵（历史最高：第 {hud.bestEndlessWave} 阵）
              </div>
              <div className="text-[11px] text-[#cfe8f7]">
                试炼规则：本局专属装备已清空，主线江湖行囊与所佩神兵未受任何损耗（装备不可带入、不可带出）。
              </div>
            </div>
          ) : deathPenalty && (
            <div
              data-testid="death-penalty-alert"
              className="mt-3 space-y-1 border border-[#d64541]/65 bg-[#2e1720] px-3 py-2 text-xs text-[#ffd6d2]"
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
                  <span className="text-[#e0b8b5]">
                    （来自{deathPenalty.droppedFrom === 'equipped' ? '已穿戴' : '行囊'}）
                  </span>
                </div>
              ) : (
                <div className="text-[11px] text-[#d4b0ad]">本次重伤幸未遗落装备</div>
              )}
            </div>
          )}
        </div>

        {/* Stat Summary Grid */}
        <div className="tabular-nums my-6 grid grid-cols-3 gap-3 border-y border-[#c9a227]/30 py-4 text-center landscape-phone:my-2.5 landscape-phone:gap-2 landscape-phone:py-2">
          <div>
            <div className="text-xs text-[#9cb0c4] landscape-phone:text-[11px]">本局得分</div>
            <div className="font-serif-wuxia mt-1 text-2xl font-bold text-[#f2e8d5] landscape-phone:mt-0.5 landscape-phone:text-lg">
              {hud.score}
            </div>
            <div className="text-[11px] text-[#e2be4c] landscape-phone:text-[10px]">最高 {hud.bestScore}</div>
          </div>
          <div>
            <div className="text-xs text-[#9cb0c4] landscape-phone:text-[11px]">击敌 / 弹反</div>
            <div className="font-serif-wuxia mt-1 text-2xl font-bold text-[#f2e8d5] landscape-phone:mt-0.5 landscape-phone:text-lg">
              {hud.killCount}/{hud.parryCount}
            </div>
            <div className="text-[11px] text-[#499ec2] landscape-phone:text-[10px]">
              {isEndless || hud.bestEndlessWave > 0
                ? `无尽最高 ${hud.bestEndlessWave} 阵`
                : `最高连击 ${hud.bestCombo}`}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#9cb0c4] landscape-phone:text-[11px]">用时</div>
            <div className="font-serif-wuxia mt-1 text-2xl font-bold text-[#f2e8d5] landscape-phone:mt-0.5 landscape-phone:text-lg">
              {Math.round(hud.elapsedTime)}s
            </div>
            <div className="text-[11px] text-[#cbd6e2] landscape-phone:text-[10px]">受创 {hud.damageTaken}</div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 landscape-phone:grid landscape-phone:grid-cols-2 landscape-phone:gap-2">
          {isPause && (
            <button
              type="button"
              onClick={onResume}
              className="font-serif-wuxia cursor-pointer border-2 border-[#c9a227] bg-gradient-to-b from-[#e0524d] to-[#b8322e] py-2.5 text-base font-bold tracking-widest text-[#f2e8d5] hover:from-[#eb605b] hover:to-[#c93833] landscape-phone:col-span-2 landscape-phone:py-2 landscape-phone:text-sm"
            >
              继续闯荡
            </button>
          )}
          {isVictory && (
            <button
              type="button"
              data-start="true"
              onClick={onNextArena}
              className="font-serif-wuxia cursor-pointer border-2 border-[#c9a227] bg-gradient-to-b from-[#e0524d] to-[#b8322e] py-2.5 text-base font-bold tracking-widest text-[#f2e8d5] hover:from-[#eb605b] hover:to-[#c93833] landscape-phone:py-2 landscape-phone:text-sm"
            >
              前往下一重境
            </button>
          )}
          {isVictory && nextDifficultyConfig && (
            <button
              type="button"
              data-testid="next-difficulty-btn"
              onClick={onNextDifficulty}
              className="font-serif-wuxia cursor-pointer border border-[#e2be4c]/75 bg-[#1b3a5c] py-2.5 text-base font-bold tracking-widest text-[#e2be4c] hover:bg-[#234a73] landscape-phone:py-2 landscape-phone:text-sm"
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
                ? 'border-2 border-[#c9a227] bg-gradient-to-b from-[#e0524d] to-[#b8322e] text-[#f2e8d5] hover:from-[#eb605b] hover:to-[#c93833] landscape-phone:col-span-2'
                : 'border-[#c9a227]/50 bg-[#18314d] text-[#f2e8d5] hover:bg-[#204063]'
            }`}
          >
            重新挑战
          </button>
          {!isPause && ENABLE_LEADERBOARD && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="font-serif-wuxia cursor-pointer border border-[#c9a227]/60 bg-[#16273d] py-2 text-sm font-bold tracking-wider text-[#e2be4c] hover:bg-[#1e3552] landscape-phone:py-2 landscape-phone:text-xs"
            >
              查看江湖风云榜
            </button>
          )}
          <button
            type="button"
            onClick={onReturnTitle}
            className={`cursor-pointer border border-[#f2e8d5]/25 bg-transparent py-2 text-sm text-[#cbd6e2] hover:border-[#f2e8d5]/55 hover:text-[#f2e8d5] landscape-phone:py-2 landscape-phone:text-xs ${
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
