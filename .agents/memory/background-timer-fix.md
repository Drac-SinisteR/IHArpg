---
name: Background-tab timer fix
description: How the game bypasses browser background-tab timer throttling
---

## Rule
All game-critical timers (auto-attack loop, combat phase timeouts, buff expiry) must use `wSetTimeout`/`wSetInterval`/`wClearTimer` from `src/lib/workerTimer.ts`, NOT the native `setTimeout`/`setInterval`.

**Why:** Browsers throttle `setTimeout`/`setInterval` to ~1 s minimum in background/minimised tabs. A dedicated Web Worker runs in a separate OS thread and is NOT subject to this throttling. Worker→main thread `postMessage` events also bypass the throttle.

**How to apply:**
- Import from `@/lib/workerTimer` in any file that needs timers tied to game logic.
- The module is a singleton (one Worker for the page lifetime); just call the functions.
- Files already updated: `CombatZone.tsx` (auto-attack), `GameContext.tsx` (all d() combat-phase timeouts + ATK-bonus/Zerk expiry).
- UI-only intervals (buff countdown display, session clock) can remain as native `setInterval` — they're cosmetic.
