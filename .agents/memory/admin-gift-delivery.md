---
name: Admin auth & offline gift delivery
description: Server-side admin authorization rule and the offline gift apply/toast design for Dungeon Quest.
---

## Admin authorization rule
All dev/admin endpoints must authorize via `claimed_names` (server-enforced one-time name→user_id binding), never via `player_stats.username`.
**Why:** `player_stats.username` is client-supplied on `/stats/sync` — any authenticated user could set it to a dev name and pass a username-based check (real bypass found in review, Aug 2026). Helper `getDevCallerName(userId)` exists in both save.ts and playerBoost.ts.
**How to apply:** any new admin route copies the `getDevCallerName` pattern; if a new profile field is introduced, treat all client-writable fields as untrusted for authz.

## Gift delivery — NEVER write gifts directly into the DB save
The "Apply Now" endpoint (write gifts into an offline player's DB save + stamp `savedAt = now+120s`) was REMOVED on 2026-08-06 after it caused live data resets.
**Why:** a future-dated `savedAt` makes the client's login comparison prefer the server's (possibly stale) snapshot over genuinely newer progress in the player's localStorage — the last cloud sync is often older than local play (tab-close saves fail, etc.), so the stamp wiped towers/skills/stats. There is NO safe way to write a save server-side while the authoritative newest copy may live on the player's device.
**How to apply:** gifts must ONLY be delivered via `applyPendingGifts` inside POST /api/save, merging into the player's own posted state. The client saves within seconds of login (`earlyGiftSave` poll on `cloudLoadSettled`), so queued gifts land near-instantly anyway. The client also clamps future-dated server `savedAt` to now in LOAD_SERVER_SAVE as defense.
- GiftPopup toast: POST /api/save response `giftsApplied` triggers SHOW_GIFT_TOAST after LOAD_SERVER_SAVE_FORCED; dedupe via localStorage `dq_gift_toast_seen_ts`.
- Recurring theme: any mechanism that lets an older snapshot beat newer player state (future timestamps, forced loads, stale second clients) causes "my data reset" reports. Treat savedAt comparisons as sacred.
