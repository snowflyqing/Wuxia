import {
  DeathPenaltyReport,
  EquipSlot,
  EquipmentItem,
  SaveProgress,
} from '../types';

export const DEATH_SILVER_LOSS_RATIO = 0.1;
export const DEATH_EQUIPMENT_DROP_CHANCE = 0.28;

export interface DeathPenaltyResult {
  nextSilver: number;
  nextInventory: EquipmentItem[];
  nextEquipped: SaveProgress['equipped'];
  report: DeathPenaltyReport;
}

export function applyDeathPenalty(
  save: Pick<SaveProgress, 'silver' | 'inventory' | 'equipped'>,
  rng: () => number = Math.random
): DeathPenaltyResult {
  const currentSilver = Math.max(0, Math.round(save.silver));
  const silverLost =
    currentSilver > 0 ? Math.max(1, Math.round(currentSilver * DEATH_SILVER_LOSS_RATIO)) : 0;
  const nextSilver = Math.max(0, currentSilver - silverLost);

  const nextInventory = [...save.inventory];
  const nextEquipped = { ...save.equipped };

  let droppedItem: EquipmentItem | null = null;
  let droppedFrom: DeathPenaltyReport['droppedFrom'] = null;

  if (rng() < DEATH_EQUIPMENT_DROP_CHANCE) {
    const unlockedBag = nextInventory.filter((item) => !item.locked);
    if (unlockedBag.length > 0) {
      const idx = Math.min(unlockedBag.length - 1, Math.floor(rng() * unlockedBag.length));
      const chosen = unlockedBag[idx];
      const invIdx = nextInventory.findIndex((it) => it.id === chosen.id);
      if (invIdx >= 0) {
        nextInventory.splice(invIdx, 1);
      }
      droppedItem = chosen;
      droppedFrom = 'inventory';
    } else {
      const slots: EquipSlot[] = ['weapon', 'armor', 'jade', 'manual'];
      const unlockedSlots = slots.filter((slot) => {
        const eq = nextEquipped[slot];
        return eq !== null && !eq.locked;
      });
      if (unlockedSlots.length > 0) {
        const slotIdx = Math.min(
          unlockedSlots.length - 1,
          Math.floor(rng() * unlockedSlots.length)
        );
        const chosenSlot = unlockedSlots[slotIdx];
        droppedItem = nextEquipped[chosenSlot];
        nextEquipped[chosenSlot] = null;
        droppedFrom = 'equipped';
      }
    }
  }

  return {
    nextSilver,
    nextInventory,
    nextEquipped,
    report: {
      silverLost,
      droppedItem,
      droppedFrom,
    },
  };
}
