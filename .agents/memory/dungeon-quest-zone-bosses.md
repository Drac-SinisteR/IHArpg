---
name: Dungeon Quest zone bosses
description: How boss encounters and enemy art are wired per-zone in dungeon-quest's data.ts
---

Zones 0–5 in `artifacts/dungeon-quest/src/game/data.ts` each have hand-authored mid-boss and zone-boss spawn functions (fixed level/HP, not derived from the generic `zoneBaseLevel()` scaling formula used by zones 7+). Zone 6 (Volcanic Crater) now follows the same pattern with `spawnVolcanicCraterMidBoss`/`spawnVolcanicCraterBoss`.

**Why:** the generic procedural boss formula (`spawnGenericZoneBoss`/`spawnGenericMidBoss`) produces large HP jumps between zones and uses randomly-picked enemy templates, so named/curated zones get dedicated functions for a smoother, intentional difficulty curve and a stable boss name/art tied to that zone.

**How to apply:** when a zone gets custom boss art dropped into `public/enemies/`, check the folder first — image files are sometimes pre-staged (correct filenames already chosen) before the code wires them up. Register the enemy + boss names in `ENEMY_IMAGES`, add a `spawn<Zone>MidBoss`/`spawn<Zone>Boss` function following the existing zones' formula (`baseHp = round((15+level*5+2.5)*1.05*3)`; mid boss `hp = baseHp*100`, zone boss `hp = baseHp*500`), then branch on `zoneId` in both boss-selection points inside `spawnEnemy()`.
