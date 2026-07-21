---
name: Combat phase persists on reload — auto-attack stuck
description: Transient combat phases (player-attacking, enemy-attacking, enemy-dead) persist to localStorage; on reload timers are gone so phase never returns to idle, locking auto-attack forever.
---

# Combat phase stale-on-reload bug

**Rule:** Any transient combat phase must be reset to `'idle'` in the save/load migration code, otherwise `locked = true` permanently after a page refresh.

**Why:** `locked = lockedRef.current || state.phase !== 'idle'`. On reload, `lockedRef` starts `false` (it's a React ref), but `state.phase` is loaded from localStorage. If the tab was closed mid-combat the phase might be `'player-attacking'`, `'enemy-attacking'`, or `'enemy-dead'`. The timers that would have advanced those phases back to `'idle'` are gone. Result: `locked` stays `true` forever, auto-attack can never fire.

**How to apply:** In the `loadSaved()` migration block in `GameContext.tsx`, reset all transient phases:
```js
const TRANSIENT_PHASES = ['player-attacking', 'enemy-attacking', 'enemy-dead'];
if (TRANSIENT_PHASES.includes(saved.phase)) {
  saved.phase = 'idle';
  if (saved.enemy && saved.enemy.hp <= 0) {
    saved.enemy = { ...saved.enemy, hp: saved.enemy.maxHp };
  }
}
```
Restoring enemy HP to max when it's 0 prevents a 0-HP stuck enemy — auto-attack will immediately kill it cleanly on the next swing.
