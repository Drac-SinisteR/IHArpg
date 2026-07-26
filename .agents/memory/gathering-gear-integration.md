---
name: Gathering gear market/enchant integration
description: How gathering gear integrates with enchanting, market, and trade — key format, state shape, and where each system touches the data.
---

## State shape
- `GatheringBagItem`: `{ id: string; qty: number; plusLevel: number }` — separate entries per (id, plusLevel) pair, same pattern as `CraftedBagItem`.
- `GatheringEquipment` slots: `{ id: string; plusLevel: number }` objects (not plain strings). Migration in `loadSave()` converts old string format automatically.

## Item key format
`gather_gear:<id>` (plusLevel 0) or `gather_gear:<id>:<plusLevel>` (> 0).
Helpers in `gatheringGearData.ts`: `gatherGearItemKey(id, plusLevel)`, `parseGatherGearKey(key)`.

**Why:** Mirrors `crafted_gear:slot:typeId:tier:plusLevel` pattern so market/trade logic can extend uniformly.

## Enchanting
- `ENCHANT_GATHER_GEAR` action: same chance curve as `ENCHANT_GEAR`, same enchanter level XP, shared `enchantResultToast`.
- `EnchantPane` in `BottomPanel.tsx` shows two labelled sections — ⚔️ Combat Gear and ⛏️ Gathering Gear — when either has ≥5 copies of the same (id, plusLevel).
- Enchant bonus scaling: `+5% to all gathering bonuses per plus level` (yieldPct, nodeFindPct, tierPct each × (1 + 0.05 × plusLevel)) in `computeGatheringBonuses`.

## Market
- `MarketTab.tsx` `sellable` includes gathering bag items (skips equipped variants); deps include `state.gatheringBag` and `state.gatheringEquipment`.
- `fullCatalog` includes all 20 base-tier gathering gear items for buy-order item picker.
- `MARKET_LIST_ITEM`, `MARKET_BUY_ITEM`, `MARKET_FILL_BUY_ORDER` in `GameContext.tsx` all check `parseGatherGearKey` after `parseGearItemKey`.
- Cannot sell equipped gathering gear (guard in `MARKET_LIST_ITEM`).

## Trade
- `TRADE_DEDUCT_ITEMS` and `TRADE_RECEIVE_ITEMS` both handle `gather_gear:` keys via `parseGatherGearKey`, modifying `gatheringBag`.

## Equip/unequip
- `EQUIP_GATHER_GEAR` payload: `{ id, plusLevel }`. Returns current equipped variant to bag by matching both id AND plusLevel.
- `UNEQUIP_GATHER_GEAR` reads equipment as `{ id, plusLevel }` object, returns item to bag.

**How to apply:** Any future system that needs to move or inspect gathering gear by key should use `gatherGearItemKey`/`parseGatherGearKey` and handle `gatheringBag` the same way as `craftedBag`.
