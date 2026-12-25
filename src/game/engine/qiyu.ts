import { rollEquipmentDrop } from '../data/equipment';
import {
  ArenaId,
  DifficultyTier,
  EquipmentItem,
  QiyuChoice,
  QiyuEventDef,
} from '../types';

export interface QiyuResolutionOutcome {
  hpDelta: number;
  droppedItem: EquipmentItem | null;
  triggeredHpLoss: boolean;
  hpLossAmount: number;
  droppedEquip: boolean;
}

export function hasUsedArenaQiyu(
  usedQiyuArenas: readonly string[] | undefined,
  arenaId: ArenaId
): boolean {
  if (!Array.isArray(usedQiyuArenas)) return false;
  return usedQiyuArenas.includes(arenaId);
}

export function markArenaQiyuUsed(
  usedQiyuArenas: readonly string[] | undefined,
  arenaId: ArenaId
): string[] {
  const existing = Array.isArray(usedQiyuArenas) ? usedQiyuArenas : [];
  if (existing.includes(arenaId)) return [...existing];
  return [...existing, arenaId];
}

export function pickRandomQiyuEvent(
  events: readonly QiyuEventDef[],
  rng: () => number = Math.random
): QiyuEventDef {
  const idx = Math.min(events.length - 1, Math.max(0, Math.floor(rng() * events.length)));
  return events[idx];
}

export function resolveQiyuOutcome(
  choice: QiyuChoice,
  opts: {
    arenaChapter: number;
    difficultyTier?: DifficultyTier;
    rng?: () => number;
  }
): QiyuResolutionOutcome {
  const rand = opts.rng ?? Math.random;
  let hpDelta = choice.hpDelta;
  let triggeredHpLoss = false;
  let hpLossAmount = 0;

  if (choice.hpLossChance && choice.hpLossChance > 0) {
    if (rand() < choice.hpLossChance) {
      const [minLoss, maxLoss] = choice.hpLossRange ?? [16, 28];
      const lo = Math.max(1, Math.min(minLoss, maxLoss));
      const hi = Math.max(lo, Math.max(minLoss, maxLoss));
      const loss = Math.round(lo + rand() * (hi - lo));
      hpDelta -= loss;
      triggeredHpLoss = true;
      hpLossAmount = loss;
    }
  }

  let droppedItem: EquipmentItem | null = null;
  if (choice.equipDropChance && choice.equipDropChance > 0) {
    if (rand() < choice.equipDropChance) {
      const rarityBonus = Math.max(0, (opts.difficultyTier ?? 1) - 1) * 0.04;
      droppedItem = rollEquipmentDrop({
        isForge: Boolean(choice.equipDropForgeBias),
        arenaChapter: opts.arenaChapter,
        rarityBonus,
        rng: rand,
      });
    }
  }

  return {
    hpDelta,
    droppedItem,
    triggeredHpLoss,
    hpLossAmount,
    droppedEquip: droppedItem !== null,
  };
}
