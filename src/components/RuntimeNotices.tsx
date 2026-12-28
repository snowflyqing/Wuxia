import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';

export function RuntimeNotices() {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 landscape-phone:bottom-2">
      <div
        role="status"
        className="pointer-events-auto flex items-center gap-1.5 border border-[#e8bd63]/55 bg-[#2a2216]/95 px-3 py-1 text-[11px] font-medium text-[#f2d892] shadow-lg"
      >
        <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#e8bd63]" aria-hidden="true" />
        <span>当前处于离线状态 · 单机进度正常保存，联机与排行榜暂不可用</span>
      </div>
    </div>
  );
}
