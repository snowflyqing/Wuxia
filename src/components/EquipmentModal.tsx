import { useState } from 'react';
import { ArrowLeft, BookOpen, Hammer, Lock, ShieldAlert, Sparkles, Trash2, Unlock, X } from 'lucide-react';
import { ARENAS } from '../game/data/arenas';
import {
  FORGE_COST_SILVER,
  RARITY_META,
  SLOT_META,
  aggregateEquipmentBonuses,
  computeEquipmentDiff,
  formatBonusesList,
} from '../game/data/equipment';
import {
  MANUAL_FRAGMENT_INDICES,
  ULTIMATE_MANUALS,
  UltimateManualDef,
  canSynthesizeManual,
  getManualById,
  getManualFragmentCounts,
} from '../game/data/manuals';
import { ARENA_LEVEL_RANGES, getPlayerLevel } from '../game/engine/levelSystem';
import { EquipSlot, EquipmentItem, HudSnapshot } from '../game/types';

interface EquipmentModalProps {
  hud: HudSnapshot;
  onEquip: (itemId: string) => void;
  onUnequip: (slot: EquipSlot) => void;
  onToggleLock: (itemId: string) => void;
  onSalvage: (itemId: string) => void;
  onSalvageCommon: () => number;
  onSalvageRareAndBelow: () => number;
  onForge: () => { ok: boolean; item?: EquipmentItem; reason?: string };
  onSynthesizeManual: (manualId: string) => { ok: boolean; manual?: UltimateManualDef; reason?: string };
  onEquipManual: (manualId: string | null) => void;
  onClose: () => void;
}

const SLOTS: EquipSlot[] = ['weapon', 'armor', 'jade'];

