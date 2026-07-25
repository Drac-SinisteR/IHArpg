/**
 * Tiny module-level store for "navigate to crafting pane" intent.
 * Set before switching to the Crafting tab; pop (read + clear) inside CraftingTab on mount.
 */
import type { CraftedGearSlot } from '@/game/types';

export type CraftingNavTarget = { slot: CraftedGearSlot; typeId: string };

let _pending: CraftingNavTarget | null = null;

export function setCraftingNavTarget(t: CraftingNavTarget): void {
  _pending = t;
}

export function popCraftingNavTarget(): CraftingNavTarget | null {
  const t = _pending;
  _pending = null;
  return t;
}
