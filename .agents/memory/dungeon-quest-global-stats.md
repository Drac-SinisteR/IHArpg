---
name: Dungeon Quest global stats
description: How the global leaderboard/stats sync works and the limitation around "most played zone".
---

`player_stats` tracks per-user aggregate fields (username, total_kills, total_deaths, furthest_zone_id, player_level, last_seen) synced periodically from the client via POST `/api/stats/sync`. GET `/api/stats/global` returns the leaderboard-style aggregates plus lists of currently-online and today-active players.

There is no per-zone playtime or kill history stored server-side (no table tracks time spent in each zone).

**Why:** Progression is gated by kills-to-advance, so a player's `furthest_zone_id` (already tracked and updated via `GREATEST` on conflict) is a reasonable proxy for where they spend most of their time, since players linger at their current frontier zone grinding kills before advancing.

**How to apply:** When building any UI or feature that wants to show a player's "most played" or "most active" zone, use `furthest_zone_id` and label it accordingly (e.g. "Most Active Zone" / "Favorite Zone") rather than claiming exact playtime-based tracking — don't invent new server-side tracking for this unless the user explicitly asks for true per-zone playtime analytics.
