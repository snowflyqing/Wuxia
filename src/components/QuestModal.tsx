import { X } from 'lucide-react';
import { STORY_QUESTS } from '../game/data/quests';
import { SECTS } from '../game/data/sects';
import { HudSnapshot } from '../game/types';

interface QuestModalProps {
  hud: HudSnapshot;
  onClaim: (questId: string) => void;
  onClose: () => void;
}

export function QuestModal({ hud, onClaim, onClose }: QuestModalProps) {
  const sect = SECTS[hud.sectId];
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 landscape-phone:p-2"
      style={{ backgroundColor: 'rgba(12, 18, 17, 0.80)' }}
      role="dialog"
      aria-modal="true"
      aria-label="剧情任务"
    >
      <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden border border-[#cfa041]/55 bg-[#17201e] text-[#f2ebdc] shadow-2xl landscape-phone:max-h-[95dvh]">
        <div className="flex shrink-0 items-center justify-between border-b border-[#cfa041]/25 px-5 py-3.5 landscape-phone:px-4 landscape-phone:py-2">
          <div>
            <h2 className="font-serif-wuxia text-lg font-bold tracking-wider text-[#e8bd63] landscape-phone:text-base">
              江湖传记 · 剧情任务
            </h2>
            <p className="tabular-nums text-xs text-[#b7c2be] landscape-phone:text-[11px]">
              {sect.name}声望 {hud.sectRep} · 银两 {hud.silver} · 修为 {hud.xp}
            </p>
          </div>
          <button
            type="button"
            aria-label="关闭剧情任务"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#cfa041]/35 text-[#f2ebdc] hover:bg-[#243330]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="wuxia-scroll flex-1 space-y-3 overflow-y-auto p-5 landscape-phone:space-y-2 landscape-phone:p-3">
          {STORY_QUESTS.map((q) => {
            const p = hud.saveProgress.questProgress.find((item) => item.questId === q.id);
            const val = p?.progress ?? 0;
            const claimed = Boolean(p?.claimed);
            const done = val >= q.target;
            const pct = Math.min(100, (val / q.target) * 100);
            return (
              <div
                key={q.id}
                className="border border-[#cfa041]/25 bg-[#121918] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="text-[11px] text-[#53b597]">{q.chapter}</div>
                    <h3 className="font-serif-wuxia text-base font-bold text-[#f2ebdc]">
                      {q.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#b8c4c0]">{q.summary}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    {claimed ? (
                      <span className="text-xs font-medium text-[#7e918b]">已领赏</span>
                    ) : done ? (
                      <button
                        type="button"
                        onClick={() => onClaim(q.id)}
                        className="cursor-pointer border border-[#8e281f] bg-[#b9382c] px-3 py-1.5 text-xs font-bold text-[#f2ebdc] hover:bg-[#9f2e24]"
                      >
                        领取赏赐
                      </button>
                    ) : (
                      <span className="tabular-nums text-xs text-[#e8bd63]">
                        {val} / {q.target}
                      </span>
                    )}
                  </div>
                </div>
                <div className="mt-3 h-1.5 w-full bg-[#1f2b28]">
                  <div
                    className="h-full transition-[width] duration-200"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: claimed ? '#53b597' : '#e8bd63',
                    }}
                  />
                </div>
                <div className="tabular-nums mt-2 text-[11px] text-[#9fb0ab]">
                  赏赐：修为 +{q.rewardXp} · 银两 +{q.rewardSilver} · 门派声望 +{q.rewardSectRep}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
