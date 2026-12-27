import { EquipmentItem, EquippedSlots, EquipSlot, SaveProgress } from '../types';
import { createEmptyEquipped } from '../data/equipment';

export interface EndlessEquipmentState {
  equipped: EquippedSlots;
  inventory: EquipmentItem[];
}

export function createEmptyEndlessEquipment(): EndlessEquipmentState {
  return {
    equipped: createEmptyEquipped(),
    inventory: [],
  };
}

/**
 * Resolves the active equipment and inventory depending on game mode and active game state.
 * In Endless Mode during active gameplay, equipment is strictly isolated:
 * - Equipment cannot be brought in (starts empty / clean slate).
 * - Equipment obtained inside cannot be brought out (remains in the run only).
 */
export function resolveActiveEquipment(
  save: Pick<SaveProgress, 'equipped' | 'inventory' | 'gameMode'>,
  isEndlessActive: boolean,
  endlessState: EndlessEquipmentState
): { equipped: EquippedSlots; inventory: EquipmentItem[] } {
  if (isEndlessActive && save.gameMode === 'endless') {
    return {
      equipped: endlessState.equipped,
      inventory: endlessState.inventory,
    };
  }
  return {
    equipped: save.equipped,
    inventory: save.inventory,
  };
}

/**
 * Pure state reducer to equip an item in the provided slots + inventory.
 */
export function equipItemInState(
  state: { equipped: EquippedSlots; inventory: EquipmentItem[] },
  itemId: string
): { equipped: EquippedSlots; inventory: EquipmentItem[]; item: EquipmentItem | null } {
  const idx = state.inventory.findIndex((i) => i.id === itemId);
  if (idx === -1) return { ...state, item: null };

  const item = state.inventory[idx];
  const prev = state.equipped[item.slot];
  const nextInv = state.inventory.filter((_, i) => i !== idx);
  if (prev) nextInv.unshift(prev);

  return {
    equipped: { ...state.equipped, [item.slot]: item },
    inventory: nextInv,
    item,
  };
}

/**
 * Pure state reducer to unequip a slot in the provided slots + inventory.
 */
export function unequipSlotInState(
  state: { equipped: EquippedSlots; inventory: EquipmentItem[] },
  slot: EquipSlot
): { equipped: EquippedSlots; inventory: EquipmentItem[]; unequippedItem: EquipmentItem | null } {
  const cur = state.equipped[slot];
  if (!cur) return { ...state, unequippedItem: null };

  return {
    equipped: { ...state.equipped, [slot]: null },
    inventory: [cur, ...state.inventory],
    unequippedItem: cur,
  };
}

/**
 * Adds an equipment drop to the appropriate inventory array without mutating original.
 */
export function addDropToInventory(
  inventory: EquipmentItem[],
  item: EquipmentItem
): EquipmentItem[] {
  return [item, ...inventory];
}

export interface EndlessResourcesState {
  equipped: EquippedSlots;
  inventory: EquipmentItem[];
  silver: number;
  materials: Record<string, number>;
  xp: number;
  totalXp: number;
  unlockedMeridians: string[];
}

export function createEmptyEndlessMaterials(): Record<string, number> {
  return {
    iron_sand: 0,
    cold_steel: 0,
    xuantie: 0,
    shenbing_sui: 0,
  };
}

export function createEmptyEndlessResources(): EndlessResourcesState {
  return {
    equipped: createEmptyEquipped(),
    inventory: [],
    silver: 0,
    materials: createEmptyEndlessMaterials(),
    xp: 0,
    totalXp: 0,
    unlockedMeridians: [],
  };
}

export function resolveActiveResources(
  save: Pick<
    SaveProgress,
    'equipped' | 'inventory' | 'silver' | 'materials' | 'xp' | 'unlockedMeridians' | 'gameMode'
  > & { totalXp?: number },
  isEndlessActive: boolean,
  endlessState: EndlessResourcesState
): EndlessResourcesState {
  if (isEndlessActive && save.gameMode === 'endless') {
    return {
      equipped: endlessState.equipped,
      inventory: endlessState.inventory,
      silver: endlessState.silver,
      materials: endlessState.materials,
      xp: endlessState.xp,
      totalXp: endlessState.totalXp,
      unlockedMeridians: endlessState.unlockedMeridians,
    };
  }
  const totalXp = Math.max(save.xp, save.totalXp ?? save.xp);
  return {
    equipped: save.equipped,
    inventory: save.inventory,
    silver: save.silver,
    materials: save.materials,
    xp: save.xp,
    totalXp,
    unlockedMeridians: save.unlockedMeridians,
  };
}

