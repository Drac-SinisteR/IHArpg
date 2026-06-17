# Dungeon Quest

A browser-based solo fantasy RPG where you fight enemies one-on-one, earn gold, upgrade your gear, and progress through increasingly dangerous zones — all in the browser with no backend required.

## Run & Operate

- `pnpm --filter @workspace/dungeon-quest run dev` — run the game (port auto-assigned)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Game frontend: React + Vite + Tailwind CSS
- State management: React `useReducer` + Context (no external state library)
- Persistence: `localStorage` (no database — game is fully client-side)
- Animations: CSS keyframes (idle, attack, hurt, die, float-number)
- API (not used by game): Express 5 with Drizzle ORM / PostgreSQL scaffolded

## Where things live

- `artifacts/dungeon-quest/src/game/types.ts` — all TypeScript game types
- `artifacts/dungeon-quest/src/game/data.ts` — zones, enemy templates, weapon/armor tiers
- `artifacts/dungeon-quest/src/game/engine.ts` — combat math, XP/level-up logic
- `artifacts/dungeon-quest/src/game/GameContext.tsx` — game state reducer + provider
- `artifacts/dungeon-quest/src/components/` — GameHeader, CombatZone, BottomPanel, sprites, log
- `artifacts/dungeon-quest/src/pages/` — Game.tsx (main layout), GameOver.tsx
- `artifacts/dungeon-quest/src/index.css` — dark fantasy theme + all animation keyframes

## Architecture decisions

- **Client-only, no backend**: The game state lives in React + localStorage. No API calls needed for a single-player game — keeps it fast and simple.
- **useReducer for game state**: All state mutations go through a typed reducer with explicit action types. Side effects (timeouts for animation sequencing) happen in the `useCombat` callback, not inside the reducer.
- **Timing via setTimeout chains**: Combat is resolved synchronously in state, but the UI sequences player-attack → enemy-counter-attack → spawn-next via nested `setTimeout` calls inside `handleAttack`. This avoids complex state machine overhead while still producing smooth turn animation.
- **Emoji sprites with CSS animations**: Used large emoji (72px) with CSS `@keyframes` for idle bob, attack lunge, hurt shake, and death dissolve. No external sprite sheets needed.
- **Zone-based radial gradients**: Each of the 4 zones has a unique CSS class that applies a different radial gradient, giving a sense of world progression without assets.

## Product

- 4 zones with unique enemy types: Enchanted Forest, Dark Cave, Haunted Castle, Demon Realm
- Turn-based 1v1 combat with critical hits, damage variance, HP bars
- 5 weapon tiers + 5 armor tiers purchasable from the in-game shop with gold earned from kills
- Health potions (buy up to 3, use mid-combat)
- Level-up system: XP scales with enemy level, stats grow each level
- Kill tracking: total kills + zone kills + zone advancement progress
- Game Over screen shows final stats; progress resets on restart

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Run `pnpm --filter @workspace/dungeon-quest run dev` (not the api-server) to see the game.
- The `zone.killsToAdvance` in GameContext reads from the ZONES array at the time of the click, not the new zone — need to read from `state.zone.zoneId` snapshot inside `handleAttack` closure.
- CSS animations are defined in `index.css` as plain keyframes with class names (`sprite-idle`, `sprite-attacking`, etc.) applied conditionally in JSX.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
