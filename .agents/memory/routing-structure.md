---
name: Routing Structure
description: Dungeon Quest page routing with Wouter + Clerk auth
---

Routes (all base-relative inside WouterRouter):
- `/` → HomeRedirect: signed-in → /game, signed-out → Landing page
- `/game` → GameRoute: signed-in → Game component, signed-out → / 
- `/sign-in/*?` → SignInPage (Clerk hosted sign-in, themed)
- `/sign-up/*?` → SignUpPage (Clerk hosted sign-up, themed)

**Why `/*?`:** The optional wildcard is the only wouter syntax that matches both the bare URL and Clerk's OAuth sub-paths like /sign-in/sso-callback.

**Game save:** Game still uses localStorage `dungeon-quest-save`. To make saves per-user, key would need to be `dungeon-quest-save-{userId}` using `useUser().user.id`.

**Stats pipeline:** `useStatsSync` hook lives inside GameContent (inside GameProvider). Syncs to `/api/stats/sync` on every kill, every death, and every 30s heartbeat. GameHeader fetches `/api/stats/global` every 30s for real #1 player + total deaths + online list. Vite dev proxy forwards `/api` → `http://localhost:8080`.
