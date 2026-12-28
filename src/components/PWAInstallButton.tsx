import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (isInstallable) {
            void install();
          } else {
            setShowIOSGuide(true);
          }
        }}
        className={`flex cursor-pointer items-center gap-1 border border-[#17201e]/35 bg-[#f2ebdc]/90 font-bold text-[#17201e] shadow-sm transition-colors hover:border-[#17201e] hover:bg-[#f2ebdc] ${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
        }`}
      >
        {isInstallable ? (
          <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Share className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{isInstallable ? '安装应用' : '加到桌面'}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-xs border border-[#cfa041]/60 bg-[#17201e] p-5 text-[#f2ebdc] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-serif-wuxia text-base font-bold text-[#e8bd63]">
                添加到主屏幕
              </h3>
              <button
                type="button"
                aria-label="关闭"
                onClick={() => setShowIOSGuide(false)}
                className="cursor-pointer p-1 text-[#f2ebdc]/70 hover:text-[#f2ebdc]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className="space-y-2 text-xs leading-relaxed text-[#f2ebdc]/85">
              <li>1. 使用 Safari 打开本页面，点击底部或顶部的「分享」按钮。</li>
              <li>2. 下滑菜单并选择「添加到主屏幕」。</li>
              <li>3. 点击右上角「添加」，之后即可像独立 App 一样全屏畅玩。</li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full cursor-pointer border border-[#cfa041]/55 bg-[#23312e] py-2 text-xs font-bold text-[#e8bd63] hover:bg-[#2c3d39]"
            >
              知道了
            </button>
          </div>
        </div>
      )}
    </>
  );
}
