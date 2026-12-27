import { EndlessBoonDef, getBoonStackCount } from '../game/data/endlessBoons';

interface EndlessBoonModalProps {
  wave: number;
  choices: EndlessBoonDef[];
  currentBoonIds: readonly string[];
  onPick: (boon: EndlessBoonDef) => void;
}

export function EndlessBoonModal({
  wave,
  choices,
  currentBoonIds,
  onPick,
}: EndlessBoonModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#121817]/75 px-4 backdrop-blur-[2px] landscape-phone:px-3 landscape-phone:py-2"
      role="dialog"
      aria-modal="true"
      aria-label="无尽心法三选一"
    >
      <div className="wuxia-scroll max-h-[92dvh] w-full max-w-2xl overflow-y-auto border-2 border-[#17201e] bg-[#f2ebdc] p-5 text-[#17201e] shadow-2xl sm:p-6 landscape-phone:max-h-[95dvh] landscape-phone:p-3.5">
        <div className="mb-4 border-b border-[#17201e]/20 pb-3 text-center landscape-phone:mb-2.5 landscape-phone:pb-2">
          <div className="text-xs font-medium tracking-widest text-[#b9382c]">
            无尽第 {wave} 阵已破 · 临时心法机缘
          </div>
          <h2 className="font-serif-wuxia mt-1 text-2xl font-bold text-[#17201e] landscape-phone:mt-0.5 landscape-phone:text-lg">
            择一秘法 · 仅限本局无尽生效
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 landscape-phone:grid-cols-3 landscape-phone:gap-2">
          {choices.map((boon) => {
            const stacks = getBoonStackCount(currentBoonIds, boon.id);
            return (
              <button
                key={boon.id}
                type="button"
                data-boon-id={boon.id}
                onClick={() => onPick(boon)}
                className="group flex cursor-pointer flex-col justify-between border border-[#17201e]/30 bg-[#fbf7ef] p-4 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#b9382c] hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b9382c] landscape-phone:p-2.5"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span
                      className="text-[11px] font-bold tracking-wide"
                      style={{ color: boon.color }}
                    >
                      {boon.tag}
                    </span>
                    {stacks > 0 && (
                      <span className="text-[11px] font-medium text-[#52635f]">
                        已修 {stacks} 重
                      </span>
                    )}
                  </div>
                  <div className="font-serif-wuxia text-lg font-bold text-[#17201e] group-hover:text-[#b9382c]">
                    {boon.name}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#3b4c48]">{boon.desc}</p>
                </div>
                <div className="mt-4 border-t border-[#17201e]/12 pt-2 text-center text-xs font-semibold text-[#17201e] group-hover:text-[#b9382c]">
                  修习此法
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
