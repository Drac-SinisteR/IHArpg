---
name: Player-to-Player Trading System
description: Architecture and key decisions for the trade feature (trade_offers + trade_receipts tables, /api/trade routes, useTrade hook, TradeTab component)
---

## DB Tables
- `trade_offers`: sender_id, sender_name, recipient_name, offer_items (JSONB), request_items (JSONB), status (pending/accepted/declined/cancelled), expires_at (7 days), resolved_at
- `trade_receipts`: trade_offer_id (FK), recipient_name, items (JSONB), claimed bool

Tables created lazily via ensureTable() in the route on first request.

## Item Key Scheme (same as market)
- `_gold` → player.gold
- `potion_t1|t2|t3|t4` → player potions
- `meadow_forest|mountain|quarry|fishing` → meadowResources
- `skystone_fragment` → skyFortressMaterials
- `crafted_gear:slot:typeId:tier` → craftedBag
- anything else → fieldMaterials (combat drops, XP elixirs, gather tonics, etc.)

## Game Actions
- `TRADE_DEDUCT_ITEMS { items: Array<{key,qty}> }` — deducts items from local state (sender offering, or recipient paying their side)
- `TRADE_RECEIVE_ITEMS { items: Array<{key,qty}>; source? }` — adds items to local state (claiming receipts); logs a system message if source is provided

## Trade Flow
1. Sender creates offer: client deducts offered items immediately (`TRADE_DEDUCT_ITEMS`), calls `POST /api/trade/offer`
2. Recipient accepts: client checks they have requested items, dispatches `TRADE_DEDUCT_ITEMS` for requested items, calls `POST /api/trade/accept/:id`
   - API creates receipts: recipient gets offer_items, sender gets request_items
3. Recipient declines / sender cancels: API creates receipt for sender to reclaim their offered items
4. Claim: `POST /api/trade/receipts/claim` → client dispatches `TRADE_RECEIVE_ITEMS`

## Files
- Backend: `artifacts/api-server/src/routes/trade.ts` (registered at `/api/trade` in routes/index.ts)
- Hook: `artifacts/dungeon-quest/src/hooks/useTrade.ts` (polls every 20s, exposes createOffer/acceptOffer/declineOffer/cancelOffer/claimReceipt)
- Component: `artifacts/dungeon-quest/src/components/TradeTab.tsx` (4 sub-tabs: Offer / Inbox / Sent / Claim)
- Tab: `'🤝 Trading'` added to `tabs.ts` between Market and Zone Tower

## Limits
- Max 5 pending outgoing offers per sender (enforced server-side)
- Offers expire after 7 days

**Why separate trade_receipts (not player_gifts):** player_gifts only handles fieldMaterials + gold; trade needs all item types including crafted gear.
