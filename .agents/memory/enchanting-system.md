---
name: Enchanting & tier gates
description: plusLevel on gear items, craftedTierCounts for per-slot-type tier gates, ENCHANT_GEAR action, stat multiplier in combat.
---

# Enchanting & Tier Gate System

## Tier Gate
- Key format: `"${slot}:${typeId}:${tier}"` in `GameState.craftedTierCounts`
- Tier N (N>1) requires `craftedTierCounts["slot:typeId:N-1"] >= 10` before unlocking
- Checked in both the CRAFT_COMBAT_GEAR reducer (returns state if gate not met) and GearCraftingPane UI (shows 🔐 lock with progress bar)
- Count increments on the ATTEMPTED tier (not the bonus tier received), even on fail

## plusLevel
- Stored on `CraftedBagItem.plusLevel` and `CraftedEquippedItem.plusLevel` (both optional, default 0)
- All actions (EQUIP, UNEQUIP, TOGGLE_LOCK, DISMANTLE, NPC_SELL, ENCHANT) match bag items by `(slot, typeId, tier, plusLevel)`
- Stat multiplier in combat: `1 + plusLevel * 0.05` applied to weapon ATK, armor DEF, and all accessory stats
- HP delta on equip/unequip is scaled by plusLevel multiplier (Math.round)
- NPC sell price scales by plusLevel multiplier too

## Enchant Reducer (ENCHANT_GEAR)
- Consumes 5 copies of the exact (slot, typeId, tier, plusLevel) item
- Success chance: 25%→20%→15%→10%→5%→2.5% (thresholds at pl 5,10,20,30,50) + `(enchanterLevel-1)*0.0025`
- On success: adds 1 copy at plusLevel+1, increments `player.enchanterLevel` by 1, sets `enchantResultToast`
- On fail: sets `enchantResultToast` with success:false
- `DISMISS_ENCHANT_TOAST` clears the toast

## EnchantPane UI
- Lives in BottomPanel.tsx as the "✨ Enchant" section in CRAFTING_SECTIONS
- Shows all bag items with qty ≥ 5, sorted by slot/tier/plusLevel
- Shows success%, Enchant button, flash toast
- Header shows Enchanter Lv.X and bonus% from level

## Migration (loadSave)
- Existing bag items get `plusLevel: 0` if missing
- Existing equipment gets `plusLevel: 0` if missing
- `craftedTierCounts` inits to `{}`
- `enchanterLevel` and `enchanterXp` on player default to 1 and 0

**Why:** plusLevel must be part of bag item identity so +1 and +2 copies stack separately. All actions that match by identity must include it or items get incorrectly merged/consumed.
