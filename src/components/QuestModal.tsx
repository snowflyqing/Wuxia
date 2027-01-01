import { useState } from 'react';
import { Check, Gift, ScrollText, Swords, X } from 'lucide-react';
import { JIANGHU_BOUNTIES, STORY_QUESTS } from '../game/data/quests';
import { SECTS } from '../game/data/sects';
import { countClaimableQuests, formatRewardMaterials } from '../game/engine/questSystem';
import { HudSnapshot, QuestDef } from '../game/types';

interface QuestModalProps {
  hud: HudSnapshot;
  onClaim: (questId: string) => void;
  onClose: () => void;
}

type QuestTab = 'story' | 'bounty';

export function QuestModal({ hud, onClaim, onClose }: QuestModalProps) {
  const storyClaimable = countClaimableQuests(hud.saveProgress.questProgress, 'story');
  const bountyClaimable = countClaimableQuests(hud.saveProgress.questProgress, 'bounty');
  const [tab, setTab] = useState<QuestTab>(() =>
    storyClaimable === 0 && bountyClaimable > 0 ? 'bounty' : 'story'
  );

  const sect = SECTS[hud.sectId];
  const activeList: QuestDef[] = tab === 'story' ? STORY_QUESTS : JIANGHU_BOUNTIES;
  const storyDoneCount = STORY_QUESTS.filter(
    (q) => hud.saveProgress.questProgress.find((p) => p.questId === q.id)?.claimed
  ).length;
  const bountyDoneCount = JIANGHU_BOUNTIES.filter(
    (q) => hud.saveProgress.questProgress.find((p) => p.questId === q.id)?.claimed
  ).length;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 landscape-phone:p-2"
      style={{ backgroundColor: 'rgba(10, 21, 36, 0.82)' }}
      role="dialog"
      aria-modal="true"
      aria-label="主线任务与江湖悬赏"
    >
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden border-2 border-[#c9a227]/65 bg-[#102238] text-[#f2e8d5] shadow-2xl landscape-phone:max-h-[95dvh]">
        <div className="flex shrink-0 items-center justify-between border-b border-[#c9a227]/30 px-5 py-3.5 landscape-phone:px-4 landscape-phone:py-2">
          <div>
            <h2 className="font-serif-wuxia text-lg font-bold tracking-wider text-[#e2be4c] landscape-phone:text-base">
              江湖传记 · 主线与悬赏
            </h2>
            <p className="tabular-nums text-xs text-[#b8c7d9] landscape-phone:text-[11px]">
              {sect.name}声望 {hud.sectRep} · 银两 {hud.silver} · 修为 {hud.xp}
            </p>
          </div>
          <button
            type="button"
            aria-label="关闭任务面板"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#c9a227]/45 text-[#f2e8d5] hover:bg-[#1b3a5c]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Bar */}
        <div
          className="flex shrink-0 items-center gap-1 border-b border-[#c9a227]/25 bg-[#0b1827] px-5 pt-2 landscape-phone:px-4 landscape-phone:pt-1.5"
          role="tablist"
          aria-label="任务分类"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'story'}
            onClick={() => setTab('story')}
            className={`relative flex cursor-pointer items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-bold transition-colors landscape-phone:py-1.5 ${
              tab === 'story'
                ? 'border-[#e2be4c] text-[#e2be4c]'
                : 'border-transparent text-[#9ab0c7] hover:text-[#f2e8d5]'
            }`}
          >
            <ScrollText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>主线篇章</span>
            <span className="tabular-nums text-[10px] font-normal opacity-80">
              {storyDoneCount}/{STORY_QUESTS.length}
            </span>
            {storyClaimable > 0 && (
              <span className="tabular-nums ml-0.5 border border-[#8e281f] bg-[#b9382c] px-1 text-[10px] leading-4 text-[#f2ebdc]">
                {storyClaimable}
              </span>
            )}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'bounty'}
            onClick={() => setTab('bounty')}
            className={`relative flex cursor-pointer items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-bold transition-colors landscape-phone:py-1.5 ${
              tab === 'bounty'
                ? 'border-[#53b597] text-[#a8f0dc]'
                : 'border-transparent text-[#9fb0ab] hover:text-[#f2ebdc]'
            }`}
          >
            <Swords className="h-3.5 w-3.5" aria-hidden="true" />
            <span>江湖悬赏</span>
            <span className="tabular-nums text-[10px] font-normal opacity-80">
              {bountyDoneCount}/{JIANGHU_BOUNTIES.length}
            </span>
            {bountyClaimable > 0 && (
              <span className="tabular-nums ml-0.5 border border-[#8e281f] bg-[#b9382c] px-1 text-[10px] leading-4 text-[#f2ebdc]">
                {bountyClaimable}
              </span>
            )}
          </button>
        </div>

        {hud.gameMode === 'endless' && hud.gameState === 'playing' && (
          <div className="shrink-0 border-b border-[#cfa041]/20 bg-[#2a2217] px-5 py-1.5 text-[11px] text-[#f2d892] landscape-phone:px-4">
            当前处于无限模式（资源独立），返回主界面或闯关模式后可领取任务赏赐。
          </div>
        )}

        <div className="wuxia-scroll flex-1 space-y-2.5 overflow-y-auto p-5 landscape-phone:space-y-2 landscape-phone:p-3">
          {activeList.map((q) => {
            const p = hud.saveProgress.questProgress.find((item) => item.questId === q.id);
            const val = Math.min(q.target, Math.max(0, p?.progress ?? 0));
            const claimed = Boolean(p?.claimed);
            const done = val >= q.target;
            const pct = Math.min(100, (val / Math.max(1, q.target)) * 100);
            const matReward = formatRewardMaterials(q.rewardMaterials);

            return (
              <div
                key={q.id}
                className={`border p-3.5 transition-colors landscape-phone:p-2.5 ${
                  done && !claimed
                    ? 'border-[#e8bd63]/70 bg-[#222923]'
                    : claimed
                      ? 'border-[#33423f] bg-[#121817]/80 opacity-85'
                      : 'border-[#cfa041]/25 bg-[#121918]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-[11px] ${
                        tab === 'bounty' ? 'text-[#e8bd63]' : 'text-[#53b597]'
                      }`}
                    >
                      {q.chapter}
                    </div>
                    <h3 className="font-serif-wuxia text-base font-bold text-[#f2ebdc] landscape-phone:text-sm">
                      {q.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#b8c4c0] landscape-phone:text-[11px]">
                      {q.summary}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    {claimed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#7e918b]">
                        <Check className="h-3.5 w-3.5 text-[#53b597]" aria-hidden="true" />
                        已领赏
                      </span>
                    ) : done ? (
                      <button
                        type="button"
                        onClick={() => onClaim(q.id)}
                        className="inline-flex cursor-pointer items-center gap-1 border border-[#8e281f] bg-[#b9382c] px-3 py-1.5 text-xs font-bold text-[#f2ebdc] transition-colors hover:bg-[#9f2e24]"
                      >
                        <Gift className="h-3.5 w-3.5" aria-hidden="true" />
                        领取赏赐
                      </button>
                    ) : (
                      <span className="tabular-nums text-xs text-[#e8bd63]">
                        {val} / {q.target}
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-2.5 h-1.5 w-full bg-[#1f2b28]">
                  <div
                    className="h-full transition-[width] duration-200"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: claimed ? '#53b597' : done ? '#f2d892' : '#e8bd63',
                    }}
                  />
                </div>
                <div className="tabular-nums mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#9fb0ab]">
                  <span>
                    赏赐：修为 +{q.rewardXp} · 银两 +{q.rewardSilver} · 声望 +{q.rewardSectRep}
                  </span>
                  {matReward && (
                    <span className="text-[#a8f0dc]">· {matReward}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
