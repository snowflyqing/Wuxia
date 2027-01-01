import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { SECTS } from '../game/data/sects';
import { HudSnapshot } from '../game/types';

interface MultiplayerModalProps {
  hud: HudSnapshot;
  onConnect: (room: string, playerName: string) => void;
  onDisconnect: () => void;
  onSendChat: (text: string) => void;
  onSummonSparBot: () => void;
  onClose: () => void;
}

const PRESET_TAUNTS = ['承让了！', '请赐教', '好剑法！', '看招！'];

export function MultiplayerModal({
  hud,
  onConnect,
  onDisconnect,
  onSendChat,
  onSummonSparBot,
  onClose,
}: MultiplayerModalProps) {
  const [roomInput, setRoomInput] = useState(hud.multiplayerRoom || 'huashan-1');
  const [nameInput, setNameInput] = useState(`${SECTS[hud.sectId].name}侠客`);
  const [chatInput, setChatInput] = useState('');

  const handleJoin = (e: FormEvent) => {
    e.preventDefault();
    onConnect(roomInput, nameInput);
  };

  const handleChat = (e: FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendChat(chatInput.trim());
    setChatInput('');
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 landscape-phone:p-2"
      style={{ backgroundColor: 'rgba(10, 21, 36, 0.82)' }}
      role="dialog"
      aria-modal="true"
      aria-label="联机切磋"
    >
      <div className="wuxia-scroll max-h-[90dvh] w-full max-w-2xl overflow-y-auto border-2 border-[#c9a227]/65 bg-[#102238] text-[#f2e8d5] shadow-2xl landscape-phone:max-h-[95dvh]">
        <div className="flex items-center justify-between border-b border-[#c9a227]/30 px-5 py-3.5 landscape-phone:px-4 landscape-phone:py-2">
          <div>
            <h2 className="font-serif-wuxia text-lg font-bold tracking-wider text-[#e2be4c] landscape-phone:text-base">
              苍岳问剑 · 实时联机切磋
            </h2>
            <p className="text-xs text-[#b8c7d9] landscape-phone:text-[11px]">
              {hud.multiplayerConnected
                ? `已连接房间「${hud.multiplayerRoom}」 · 在线 ${hud.multiplayerCount} 位侠客`
                : '输入同一房号即可与好友实时同步走位、出招与切磋'}
            </p>
          </div>
          <button
            type="button"
            aria-label="关闭联机切磋"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#c9a227]/45 text-[#f2e8d5] hover:bg-[#1b3a5c]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5 landscape-phone:space-y-2.5 landscape-phone:p-3">
          <form onSubmit={handleJoin} className="grid grid-cols-1 gap-3 sm:grid-cols-3 landscape-phone:grid-cols-3 landscape-phone:gap-2">
            <div>
              <label htmlFor="mp-room" className="mb-1 block text-xs text-[#b7c2be]">
                比武房号
              </label>
              <input
                id="mp-room"
                type="text"
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value)}
                placeholder="例如 huashan-1"
                className="w-full border border-[#cfa041]/35 bg-[#121918] px-3 py-2 text-sm text-[#f2ebdc] outline-none focus:border-[#e8bd63]"
              />
            </div>
            <div>
              <label htmlFor="mp-name" className="mb-1 block text-xs text-[#b7c2be]">
                侠客尊号
              </label>
              <input
                id="mp-name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="输入名号"
                className="w-full border border-[#cfa041]/35 bg-[#121918] px-3 py-2 text-sm text-[#f2ebdc] outline-none focus:border-[#e8bd63]"
              />
            </div>
            <div className="flex items-end gap-2">
              {hud.multiplayerConnected ? (
                <button
                  type="button"
                  onClick={onDisconnect}
                  className="w-full cursor-pointer border border-[#df4d3f]/65 bg-[#381d1d] px-4 py-2 text-sm font-medium text-[#ffb4ab] hover:bg-[#4c2424]"
                >
                  退出房间
                </button>
              ) : (
                <button
                  type="submit"
                  className="w-full cursor-pointer border border-[#8e281f] bg-[#b9382c] px-4 py-2 text-sm font-bold text-[#f2ebdc] hover:bg-[#9f2e24]"
                >
                  加入房间
                </button>
              )}
            </div>
          </form>

          {/* Active players list & AI Sparring Master summon */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-y border-[#cfa041]/20 py-3">
            <div className="text-xs text-[#c2ccc8]">
              同台侠客：
              {hud.multiplayerPlayers.length > 0
                ? hud.multiplayerPlayers.map((p) => `${p.name}(${SECTS[p.sectId]?.name ?? '江湖'})`).join(' · ')
                : '暂未有其他侠客同台'}
            </div>
            <button
              type="button"
              onClick={() => {
                onSummonSparBot();
                onClose();
              }}
              className="cursor-pointer border border-[#53b597]/60 bg-[#1a332b] px-3 py-1.5 text-xs font-medium text-[#a8f0dc] hover:bg-[#23453a]"
            >
              召唤宗师陪练
            </button>
          </div>

          {/* Live Room Chat / Emotes */}
          <div className="space-y-2">
            <div className="wuxia-scroll h-36 overflow-y-auto border border-[#cfa041]/20 bg-[#121918] p-3 text-xs">
              {hud.chatMessages.length === 0 ? (
                <div className="text-[#7e918b]">尚无传书。可发送抱拳切磋语。</div>
              ) : (
                hud.chatMessages.map((m) => (
                  <div key={m.id} className="mb-1.5">
                    <span className={m.isSystem ? 'text-[#e8bd63]' : 'text-[#53b597]'}>
                      {m.sender}：
                    </span>
                    <span className="text-[#e6ecea]">{m.text}</span>
                  </div>
                ))
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {PRESET_TAUNTS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => onSendChat(t)}
                  className="cursor-pointer border border-[#cfa041]/30 bg-[#1f2b28] px-2.5 py-1 text-[11px] text-[#f2ebdc] hover:border-[#e8bd63]"
                >
                  {t}
                </button>
              ))}
            </div>

            <form onSubmit={handleChat} className="flex gap-2">
              <input
                type="text"
                aria-label="发送江湖传书"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="发送一句江湖切磋语…"
                className="flex-1 border border-[#cfa041]/35 bg-[#121918] px-3 py-1.5 text-sm text-[#f2ebdc] outline-none focus:border-[#e8bd63]"
              />
              <button
                type="submit"
                className="cursor-pointer border border-[#cfa041]/55 bg-[#253431] px-4 py-1.5 text-xs font-medium text-[#f2ebdc] hover:bg-[#314541]"
              >
                发送
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
