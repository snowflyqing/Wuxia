import { useState } from 'react';
import { ArrowLeft, BookOpen, Hammer, Lock, ShieldAlert, Sparkles, Unlock, X } from 'lucide-react';
import { ARENAS } from '../game/data/arenas';
import {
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
import {
  CRAFT_LEVEL_TIERS,
  CRAFT_RECIPES,
  MATERIALS,
  MATERIAL_BY_ID,
  MAX_ENHANCE_LEVEL,
  canAffordMaterials,
  computeEnhancedBonuses,
  formatSlotLabel,
  getCraftRecipe,
  getEnhanceRecipe,
  getSalvageMaterialId,
} from '../game/data/materials';
import { computeEquipmentResonance } from '../game/data/gameplayContent';
import {
  computeActiveImmortalSetBonus,
  getImmortalSetByArena,
} from '../game/data/immortalSets';
import { ARENA_LEVEL_RANGES, getPlayerLevel } from '../game/engine/levelSystem';
import { computeCombatPower } from '../game/engine/combatPower';
import { EquipSlot, EquipmentItem, HudSnapshot, ItemRarity } from '../game/types';

interface EquipmentModalProps {
  hud: HudSnapshot;
  onEquip: (itemId: string) => void;
  onUnequip: (slot: EquipSlot) => void;
  onToggleLock: (itemId: string) => void;
  onSalvage: (itemId: string) => void;
  onSalvageCommon: () => number;
  onSalvageRareAndBelow: () => number;
  onForge: () => { ok: boolean; item?: EquipmentItem; reason?: string };
  onCraft: (tier: ItemRarity, slot: EquipSlot | 'random', targetLevel?: number) => {
    ok: boolean;
    item?: EquipmentItem;
    reason?: string;
  };
  onEnhance: (itemId: string) => { ok: boolean; item?: EquipmentItem; reason?: string };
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
  onForge: _onForge,
  onCraft,
  onEnhance,
  onSynthesizeManual,
  onEquipManual,
  onClose,
}: EquipmentModalProps) {
  const [modalTab, setModalTab] = useState<'gear' | 'forge' | 'manuals'>('gear');
  const [forgeMode, setForgeMode] = useState<'craft' | 'enhance'>('craft');
  const [craftSlot, setCraftSlot] = useState<EquipSlot | 'random'>('random');
  const [lastCrafted, setLastCrafted] = useState<EquipmentItem | null>(null);
  const [selectedEnhanceId, setSelectedEnhanceId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | EquipSlot>('all');
  const [feedback, setFeedback] = useState('');

  const equipped = hud.saveProgress.equipped;
  const inventory = hud.saveProgress.inventory;
  const materials = hud.saveProgress.materials ?? {};
  const manualFragments = hud.saveProgress.manualFragments ?? {};
  const ownedManualIds = hud.saveProgress.ownedManualIds ?? [];
  const equippedManualId = hud.saveProgress.equippedManualId ?? null;
  const equippedManual = getManualById(equippedManualId);
  const readyToSynthCount = ULTIMATE_MANUALS.filter(
    (m) => canSynthesizeManual(manualFragments, ownedManualIds, m.id).ok
  ).length;
  const playerLvl = getPlayerLevel(hud.totalXp);
  const powerEval = computeCombatPower(hud.saveProgress);
  const arenaRange = ARENA_LEVEL_RANGES[hud.arenaId];
  const defaultCraftLevel =
    [...CRAFT_LEVEL_TIERS].reverse().find((lvl) => lvl <= arenaRange.maxLevel) ?? 5;
  const [craftLevel, setCraftLevel] = useState<number>(defaultCraftLevel);
  const filtered = filter === 'all' ? inventory : inventory.filter((i) => i.slot === filter);
  const totalBonuses = formatBonusesList(aggregateEquipmentBonuses(equipped));
  const resonance = computeEquipmentResonance(equipped);
  const activeImmortalSet = computeActiveImmortalSetBonus(equipped);
  const currentMapImmortalSet = getImmortalSetByArena(hud.arenaId);
  const commonCount = inventory.filter((i) => i.rarity === 'common' && !i.locked).length;
  const rareBelowCount = inventory.filter(
    (i) => (i.rarity === 'common' || i.rarity === 'rare') && !i.locked
  ).length;

  const enhanceableEntries: Array<{ item: EquipmentItem; isEquipped: boolean }> = [
    ...(equipped.weapon ? [{ item: equipped.weapon, isEquipped: true }] : []),
    ...(equipped.armor ? [{ item: equipped.armor, isEquipped: true }] : []),
    ...(equipped.jade ? [{ item: equipped.jade, isEquipped: true }] : []),
    ...inventory.map((item) => ({ item, isEquipped: false })),
  ];
  const activeEnhanceEntry =
    enhanceableEntries.find((e) => e.item.id === selectedEnhanceId) ?? enhanceableEntries[0] ?? null;

  const handleCraft = (tier: ItemRarity) => {
    const res = onCraft(tier, craftSlot, craftLevel);
    if (res.ok && res.item) {
      setLastCrafted(res.item);
      setFeedback(`打造成功：Lv.${res.item.level ?? 1} ${RARITY_META[res.item.rarity].label}「${res.item.name}」！`);
    } else {
      setFeedback(res.reason ?? '材料或碎银不足');
    }
  };

  const handleEnhance = (itemId: string) => {
    const res = onEnhance(itemId);
    if (res.ok && res.item) {
      setFeedback(`强化成功：「${res.item.name}」已升至 +${res.item.enhanceLevel}！`);
    } else {
      setFeedback(res.reason ?? '强化失败');
    }
  };

  const handleSalvageCommon = () => {
    const n = onSalvageCommon();
    setFeedback(n > 0 ? `已分解 ${n} 件未锁定白色凡品装备（仅获碎银）` : '行囊中暂无可分解凡品');
  };

  const handleSalvageRareBelow = () => {
    const n = onSalvageRareAndBelow();
    setFeedback(n > 0 ? `已分解 ${n} 件未锁定良品及以下装备（获碎银与低一阶材料）` : '暂无可分解的良品及以下装备');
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
      className="fixed inset-0 z-30 flex items-center justify-center p-2.5 sm:p-4 landscape-phone:p-1.5"
      style={{ backgroundColor: 'rgba(10, 21, 36, 0.82)' }}
      role="dialog"
      aria-modal="true"
      aria-label="神兵与行囊"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden border-2 border-[#c9a227]/65 bg-[#102238] text-[#f2e8d5] shadow-2xl landscape-phone:max-h-[96dvh]">
        {/* Sticky Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-[#c9a227]/30 bg-[#102238] px-3.5 py-3 sm:px-5 sm:py-3.5 landscape-phone:px-3 landscape-phone:py-1">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3 landscape-phone:gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex shrink-0 cursor-pointer items-center gap-1 border border-[#c9a227]/60 bg-[#1b3a5c] px-2.5 py-1.5 text-xs font-bold text-[#f2e8d5] transition-colors hover:border-[#e2be4c] hover:bg-[#234a73] active:scale-95 landscape-phone:px-2 landscape-phone:py-1"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#e2be4c]" />
              <span>返回</span>
            </button>
            <div className="min-w-0 landscape-phone:flex landscape-phone:items-baseline landscape-phone:gap-2.5">
              <h2 className="font-serif-wuxia truncate text-base font-bold tracking-wider text-[#e2be4c] sm:text-lg landscape-phone:text-sm">
                神兵宝甲 · 武林秘笈
              </h2>
              <p className="tabular-nums truncate text-[11px] text-[#b8c7d9] sm:text-xs landscape-phone:text-[10px]">
                Lv.{playerLvl} · 战力 {powerEval.total} · 碎银 {hud.silver} · 秘笈 {ownedManualIds.length}/{ULTIMATE_MANUALS.length}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {modalTab !== 'forge' && (
              <button
                type="button"
                onClick={() => setModalTab('forge')}
                className="flex cursor-pointer items-center gap-1.5 border border-[#c9a227] bg-[#243248] px-2.5 py-1.5 text-xs font-bold whitespace-nowrap text-[#e2be4c] transition-colors hover:bg-[#2f425e] sm:px-3 landscape-phone:px-2 landscape-phone:py-1 landscape-phone:text-[11px]"
              >
                <Hammer className="h-3.5 w-3.5 landscape-phone:h-3 landscape-phone:w-3" />
                锻造/强化
              </button>
            )}
            <button
              type="button"
              aria-label="关闭行囊装备"
              onClick={onClose}
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center border border-[#c9a227]/45 text-[#f2e8d5] hover:bg-[#1b3a5c] landscape-phone:h-7 landscape-phone:w-7"
            >
              <X className="h-4 w-4 landscape-phone:h-3.5 landscape-phone:w-3.5" />
            </button>
          </div>
        </div>

        {/* Mode Tabs: 神兵装备 / 锻造工坊 / 武林秘笈 */}
        <div className="flex shrink-0 flex-wrap items-center gap-1 border-b border-[#c9a227]/30 bg-[#0b1827] px-3.5 py-2 sm:px-5 landscape-phone:px-3 landscape-phone:py-1">
          <button
            type="button"
            onClick={() => setModalTab('gear')}
            className={`cursor-pointer border px-3 py-1.5 text-xs font-bold transition-colors landscape-phone:px-2.5 landscape-phone:py-1 landscape-phone:text-[11px] ${
              modalTab === 'gear'
                ? 'border-[#e8bd63] bg-[#2a3b37] text-[#f2d892]'
                : 'border-transparent text-[#9eb0aa] hover:text-[#f2ebdc]'
            }`}
          >
            神兵装备（{inventory.length}）
          </button>
          <button
            type="button"
            onClick={() => setModalTab('forge')}
            className={`flex cursor-pointer items-center gap-1.5 border px-3 py-1.5 text-xs font-bold transition-colors landscape-phone:px-2.5 landscape-phone:py-1 landscape-phone:text-[11px] ${
              modalTab === 'forge'
                ? 'border-[#e8bd63] bg-[#2f2514] text-[#f2d892]'
                : 'border-transparent text-[#9eb0aa] hover:text-[#f2ebdc]'
            }`}
          >
            <Hammer className="h-3.5 w-3.5 landscape-phone:h-3 landscape-phone:w-3" />
            <span>锻造工坊 · 强化</span>
          </button>
          <button
            type="button"
            onClick={() => setModalTab('manuals')}
            className={`flex cursor-pointer items-center gap-1.5 border px-3 py-1.5 text-xs font-bold transition-colors landscape-phone:px-2.5 landscape-phone:py-1 landscape-phone:text-[11px] ${
              modalTab === 'manuals'
                ? 'border-[#e8bd63] bg-[#2a3b37] text-[#f2d892]'
                : 'border-transparent text-[#9eb0aa] hover:text-[#f2ebdc]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 landscape-phone:h-3 landscape-phone:w-3" />
            <span>武林秘笈 · 绝学</span>
            {readyToSynthCount > 0 && (
              <span className="border border-[#e8bd63] bg-[#8e281f] px-1.5 text-[10px] font-bold text-[#fff0c2]">
                可合{readyToSynthCount}
              </span>
            )}
          </button>
        </div>

        {/* Endless Mode Resource Isolation Notice */}
        {(modalTab === 'gear' || modalTab === 'forge') &&
        hud.gameMode === 'endless' &&
        hud.gameState !== 'title' ? (
          <div
            data-testid="endless-bag-banner"
            className="flex shrink-0 items-center gap-2 border-b border-[#79b8e6]/40 bg-[#162734] px-4 py-2 text-xs text-[#b8e1ff]"
          >
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#79b8e6]" />
            <span>
              【无尽试炼·本局独立】本局拾取或分解所得的装备、材料与碎银仅限当前无尽模式使用与合成，离场后不带出；主线资源亦不可带入！
            </span>
          </div>
        ) : (modalTab === 'gear' || modalTab === 'forge') &&
          hud.gameState === 'title' &&
          hud.gameMode === 'endless' ? (
          <div
            data-testid="title-endless-bag-banner"
            className="flex shrink-0 items-center gap-2 border-b border-[#e8bd63]/40 bg-[#292215] px-4 py-2 text-xs text-[#f4dfab]"
          >
            <ShieldAlert className="h-4 w-4 shrink-0 text-[#e8bd63]" />
            <span>
              【主线永久行囊】当前选定为「无限模式」：进入无尽试炼时主线装备、材料与碎银均不带入（自零起步），局内所获与分解所得亦不会带出。
            </span>
          </div>
        ) : null}

        {/* Forge Workshop Tab: Materials + Crafting + Enhancement (+1 to +5) */}
        {modalTab === 'forge' ? (
          <div className="wuxia-scroll flex-1 space-y-4 overflow-y-auto p-3.5 sm:p-5 landscape-phone:space-y-2 landscape-phone:p-2.5">
            {/* Material Pouch Header Bar */}
            <div className="border border-[#cfa041]/30 bg-[#121918] p-3 landscape-phone:p-1.5">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs landscape-phone:mb-1 landscape-phone:hidden">
                <span className="font-serif-wuxia font-bold text-[#e8bd63]">锻造材料库</span>
                <span className="tabular-nums text-[#b8c6c2]">
                  当前碎银 <strong className="text-[#f2d892]">{hud.silver}</strong> · 打造范围 Lv.{arenaRange.minLevel}-{arenaRange.maxLevel}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 landscape-phone:grid-cols-4 landscape-phone:gap-1.5">
                {MATERIALS.map((mat) => {
                  const count = materials[mat.id] ?? 0;
                  return (
                    <div
                      key={mat.id}
                      className="flex items-center gap-2 border px-2.5 py-2 landscape-phone:gap-1.5 landscape-phone:px-2 landscape-phone:py-1"
                      style={{
                        backgroundColor: mat.bg,
                        borderColor: count > 0 ? mat.border : 'rgba(255,255,255,0.1)',
                      }}
                    >
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center border text-xs font-bold landscape-phone:h-5 landscape-phone:w-5 landscape-phone:text-[10px]"
                        style={{ color: mat.color, borderColor: mat.border, backgroundColor: '#0f1614' }}
                      >
                        {mat.short}
                      </span>
                      <div className="min-w-0 landscape-phone:flex landscape-phone:flex-1 landscape-phone:items-baseline landscape-phone:justify-between landscape-phone:gap-1">
                        <div className="truncate text-xs font-bold landscape-phone:text-[11px]" style={{ color: mat.color }}>
                          {mat.name}
                        </div>
                        <div className="tabular-nums text-[11px] text-[#cfd9d6] landscape-phone:text-[10px]">
                          <span className="landscape-phone:hidden">{RARITY_META[mat.rarity].label} · </span>×{count}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Forge Sub-Tabs */}
            <div className="flex items-center justify-between gap-2 border-b border-[#cfa041]/20 pb-2 landscape-phone:flex-wrap landscape-phone:pb-1.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setForgeMode('craft')}
                  className={`cursor-pointer border px-3.5 py-1.5 text-xs font-bold transition-colors landscape-phone:px-2.5 landscape-phone:py-1 landscape-phone:text-[11px] ${
                    forgeMode === 'craft'
                      ? 'border-[#e8bd63] bg-[#2f2514] text-[#f2d892]'
                      : 'border-[#cfa041]/25 bg-[#121918] text-[#9eb0aa] hover:text-[#f2ebdc]'
                  }`}
                >
                  装备打造
                </button>
                <button
                  type="button"
                  onClick={() => setForgeMode('enhance')}
                  className={`cursor-pointer border px-3.5 py-1.5 text-xs font-bold transition-colors landscape-phone:px-2.5 landscape-phone:py-1 landscape-phone:text-[11px] ${
                    forgeMode === 'enhance'
                      ? 'border-[#e8bd63] bg-[#2f2514] text-[#f2d892]'
                      : 'border-[#cfa041]/25 bg-[#121918] text-[#9eb0aa] hover:text-[#f2ebdc]'
                  }`}
                >
                  装备强化（最高 +{MAX_ENHANCE_LEVEL}）
                </button>
              </div>
              {feedback && (
                <div className="truncate border border-[#53b597]/45 bg-[#193029] px-2.5 py-1 text-xs text-[#a8f0dc] landscape-phone:py-0.5 landscape-phone:text-[10px]">
                  {feedback}
                </div>
              )}
            </div>

            {forgeMode === 'craft' ? (
              <div className="space-y-4 landscape-phone:space-y-2">
                {/* Target Slot & Level Selectors (inline row on landscape phone) */}
                <div className="space-y-3 landscape-phone:flex landscape-phone:flex-wrap landscape-phone:items-center landscape-phone:gap-x-3 landscape-phone:gap-y-1.5 landscape-phone:space-y-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs landscape-phone:gap-1 landscape-phone:text-[11px]">
                    <span className="text-[#9eb0aa] landscape-phone:hidden">打造部位：</span>
                    {(['random', 'weapon', 'armor', 'jade'] as const).map((slotOpt) => (
                      <button
                        key={slotOpt}
                        type="button"
                        onClick={() => setCraftSlot(slotOpt)}
                        className={`cursor-pointer border px-3 py-1 transition-colors landscape-phone:px-2 landscape-phone:py-0.5 ${
                          craftSlot === slotOpt
                            ? 'border-[#e8bd63] bg-[#2a3b37] font-bold text-[#f2d892]'
                            : 'border-[#cfa041]/20 bg-[#121918] text-[#9eb0aa] hover:text-[#f2ebdc]'
                        }`}
                      >
                        {formatSlotLabel(slotOpt)}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs landscape-phone:gap-1 landscape-phone:text-[11px]">
                    <span className="text-[#9eb0aa] landscape-phone:hidden">打造等级：</span>
                    {CRAFT_LEVEL_TIERS.map((lvl) => {
                      const locked = lvl > arenaRange.maxLevel;
                      const active = craftLevel === lvl;
                      const matCount = getCraftRecipe('common', lvl).materials[0].count;
                      return (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setCraftLevel(lvl)}
                          className={`inline-flex cursor-pointer items-center gap-1 border px-2.5 py-1 tabular-nums transition-colors landscape-phone:px-1.5 landscape-phone:py-0.5 ${
                            active
                              ? 'border-[#e8bd63] bg-[#2f2514] font-bold text-[#f2d892]'
                              : locked
                                ? 'border-[#3a4542] bg-[#121918]/70 text-[#72827e] hover:text-[#aab7b3]'
                                : 'border-[#cfa041]/20 bg-[#121918] text-[#9eb0aa] hover:text-[#f2ebdc]'
                          }`}
                          title={
                            locked
                              ? `需进入更深章节解锁 Lv.${lvl} 打造（可先预览所需材料）`
                              : `打造 Lv.${lvl} 装备（需 ${matCount} 块材料）`
                          }
                        >
                          {locked && <Lock className="h-3 w-3 opacity-80 landscape-phone:h-2.5 landscape-phone:w-2.5" />}
                          <span>Lv.{lvl}</span>
                          <span className="text-[10px] opacity-75 landscape-phone:hidden">·{matCount}材</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4 Rarity Craft Recipes */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 landscape-phone:grid-cols-2 landscape-phone:gap-2">
                  {CRAFT_RECIPES.map((baseRecipe) => {
                    const recipe = getCraftRecipe(baseRecipe.tier, craftLevel);
                    const rMeta = RARITY_META[recipe.tier];
                    const levelLocked = craftLevel > arenaRange.maxLevel;
                    const matCheck = canAffordMaterials(materials, recipe.materials);
                    const affordable = !levelLocked && hud.silver >= recipe.silverCost && matCheck.ok;
                    return (
                      <div
                        key={recipe.tier}
                        className="flex flex-col justify-between gap-3 border p-3.5 landscape-phone:gap-2 landscape-phone:p-2.5"
                        style={{ backgroundColor: rMeta.bg, borderColor: rMeta.border }}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="font-serif-wuxia text-sm font-bold"
                              style={{ color: rMeta.color }}
                            >
                              {recipe.label}
                            </span>
                            <span className="border border-white/15 bg-black/25 px-1.5 py-0.5 text-[10px] tabular-nums text-[#d8e0dd]">
                              {formatSlotLabel(craftSlot)} · Lv.{craftLevel}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] text-[#c2ccc8]">{recipe.guaranteeDesc}</p>
                          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                            <span
                              className={`border px-2 py-0.5 tabular-nums ${
                                hud.silver >= recipe.silverCost
                                  ? 'border-[#cfa041]/40 bg-[#121918] text-[#f2d892]'
                                  : 'border-[#df4d3f]/50 bg-[#2d1817] text-[#ff968a]'
                              }`}
                            >
                              碎银 {recipe.silverCost}
                            </span>
                            {recipe.materials.map((req) => {
                              const def = MATERIAL_BY_ID[req.materialId];
                              const owned = materials[req.materialId] ?? 0;
                              const ok = owned >= req.count;
                              return (
                                <span
                                  key={req.materialId}
                                  className={`border px-2 py-0.5 tabular-nums ${
                                    ok
                                      ? 'border-[#53b597]/45 bg-[#121f1b] text-[#b4e8d8]'
                                      : 'border-[#df4d3f]/50 bg-[#2d1817] text-[#ff968a]'
                                  }`}
                                >
                                  {def.name} {owned}/{req.count}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!affordable}
                          onClick={() => handleCraft(recipe.tier)}
                          className={`w-full border py-1.5 text-xs font-bold transition-colors ${
                            affordable
                              ? 'cursor-pointer border-[#e8bd63] bg-[#8e281f] text-[#fff2d0] hover:bg-[#a63026]'
                              : 'cursor-not-allowed border-[#3e4e4a] bg-[#1a2220] text-[#73827e]'
                          }`}
                        >
                          {levelLocked
                            ? `需后续章节解锁（当前上限 Lv.${arenaRange.maxLevel}）`
                            : affordable
                              ? `打造 Lv.${craftLevel} ${rMeta.label}${formatSlotLabel(craftSlot)}`
                              : hud.silver < recipe.silverCost
                                ? '碎银不足'
                                : matCheck.missingLabel ?? '材料不足'}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Freshly Crafted Result */}
                {lastCrafted && (
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 border p-3.5"
                    style={{
                      backgroundColor: RARITY_META[lastCrafted.rarity].bg,
                      borderColor: RARITY_META[lastCrafted.rarity].color,
                    }}
                  >
                    <div>
                      <div className="text-[11px] text-[#e8bd63]">最新打造出品</div>
                      <div
                        className="font-serif-wuxia text-sm font-bold"
                        style={{ color: RARITY_META[lastCrafted.rarity].color }}
                      >
                        {lastCrafted.name} · Lv.{lastCrafted.level ?? 1} · {RARITY_META[lastCrafted.rarity].label}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-2.5 text-[11px] text-[#dce4e1]">
                        {formatBonusesList(lastCrafted.bonuses).map((b) => (
                          <span key={b}>{b}</span>
                        ))}
                      </div>
                    </div>
                    {inventory.some((i) => i.id === lastCrafted.id) && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedEnhanceId(lastCrafted.id);
                            setForgeMode('enhance');
                          }}
                          className="cursor-pointer border border-[#cfa041]/60 bg-[#2f2514] px-3 py-1.5 text-xs font-bold text-[#f2d892] hover:bg-[#41331c]"
                        >
                          去强化
                        </button>
                        <button
                          type="button"
                          disabled={playerLvl < (lastCrafted.level ?? 1)}
                          onClick={() => onEquip(lastCrafted.id)}
                          className={`border px-3 py-1.5 text-xs font-bold ${
                            playerLvl < (lastCrafted.level ?? 1)
                              ? 'cursor-not-allowed border-[#4a5552] bg-[#1e2624] text-[#85918e]'
                              : 'cursor-pointer border-[#8e281f] bg-[#b9382c] text-[#f2ebdc] hover:bg-[#9f2e24]'
                          }`}
                        >
                          {playerLvl < (lastCrafted.level ?? 1) ? `需Lv.${lastCrafted.level}` : '穿戴'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              /* Enhancement Sub-View */
              <div className="grid grid-cols-1 gap-4 md:grid-cols-5 landscape-phone:grid-cols-5 landscape-phone:gap-3">
                {/* Item Selector List */}
                <div className="wuxia-scroll max-h-[48vh] space-y-1.5 overflow-y-auto pr-1 md:col-span-2 landscape-phone:col-span-2 landscape-phone:max-h-none">
                  {enhanceableEntries.length === 0 ? (
                    <div className="border border-[#cfa041]/15 bg-[#121918] py-10 text-center text-xs text-[#889893]">
                      暂无可强化装备
                    </div>
                  ) : (
                    enhanceableEntries.map(({ item, isEquipped }) => {
                      const meta = RARITY_META[item.rarity];
                      const enh = item.enhanceLevel ?? 0;
                      const isSel = activeEnhanceEntry?.item.id === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setSelectedEnhanceId(item.id)}
                          className={`flex w-full cursor-pointer items-center justify-between gap-2 border p-2.5 text-left transition-colors ${
                            isSel ? 'ring-1 ring-[#e8bd63]' : 'opacity-90 hover:opacity-100'
                          }`}
                          style={{
                            backgroundColor: isSel ? '#26332f' : meta.bg,
                            borderColor: isSel ? '#e8bd63' : meta.border,
                          }}
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="truncate font-serif-wuxia text-xs font-bold"
                                style={{ color: meta.color }}
                              >
                                {item.name}
                              </span>
                              {enh > 0 && (
                                <span className="shrink-0 text-[11px] font-bold text-[#f5d061]">
                                  +{enh}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-[#a7b7b2]">
                              {SLOT_META[item.slot].label} · Lv.{item.level ?? 1} · {meta.label}
                            </div>
                          </div>
                          {isEquipped && (
                            <span className="shrink-0 border border-[#53b597]/50 bg-[#142a23] px-1.5 py-0.5 text-[10px] text-[#9de6cd]">
                              已穿戴
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>

                {/* Selected Item Enhancement Altar */}
                <div className="md:col-span-3 landscape-phone:col-span-3">
                  {!activeEnhanceEntry ? (
                    <div className="border border-[#cfa041]/20 bg-[#121918] py-16 text-center text-xs text-[#889893]">
                      请从左侧选择一件装备进行强化
                    </div>
                  ) : (() => {
                    const item = activeEnhanceEntry.item;
                    const meta = RARITY_META[item.rarity];
                    const curEnh = item.enhanceLevel ?? 0;
                    const recipe = getEnhanceRecipe(curEnh, item.level ?? 1);
                    const baseBonuses = item.baseBonuses ?? item.bonuses;
                    const nextBonuses = recipe
                      ? computeEnhancedBonuses(baseBonuses, recipe.toLevel)
                      : null;
                    const matCheck = recipe
                      ? canAffordMaterials(materials, recipe.materials)
                      : { ok: false };
                    const affordable =
                      recipe !== null && hud.silver >= recipe.silverCost && matCheck.ok;

                    return (
                      <div
                        className="space-y-4 border p-4"
                        style={{ backgroundColor: meta.bg, borderColor: meta.border }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span
                                className="font-serif-wuxia text-base font-bold"
                                style={{ color: meta.color }}
                              >
                                {item.name}
                              </span>
                              <span className="border border-[#e8bd63]/60 bg-[#2c2211] px-2 py-0.5 text-xs font-bold text-[#f5d061]">
                                +{curEnh} / +{MAX_ENHANCE_LEVEL}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-[#b4c2be]">
                              {SLOT_META[item.slot].label} · {meta.label} · Lv.{item.level ?? 1}
                              {activeEnhanceEntry.isEquipped ? ' · 当前穿戴中' : ''}
                            </div>
                          </div>
                          {/* 5 Enhancement Pips */}
                          <div className="flex items-center gap-1.5" aria-label={`强化等级 ${curEnh}`}>
                            {Array.from({ length: MAX_ENHANCE_LEVEL }).map((_, idx) => (
                              <span
                                key={idx}
                                className={`h-3 w-3 rotate-45 border ${
                                  idx < curEnh
                                    ? 'border-[#fff0c2] bg-[#e8bd63]'
                                    : 'border-[#6d7c77] bg-[#121918]'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Current vs Next Stats */}
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <div className="border border-white/10 bg-[#121918]/80 p-3">
                            <div className="mb-1 text-[11px] font-bold text-[#b8c4c0]">
                              当前属性（+{curEnh}）
                            </div>
                            <div className="tabular-nums space-y-0.5 text-xs text-[#e5edea]">
                              {formatBonusesList(item.bonuses).map((b) => (
                                <div key={b}>{b}</div>
                              ))}
                            </div>
                          </div>
                          <div className="border border-[#53b597]/35 bg-[#12241f]/80 p-3">
                            <div className="mb-1 text-[11px] font-bold text-[#8be8c9]">
                              {recipe ? `强化后属性（+${recipe.toLevel}，基础+${recipe.toLevel * 12}%）` : '已达巅峰属性'}
                            </div>
                            {nextBonuses ? (
                              <div className="tabular-nums space-y-0.5 text-xs text-[#b8f5e0]">
                                {formatBonusesList(nextBonuses).map((b) => (
                                  <div key={b}>{b}</div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-xs text-[#f2d892]">此装备已臻最高强化 +5！</div>
                            )}
                          </div>
                        </div>

                        {/* Material Cost & Enhance Action */}
                        {recipe ? (
                          <div className="space-y-3 border-t border-white/10 pt-3">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="text-[#b8c4c0]">消耗：</span>
                              <span
                                className={`border px-2 py-0.5 tabular-nums ${
                                  hud.silver >= recipe.silverCost
                                    ? 'border-[#cfa041]/45 bg-[#121918] text-[#f2d892]'
                                    : 'border-[#df4d3f]/55 bg-[#2d1817] text-[#ff968a]'
                                }`}
                              >
                                碎银 {hud.silver}/{recipe.silverCost}
                              </span>
                              {recipe.materials.map((req) => {
                                const def = MATERIAL_BY_ID[req.materialId];
                                const owned = materials[req.materialId] ?? 0;
                                const ok = owned >= req.count;
                                return (
                                  <span
                                    key={req.materialId}
                                    className={`border px-2 py-0.5 tabular-nums ${
                                      ok
                                        ? 'border-[#53b597]/45 bg-[#121f1b] text-[#b4e8d8]'
                                        : 'border-[#df4d3f]/55 bg-[#2d1817] text-[#ff968a]'
                                    }`}
                                  >
                                    {def.name}({RARITY_META[def.rarity].label}) {owned}/{req.count}
                                  </span>
                                );
                              })}
                            </div>
                            <button
                              type="button"
                              disabled={!affordable}
                              onClick={() => handleEnhance(item.id)}
                              className={`w-full border py-2 text-xs font-bold tracking-wider transition-colors ${
                                affordable
                                  ? 'cursor-pointer border-[#e8bd63] bg-[#8e281f] text-[#fff2d0] hover:bg-[#a63026]'
                                  : 'cursor-not-allowed border-[#3e4e4a] bg-[#1a2220] text-[#73827e]'
                              }`}
                            >
                              {affordable
                                ? `强化至 +${recipe.toLevel}`
                                : hud.silver < recipe.silverCost
                                  ? '碎银不足'
                                  : matCheck.missingLabel ?? '材料不足'}
                            </button>
                          </div>
                        ) : (
                          <div className="border border-[#e8bd63]/45 bg-[#2b2212] py-2.5 text-center text-xs font-bold text-[#f2d892]">
                            已达最高强化等级（+5）
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>
        ) : modalTab === 'manuals' ? (
          <div className="wuxia-scroll flex-1 space-y-4 overflow-y-auto p-3.5 sm:p-5 landscape-phone:space-y-3 landscape-phone:p-3">
            {/* Active Equipped Ultimate Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 border border-[#e8bd63]/55 bg-[#241f14] p-3.5 landscape-phone:gap-2 landscape-phone:p-2">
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
        <div className="wuxia-scroll grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-3.5 sm:p-5 md:grid-cols-5 landscape-phone:grid-cols-5 landscape-phone:gap-3 landscape-phone:p-3">
          {/* Left: Combat Power Evaluation + 3 Active Equipped Slots + Total Bonuses */}
          <div className="space-y-3 md:col-span-2 landscape-phone:col-span-2">
            <div
              data-testid="equipment-combat-power-card"
              className="border border-[#cfa041]/45 bg-[#121918] p-3"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-serif-wuxia text-xs font-bold tracking-wider text-[#e8bd63]">
                  综合战力评估
                </span>
                <span className="tabular-nums text-sm font-bold text-[#f2ebdc]">
                  {powerEval.total}{' '}
                  <span className="text-[11px] font-medium" style={{ color: powerEval.tierColor }}>
                    · {powerEval.tierLabel}
                  </span>
                </span>
              </div>
              <div className="tabular-nums mt-2 grid grid-cols-5 gap-1 text-center text-[10px] text-[#9eb0aa]">
                <div className="border border-white/10 bg-[#17201e] py-1">
                  <div>攻伐</div>
                  <div className="font-bold text-[#e8bd63]">{powerEval.offense}</div>
                </div>
                <div className="border border-white/10 bg-[#17201e] py-1">
                  <div>体魄</div>
                  <div className="font-bold text-[#53b597]">{powerEval.defense}</div>
                </div>
                <div className="border border-white/10 bg-[#17201e] py-1">
                  <div>内息</div>
                  <div className="font-bold text-[#79b8e6]">{powerEval.internal}</div>
                </div>
                <div className="border border-white/10 bg-[#17201e] py-1">
                  <div>境界</div>
                  <div className="font-bold text-[#f2d892]">{powerEval.mastery}</div>
                </div>
                <div className="border border-white/10 bg-[#17201e] py-1">
                  <div>神兵</div>
                  <div className="font-bold text-[#c47ae6]">{powerEval.gear}</div>
                </div>
              </div>
            </div>

            {activeImmortalSet && (
              <div
                data-testid="immortal-set-panel"
                className={`border p-2.5 text-[11px] ${
                  activeImmortalSet.isComplete
                    ? 'border-[#ff5247] bg-[#361515] text-[#ffb8b3]'
                    : 'border-[#d9382e]/45 bg-[#241313] text-[#d9a7a3]'
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="text-[#ff6a60]">
                    仙品套装 · {activeImmortalSet.set.name}
                  </span>
                  <span className="tabular-nums text-[#ffd470]">
                    {activeImmortalSet.count}/3 {activeImmortalSet.isComplete ? '已激活' : '未凑齐'}
                  </span>
                </div>
                <div className="mt-0.5 text-[10px] leading-relaxed">
                  三件套：{activeImmortalSet.set.threePieceLabel}
                </div>
              </div>
            )}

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
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#9eb0aa]">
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
                          {item?.setName && (
                            <span className="border border-[#d9382e]/70 bg-[#3a1615] px-1 text-[10px] font-bold text-[#ff7c73]">
                              套装·{item.setName}
                            </span>
                          )}
                        </div>
                        <div
                          className="font-serif-wuxia flex items-center gap-1.5 text-sm font-bold"
                          style={{ color: meta ? meta.color : '#6e7e7a' }}
                        >
                          <span>{item ? item.name : '未穿戴'}</span>
                          {item && (item.enhanceLevel ?? 0) > 0 && (
                            <span className="text-xs font-bold text-[#f5d061]">
                              +{item.enhanceLevel}
                            </span>
                          )}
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
              {resonance.pieces >= 2 && (
                <div className="mt-2 border-t border-[#cfa041]/25 pt-1.5 text-[11px] font-medium text-[#ffd470]">
                  {resonance.label}
                </div>
              )}
              {!activeImmortalSet && (
                <div className="mt-2 border-t border-[#d9382e]/25 pt-1.5 text-[10px] text-[#d48b86]">
                  本图仙品套装「{currentMapImmortalSet.name}」：仅难度 3 首领极低概率掉落（集齐 3 件激活：{currentMapImmortalSet.threePieceLabel}）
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
          <div className="flex flex-col space-y-3 md:col-span-3 landscape-phone:col-span-3">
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

            <div className="wuxia-scroll max-h-[54vh] space-y-2 overflow-y-auto pr-1 landscape-phone:max-h-none">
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
                  const salvageMatId = getSalvageMaterialId(item.rarity);
                  const salvageMatName = salvageMatId ? MATERIAL_BY_ID[salvageMatId].name : null;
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
                          {(item.enhanceLevel ?? 0) > 0 && (
                            <span className="border border-[#e8bd63]/55 bg-[#2c2211] px-1 py-0.5 text-[10px] font-bold text-[#f5d061]">
                              +{item.enhanceLevel}
                            </span>
                          )}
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
                          {item.setName && (
                            <span className="border border-[#d9382e]/70 bg-[#3a1615] px-1.5 py-0.5 text-[10px] font-bold text-[#ff7c73]">
                              套装·{item.setName}
                            </span>
                          )}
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
                              : salvageMatName
                                ? `分解：碎银 +${item.sellSilver} · 修为 +${item.sellXp} · ${salvageMatName}×1`
                                : `分解：仅得碎银 +${item.sellSilver}（白色装备无材料与修为）`
                          }
                          onClick={() => onSalvage(item.id)}
                          className={`border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                            item.locked
                              ? 'cursor-not-allowed border-[#f2ebdc]/10 bg-[#18201e] text-[#5d6c68]'
                              : 'cursor-pointer border-[#df4d3f]/45 bg-[#2a1c1a] text-[#ffafa6] hover:border-[#df4d3f] hover:bg-[#3a221f] hover:text-[#ffd6d1]'
                          }`}
                        >
                          分解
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
