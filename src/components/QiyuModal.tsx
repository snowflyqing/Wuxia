import { QiyuChoice, QiyuEventDef } from '../game/types';

interface QiyuModalProps {
  event: QiyuEventDef;
  onChoose: (choice: QiyuChoice) => void;
}

const QIYU_IMG_SRC = '/src/assets/images/qiyu_scroll_1798040344809.webp';

export function QiyuModal({ event, onChoose }: QiyuModalProps) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 landscape-phone:p-2"
      style={{ backgroundColor: 'rgba(10, 16, 15, 0.84)' }}
      role="dialog"
      aria-modal="true"
      aria-label={`奇遇：${event.title}`}
    >
      <div className="wuxia-scroll max-h-[90dvh] w-full max-w-xl overflow-y-auto border-2 border-[#e8bd63]/65 bg-[#f2ebdc] text-[#17201e] shadow-2xl landscape-phone:max-h-[95dvh] landscape-phone:max-w-2xl">
        {/* Generated ink-wash stele illustration */}
        <div className="relative h-48 w-full overflow-hidden bg-[#243330] landscape-phone:h-28">
          <img
            src={QIYU_IMG_SRC}
            alt="绝壁发光石碑水墨插画"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(0deg, rgba(23,32,30,0.82) 0%, rgba(23,32,30,0.18) 55%, rgba(23,32,30,0) 100%)',
            }}
          />
          <div className="absolute bottom-3 left-5 right-5 text-[#f2ebdc] landscape-phone:bottom-2 landscape-phone:left-4 landscape-phone:right-4">
            <div className="flex items-center justify-between gap-2 text-[11px] tracking-widest text-[#e8bd63]">
              <span>{event.location}</span>
              <span className="border border-[#e8bd63]/45 bg-[#17201e]/75 px-1.5 py-0.5 text-[10px]">
                每图限 1 次
              </span>
            </div>
            <h2 className="font-calligraphy text-3xl tracking-wider landscape-phone:text-2xl">{event.title}</h2>
          </div>
        </div>

        <div className="space-y-4 p-5 landscape-phone:space-y-2.5 landscape-phone:p-3.5">
          <p className="font-serif-wuxia text-sm leading-relaxed text-[#243330]">
            {event.prose}
          </p>

          <div className="space-y-2">
            {event.choices.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onChoose(c)}
                className="w-full cursor-pointer border border-[#17201e]/25 bg-[#e9dfc8] px-4 py-3 text-left transition-colors hover:border-[#b9382c] hover:bg-[#e1d4b6]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-serif-wuxia text-sm font-bold text-[#17201e]">
                    {c.label}
                  </div>
                  {(c.equipDropChance || c.hpLossChance) && (
                    <div className="flex items-center gap-1.5 text-[11px] font-medium">
                      {c.equipDropChance ? (
                        <span className="border border-[#9a6b16]/45 bg-[#f4e6c2] px-1.5 py-0.5 text-[#7a500c]">
                          掉落装备 {Math.round(c.equipDropChance * 100)}%
                        </span>
                      ) : null}
                      {c.hpLossChance ? (
                        <span className="border border-[#b9382c]/45 bg-[#f3d9d4] px-1.5 py-0.5 text-[#92251c]">
                          损血风险 {Math.round(c.hpLossChance * 100)}%
                        </span>
                      ) : null}
                    </div>
                  )}
                </div>
                <div className="mt-1 text-xs text-[#4a5a56]">{c.detail}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
