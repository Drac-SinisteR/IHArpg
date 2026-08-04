import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useGame } from '@/game/useGame';
import { WEAPONS, ARMORS, ACCESSORIES, ZONES, spawnEnemy, spawnEnemyByName, spawnPitEnemy, ALL_ENEMY_TEMPLATES, RARITY_TIERS, getPotionTier, POTION_TIERS, getPotionCount, ZONE_ENEMIES, zoneBaseLevel, BEYOND_ARENA_ID, VOID_ZONE_ID, TRAINING_DUMMY_ZONE_ID, getZoneName, PORTAL_COSTS, GATHER_NODE_INFO, FIELD_NODE_DROPS, FIELD_DROP_RATES, ZONE_TOWER_UPGRADES, FIELD_DROP_BY_KEY, MEADOW_POTION_RECIPES, FIELD_DROP_RARITY_COLORS } from '@/game/data';
import type { WeaponTier, ArmorTier, AccessoryTier, CraftedGearSlot, CraftSkill, CraftingSkills } from '@/game/types';
import { WEAPON_TYPES, ARMOR_TYPES, RING_TYPES, NECKLACE_TYPES, TALISMAN_TYPES, getGearDef, MATERIAL_BY_ID, XP_POTION_DEFS, GATHER_POTION_DEFS, COMBAT_RAGE_POTION_DEFS, COMBAT_RAGE_POTION_BY_KEY, COMBAT_BLITZ_POTION_DEFS, COMBAT_BLITZ_POTION_BY_KEY, GATHER_RAGE_POTION_DEFS, GATHER_RAGE_POTION_BY_KEY, GATHER_BLITZ_POTION_DEFS, GATHER_BLITZ_POTION_BY_KEY, tierZone, craftFailChance, craftUpgradeChance } from '@/game/craftingData';
import { GATHERING_GEAR_BY_ID, GATHER_GEAR_RARITY_COLOR } from '@/game/gatheringGearData';
import { isMeadowWindowActive, getMeadowWindowInfo } from '@/lib/meadowWindowUtils';
import { fmtN } from '@/lib/utils';
import { TITLES, TIER_COLORS, TIER_LABEL, checkTitleRequirement, getTotalTitleBonuses, getBondHours, TITLE_FONTS, TITLE_FONT_SIZES } from '@/game/titles';
import type { TitleTier } from '@/game/titles';
import { G, ENEMY_ZONE_MAP, Chip, nodeAttunementBonus, nodeRarityBonusFn, nodeFortBonusFn, towerTotalBonus, BASE, BASE_RES_TO_MEADOW, getMatHave, ShopItem, BoardCard, timeAgo, GATHER_LABEL, fmtGather, fmtPotionCountdown, PURCHASE_ACTIONS, fmtStatValue, STAT_LABEL, TIER_LABEL_ROM, MAT_RARITY_COL, resolveMatInfo, MatIngredientRow, PotIngChip } from './tabUtils';

