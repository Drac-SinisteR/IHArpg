---
name: Dungeon Quest time tracking
description: How "Total Played" / session time is tracked in the RPG game, and a double-counting pitfall to avoid re-introducing.
---

`totalTimePlayed` (persisted) and live session elapsed time must have exactly ONE ticking timer as the source of truth, exposed from `GameContext` via `useGame()` (`sessionSeconds`, `liveTotalTimePlayed`).

**Why:** A prior bug had `GameContext` folding elapsed session seconds into `state.totalTimePlayed` every 60s (for title-unlock checks), while `BottomPanel` independently ran its *own* `Date.now()`-based session timer and added that on top for display. Both timers started around the same moment, so displayed "Total Played" silently doubled the counted elapsed time every session (compounding every 60s tick), while "This Session" ticked correctly — a easy-to-miss inconsistency since the numbers only diverged after the first minute of play.

**How to apply:** Any new UI that needs to show live/ticking playtime should read `sessionSeconds` / `liveTotalTimePlayed` from `useGame()` rather than creating a local `setInterval(() => Date.now() - mountTime)` timer. If you need a different derived time display, derive it from the single context values, don't start a parallel clock.
