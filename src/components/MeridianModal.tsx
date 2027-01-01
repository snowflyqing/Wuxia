import { useState } from 'react';
import { Lock, X } from 'lucide-react';
import {
  MERIDIAN_NODES,
  MERIDIAN_UNLOCK_LEVEL,
  canUnlockMeridian,
  getEffectiveMeridianCost,
} from '../game/data/meridians';
import { getRealmLabel } from '../game/data/sects';
import { getPlayerLevel } from '../game/engine/levelSystem';
import { HudSnapshot } from '../game/types';

interface MeridianModalProps {
  hud: HudSnapshot;
  onUnlock: (nodeId: string) => { ok: boolean; reason?: string };
  onClose: () => void;
}

const MERIDIAN_LINES: [string, string][] = [
  ['ren_huiyin', 'ren_dantian'],
  ['ren_dantian', 'ren_shanzhong'],
  ['ren_shanzhong', 'ren_baihui'],
  ['du_mingmen', 'du_dazhui'],
  ['du_dazhui', 'du_fengfu'],
  ['du_mingmen', 'chong_laogong'],
  ['chong_quchi', 'chong_hegu'],
  ['dai_zusanli', 'dai_yongquan'],
];

export function MeridianModal({ hud, onUnlock, onClose }: MeridianModalProps) {
  const [selectedId, setSelectedId] = useState<string>(MERIDIAN_NODES[0].id);
  const [feedback, setFeedback] = useState<string>('');
  const unlocked = hud.saveProgress.unlockedMeridians;
  const playerLvl = getPlayerLevel(hud.totalXp);
  const unlockedByLevel = playerLvl >= MERIDIAN_UNLOCK_LEVEL;
  const selectedNode = MERIDIAN_NODES.find((n) => n.id === selectedId) ?? MERIDIAN_NODES[0];
  const currentCost = getEffectiveMeridianCost(selectedNode, unlocked.length);
  const costMultiplier = Math.pow(2, unlocked.length);
  const check = canUnlockMeridian(selectedNode.id, unlocked, hud.xp, playerLvl);

  const handleBreakthrough = () => {
    const res = onUnlock(selectedNode.id);
    if (res.ok) {
      setFeedback(`已贯通「${selectedNode.name}」穴！`);
    } else {
      setFeedback(res.reason ?? '暂无法冲穴');
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 landscape-phone:p-2"
      style={{ backgroundColor: 'rgba(10, 21, 36, 0.82)' }}
      role="dialog"
      aria-modal="true"
      aria-label="经脉修炼"
    >
      <div className="wuxia-scroll max-h-[90dvh] w-full max-w-3xl overflow-y-auto border-2 border-[#c9a227]/65 bg-[#102238] text-[#f2e8d5] shadow-2xl landscape-phone:max-h-[95dvh]">
        <div className="flex items-center justify-between border-b border-[#c9a227]/30 px-5 py-3.5 landscape-phone:px-4 landscape-phone:py-2">
          <div>
            <h2 className="font-serif-wuxia text-lg font-bold tracking-wider text-[#e2be4c] landscape-phone:text-base">
              奇经八脉 · 经脉修炼
            </h2>
            <p className="tabular-nums text-xs text-[#b8c7d9] landscape-phone:text-[11px]">
              当前等级 Lv.{playerLvl} · 境界：{getRealmLabel(hud.totalXp, unlocked.length)} · 可用修为 {hud.xp} · 已通 {unlocked.length}/{MERIDIAN_NODES.length} 穴
            </p>
          </div>
          <button
            type="button"
            aria-label="关闭经脉修炼"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#c9a227]/45 text-[#f2e8d5] hover:bg-[#1b3a5c]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!unlockedByLevel && (
          <div
            data-testid="meridian-level-lock-banner"
            className="mx-5 mt-4 flex items-center gap-2 border border-[#cfa041]/45 bg-[#242016] px-3.5 py-2.5 text-xs text-[#f2d892] landscape-phone:mx-4 landscape-phone:mt-2.5 landscape-phone:py-1.5 landscape-phone:text-[11px]"
          >
            <Lock className="h-4 w-4 shrink-0 text-[#e8bd63]" aria-hidden="true" />
            <span>
              经脉系统将在 <strong className="text-[#e8bd63]">Lv.{MERIDIAN_UNLOCK_LEVEL}</strong> 开启（当前 Lv.{playerLvl}，还差 {MERIDIAN_UNLOCK_LEVEL - playerLvl} 级）；开启后冲穴仅消耗「可用修为」，不会降低角色等级。
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 landscape-phone:grid-cols-2 landscape-phone:gap-3 landscape-phone:p-3">
          {/* Interactive SVG Human Meridian Chart */}
          <div className="flex items-center justify-center border border-[#cfa041]/20 bg-[#121918] p-3 landscape-phone:p-2">
            <svg viewBox="0 0 300 390" className="h-80 w-auto landscape-phone:h-52" aria-label="人体经脉穴位图">
              {/* Stylized silhouette outline */}
              <g fill="none" stroke="rgba(242, 235, 220, 0.16)" strokeWidth="2">
                <circle cx="150" cy="70" r="28" />
                <path d="M112 122 C125 112, 175 112, 188 122 L242 208 L224 220 L185 162 L182 260 L202 355 L176 355 L156 268 L144 268 L124 355 L98 355 L118 260 L115 162 L76 220 L58 208 Z" />
              </g>

              {/* Meridian connecting channels */}
              {MERIDIAN_LINES.map(([fromId, toId]) => {
                const a = MERIDIAN_NODES.find((n) => n.id === fromId);
                const b = MERIDIAN_NODES.find((n) => n.id === toId);
                if (!a || !b) return null;
                const lit = unlocked.includes(fromId) && unlocked.includes(toId);
                return (
                  <line
                    key={`${fromId}_${toId}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={lit ? '#e8bd63' : 'rgba(83, 181, 151, 0.35)'}
                    strokeWidth={lit ? 3 : 1.5}
                    strokeDasharray={lit ? undefined : '4 3'}
                  />
                );
              })}

              {/* Clickable acupoint nodes */}
              {MERIDIAN_NODES.map((node) => {
                const isUnlocked = unlocked.includes(node.id);
                const isSelected = node.id === selectedId;
                const ready = canUnlockMeridian(node.id, unlocked, hud.xp, playerLvl).ok;
                return (
                  <g
                    key={node.id}
                    className="cursor-pointer"
                    onClick={() => {
                      setSelectedId(node.id);
                      setFeedback('');
                    }}
                  >
                    {isSelected && (
                      <circle cx={node.x} cy={node.y} r="14" fill="none" stroke="#f2ebdc" strokeWidth="1.5" />
                    )}
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r="9"
                      fill={isUnlocked ? '#e8bd63' : ready ? '#53b597' : '#2a3835'}
                      stroke="#121817"
                      strokeWidth="2"
                    />
                    <text
                      x={node.x + 13}
                      y={node.y + 4}
                      fontSize="11"
                      fill={isUnlocked ? '#f2d892' : '#d2dbd8'}
                    >
                      {node.name}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Right detail panel */}
          <div className="flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="text-xs text-[#53b597]">
                {selectedNode.meridianLabel} · {unlocked.includes(selectedNode.id) ? '已贯通' : '待贯通'}
              </div>
              <h3 className="font-serif-wuxia text-2xl font-bold text-[#f2ebdc]">
                {selectedNode.name}穴
              </h3>
              <p className="border border-[#cfa041]/25 bg-[#121918] px-3 py-2.5 text-sm text-[#e8bd63]">
                {selectedNode.effectLabel}
              </p>

              <div className="tabular-nums space-y-1 text-xs text-[#c2ccc8]">
                <div>
                  冲穴消耗：修为 <span className="font-bold text-[#e8bd63]">{currentCost}</span>
                  {!unlocked.includes(selectedNode.id) && (
                    <span className="ml-1.5 text-[11px] text-[#9eb0aa]">
                      （基础 {selectedNode.cost} ×{costMultiplier} · 第 {unlocked.length + 1} 穴）
                    </span>
                  )}
                </div>
                {selectedNode.requires && (
                  <div>
                    前置穴位：{MERIDIAN_NODES.find((n) => n.id === selectedNode.requires)?.name}
                  </div>
                )}
              </div>

              {feedback && (
                <div className="border border-[#53b597]/40 bg-[#1a2e29] px-3 py-2 text-xs text-[#a8f0dc]">
                  {feedback}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={!check.ok}
                onClick={handleBreakthrough}
                className={`font-serif-wuxia w-full border py-2.5 text-base font-bold tracking-widest transition-colors ${
                  check.ok
                    ? 'cursor-pointer border-[#8e281f] bg-[#b9382c] text-[#f2ebdc] hover:bg-[#9f2e24]'
                    : 'cursor-not-allowed border-[#3e4e4a] bg-[#202c2a] text-[#83918d]'
                }`}
              >
                {unlocked.includes(selectedNode.id)
                  ? '此穴已通'
                  : check.ok
                    ? '运功冲穴'
                    : check.reason}
              </button>
              <p className="text-[11px] text-[#9aa8a3]">
                提示：角色达到 Lv.{MERIDIAN_UNLOCK_LEVEL} 开启经脉；冲穴仅消耗可用修为，不会降低角色等级。每贯通一穴，后续穴位所需修为翻倍。
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
