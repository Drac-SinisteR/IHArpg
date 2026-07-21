---
name: ZoneEventRow scope bug pattern
description: ZoneEventRow is a module-level function — it cannot access variables defined inside GameContent (e.g. potionActive, now).
---

ZoneEventRow is defined at module level in Game.tsx, ABOVE GameContent. Any variable defined inside GameContent (potionActive, now, isDevAccount, etc.) is NOT accessible in ZoneEventRow's JSX.

When crafting was added, `{potionActive && ...}` and `now` were added to ZoneEventRow's zone-12 branch but were only defined inside GameContent. This caused a ReferenceError when zone === 12, crashing the entire React tree and showing a blank screen.

**Why:** JavaScript module-level functions do not close over sibling function-body locals. The compiler did not catch this because TypeScript was lenient or the error was suppressed.

**How to apply:** Any time you add a new variable reference inside ZoneEventRow (especially in the zone.zoneId === 12 branch), verify it's defined INSIDE ZoneEventRow itself — using state from its own useGame() call — not borrowed from GameContent. The existing 1-second tick (setTick) keeps time-based values fresh.
