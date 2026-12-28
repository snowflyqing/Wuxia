import { aggregateEquipmentBonuses } from '../data/equipment';
import { computeActiveImmortalSetBonus } from '../data/immortalSets';
import { aggregateMeridianBonuses, mergeStatModifiers } from '../data/meridians';
import { SECTS } from '../data/sects';
import { EffectiveStats, SaveProgress, WuxiaModConfig } from '../types';

export type EngineEventMap = {
  'combat:hit': { attackerId: string; targetId: string; damage: number; isCrit: boolean; combo: number };
  'combat:parry': { actorId: string; sourceId: string };
  'combat:kill': { targetId: string; isBoss: boolean };
  'qiyu:resolved': { eventId: string; choiceId: string };
  'mod:changed': { activeModIds: string[] };
};

type Listener<T> = (payload: T) => void;

export class EngineEventBus {
  private listeners: Map<string, Set<Listener<unknown>>> = new Map();

  on<K extends keyof EngineEventMap>(event: K, fn: Listener<EngineEventMap[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    const wrapped = fn as Listener<unknown>;
    set.add(wrapped);
    return () => {
      set?.delete(wrapped);
    };
  }

  emit<K extends keyof EngineEventMap>(event: K, payload: EngineEventMap[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      fn(payload);
    }
  }

  clear(): void {
    this.listeners.clear();
  }
}

export function compileEffectiveStats(
  save: SaveProgress,
  allMods: WuxiaModConfig[]
): EffectiveStats {
  const sect = SECTS[save.sectId];
  const meridianMods = aggregateMeridianBonuses(save.unlockedMeridians);
  const gearMods = aggregateEquipmentBonuses(save.equipped);
  const immortalSetBonus = computeActiveImmortalSetBonus(save.equipped);
  const baseWithSet = immortalSetBonus?.isComplete
    ? mergeStatModifiers(gearMods, immortalSetBonus.activeBonuses)
    : gearMods;
  const totalMods = mergeStatModifiers(
    mergeStatModifiers(meridianMods, save.qiyuBonuses),
    baseWithSet
  );

  let frictionMult = 1.0;
  let knockbackMult = 1.0;
  let hitstopMult = 1.0;
  let playerDamageMult = 1.0;
  let attackSpeedMult = 1.0;
  let parryWindowBonus = 0;
  let critChanceBonus = 0;
  let enemyHpMult = 1.0;
  let enemySpeedMult = 1.0;
  let enemyCountMult = 1.0;
  let rainMood = false;

  const activeSet = new Set(save.activeModIds);
  for (const mod of allMods) {
    if (!activeSet.has(mod.id)) continue;
    frictionMult *= mod.physics?.frictionMult ?? 1.0;
    knockbackMult *= mod.physics?.knockbackMult ?? 1.0;
    hitstopMult *= mod.physics?.hitstopMult ?? 1.0;
    playerDamageMult *= mod.combat?.playerDamageMult ?? 1.0;
    attackSpeedMult *= mod.combat?.attackSpeedMult ?? 1.0;
    parryWindowBonus += mod.combat?.parryWindowBonus ?? 0;
    critChanceBonus += mod.combat?.critChanceBonus ?? 0;
    enemyHpMult *= mod.combat?.enemyHpMult ?? 1.0;
    enemySpeedMult *= mod.combat?.enemySpeedMult ?? 1.0;
    enemyCountMult *= mod.combat?.enemyCountMult ?? 1.0;
    if (mod.visual?.rainMood) rainMood = true;
  }

  return {
    maxHp: Math.round(sect.baseHp + totalMods.maxHpFlat),
    maxNeili: Math.round(sect.baseNeili + totalMods.maxNeiliFlat),
    damage: Math.max(8, Math.round(sect.baseDamage * (1 + totalMods.damagePct) * playerDamageMult)),
    defensePct: Math.min(0.65, Math.max(0, sect.baseDefense + (immortalSetBonus?.activeDefensePct ?? 0))),
    attackSpeed: Math.min(2.2, Math.max(0.5, (1 + totalMods.attackSpeedPct) * attackSpeedMult)),
    moveSpeed: Math.round(sect.baseSpeed * (1 + totalMods.moveSpeedPct)),
    critChance: Math.min(0.85, Math.max(0.05, sect.critChance + totalMods.critChanceFlat + critChanceBonus)),
    parryWindow: Math.min(0.55, Math.max(0.12, sect.parryWindow + totalMods.parryWindowFlat + parryWindowBonus)),
    neiliRegen: Number((0.9 + totalMods.neiliRegenFlat * 0.25).toFixed(3)),
    knockbackMult: Math.min(3.5, Math.max(0.4, sect.knockbackMult * (1 + totalMods.knockbackPct) * knockbackMult)),
    dashSpeed: sect.dashSpeed,
    dashCooldown: Math.max(0.32, 0.72 * (1 - Math.min(0.55, totalMods.dashCooldownPct))),
    lifestealPct: Math.min(0.3, Math.max(0, totalMods.lifestealPct)),
    hitstopMult: Math.min(2.2, Math.max(0.3, hitstopMult)),
    friction: 10.5 * Math.min(2.0, Math.max(0.4, frictionMult)),
    enemyHpMult,
    enemySpeedMult,
    enemyCountMult,
    rainMood,
  };
}
