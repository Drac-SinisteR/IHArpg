---
name: Admin auth & offline gift delivery
description: Server-side admin authorization rule and the offline gift apply/toast design for Dungeon Quest.
---

## Admin authorization rule
All dev/admin endpoints must authorize via `claimed_names` (server-enforced one-time name→user_id binding), never via `player_stats.username`.
**Why:** `player_stats.username` is client-supplied on `/stats/sync` — any authenticated user could set it to a dev name and pass a username-based check (real bypass found in review, Aug 2026). Helper `getDevCallerName(userId)` exists in both save.ts and playerBoost.ts.
**How to apply:** any new admin route copies the `getDevCallerName` pattern; if a new profile field is introduced, treat all client-writable fields as untrusted for authz.

## Offline gift delivery ("Apply Now")
`POST /api/save/admin/apply-gifts-now` applies pending gifts directly to an offline player's DB save. Design constraints:
- Whole operation is one transaction with `SELECT … FOR UPDATE` on the game_saves row and an atomic `UPDATE player_gifts … WHERE id IN (SELECT … FOR UPDATE) RETURNING` claim — freshness check, claim, merge, and save-update must stay atomic or gifts can be lost/double-applied.
- Refuses (409 player_online) if the player saved within 5 min — online players get gifts via their own POST /api/save merge path.
- Stamps `savedAt = Date.now()+120s` so the client's timestamp comparison prefers the merged save over stale localStorage on next login.
- Stamps a `giftToast` object into the save; the client GiftPopup shows it on login. Migration deliberately does NOT null `giftToast`; GiftPopup dedupes via localStorage `dq_gift_toast_seen_ts` so a toast persisted in the save can't reappear repeatedly.
- Online path: POST /api/save response's `giftsApplied` triggers SHOW_GIFT_TOAST after LOAD_SERVER_SAVE_FORCED.