export function EquipmentModal({
  hud,
  onEquip,
  onUnequip,
  onToggleLock,
  onSalvage,
  onSalvageCommon,
  onSalvageRareAndBelow,
  onForge,
  onSynthesizeManual,
  onEquipManual,
  onClose,
}: EquipmentModalProps) {
  const [modalTab, setModalTab] = useState<'gear' | 'manuals'>('gear');
  const [filter, setFilter] = useState<'all' | EquipSlot>('all');
  const [feedback, setFeedback] = useState('');

  const equipped = hud.saveProgress.equipped;
  const inventory = hud.saveProgress.inventory;
  const manualFragments = hud.saveProgress.manualFragments ?? {};
  const ownedManualIds = hud.saveProgress.ownedManualIds ?? [];
  const equippedManualId = hud.saveProgress.equippedManualId ?? null;
  const equippedManual = getManualById(equippedManualId);
  const readyToSynthCount = ULTIMATE_MANUALS.filter(
    (m) => canSynthesizeManual(manualFragments, ownedManualIds, m.id).ok
  ).length;
  const playerLvl = getPlayerLevel(hud.xp);
  const arenaRange = ARENA_LEVEL_RANGES[hud.arenaId];
  const filtered = filter === 'all' ? inventory : inventory.filter((i) => i.slot === filter);
  const totalBonuses = formatBonusesList(aggregateEquipmentBonuses(equipped));
  const commonCount = inventory.filter((i) => i.rarity === 'common' && !i.locked).length;
  const rareBelowCount = inventory.filter(
    (i) => (i.rarity === 'common' || i.rarity === 'rare') && !i.locked
  ).length;

  const handleForge = () => {
    const res = onForge();
    if (res.ok && res.item) {
      setFeedback(`锻成${RARITY_META[res.item.rarity].label}「${res.item.name}」！`);
    } else {
      setFeedback(res.reason ?? '碎银不足');
    }
  };

  const handleSalvageCommon = () => {
    const n = onSalvageCommon();
    setFeedback(n > 0 ? `已分解 ${n} 件未锁定凡品装备` : '行囊中暂无可分解凡品');
  };

  const handleSalvageRareBelow = () => {
    const n = onSalvageRareAndBelow();
    setFeedback(n > 0 ? `已分解 ${n} 件未锁定良品及以下装备` : '暂无可分解的良品及以下装备');
  };

  const handleSynthesize = (manualId: string) => {
    const res = onSynthesizeManual(manualId);
    if (res.ok && res.manual) {
      setFeedback(`合成绝学秘笈「${res.manual.name}」！`);
    } else {
      setFeedback(res.reason ?? '残卷不足');
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-4"
      style={{ backgroundColor: 'rgba(12, 18, 17, 0.80)' }}
      role="dialog"
      aria-modal="true"
      aria-label="神兵与行囊"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden border border-[#cfa041]/55 bg-[#17201e] text-[#f2ebdc] shadow-2xl">
        {/* Sticky Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[#cfa041]/25 bg-[#17201e] px-3.5 py-3 sm:px-5 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex shrink-0 cursor-pointer items-center gap-1 border border-[#cfa041]/55 bg-[#22302d] px-2.5 py-1.5 text-xs font-bold text-[#f2ebdc] transition-colors hover:border-[#e8bd63] hover:bg-[#2d3f3b] active:scale-95"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#e8bd63]" />
              <span>返回</span>
            </button>
            <div className="min-w-0">
              <h2 className="font-serif-wuxia truncate text-base font-bold tracking-wider text-[#e8bd63] sm:text-lg">
                神兵宝甲 · 武林秘笈
              </h2>
              <p className="tabular-nums truncate text-[11px] text-[#b7c2be] sm:text-xs">
                等级 Lv.{playerLvl} · 碎银 {hud.silver} · 当前掉落 Lv.{arenaRange.minLevel}-{arenaRange.maxLevel} · 已习秘笈 {ownedManualIds.length}/{ULTIMATE_MANUALS.length}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {modalTab === 'gear' && (
              <button
                type="button"
                onClick={handleForge}
                disabled={hud.silver < FORGE_COST_SILVER}
                className={`flex cursor-pointer items-center gap-1.5 border px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition-colors sm:px-3 ${
                  hud.silver >= FORGE_COST_SILVER
                    ? 'border-[#cfa041] bg-[#2f2514] text-[#f2d892] hover:bg-[#3f321b]'
                    : 'cursor-not-allowed border-[#3e4e4a] bg-[#1b2523] text-[#7e8d89]'
                }`}
              >
                <Hammer className="h-3.5 w-3.5" />
                锻造 Lv.{arenaRange.minLevel}-{arenaRange.maxLevel} ({FORGE_COST_SILVER}银)
              </button>
            )}
            <button
              type="button"
              aria-label="关闭行囊装备"
              onClick={onClose}
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border border-[#cfa041]/35 text-[#f2ebdc] hover:bg-[#243330]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mode Tabs: 神兵装备 / 武林秘笈 */}
        <div className="flex shrink-0 items-center gap-1 border-b border-[#cfa041]/25 bg-[#121918] px-3.5 py-2 sm:px-5">
          <button
            type="button"
            onClick={() => setModalTab('gear')}
            className={`cursor-pointer border px-3 py-1.5 text-xs font-bold transition-colors ${
              modalTab === 'gear'
                ? 'border-[#e8bd63] bg-[#2a3b37] text-[#f2d892]'
                : 'border-transparent text-[#9eb0aa] hover:text-[#f2ebdc]'
            }`}
          >
            神兵装备（{inventory.length}）
          </button>
          <button
            type="button"
            onClick={() => setModalTab('manuals')}
            className={`flex cursor-pointer items-center gap-1.5 border px-3 py-1.5 text-xs font-bold transition-colors ${
              modalTab === 'manuals'
                ? 'border-[#e8bd63] bg-[#2a3b37] text-[#f2d892]'
                : 'border-transparent text-[#9eb0aa] hover:text-[#f2ebdc]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>武林秘笈 · 绝学</span>
            {readyToSynthCount > 0 && (
              <span className="border border-[#e8bd63] bg-[#8e281f] px-1.5 text-[10px] font-bold text-[#fff0c2]">
                可合{readyToSynthCount}
              </span>
            )}
          </button>
        </div>

        {/* Endless Mode Equipment Isolation Notice */}
        {modalTab === 'gear' && hud.gameMode === 'endless' && hud.gameState !== 'title' ? (
          <div
            data-testid="endless-bag-banner"
            className="flex shrink-0 items-center gap-2 border-b border-[#79b8e6]/40 bg-[#162734] px-4 py-2 text-xs text-[#b8e1ff]"
          >
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#79b8e6]" />
            <span>【无尽试炼·本局专属装备】试炼中获取的装备仅限本局使用，离场后不带出；主线装备亦不可带入，全凭本局摸索破阵！</span>
          </div>
        ) : modalTab === 'gear' && hud.gameState === 'title' && hud.gameMode === 'endless' ? (
          <div
            data-testid="title-endless-bag-banner"
            className="flex shrink-0 items-center gap-2 border-b border-[#e8bd63]/40 bg-[#292215] px-4 py-2 text-xs text-[#f4dfab]"
          >
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#e8bd63]" />
            <span>【主线永久行囊】当前选定为「无限模式」：进入无尽试炼时将无法带入此处的装备（开局自零起步），局内所获装备亦不会带出。</span>
          </div>
        ) : null}

        {/* Manuals & Fragments Synthesis Tab */}
        {modalTab === 'manuals' ? (
          <div className="wuxia-scroll flex-1 space-y-4 overflow-y-auto p-3.5 sm:p-5">
            {/* Active Equipped Ultimate Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 border border-[#e8bd63]/55 bg-[#241f14] p-3.5">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#d6be86]">
                  <Sparkles className="h-3.5 w-3.5 text-[#f5d061]" />
                  <span>当前装备绝学（按 I 键施展）</span>
                </div>
                {equippedManual ? (
                  <>
                    <div
                      className="font-serif-wuxia mt-1 text-base font-bold"
                      style={{ color: equippedManual.accentColor }}
                    >
                      绝学 · {equippedManual.name}
                    </div>
                    <p className="mt-0.5 text-xs text-[#e0dacb]">
                      {equippedManual.desc}（耗内力 {equippedManual.neiliCost} · 冷却 {equippedManual.cooldown}s）
                    </p>
                  </>
                ) : (
                  <p className="mt-1 text-xs text-[#b5ae9d]">
                    暂未装备秘笈。未装备秘笈时不会出现「绝学」技能；集齐某本秘笈的残卷 1–5 即可合成并装备。
                  </p>
                )}
              </div>
              {equippedManual && (
                <button
                  type="button"
                  onClick={() => onEquipManual(null)}
                  className="cursor-pointer border border-[#cfa041]/55 bg-[#1a1813] px-3 py-1.5 text-xs font-bold text-[#f2d892] hover:bg-[#2c261b]"
                >
                  卸下绝学
                </button>
              )}
            </div>

            {feedback && (
              <div className="border border-[#53b597]/45 bg-[#193029] px-3 py-2 text-xs text-[#a8f0dc]">
                {feedback}
              </div>
            )}

            <p className="text-[11px] text-[#9eb0aa]">
              提示：每张地图仅由<strong>第 10 阵最终首领</strong>掉落该地图两本秘笈的残卷 1–5（普通小怪及第 4、7 阵首领不掉落残卷）。
            </p>

            {/* Manuals grouped by Arena */}
            <div className="space-y-4">
              {ARENAS.map((arena) => {
                const arenaManuals = ULTIMATE_MANUALS.filter((m) => m.arenaId === arena.id);
                const isCurrentArena = arena.id === hud.arenaId;
                return (
                  <div
                    key={arena.id}
                    className={`border p-3 ${
                      isCurrentArena
                        ? 'border-[#e8bd63]/60 bg-[#1a2522]'
                        : 'border-[#cfa041]/20 bg-[#121918]'
                    }`}
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2 text-xs">
                      <span className="font-serif-wuxia font-bold text-[#e8bd63]">
                        第{arena.chapter}图 · {arena.name}
                        {isCurrentArena && (
                          <span className="ml-2 border border-[#e8bd63]/60 bg-[#2e2412] px-1.5 py-0.5 text-[10px] text-[#f5d061]">
                            当前关卡
                          </span>
                        )}
                      </span>
                      <span className="text-[10px] text-[#9eb0aa]">
                        最终首领：{arena.bossProfile.name}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {arenaManuals.map((m) => {
                        const counts = getManualFragmentCounts(manualFragments, m.id);
                        const owned = ownedManualIds.includes(m.id);
                        const isEquipped = equippedManualId === m.id;
                        const synthCheck = canSynthesizeManual(manualFragments, ownedManualIds, m.id);
                        return (
                          <div
                            key={m.id}
                            className="flex flex-col justify-between gap-2 border p-2.5"
                            style={{
                              borderColor: isEquipped
                                ? '#f5d061'
                                : owned
                                  ? `${m.color}99`
                                  : 'rgba(207, 160, 65, 0.22)',
                              backgroundColor: isEquipped ? '#2a2213' : '#141d1b',
                            }}
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className="font-serif-wuxia text-sm font-bold"
                                  style={{ color: owned ? m.accentColor : '#d6dfd9' }}
                                >
                                  {m.name}
                                </span>
                                <span className="text-[10px] tabular-nums text-[#a8b8b3]">
                                  {m.neiliCost}内力 · {m.cooldown}s
                                </span>
                              </div>
                              <p className="mt-0.5 text-[11px] leading-snug text-[#b4c2bd]">
                                {m.desc}
                              </p>

                              {/* 5 Fragments */}
                              {!owned && (
                                <div className="mt-2 grid grid-cols-5 gap-1">
                                  {MANUAL_FRAGMENT_INDICES.map((idx, i) => {
                                    const cnt = counts[i];
                                    const has = cnt > 0;
                                    return (
                                      <div
                                        key={idx}
                                        className={`border py-1 text-center text-[10px] tabular-nums ${
                                          has
                                            ? 'border-[#e8bd63]/75 bg-[#2e2413] font-bold text-[#ffe599]'
                                            : 'border-[#33423e] bg-[#101715] text-[#6d7c78]'
                                        }`}
                                      >
                                        卷{idx}
                                        <div>×{cnt}</div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>

                            <div className="flex justify-end pt-1">
                              {owned ? (
                                isEquipped ? (
                                  <button
                                    type="button"
                                    onClick={() => onEquipManual(null)}
                                    className="cursor-pointer border border-[#cfa041] bg-[#362912] px-3 py-1 text-xs font-bold text-[#ffe599] hover:bg-[#47371a]"
                                  >
                                    已装备 · 卸下
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => onEquipManual(m.id)}
                                    className="cursor-pointer border border-[#53b597] bg-[#1b3a30] px-3 py-1 text-xs font-bold text-[#a8f0dc] hover:bg-[#244d40]"
                                  >
                                    装备绝学
                                  </button>
                                )
                              ) : (
                                <button
                                  type="button"
                                  disabled={!synthCheck.ok}
                                  onClick={() => handleSynthesize(m.id)}
                                  className={`border px-3 py-1 text-xs font-bold ${
                                    synthCheck.ok
                                      ? 'cursor-pointer border-[#e8bd63] bg-[#b9382c] text-[#fff4d4] hover:bg-[#9c2e24]'
                                      : 'cursor-not-allowed border-[#3a4a46] bg-[#1b2422] text-[#758580]'
                                  }`}
                                >
                                  {synthCheck.ok ? '合成秘笈' : '集齐残卷1-5合成'}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
        /* Scrollable Body — Gear View */
        <div className="wuxia-scroll grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-3.5 sm:p-5 md:grid-cols-5">
          {/* Left: 3 Active Equipped Slots + Total Bonuses */}
          <div className="space-y-3 md:col-span-2">
            <h3 className="font-serif-wuxia text-sm font-bold text-[#e8bd63]">
              已佩装备
            </h3>
            <div className="space-y-2">
              {SLOTS.map((slot) => {
                const item = equipped[slot];
                const meta = item ? RARITY_META[item.rarity] : null;
                return (
                  <div
                    key={slot}
                    className="border p-2.5"
                    style={{
                      backgroundColor: meta ? meta.bg : '#121918',
                      borderColor: meta ? meta.border : 'rgba(207, 160, 65, 0.22)',
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 text-[11px] text-[#9eb0aa]">
                          <span>{SLOT_META[slot].label}</span>
                          {item && (
                            <span className="border border-[#cfa041]/40 bg-[#121918] px-1 text-[10px] font-bold text-[#e8bd63]">
                              Lv.{item.level ?? 1}
                            </span>
                          )}
                          {meta && (
                            <span style={{ color: meta.color }}>
                              · {meta.label}
                            </span>
                          )}
                        </div>
                        <div
                          className="font-serif-wuxia text-sm font-bold"
                          style={{ color: meta ? meta.color : '#6e7e7a' }}
                        >
                          {item ? item.name : '未穿戴'}
                        </div>
                        {item && (
                          <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-[#dce4e1]">
                            {formatBonusesList(item.bonuses).map((b) => (
                              <span key={b}>{b}</span>
                            ))}
                          </div>
                        )}
                      </div>
                      {item && (
                        <button
                          type="button"
                          onClick={() => onUnequip(slot)}
                          className="shrink-0 cursor-pointer border border-[#f2ebdc]/25 px-2 py-1 text-[11px] text-[#d6dfdc] hover:border-[#e8bd63] hover:text-[#f2ebdc]"
                        >
                          卸下
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border border-[#cfa041]/25 bg-[#121918] p-3">
              <div className="mb-1.5 text-xs font-bold text-[#e8bd63]">装备总加成</div>
              {totalBonuses.length === 0 ? (
                <div className="text-xs text-[#7e918b]">暂未穿戴装备。点击右侧行囊穿戴即可生效。</div>
              ) : (
                <div className="tabular-nums grid grid-cols-2 gap-1 text-xs text-[#a8f0dc]">
                  {totalBonuses.map((b) => (
                    <span key={b}>{b}</span>
                  ))}
                </div>
              )}
            </div>

            {feedback && (
              <div className="border border-[#53b597]/45 bg-[#193029] px-3 py-2 text-xs text-[#a8f0dc]">
                {feedback}
              </div>
            )}
          </div>

          {/* Right: Inventory Bag with Filter Tabs & Salvage */}
          <div className="flex flex-col space-y-3 md:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-[#121918] p-1">
                {(['all', ...SLOTS] as const).map((tab) => {
                  const active = filter === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setFilter(tab)}
                      className={`cursor-pointer px-2.5 py-1 text-xs transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#2a3b37] font-bold text-[#e8bd63]'
                          : 'text-[#a8b8b3] hover:text-[#f2ebdc]'
                      }`}
                    >
                      {tab === 'all' ? '全部' : SLOT_META[tab].label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {commonCount > 0 && (
                  <button
                    type="button"
                    onClick={handleSalvageCommon}
                    className="cursor-pointer border border-[#cfa041]/30 bg-[#1e2725] px-2.5 py-1 text-[11px] text-[#d8cfc0] hover:border-[#df4d3f] hover:text-[#ffb4ab] whitespace-nowrap"
                  >
                    分解凡品 ({commonCount})
                  </button>
                )}
                {rareBelowCount > commonCount && (
                  <button
                    type="button"
                    onClick={handleSalvageRareBelow}
                    className="cursor-pointer border border-[#53b597]/35 bg-[#182924] px-2.5 py-1 text-[11px] text-[#c2e8dc] hover:border-[#df4d3f] hover:text-[#ffb4ab] whitespace-nowrap"
                  >
                    分解良品以下 ({rareBelowCount})
                  </button>
                )}
              </div>
            </div>

            <div className="wuxia-scroll max-h-[54vh] space-y-2 overflow-y-auto pr-1">
              {filtered.length === 0 ? (
                <div className="border border-[#cfa041]/15 bg-[#121918] py-12 text-center text-xs text-[#889893]">
                  行囊空空，击敌掉落或使用碎银锻造即可获得神兵宝甲。
                </div>
              ) : (
                filtered.map((item) => {
                  const meta = RARITY_META[item.rarity];
                  const itemLevel = item.level ?? 1;
                  const levelTooHigh = playerLvl < itemLevel;
                  const worn = equipped[item.slot];
                  const diffs = worn ? computeEquipmentDiff(item, worn) : [];
                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 border p-3"
                      style={{
                        backgroundColor: meta.bg,
                        borderColor: item.locked ? '#e8bd63' : meta.border,
                      }}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className="font-serif-wuxia text-sm font-bold"
                            style={{ color: meta.color }}
                          >
                            {item.name}
                          </span>
                          <span
                            className={`border px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                              levelTooHigh
                                ? 'border-[#df4d3f]/60 bg-[#2d1817] text-[#ff968a]'
                                : 'border-[#cfa041]/45 bg-[#121918] text-[#e8bd63]'
                            }`}
                          >
                            Lv.{itemLevel}
                          </span>
                          <span className="text-[11px] text-[#a7b7b2]">
                            {SLOT_META[item.slot].label} · {meta.label}
                          </span>
                          {item.locked && (
                            <span className="inline-flex items-center gap-0.5 border border-[#e8bd63]/45 bg-[#2d2312] px-1.5 py-0.5 text-[10px] text-[#f2d892]">
                              <Lock className="h-2.5 w-2.5" />
                              已锁
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#b8c4c0]">{item.desc}</p>
                        <div className="tabular-nums mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] text-[#e8f0ed]">
                          {formatBonusesList(item.bonuses).map((b) => (
                            <span key={b}>{b}</span>
                          ))}
                        </div>
                        {worn && diffs.length > 0 && (
                          <div className="tabular-nums mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 border-t border-white/10 pt-1 text-[10px]">
                            <span className="text-[#8e9e99]">较已佩:</span>
                            {diffs.map((d) => (
                              <span
                                key={d.key}
                                className={
                                  d.direction === 'up' ? 'text-[#78e2b9]' : 'text-[#ff968a]'
                                }
                              >
                                {d.label} {d.deltaText} {d.direction === 'up' ? '↑' : '↓'}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          disabled={levelTooHigh}
                          title={levelTooHigh ? `需要角色达到 Lv.${itemLevel}` : '穿戴此装备'}
                          onClick={() => onEquip(item.id)}
                          className={`border px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                            levelTooHigh
                              ? 'cursor-not-allowed border-[#4a5552] bg-[#1e2624] text-[#85918e]'
                              : 'cursor-pointer border-[#8e281f] bg-[#b9382c] text-[#f2ebdc] hover:bg-[#9f2e24]'
                          }`}
                        >
                          {levelTooHigh ? `需Lv.${itemLevel}` : '穿戴'}
                        </button>
                        <button
                          type="button"
                          aria-label={item.locked ? `解锁 ${item.name}` : `锁定 ${item.name}`}
                          title={item.locked ? '点击解锁（当前不可分解）' : '锁定防止误分解'}
                          onClick={() => onToggleLock(item.id)}
                          className={`cursor-pointer border p-1.5 transition-colors ${
                            item.locked
                              ? 'border-[#e8bd63]/70 bg-[#2d2312] text-[#e8bd63]'
                              : 'border-[#f2ebdc]/20 text-[#b4c0bc] hover:border-[#e8bd63] hover:text-[#e8bd63]'
                          }`}
                        >
                          {item.locked ? (
                            <Lock className="h-3.5 w-3.5" />
                          ) : (
                            <Unlock className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(item.locked)}
                          aria-label={`分解 ${item.name}`}
                          title={
                            item.locked
                              ? '已锁定，无法分解'
                              : `分解：+${item.sellSilver}碎银 +${item.sellXp}修为`
                          }
                          onClick={() => onSalvage(item.id)}
                          className={`border p-1.5 ${
                            item.locked
                              ? 'cursor-not-allowed border-[#f2ebdc]/10 text-[#5d6c68]'
                              : 'cursor-pointer border-[#f2ebdc]/20 text-[#c8cfc9] hover:border-[#df4d3f] hover:text-[#ff968a]'
                          }`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
        )}

        {/* Sticky Mobile Footer Return Button */}
        <div className="shrink-0 border-t border-[#cfa041]/25 bg-[#141c1a] px-3.5 py-2.5 sm:hidden">
          <button
            type="button"
            onClick={onClose}
            className="font-serif-wuxia flex w-full cursor-pointer items-center justify-center gap-2 border border-[#cfa041]/60 bg-[#22302d] py-2.5 text-sm font-bold tracking-widest text-[#f2ebdc] active:bg-[#2e403c]"
          >
            <ArrowLeft className="h-4 w-4 text-[#e8bd63]" />
            <span>返回游戏</span>
          </button>
        </div>
      </div>
    </div>
  );
}
