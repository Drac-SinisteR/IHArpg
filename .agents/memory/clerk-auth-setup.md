---
name: Clerk Auth Setup
description: Replit-managed Clerk provisioned for Dungeon Quest; key quirks for Tailwind v4 + wouter
---

Clerk is provisioned (app_3FVqxlHRrJeH8577BnuX9volMvx). Dev keys in `.env`; prod keys auto-swapped on deploy.

**Tailwind v4 requirements:**
- `tailwindcss({ optimize: false })` in vite.config.ts (prevents prod build breakage from nested @layer reordering)
- `@layer theme, base, clerk, components, utilities;` must come BEFORE `@import "tailwindcss";` in index.css
- `cssLayerName: "clerk"` in clerkAppearance object

**Why:** Without `optimize: false`, Clerk's CSS layers get reordered in prod builds and UI renders broken in prod but fine in dev.

**Appearance theme:** Uses `dark` base theme from `@clerk/themes`, gold primary (#c9a227), deep navy background (#0d1528), Georgia serif font.

**publishableKey:** Must use `publishableKeyFromHost(window.location.hostname, import.meta.env.VITE_CLERK_PUBLISHABLE_KEY)` from `@clerk/react/internal` — never the raw env var.