export function UpdatesTab() {
  const { state, dispatch: _dispatch, saveGame, resetGame, sessionSeconds, liveTotalTimePlayed } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);
  const { player, zone, maxZoneReached, targetEnemyName, masteryShields } = state;
  const weapon    = WEAPONS[player.equipment.weaponTier];
  const armor     = ARMORS[player.equipment.armorTier];
  const accessory = ACCESSORIES[player.equipment.accessoryTier];

          const Entry = ({ date, title, tag, tagColor, children }: { date: string; title: string; tag: string; tagColor: string; children: React.ReactNode }) => (
            <div className="rounded-xl border overflow-hidden mb-3" style={{ background: G.rowBg, borderColor: 'rgba(55,70,90,0.5)' }}>
              <div className="flex items-center gap-2 px-3 py-2 border-b" style={{ borderColor: 'rgba(55,70,90,0.4)', background: 'rgba(9,12,18,0.7)' }}>
                <span className="text-xs font-bold tabular-nums px-1.5 py-px rounded" style={{ background: G.ash, color: G.boneDim }}>{date}</span>
                <span className="text-sm font-black flex-1" style={{ color: G.bone }}>{title}</span>
                <span className="text-xs font-bold px-2 py-px rounded-full" style={{ background: tagColor + '22', color: tagColor, border: `1px solid ${tagColor}44` }}>{tag}</span>
              </div>
              <ul className="px-3 py-2 flex flex-col gap-1" style={{ listStyle: 'none' }}>
                {children}
              </ul>
            </div>
          );
          const Li = ({ children }: { children: React.ReactNode }) => (
            <li className="flex items-start gap-2 text-sm leading-relaxed" style={{ color: G.boneDim }}>
              <span style={{ color: G.accent, flexShrink: 0, marginTop: '0.15rem' }}>▸</span>
              <span>{children}</span>
            </li>
          );
          const Hi = ({ children }: { children: React.ReactNode }) => (
            <span className="font-semibold" style={{ color: G.bright }}>{children}</span>
          );
          const Pu = ({ children }: { children: React.ReactNode }) => (
            <span className="font-semibold" style={{ color: '#c084fc' }}>{children}</span>
          );

          return (
            <div className="pb-6">
              <div className="sticky top-0 z-10 pb-2 pt-0.5" style={{ background: 'var(--color-card, #1e2030)' }}>
                <div className="flex items-center gap-3 px-1 py-2 border-b-2" style={{ borderColor: 'rgba(74,98,120,0.5)' }}>
                  <span className="text-lg">📰</span>
                  <div>
                    <h2 className="text-base font-black tracking-wide" style={{ color: G.bone }}>Game Updates</h2>
                    <p className="text-xs" style={{ color: G.boneDim }}>Patch notes · What's changed · New features</p>
                  </div>
                </div>
              </div>

              <div className="px-1 pt-2">

                <Entry date="Aug 3 2026" title="Zone Background Mode · Reduced Flashing · BG Button" tag="Feature" tagColor="#34d399">
                  <Li><Hi>🖼 BG Mode button</Hi> added to the combat panel — a small <Hi>BG</Hi> button sits beside the AUTO button. Click it to replace the flashing enemy image with a still, full-screen painting of the current zone's landscape. Combat continues normally in the background; click BG again to return to the enemy view.</Li>
                  <Li><Hi>Zone art available for zones 1–14</Hi> (Dark Woods through Dragon's Den). Zones beyond that show a plain backdrop when BG mode is on.</Li>
                  <Li><Hi>Accessibility</Hi> — BG mode was added specifically to reduce the rapid light-flashing effect caused by enemy images cycling during combat. Recommended for players sensitive to flashing or strobing visuals.</Li>
                </Entry>

                <Entry date="Aug 3 2026" title="Enemy Abilities · Zone Scaling · Soul Drops · Pit Skip Floors" tag="Feature" tagColor="#c084fc">
                  <Li><Hi>Enemy special abilities</Hi> — all non-common rarity enemies now fight back with unique mechanics. <Hi>Uncommon+: ⚔️ Hardened Shell</Hi> (15% deflect any hit). <Hi>Elite+: 🔥 Enrage</Hi> (×1.5 ATK when HP drops to ≤50%). <Hi>Heroic+: ⚡ Counterattack</Hi> (30% chance to deal a bonus 60%-ATK hit back). <Hi>Legendary+: 🔩 Armor Pierce</Hi> (bypasses 50% of your defense, logged as [ARMOR PIERCE]). <Hi>Ancient+: 🛡️ Fortified Shield</Hi> (spawns with a shield pool = 25% of max HP that must be broken before HP takes damage). Abilities are cumulative — higher tiers have all lower abilities too.</Li>
                  <Li><Hi>Steeper zone scaling</Hi> — enemies in higher zones are now substantially tougher. ATK multipliers increased: Zone 0 <Hi>2.5× → 3.5×</Hi>, Zones 1–2 <Hi>3.5× → 5×</Hi>, Zones 3–5 <Hi>4× → 7×</Hi>, Zones 6–10 <Hi>4.5× → 9.5×</Hi>, Zone 11+ <Hi>5× → 13×</Hi>. New HP multipliers added so enemies survive multiple hits: Zone 0 <Hi>1×</Hi>, Zones 1–2 <Hi>1.8×</Hi>, Zones 3–5 <Hi>3×</Hi>, Zones 6–10 <Hi>5×</Hi>, Zone 11+ <Hi>8×</Hi>.</Li>
                  <Li><Hi>Soul drops from rare enemies</Hi> — non-common enemies (Uncommon and above) now have a <Hi>20% chance to drop 1–4 souls</Hi> on kill outside of the Pit, adding a steady side income of souls for players fighting tougher variants.</Li>
                  <Li><Hi>Pit skip-to-floor buttons</Hi> — veteran Pit players can now teleport to milestone floors at the start of a run. Reach <Hi>Wave 1,124</Hi> for a ⚡ Wave 1,000 skip button. Reach <Hi>Wave 6,302</Hi> for skip buttons at Waves 1,000 / 2,000 / 3,000 / 4,000 / 5,000 / 6,000. Skipping credits souls for all bypassed floors instantly — no XP or gold; those still require killing enemies wave by wave.</Li>
                </Entry>

                <Entry date="Aug 3 2026" title="Guide Audit · Stats Corrected · Skills Section · Bound Gems" tag="Update" tagColor="#38bdf8">
                  <Li><Hi>Stats &amp; Scaling corrected</Hi> — Crit Chance scales <Hi>+0.015%/level</Hi> (was +0.2%), Crit Damage scales <Hi>+0.00375×/level</Hi> with cap <Hi>8.0×</Hi> (was +0.005×/cap 3.0×), Dodge is <Hi>+0.075%/level</Hi> (was +0.1%), Agility gains <Hi>+1 every 14 levels</Hi> (was every 8). All corrected to match true engine values.</Li>
                  <Li><Hi>Combat Skills section added to Guide</Hi> — new ⚡ Combat Skills section documents Rage, Ironskin, Burst, and Overflow with exact formulas: bonus %, duration, Overflow trigger chance and overkill carry mechanics.</Li>
                  <Li><Hi>Bound Gems 🔮 documented in Guide</Hi> — Premium section now explains Bound Gems as the free-to-play earning path: drops from combat kills, field nodes, and Meadow gathering, spendable on the same 16 permanent bonuses as Premium Gems.</Li>
                  <Li><Hi>Bound Gem drop rates reduced ×10</Hi> — combat kill: <Hi>0.0001% → 0.00001%</Hi>; field-node gather and Meadow gather: each reduced by 10× to better balance the F2P progression curve.</Li>
                </Entry>

                <Entry date="Aug 1 2026" title="DB Lock · Hunter Badge · Popup Controls · Layout" tag="Update" tagColor="#34d399">
                  <Li><Hi>🔒 DB Lock button</Hi> added to the combat area (right of kill count) — tap to lock combat onto the current enemy so every respawn stays on the same target. Glows neon green when active; tap again to unlock.</Li>
                  <Li><Hi>+N Lv hunter bonus badge</Hi> — a neon-green <Hi>+N Lv</Hi> badge now appears in the combat header next to the kill counter when your kill-bonus is active (every 500 kills = +1 level on that enemy). Hidden when the bonus is 0.</Li>
                  <Li><Hi>Floating Popups toggle</Hi> added to ⚙ Options — one switch silences all in-game popups: level-up, gather level-up, rare drop, gem drop, craft fail, floating damage numbers, gather floats, and OMEGA/CRIT banners. Persists across sessions.</Li>
                  <Li><Hi>Auto-dismiss popups</Hi> — level-up and gather level-up popup overlays now close on their own after <Hi>20 seconds</Hi> if you don't dismiss them manually.</Li>
                  <Li><Hi>Floating number improvements</Hi> — damage/gather numbers now stagger vertically and spread wider horizontally so rapid hits fan out cleanly instead of stacking in one spot. Restored the bounce-scale animation that was silently overridden by a duplicate CSS rule.</Li>
                  <Li><Hi>Options panel scroll fix</Hi> — the panel now caps at screen height and scrolls, so the Save Game button, Ko-fi link, and Log Out button are always reachable on shorter displays.</Li>
                  <Li><Hi>Sidebar alignment fix</Hi> — the player card in the left sidebar was 34 px shorter than the top bar, causing the nav/combat dividing line to be misaligned. Both are now the same height.</Li>
                </Entry>

                <Entry date="Jul 31 2026" title="Events Tab · Image Coverage · Event Corrections" tag="Update" tagColor="#a78bfa">
                  <Li><Hi>📅 Events tab</Hi> added to the left sidebar — one place to see every server-wide event (Meadow Window, Thursday Crit-Fit, Omega ×10, Personal Boost) with live status, timers, stat breakdowns, and tips.</Li>
                  <Li><Hi>TopBar pills are now clickable</Hi> — tapping any event pill in the header deep-links straight to that event's card in the Events tab.</Li>
                  <Li><Hi>Omega ×10 pill</Hi> in the header now shows the full active-state info (timer + stacks) — the floating banner overlay has been removed.</Li>
                  <Li><Hi>Chat bar glow</Hi> — when World Chat is collapsed and a new message arrives, the chat bar pulses cyan and shows a ● NEW badge until you open it.</Li>
                  <Li><Hi>Meadow event corrected</Hi> — enemies during the Meadow Window are <Hi>weakened to Level 5</Hi> (not a combat-free session). Guide updated to match.</Li>
                  <Li><Hi>Omega ×10 duration corrected</Hi> — the boost lasts <Hi>5 minutes</Hi> from trigger (the Events tab previously showed 30 minutes).</Li>
                  <Li><Hi>Zone 12 full image coverage</Hi> — 10 new portraits added: Grove Sentinel, Ancient Forest Guardian, Peak Sentinel, Ancient Mountain Guardian, Boulder Sentinel, Ancient Quarry Guardian, Fishing Warden, Current Sentinel, Ancient Fishing Guardian, Meadow Colossus. All 18 Meadow enemies now have portraits.</Li>
                  <Li><Hi>Zone 13 full image coverage</Hi> — 12 new portraits added: Whelpling, Dragonkin, Drake Guard, Fire Drake, Frost Drake, Acid Drake, Chaos Drake, Dragon Cultist, Dragon Champion, Ancient Drake, Elder Dragon, Goblin God-Slayer. All Dragon's Lair enemies now have portraits.</Li>
                </Entry>

                <Entry date="Jul 30 2026" title="Enemy Images — Zones 6–12" tag="Content" tagColor="#60a5fa">
                  <Li>Added <Hi>32 new enemy portrait images</Hi> spanning <Hi>Zones 6–12</Hi> — every cross-zone goblin invader, Eclipse Golem variant, and Meadow Guardian now has a full portrait in combat.</Li>
                  <Li><Hi>Zone 6 (Volcanic Crater):</Hi> Void Goblin, Cursed Goblin Lord, Demon Overlord, Void Demon.</Li>
                  <Li><Hi>Zone 7 (Sunken Ruins):</Hi> Chaos Goblin, Goblin Rift Walker.</Li>
                  <Li><Hi>Zone 8 (Cursed Swamp):</Hi> Plague Goblin Titan, Goblin Dreadlord, Infernal King.</Li>
                  <Li><Hi>Zone 9 (Shadow Realm):</Hi> Ancient Goblin Warlord, Goblin Harbinger, Dusk Golem, Void Eclipse Golem.</Li>
                  <Li><Hi>Zone 10 (Crystal Cavern):</Hi> Eclipse Goblin, Goblin Soul Reaper, Shadow Eclipse Golem, Chaos Eclipse Golem.</Li>
                  <Li><Hi>Zone 11 (Sky Fortress):</Hi> Omega Goblin, Omega Goblin Warlord, Ancient Eclipse Golem.</Li>
                  <Li><Hi>Zone 12 (Meadow):</Hi> Forest Sprite, Forest Warden, Stone Sprite, Mountain Warden, Pebble Sprite, Quarry Warden, River Sprite (partial — remaining 10 portraits added Jul 31).</Li>
                </Entry>

                <Entry date="Jul 29 2026" title="Gathering System Deep Improvements" tag="Feature" tagColor="#4ade80">
                  <Li><Hi>Zerk Rush timer fix</Hi> — when a Zerk Rush triggers, the gather interval now correctly drops from <Hi>10 s → 3 s</Hi> for the full 2-minute rush window. Previously the interval stayed at 10 s and only the ×2 yield applied.</Li>
                  <Li><Hi>Gathering Bonuses sidebar</Hi> rebuilt — the right-side Stats panel now shows every active source in three blocks: <Hi>Gear</Hi> (yield / node find / tier luck), <Hi>Gathering Tower per node type</Hi> (Lv × base, level yield, twin %, rush %, rare %), and <Hi>Active Buffs</Hi> (Zerk Rush countdown, Rage Tonic, XP Tonic, Blitz Tonic, Meadow Potion) — the section is hidden when no buffs are active.</Li>
                  <Li><Hi>Decimal display fix</Hi> — all gathering numbers (floating popups, drop feed, session summary total, item quantities) are now capped at 3 decimal places with trailing zeros stripped.</Li>
                  <Li><Hi>Guide expanded</Hi> — the Gathering &amp; Meadow section in the 📘 Guide now documents all 7 yield layers, the full Gathering Tower upgrade table, Field Nodes, XP / level formulas, all three tonic types, gathering gear, and a priority tip list.</Li>
                </Entry>

                <Entry date="Jul 27 2026" title="UI Polish & Number Formatting" tag="Fix" tagColor="#4ade80">
                  <Li><Hi>Floating damage and XP numbers</Hi> now render above every UI panel using a DOM portal — they can never be clipped or hidden behind menus.</Li>
                  <Li>Player-side numbers float on the left of the screen; enemy-side numbers float on the right, with no overlap.</Li>
                  <Li>All numbers across the entire game now display to exactly <Hi>3 decimal places</Hi> for consistency — popups, stat panels, logs, crafting, gathering, and enchanting.</Li>
                  <Li>Popup labels (Level Up, Gather Level Up, Rare Drop, Gem Drop, Craft Fail) bumped from 8–9 px to <Hi>12–13 px</Hi> so they're readable at a glance.</Li>
                  <Li>Dozens of sub-10 px labels in combat cards, chat, save status, and the Zone Tower upgraded to minimum 12 px throughout.</Li>
                </Entry>

                <Entry date="Jul 25 2026" title="Enchanting System" tag="New Feature" tagColor="#c084fc">
                  <Li>Added <Pu>✨ Enchant tab</Pu> to the left sidebar — a dedicated space to fuse gear copies into enchanted items with higher stats.</Li>
                  <Li>Combine <Hi>5 identical copies</Hi> of any crafted gear (same slot, type, tier, and plus level) for a chance to produce a <Pu>+1 enchanted item</Pu>.</Li>
                  <Li>Each <Pu>+1 plus level</Pu> permanently adds <Hi>+5% to all stats</Hi> on that item — a +10 weapon deals 50% more ATK than the base version.</Li>
                  <Li>Success chance ranges from <Hi>25%</Hi> at +0→+1 down to <Hi>2.5%</Hi> at very high plus levels. Your <Pu>Enchanter Level</Pu> adds +0.25% bonus chance per level.</Li>
                  <Li>Enchanted items show a <Pu>+N badge</Pu> in the Inventorium, Stats panel, and Market. Stats scale live in combat — no re-equip needed.</Li>
                  <Li>Enchanted gear can be <Hi>traded and listed on the Market</Hi> as distinct items — a +3 sword and a +0 sword are separate listings.</Li>
                </Entry>

                <Entry date="Jul 25 2026" title="Crafting Tier Gates" tag="New Feature" tagColor="#fb923c">
                  <Li>Gear crafting now has <Hi>tier gates</Hi> — you must craft <Hi>10 copies of Tier N</Hi> before Tier N+1 unlocks for that slot and type.</Li>
                  <Li>Progress is shown directly in the Crafting UI: a <Hi>🔐 lock icon</Hi> with a progress bar (e.g. 7/10) appears on locked tiers.</Li>
                  <Li>Gates are tracked per <Hi>slot × type combination</Hi> — advancing one weapon type doesn't affect others.</Li>
                  <Li>All existing crafted gear counts toward gate progress — your history migrated automatically on load.</Li>
                </Entry>

                <Entry date="Jul 25 2026" title="Enchant Sidebar Tab & Skill Panel" tag="UI" tagColor="#60a5fa">
                  <Li>Enchanting moved out of the Crafting tab sub-nav into its own <Pu>✨ Enchant</Pu> entry in the left sidebar under Gathering.</Li>
                  <Li>Added <Pu>Enchanter Level</Pu> card to the right-side Stats panel under Crafting Skills — shows level badge, bonus chance %, and XP bar.</Li>
                  <Li>Enchanted gear stats display in <Pu>purple</Pu> in the Inventorium with the scaled values (×(1 + plusLevel×0.05)).</Li>
                </Entry>

                <Entry date="Jul 24 2026" title="Enchant Crash Protection" tag="Fix" tagColor="#4ade80">
                  <Li>Enchanting operations are now <Hi>atomic</Hi> — if the browser crashes or the tab closes mid-enchant, <Hi>no items are lost</Hi>.</Li>
                  <Li>The enchant reducer now deducts the 5 source copies and adds the result in a single transaction before any save occurs.</Li>
                  <Li>Added migration to repair any saves that were caught mid-enchant from before this fix.</Li>
                </Entry>

                <Entry date="Jul 2026" title="Crafting Skills & Gear Overhaul" tag="Feature" tagColor="#fb923c">
                  <Li>Each crafting category (Weaponsmith, Armorsmith, Jeweler, Alchemy) now has an <Hi>independent skill level</Hi> that levels up as you craft.</Li>
                  <Li>Higher skill level reduces <Hi>fail chance</Hi> (starts at 25%, reaches 0% at level 251) and increases <Hi>upgrade chance</Hi> (up to 15% at level 301).</Li>
                  <Li>Gear crafting expanded to <Hi>5 slots × 20 types × 20 tiers</Hi> — 2,000 distinct craftable items across Weapon, Armor, Ring, Necklace, and Talisman slots.</Li>
                  <Li>All crafted gear drops into the <Hi>🎒 Inventorium bag</Hi> — equip, lock, dismantle, or sell from there. Equipped gear shows live stat scaling in the Stats panel.</Li>
                  <Li>Added XP Elixirs (5 tiers), Gathering Tonics (5 tiers), Combat Rage Potions, Combat Blitz Potions, Gather Rage Tonics, and Gather Blitz Tonics to the Alchemy section.</Li>
                </Entry>

                <Entry date="Jul 2026" title="Player-to-Player Trading" tag="Feature" tagColor="#fb923c">
                  <Li>Added the <Hi>🤝 Trading tab</Hi> — send real-time trade offers to any online player. Both sides must confirm before items move.</Li>
                  <Li>Tradeable items include materials, potions, gold, T1 base resources (Lumber / Ore / Stone / Fish), and crafted gear (including enchanted items).</Li>
                  <Li>Locked gear cannot be included in a trade offer — unlock it in the Inventorium first.</Li>
                  <Li>Trade history is recorded in the <Hi>📋 Logs → Crafting</Hi> sub-tab.</Li>
                </Entry>

                <Entry date="Jul 2026" title="Player Market" tag="Feature" tagColor="#f87171">
                  <Li>Launched the <Hi>🏬 Player Market</Hi> — list items for other players to buy at a price you set, with no fees or cooldowns.</Li>
                  <Li>Browse by category (All, Materials, Potions, Crafted Gear), see live listings with seller names and prices.</Li>
                  <Li>Place <Hi>buy orders</Hi> for items you need — sellers can fill your order directly from their inventory.</Li>
                  <Li>Listings expire after <Hi>90 days</Hi>; cancel anytime to retrieve your items instantly.</Li>
                </Entry>

                <Entry date="Jul 2026" title="Zone Tower" tag="Feature" tagColor="#38bdf8">
                  <Li>Added the <Hi>🏰 Zone Tower</Hi> — spend field materials in each zone to permanently upgrade XP gain, gold drops, rare enemy spawn rate, and more.</Li>
                  <Li>Upgrades are per-zone and stack indefinitely — the deeper the zone, the rarer the materials required.</Li>
                </Entry>

                <Entry date="Jul 2026" title="Combat & Background Timers" tag="Fix" tagColor="#4ade80">
                  <Li>All combat and event timers moved to a <Hi>Web Worker</Hi> — combat now runs at full speed even when the tab is minimized or the browser is in the background.</Li>
                  <Li>Fixed combat phase getting stuck on reload — transient combat states reset cleanly on game load.</Li>
                </Entry>

                <Entry date="Jun 2026" title="Sky Fortress" tag="Feature" tagColor="#38bdf8">
                  <Li>Unlocked after Zone 11 — build and upgrade the <Hi>🏰 Sky Fortress</Hi> using Wood, Ore, Stone, and Fish gathered from the Meadow.</Li>
                  <Li>Each Fortress level permanently increases ATK and DEF by a flat amount. The Fortress never resets.</Li>
                </Entry>

                <Entry date="Jun 2026" title="The Beyond" tag="Feature" tagColor="#a78bfa">
                  <Li>Added <Hi>🌌 The Beyond</Hi> — an infinite arena where enemies scale with your stats. Build portals to unlock multiple arena variants.</Li>
                  <Li>Beyond enemies drop the same materials as their zone counterparts but scale up faster — ideal for late-game farming.</Li>
                </Entry>

                <Entry date="May 2026" title="The Pit & Souls" tag="Feature" tagColor="#a78bfa">
                  <Li>Added <Hi>💀 The Pit</Hi> — a survival mode pulling enemies from your Hunter's DB. Survive as many waves as possible.</Li>
                  <Li>Soul drops feed the <Hi>Souls tab</Hi> which unlocks passive upgrades. Pit unlocks at Zone 4.</Li>
                </Entry>

                <Entry date="May 2026" title="Titles & Bonding" tag="Feature" tagColor="#fbbf24">
                  <Li>Earn <Hi>🏆 Titles</Hi> by hitting kill milestones, clearing zones, and surviving The Pit.</Li>
                  <Li><Hi>Bonding</Hi> a title for 24 hours activates its bonus permanently — ATK, gold, XP, or crit multipliers depending on the title tier.</Li>
                  <Li>Diamond titles offer up to <Hi>×3 multipliers</Hi> — the most impactful permanent bonuses in the game.</Li>
                </Entry>

              </div>
            </div>
          );
}
