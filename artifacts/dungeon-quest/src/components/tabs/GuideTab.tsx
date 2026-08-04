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

export function GuideTab() {
  const { state, dispatch: _dispatch, saveGame, resetGame, sessionSeconds, liveTotalTimePlayed } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);
  const { player, zone, maxZoneReached, targetEnemyName, masteryShields } = state;
  const weapon    = WEAPONS[player.equipment.weaponTier];
  const armor     = ARMORS[player.equipment.armorTier];
  const accessory = ACCESSORIES[player.equipment.accessoryTier];
  const [guideResetStep, setGuideResetStep] = useState(0);

          const Kbd = ({ children }: { children: React.ReactNode }) => (
            <span className="inline-block text-xs px-1.5 py-0.5 rounded border font-bold tracking-wide" style={{ background: G.sectionBg, color: '#fbbf24', border: '1px solid rgba(180,130,30,0.5)' }}>{children}</span>
          );
          const SectionTitle = ({ icon, children, color = '' }: { icon: string; children: React.ReactNode; color?: string }) => (
            <div className="flex items-center gap-2 mt-4 mb-2 first:mt-0">
              <span className="text-base">{icon}</span>
              <h3 className={`text-sm font-black uppercase tracking-widest ${color}`}>{children}</h3>
              <div className="flex-1 h-px" style={{ background: 'rgba(74,98,120,0.25)' }} />
            </div>
          );
          const Tip = ({ children }: { children: React.ReactNode }) => (
            <div className="flex gap-2 items-start px-3 py-2 rounded-lg border border-amber-500/30 bg-amber-500/8 mb-1">
              <span className="text-amber-400 flex-shrink-0 mt-0.5">💡</span>
              <p className="text-sm text-amber-200 leading-relaxed">{children}</p>
            </div>
          );
          const Warn = ({ children }: { children: React.ReactNode }) => (
            <div className="flex gap-2 items-start px-3 py-2 rounded-lg border border-red-500/30 bg-red-500/8 mb-1">
              <span className="text-red-400 flex-shrink-0 mt-0.5">⚠</span>
              <p className="text-sm text-red-200 leading-relaxed">{children}</p>
            </div>
          );
          const StatRow = ({ label, value, sub }: { label: string; value: string; sub?: string }) => (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg" style={{ background: G.rowBg, border: G.rowBdr }}>
              <span className="text-sm w-28 flex-shrink-0" style={{ color: G.boneDim }}>{label}</span>
              <span className="text-sm font-bold" style={{ color: G.bone }}>{value}</span>
              {sub && <span className="text-xs ml-auto" style={{ color: G.boneDim }}>{sub}</span>}
            </div>
          );

          const zones = [
            { name: 'Dark Woods',             diff: 'Novice',         quota: '1,000',    color: 'text-emerald-400' },
            { name: 'Dark Cave',              diff: 'Apprentice',     quota: '2,000',    color: 'text-stone-300' },
            { name: 'Graveyard',              diff: 'Veteran',        quota: '3,000',    color: 'text-violet-400' },
            { name: 'Haunted Castle',         diff: 'Sinister',       quota: '4,000',    color: 'text-purple-400' },
            { name: 'Demon Realm',            diff: 'Nightmare',      quota: '6,000',    color: 'text-red-400' },
            { name: 'Frozen Tundra',          diff: 'Perilous',       quota: '8,000',    color: 'text-cyan-400' },
            { name: 'Volcanic Crater',        diff: 'Infernal',       quota: '10,000',   color: 'text-orange-400' },
            { name: 'Sunken Ruins',           diff: 'Treacherous',    quota: '15,000',   color: 'text-blue-400' },
            { name: 'Cursed Swamp',           diff: 'Blighted',       quota: '20,000',   color: 'text-lime-400' },
            { name: 'Shadow Realm',           diff: 'Obscure',        quota: '25,000',   color: 'text-zinc-400' },
            { name: 'Crystal Cavern',         diff: 'Prismatic',      quota: '30,000',   color: 'text-teal-400' },
            { name: 'Sky Fortress',           diff: 'Aerial',         quota: '35,000',   color: 'text-sky-400' },
            { name: 'Meadow',                 diff: 'Pastoral',       quota: '40,000',   color: 'text-green-400', note: '🌿 Gathering unlocks here' },
            { name: "Dragon's Lair",          diff: 'Draconic',       quota: '45,000',   color: 'text-rose-400' },
            { name: 'Abyssal Depths',         diff: 'Abyssal',        quota: '50,000',   color: 'text-indigo-400' },
            { name: 'Plague Wastes',          diff: 'Pestilent',      quota: '55,000',   color: 'text-green-300' },
            { name: 'Ancient Temple',         diff: 'Sacred',         quota: '60,000',   color: 'text-yellow-400' },
            { name: 'Void Rift',              diff: 'Dimensional',    quota: '65,000',   color: 'text-purple-300' },
            { name: 'Celestial Spire',        diff: 'Transcendent',   quota: '70,000',   color: 'text-amber-300' },
            { name: 'Chaos Realm',            diff: 'Chaotic',        quota: '75,000',   color: 'text-fuchsia-400' },
            { name: 'Infernal Core',          diff: 'Catastrophic',   quota: '80,000',   color: 'text-red-300' },
            { name: 'Astral Wastes',          diff: 'Ethereal',       quota: '85,000',   color: 'text-violet-300' },
            { name: 'Blood Ocean',            diff: 'Crimson',        quota: '90,000',   color: 'text-red-500' },
            { name: 'Forsaken Nexus',         diff: 'Forsaken',       quota: '95,000',   color: 'text-zinc-400' },
            { name: 'Iron Kingdom',           diff: 'Iron',           quota: '100,000',  color: 'text-stone-400' },
            { name: 'Burning Purgatory',      diff: 'Purgatorial',    quota: '105,000',  color: 'text-orange-300' },
            { name: 'Eternal Frost',          diff: 'Ancient',        quota: '110,000',  color: 'text-cyan-300' },
            { name: 'Ghost Realm',            diff: 'Spectral',       quota: '115,000',  color: 'text-zinc-200' },
            { name: 'Necropolis',             diff: 'Deathbound',     quota: '120,000',  color: 'text-purple-300' },
            { name: 'Lava Throne',            diff: 'Volcanic',       quota: '125,000',  color: 'text-amber-400' },
            { name: 'Storm Citadel',          diff: 'Tempestuous',    quota: '130,000',  color: 'text-blue-300' },
            { name: 'Jungle Ruins',           diff: 'Primal',         quota: '135,000',  color: 'text-green-300' },
            { name: 'Kingdom of Dread',       diff: 'Dreadful',       quota: '140,000',  color: 'text-rose-500' },
            { name: 'Shattered World',        diff: 'Fractured',      quota: '145,000',  color: 'text-pink-300' },
            { name: 'Twilight Abyss',         diff: 'Twilight',       quota: '150,000',  color: 'text-indigo-300' },
            { name: 'Underworld Gate',        diff: 'Hellbound',      quota: '155,000',  color: 'text-emerald-300' },
            { name: 'Volcanic Empire',        diff: 'Imperial',       quota: '160,000',  color: 'text-orange-400' },
            { name: 'Warp Rift',              diff: 'Warped',         quota: '165,000',  color: 'text-violet-400' },
            { name: "Titan's Throne",         diff: 'Titanic',        quota: '170,000',  color: 'text-blue-400' },
            { name: "God's Domain",           diff: 'Divine',         quota: '175,000',  color: 'text-yellow-200' },
            { name: 'Omega Wasteland',        diff: 'Omega',          quota: '180,000',  color: 'text-red-400' },
            { name: 'Soul Forges',            diff: 'Soulbound',      quota: '185,000',  color: 'text-emerald-400' },
            { name: "Demon Emperor's Keep",   diff: 'Emperial',       quota: '190,000',  color: 'text-red-600' },
            { name: "Void Emperor's Domain",  diff: 'Voidbound',      quota: '195,000',  color: 'text-purple-400' },
            { name: 'Dimension Break',        diff: 'Shattering',     quota: '200,000',  color: 'text-pink-400' },
            { name: "Eternity's End",         diff: 'Eternal',        quota: '205,000',  color: 'text-amber-200' },
            { name: 'Absolute Void',          diff: 'Absolute',       quota: '210,000',  color: 'text-zinc-300' },
            { name: "Creation's Edge",        diff: 'Primordial',     quota: '215,000',  color: 'text-sky-300' },
            { name: 'Final Abyss',            diff: 'Ultimate',       quota: '220,000',  color: 'text-indigo-300' },
            { name: 'The Singularity',        diff: 'Singular',       quota: '225,000',  color: 'text-teal-300' },
            { name: 'Origin of All',          diff: 'Omnipotent',     quota: '∞',        color: 'text-amber-300' },
          ];

          const rarities = [
            { name: 'Uncommon',     mult: '1.5×',   color: 'text-zinc-200',    bg: 'bg-zinc-700/60',    border: 'border-zinc-500' },
            { name: 'Rare',         mult: '2×',     color: 'text-blue-300',    bg: 'bg-blue-800/60',    border: 'border-blue-400' },
            { name: 'Elite',        mult: '2.5×',   color: 'text-green-300',   bg: 'bg-green-800/60',   border: 'border-green-400' },
            { name: 'Champion',     mult: '3×',     color: 'text-teal-300',    bg: 'bg-teal-800/60',    border: 'border-teal-400' },
            { name: 'Heroic',       mult: '4×',     color: 'text-cyan-300',    bg: 'bg-cyan-800/60',    border: 'border-cyan-400' },
            { name: 'Epic',         mult: '5×',     color: 'text-purple-300',  bg: 'bg-purple-800/60',  border: 'border-purple-400' },
            { name: 'Legendary',    mult: '7×',     color: 'text-orange-300',  bg: 'bg-orange-800/60',  border: 'border-orange-400' },
            { name: 'Mythic',       mult: '9×',     color: 'text-pink-300',    bg: 'bg-pink-800/60',    border: 'border-pink-400' },
            { name: 'Ancient',      mult: '12×',    color: 'text-amber-300',   bg: 'bg-amber-800/60',   border: 'border-amber-400' },
            { name: 'Celestial',    mult: '15×',    color: 'text-yellow-200',  bg: 'bg-yellow-800/60',  border: 'border-yellow-300' },
            { name: 'Infernal',     mult: '18×',    color: 'text-red-300',     bg: 'bg-red-800/60',     border: 'border-red-400' },
            { name: 'Abyssal',      mult: '22×',    color: 'text-indigo-300',  bg: 'bg-indigo-800/60',  border: 'border-indigo-400' },
            { name: 'Eternal',      mult: '28×',    color: 'text-emerald-300', bg: 'bg-emerald-800/60', border: 'border-emerald-400' },
            { name: 'Divine',       mult: '35×',    color: 'text-yellow-100',  bg: 'bg-yellow-700/60',  border: 'border-yellow-200' },
            { name: 'Cosmic',       mult: '45×',    color: 'text-violet-200',  bg: 'bg-violet-800/60',  border: 'border-violet-300' },
            { name: 'Primordial',   mult: '55×',    color: 'text-rose-200',    bg: 'bg-rose-800/60',    border: 'border-rose-300' },
            { name: 'Transcendent', mult: '70×',    color: 'text-sky-200',     bg: 'bg-sky-700/60',     border: 'border-sky-300' },
            { name: 'Godlike',      mult: '90×',    color: 'text-lime-200',    bg: 'bg-lime-700/60',    border: 'border-lime-300' },
            { name: 'Omnipotent',   mult: '120×',   color: 'text-fuchsia-200', bg: 'bg-fuchsia-800/60', border: 'border-fuchsia-300' },
            { name: 'Apocalyptic',  mult: '200×',   color: 'text-red-200',     bg: 'bg-red-950/90',     border: 'border-red-300' },
          ];

          return (
            <div className="pb-4" style={{  }}>

              {/* Wiki header */}
              <div className="sticky top-0 z-10 pb-2 pt-0.5" style={{ background: 'var(--color-card, #1e2030)' }}>
                <div className="flex items-center gap-3 px-1 py-2 border-b-2 border-amber-500/40">
                  <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="IHAsolo" className="w-6 h-6 opacity-90" />
                  <div>
                    <h2 className="text-base font-black tracking-wide" style={{ color: '#c9a227' }}>IHAsolo Wiki</h2>
                    <p className="text-xs font-sans" style={{ color: G.boneDim }}>Official Game Guide · All Mechanics Explained</p>
                  </div>
                  <div className="ml-auto flex flex-wrap gap-1 font-sans" style={{  }}>
                    {[
                      { label: 'Combat',    anchor: 'combat'    },
                      { label: 'Zones',     anchor: 'zones'     },
                      { label: '🔒 Zone Lock', anchor: 'zonelock' },
                      { label: 'Rarities',  anchor: 'rarities'  },
                      { label: 'Stats',     anchor: 'stats'     },
                      { label: 'Bosses',    anchor: 'bosses'    },
                      { label: 'Shop',      anchor: 'shop'      },
                      { label: 'Gathering', anchor: 'gathering' },
                      { label: '⚗️ Crafting', anchor: 'crafting' },
                      { label: '🔐 Tier Gates', anchor: 'tiergates' },
                      { label: '✨ Enchanting', anchor: 'enchanting' },
                      { label: '🤝 Trading', anchor: 'trading'    },
                      { label: '🏬 Market', anchor: 'market'      },
                      { label: '⚡ Event',  anchor: 'event'     },
                      { label: '🌿 Meadow Window', anchor: 'meadowwindow' },
                      { label: '🏰 Zone Tower', anchor: 'zonetower'   },
                      { label: '🏰 Sky Fortress', anchor: 'skyfortress' },
                      { label: 'The Pit',   anchor: 'pit'       },
                      { label: 'Titles',    anchor: 'titles'    },
                      { label: 'Beyond',    anchor: 'beyond'    },
                      { label: '⚙ Options', anchor: 'options'   },
                      { label: '🌑 Shadow', anchor: 'shadow'    },
                      { label: '💎 Premium', anchor: 'premium'  },
                    ].map(s => (
                      <a key={s.anchor} href={`#guide-${s.anchor}`}
                        className="text-xs px-2 py-0.5 rounded border transition-colors" style={{ background: G.ash, color: G.bone, border: G.rowBdr }}>
                        {s.label}
                      </a>
                    ))}
                  </div>
                </div>
              </div>

              <div className="px-1 font-sans" style={{  }}>

                {/* ── Quick Start ── */}
                <SectionTitle icon="🎮" color="text-amber-300">Quick Start</SectionTitle>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  {[
                    { icon: '⚔',  title: 'Fight',    desc: 'Click ATK or enable AUTO. Each exchange: you attack, then the enemy attacks back.' },
                    { icon: '📈', title: 'Level Up',  desc: 'Gain ATK, DEF, crit & dodge on every level. Spend gold on gear in the Shop.' },
                    { icon: '🗺', title: 'Explore',   desc: 'Kill enough enemies to fill the zone quota, then slay the Zone Boss to advance.' },
                  ].map(c => (
                    <div key={c.title} className="flex flex-col gap-1 p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                      <span className="text-xl">{c.icon}</span>
                      <span className="text-sm font-bold" style={{ color: G.bone }}>{c.title}</span>
                      <span className="text-xs leading-relaxed" style={{ color: G.boneDim }}>{c.desc}</span>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  {[
                    { icon: '💀', title: 'The Pit',   desc: 'Endless wave gauntlet. Each wave survived earns 1 Soul 💀. 3 runs per day.' },
                    { icon: '🏆', title: 'Titles',    desc: 'Earn titles by meeting milestones. Bond a title to gain its permanent bonus.' },
                    { icon: '🌌', title: 'The Beyond',desc: 'Secret zones that open after clearing all 51 lands. Extreme difficulty.' },
                  ].map(c => (
                    <div key={c.title} className="flex flex-col gap-1 p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                      <span className="text-xl">{c.icon}</span>
                      <span className="text-sm font-bold" style={{ color: G.bone }}>{c.title}</span>
                      <span className="text-xs leading-relaxed" style={{ color: G.boneDim }}>{c.desc}</span>
                    </div>
                  ))}
                </div>
                <Tip>On death you respawn at Dark Woods (Zone 1) with full HP — gold, XP, gear, and zone progress are never lost. The enemy that killed you is shown on the death screen.</Tip>

                {/* ── Combat ── */}
                <div id="guide-combat"><SectionTitle icon="⚔" color="text-red-300">Combat</SectionTitle></div>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="flex flex-col gap-1">
                    <StatRow label="ATK button"   value="One exchange per click"   sub="You hit → enemy hits back" />
                    <StatRow label="AUTO toggle"  value="Hands-free auto-attack"   sub="Repeats on a timer" />
                    <StatRow label="🔒 DB Lock"   value="Lock onto current enemy"  sub="Respawns same enemy every time" />
                    <StatRow label="+N Lv badge"  value="Hunter kill bonus (÷500)" sub="Shown in combat header" />
                    <StatRow label="🧪 Potion"    value="Tiered HP restore"        sub="Max 3 held at once" />
                    <StatRow label="⚡ ATK Surge" value="+50 flat ATK, 60 sec"     sub="Renews each session/respawn" />
                    <StatRow label="💚 Post-kill" value="Heal 1–30% max HP"        sub="Automatic after every kill" />
                    <StatRow label="🧪 Drop rate" value="~1.7% per kill"           sub="Potions drop from enemies" />
                  </div>
                  <div className="flex flex-col gap-1.5 p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                    <p className="text-xs uppercase tracking-widest font-bold" style={{ color: G.bone }}>Damage Formula</p>
                    <p className="text-sm leading-relaxed" style={{ color: G.boneDim }}>
                      <span className="text-amber-300 font-bold">DMG</span> = max(1, ATK − DEF ± variance)<br/>
                      <span className="text-amber-300 font-bold">Crit</span>: result × your Crit Damage multiplier<br/>
                      <span className="font-bold" style={{ color: G.bright }}>Dodge</span>: nullifies the enemy hit entirely<br/>
                      <span style={{ color: G.boneDim }}>Minimum damage is always 1.</span>
                    </p>
                    <div className="h-px my-1" style={{ background: 'rgba(74,98,120,0.25)' }} />
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
                      Use <Kbd>AUTO</Kbd> + <Kbd>🔒 DB Lock</Kbd> for efficient grinding — the lock button (right of the kill counter) pins combat to the current enemy so every respawn returns to the same target. Alternatively set a HUNT target in the 🏹 Hunter's DB tab. Your <span style={{ color: '#39ff14', fontWeight: 700 }}>+N Lv</span> hunter bonus (1 per 500 kills) is shown as a neon badge next to the kill count.
                    </p>
                  </div>
                </div>

                {/* ── Zones ── */}
                <div id="guide-zones"><SectionTitle icon="🗺" color="text-sky-300">Zone Progression</SectionTitle></div>
                <p className="text-xs mb-1 leading-relaxed" style={{ color: G.boneDim }}>
                  Fill the kill quota, then defeat the <span className="text-red-300 font-semibold">Zone Boss</span> to permanently unlock the next zone. Travel freely between all unlocked zones via the <span className="font-semibold" style={{ color: G.bright }}>🗺 Atlas</span> tab — which only shows zones where you have already killed the boss.
                </p>
                <div className="rounded-xl overflow-hidden mb-2" style={{ border: G.rowBdr }}>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b" style={{ borderColor: 'rgba(50,65,85,0.5)', background: 'rgba(30,32,50,0.8)' }}>
                        <th className="text-left px-2.5 py-1.5 font-bold uppercase tracking-wider" style={{ color: G.bone }}>#</th>
                        <th className="text-left px-2.5 py-1.5 font-bold uppercase tracking-wider" style={{ color: G.bone }}>Zone</th>
                        <th className="text-left px-2.5 py-1.5 font-bold uppercase tracking-wider" style={{ color: G.bone }}>Difficulty</th>
                        <th className="text-right px-2.5 py-1.5 font-bold uppercase tracking-wider" style={{ color: G.bone }}>Kill Quota</th>
                      </tr>
                    </thead>
                    <tbody>
                      {zones.map((z, i) => (
                        <tr key={z.name} className="border-b transition-colors hover:bg-white/[0.02]" style={{ background: (z as any).note ? 'rgba(6,46,22,0.2)' : i % 2 === 0 ? G.rowBg : '' }}>
                          <td className="px-2.5 py-1 tabular-nums" style={{ color: G.boneDim }}>{i + 1}</td>
                          <td className={`px-2.5 py-1 font-semibold ${z.color}`}>
                            {z.name}
                            {(z as any).note && <span className="ml-1.5 text-[12px] font-bold text-green-400 opacity-80">{(z as any).note}</span>}
                          </td>
                          <td className="px-2.5 py-1" style={{ color: G.boneDim }}>{z.diff}</td>
                          <td className="px-2.5 py-1 text-right text-amber-400 font-bold tabular-nums">{z.quota}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* ── Zone Lock ── */}
                <div id="guide-zonelock"><SectionTitle icon="🔒" color="text-amber-300">Zone Lock</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Every zone row has a <span className="text-amber-300 font-semibold">🔒 lock button</span> in its header. Locking a zone tells the game to <span className="font-semibold" style={{ color: G.bright }}>loop that zone indefinitely</span> — after each kill the next enemy respawns there, and the auto-advance that would move you to the next zone is disabled. A banner at the top of the combat area reminds you which zone is locked.
                </p>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/10">
                    <p className="text-xs font-black text-amber-300 mb-1">🔒 How to Lock</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Open the <span className="font-semibold" style={{ color: G.bright }}>🗺 Atlas</span> tab, find any cleared zone, and click the <span className="text-amber-200 font-semibold">🔒</span> icon on its row. The icon turns amber to confirm the lock is active.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-emerald-700/40 bg-emerald-900/10">
                    <p className="text-xs font-black text-emerald-300 mb-1">✅ Best Use Cases</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Farm a specific enemy for kill-bonus milestones (500 / 50,000 kills), grind gold from high-value enemies, or stack field-node gather attempts in a favourite zone.</p>
                  </div>
                  <div className="p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                    <p className="text-xs font-black mb-1" style={{ color: G.bone }}>🔓 How to Unlock</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Click the same 🔒 button again, or tap the <span className="text-amber-200 font-semibold">× Unlock</span> button in the amber banner that appears above the combat area whenever a zone is locked.</p>
                  </div>
                </div>
                <Tip>Zone Lock does not affect any progression counters — kills, XP, gold, and materials all count normally while locked.</Tip>

                {/* ── Rarity ── */}
                <div id="guide-rarities"><SectionTitle icon="✦" color="text-purple-300">Rarity System</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  <span className="font-semibold" style={{ color: G.bright }}>1%</span> of enemies spawn as a rare variant with boosted HP, ATK, and DEF — and proportionally higher XP &amp; gold. Bosses are never rare.
                </p>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {rarities.map(r => (
                    <div key={r.name} className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border ${r.bg} ${r.border} ${r.color}`}>
                      <span className="text-xs font-bold">{r.name}</span>
                      <span className="text-xs opacity-70">·</span>
                      <span className="text-xs font-black tabular-nums">{r.mult}</span>
                    </div>
                  ))}
                </div>
                <div className="p-3 rounded-xl border border-purple-500/25 bg-purple-500/8 mb-2">
                  <p className="text-xs font-black text-purple-300 mb-2">⚔ Enemy Special Abilities (Uncommon and above)</p>
                  <div className="flex flex-col gap-1.5">
                    {([
                      { tier: 'Uncommon+',  icon: '⚔️', name: 'Hardened Shell',   color: 'text-zinc-300',   desc: '15% chance to fully deflect any player hit — deals 0 damage.' },
                      { tier: 'Elite+',     icon: '🔥', name: 'Enrage',           color: 'text-red-300',    desc: 'When HP drops to ≤50%, ATK permanently increases by ×1.5 for the rest of the fight.' },
                      { tier: 'Heroic+',    icon: '⚡', name: 'Counterattack',     color: 'text-cyan-300',   desc: '30% chance per player hit to riposte for 60% of its ATK as bonus damage.' },
                      { tier: 'Legendary+', icon: '🔩', name: 'Armor Pierce',      color: 'text-orange-300', desc: 'All attacks bypass 50% of your defense. Combat log marks these hits [ARMOR PIERCE].' },
                      { tier: 'Ancient+',   icon: '🛡️', name: 'Fortified Shield', color: 'text-amber-300',  desc: 'Spawns with a shield pool equal to 25% of max HP. The shield must be depleted before HP takes any damage.' },
                    ] as const).map(a => (
                      <div key={a.name} className="flex items-start gap-2">
                        <span className="text-xs font-black w-20 flex-shrink-0 tabular-nums" style={{ color: '#c084fc' }}>{a.tier}</span>
                        <span className="text-xs">{a.icon}</span>
                        <span className={`text-xs font-bold flex-shrink-0 w-32 ${a.color}`}>{a.name}</span>
                        <span className="text-xs leading-relaxed" style={{ color: G.boneDim }}>{a.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Rare enemies (Uncommon and above) also have a <span className="font-semibold" style={{ color: '#c4b5fd' }}>20% chance to drop 1–4 extra souls</span> on kill anywhere in the world — not just in the Pit.
                </p>
                <Tip>Never retreat from rare enemies — their rewards far outpace normal kills and accelerate your progression. Higher-tier enemies stack all lower abilities on top of new ones.</Tip>

                {/* ── Stats ── */}
                <div id="guide-stats"><SectionTitle icon="📊" color="text-green-300">Stats &amp; Scaling</SectionTitle></div>
                <div className="grid grid-cols-2 gap-1.5 mb-2">
                  <StatRow label="Crit Chance" value="5% + 0.015% / level"    sub="Cap: 60%" />
                  <StatRow label="Crit Damage" value="1.5× + 0.00375× / level" sub="Cap: 8.0×" />
                  <StatRow label="Dodge"        value="3% + 0.075% / level"    sub="Cap: 40%" />
                  <StatRow label="Agility"      value="Starts 3, +1 / 14 lvls" sub="Reduces incoming damage" />
                </div>
                <div className="p-3 rounded-xl border border-indigo-500/25 bg-indigo-500/8 mb-2">
                  <p className="text-xs font-bold text-indigo-300 mb-1">☠ Kill Bonus System</p>
                  <p className="text-sm leading-relaxed" style={{ color: G.boneDim }}>
                    Every <span className="text-amber-300 font-bold">500 kills</span> of the same enemy type → that enemy permanently gains <span className="text-green-300 font-bold">+1 level</span> (scaling HP, ATK, DEF, XP, and gold). Every <span className="text-amber-300 font-bold">50,000 kills</span> of the same enemy → gain a permanent <span className="text-amber-300 font-bold">⚜ Mastery Shield</span> (absorbs one hit). Track both in the 🏹 Hunter's DB.
                  </p>
                </div>

                {/* ── Combat Skills ── */}
                <div id="guide-skills"><SectionTitle icon="⚡" color="text-sky-300">Combat Skills</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Four active skills live in the <span className="font-semibold" style={{ color: G.bright }}>Skills panel</span> on the right sidebar. Level them up by spending Skill Points. Keep all three toggle skills active at the same time — that’s the requirement to trigger Overflow.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  {([
                    { icon: '🔥', name: 'Rage',     color: 'text-red-300',    border: 'border-red-700/40',    bg: 'bg-red-900/10',    desc: 'Boosts ATK by 5% at Lv 1, +0.1% per additional level. Duration 600 s at Lv 1, +10 s per level. Stacks with gear and gem ATK bonuses.' },
                    { icon: '🛡️', name: 'Ironskin', color: 'text-sky-300',    border: 'border-sky-700/40',    bg: 'bg-sky-900/10',    desc: 'Boosts DEF by 5% at Lv 1, +0.1% per additional level. Same duration formula as Rage. Reduces all incoming damage while active.' },
                    { icon: '💨', name: 'Burst',    color: 'text-green-300',  border: 'border-green-700/40',  bg: 'bg-green-900/10',  desc: 'Boosts Dodge by 5% at Lv 1, +0.1% per level. Stacks with Dodge gear to push toward the 40% cap faster.' },
                    { icon: '🌀', name: 'Overflow', color: 'text-violet-300', border: 'border-violet-700/40', bg: 'bg-violet-900/10', desc: 'While all three skills are active, a 0.5% (+0.1%/lv) chance fires every 60 s — carrying overkill damage into the next enemy (+1% bonus per level). Duration: 10 min per trigger.' },
                  ] as const).map(s => (
                    <div key={s.name} className={`p-2.5 rounded-xl border ${s.border} ${s.bg}`}>
                      <p className={`text-xs font-black ${s.color} mb-1`}>{s.icon} {s.name}</p>
                      <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>{s.desc}</p>
                    </div>
                  ))}
                </div>
                <div className="p-2.5 rounded-xl border border-violet-700/30 bg-violet-950/15 mb-2">
                  <p className="text-xs font-black text-violet-300 mb-1">📐 Skill Formulas</p>
                  <div className="grid grid-cols-2 gap-x-4 text-xs" style={{ color: G.boneDim }}>
                    <div className="flex flex-col gap-0.5">
                      <p><span className="font-semibold" style={{ color: G.bright }}>Rage / Ironskin / Burst</span> = 5% + (lv − 1) × 0.1%</p>
                      <p><span className="font-semibold" style={{ color: G.bright }}>Duration</span> = 600 s + (lv − 1) × 10 s</p>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <p><span className="font-semibold" style={{ color: G.bright }}>Overflow chance</span> = 0.5% + (lv − 1) × 0.1% every 60 s</p>
                      <p><span className="font-semibold" style={{ color: G.bright }}>Overflow dmg bonus</span> = overkill × (1 + (lv − 1) × 1%)</p>
                    </div>
                  </div>
                </div>
                <Tip>Keep Rage + Ironskin + Burst all active at all times — they unlock Overflow, and a high-level Overflow proc can delete tough enemies in one shot.</Tip>

                {/* ── Bosses ── */}
                <div id="guide-bosses"><SectionTitle icon="💀" color="text-red-400">Zone Bosses</SectionTitle></div>
                <Warn>Every one of the 51 zones has a Zone Boss. You must defeat it to advance. Bosses never get rarity variants — a pulsing red BOSS badge marks them. Hundreds more zones are arriving in upcoming updates.</Warn>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-orange-700/40 bg-orange-900/15">
                    <p className="text-xs font-black text-orange-300 mb-1">⚡ Mid-Boss 1 &amp; 2</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Forced as the 2nd and 3rd-to-last enemies of the zone. Massive HP &amp; ATK. Both must be slain to unlock the final boss.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-red-700/40 bg-red-900/15">
                    <p className="text-xs font-black text-red-300 mb-1">💀 Final Boss</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Always the very last enemy of the zone. Defeat it to advance and record the zone in your Atlas.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/15">
                    <p className="text-xs font-black text-amber-300 mb-1">💡 Strategy</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Stock potions, use ⚡ ATK Surge, and grind gear tiers before each boss attempt.</p>
                  </div>
                </div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>Zones 1–6 feature hand-crafted named bosses. Zones 7–51 use powerful zone-themed Lords that scale with zone level.</p>

                {/* ── Shop ── */}
                <div id="guide-shop"><SectionTitle icon="🏪" color="text-amber-300">Shop</SectionTitle></div>
                <div className="p-2.5 rounded-xl mb-2" style={{ border: G.rowBdr, background: G.rowBg }}>
                  <p className="text-xs font-black mb-1.5" style={{ color: G.bone }}>🧪 Potions (max 3)</p>
                  <div className="flex flex-col gap-1 mt-1">
                    <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Potion (lv &lt;300)</span><span className="text-green-300 font-bold">40 HP · 30g</span></div>
                    <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Super Potion (lv 300+)</span><span className="text-green-300 font-bold">250 HP · 500g</span></div>
                    <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Grand Potion (lv 1000+)</span><span className="text-green-300 font-bold">1,500 HP · 2,000g</span></div>
                  </div>
                </div>
                <Tip>All gear is crafted — head to the ⚗️ Crafting tab to forge weapons, armor, rings, necklaces, and talismans from materials you collect.</Tip>

                {/* ── Gathering ── */}
                <div id="guide-gathering"><SectionTitle icon="🌿" color="text-emerald-300">Gathering &amp; The Meadow</SectionTitle></div>
                <p className="text-xs mb-3 leading-relaxed" style={{ color: G.boneDim }}>
                  Unlocked when you clear <span className="text-emerald-300 font-semibold">Zone 12 — The Meadow</span>. Four resource nodes automatically gather materials every <span className="font-semibold" style={{ color: G.bright }}>10 seconds</span> while you fight (or 3 seconds during a Zerk Rush). Materials power the <span className="font-semibold" style={{ color: G.bright }}>Sky Fortress</span>, crafting recipes, and market trading. Each node has its own level, XP bar, and set of Gathering Tower upgrades.
                </p>

                {/* 4 resource types */}
                <div className="grid grid-cols-4 gap-2 mb-3">
                  {([
                    { icon: '🌲', name: 'Forest',   label: 'Lumber', color: '#4ade80', border: 'rgba(74,222,128,0.3)', bg: 'rgba(6,40,18,0.6)'  },
                    { icon: '⛰️', name: 'Mountain', label: 'Ore',    color: '#94a3b8', border: 'rgba(148,163,184,0.3)', bg: 'rgba(15,20,28,0.6)' },
                    { icon: '🪨', name: 'Quarry',   label: 'Stone',  color: '#fb923c', border: 'rgba(251,146,60,0.3)',  bg: 'rgba(35,15,5,0.6)'  },
                    { icon: '🐟', name: 'Fishing',  label: 'Fish',   color: '#38bdf8', border: 'rgba(56,189,248,0.3)',  bg: 'rgba(5,20,35,0.6)'  },
                  ] as const).map(n => (
                    <div key={n.name} className="p-2 rounded-xl flex flex-col items-center gap-1" style={{ border: `1px solid ${n.border}`, background: n.bg }}>
                      <span className="text-xl">{n.icon}</span>
                      <span className="text-xs font-black" style={{ color: n.color }}>{n.label}</span>
                      <span className="text-xs text-center" style={{ color: G.boneDim }}>{n.name} Node</span>
                    </div>
                  ))}
                </div>

                {/* Material Tier Chart */}
                <div className="p-2.5 rounded-xl mb-2" style={{ border: '1px solid rgba(74,222,128,0.25)', background: 'rgba(4,18,8,0.85)' }}>
                  <p className="text-xs font-black mb-1.5" style={{ color: '#4ade80' }}>📋 Field Material Tier Chart (T1–T6 = upgrade materials)</p>
                  <div className="rounded overflow-hidden" style={{ border: '1px solid rgba(50,70,50,0.4)' }}>
                    <table className="w-full text-xs">
                      <thead>
                        <tr style={{ background: 'rgba(10,30,15,0.9)' }}>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: G.bone }}>Tier</th>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: '#4ade80' }}>🌲 Forest</th>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: '#94a3b8' }}>⛰️ Mountain</th>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: '#fb923c' }}>🪨 Quarry</th>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: '#38bdf8' }}>🐟 Fishing</th>
                        </tr>
                      </thead>
                      <tbody>
                        {([
                          ['T1','common',    '🪵 Lumber',          '🪨 Ore',            '🧱 Stone',           '🐟 Fish'           ],
                          ['T2','uncommon',  '🌿 Forest Herb',     '⚫ Coal Seam',      '🔸 Flint Shard',     '🦐 Marsh Shrimp'   ],
                          ['T3','rare',      '🍄 Dusk Mushroom',   '🔩 Steel Scrap',    '🟠 Amber Chunk',     '🐠 Deepwater Fish' ],
                          ['T4','epic',      '🌸 Bloodbloom',      '❄️ Frost Vein',     '💙 Sapphire Dust',   '🦑 Dark Squid'     ],
                          ['T5','very_rare', '🐾 Beast Claw',      '⚡ Thunder Ore',    '🌟 Shattered Prism', '🐙 Abyssal Crawler'],
                           ['T6','scarce',    '🌳 Ancient Bark',    '🔮 Mana Stone',     '💜 Void Quartz',     '🌊 Tidal Rune'     ],
                        ] as const).map(([tier, rarity, f, m, q, fi], i) => (
                          <tr key={tier} style={{ background: i % 2 === 0 ? 'rgba(0,0,0,0.3)' : '' }}>
                            <td className="px-2 py-1 font-black whitespace-nowrap" style={{ color: FIELD_DROP_RARITY_COLORS[rarity] }}>{tier}</td>
                            <td className="px-2 py-1 whitespace-nowrap" style={{ color: G.boneDim }}>{f}</td>
                            <td className="px-2 py-1 whitespace-nowrap" style={{ color: G.boneDim }}>{m}</td>
                            <td className="px-2 py-1 whitespace-nowrap" style={{ color: G.boneDim }}>{q}</td>
                            <td className="px-2 py-1 whitespace-nowrap" style={{ color: G.boneDim }}>{fi}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs mt-1.5 leading-relaxed" style={{ color: G.accent }}>T1 base resources (Lumber / Ore / Stone / Fish) are the foundational drop — gathered every tick. T2–T6 named drops are used as upgrade cost materials in Towers and portals. T7–T10 are rare bonus-only drops and do not appear in upgrade costs.</p>
                </div>

                {/* How a tick works */}
                <div className="p-2.5 rounded-xl mb-2" style={{ border: '1px solid rgba(74,222,128,0.2)', background: 'rgba(6,25,12,0.7)' }}>
                  <p className="text-xs font-black mb-1.5" style={{ color: '#4ade80' }}>⏱ How a Gather Tick Works</p>
                  <p className="text-xs leading-relaxed mb-1.5" style={{ color: G.boneDim }}>
                    Every <span className="font-semibold" style={{ color: G.bright }}>10 seconds</span> (auto mode) the active node fires one gather tick. During a <span className="text-orange-300 font-semibold">Zerk Rush</span> that drops to <span className="text-orange-300 font-semibold">3 seconds</span>. Each tick rolls for a material and applies up to <span className="font-semibold" style={{ color: G.bright }}>7 bonus multipliers</span> in sequence:
                  </p>
                  <div className="rounded overflow-hidden" style={{ border: '1px solid rgba(50,70,50,0.4)' }}>
                    <table className="w-full text-xs">
                      <thead>
                        <tr style={{ background: 'rgba(10,30,15,0.8)' }}>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: G.bone }}>#</th>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: G.bone }}>Bonus Layer</th>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: G.bone }}>Effect</th>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: G.bone }}>Source</th>
                        </tr>
                      </thead>
                      <tbody>
                        {([
                          { n:'1', layer:'Tower Abundance', effect:'+5% yield per upgrade level', src:'Gathering Tower', color:'#4ade80' },
                          { n:'2', layer:'⚡ Twin Harvest',  effect:'0.5%/lv chance → ×2 that tick', src:'Gathering Tower', color:'#fbbf24' },
                          { n:'3', layer:'🔥 Zerk Rush',     effect:'×2 while rush is active (2 min)', src:'Gathering Tower', color:'#f97316' },
                          { n:'4', layer:'⚗️ Rage Tonic',    effect:'×tonic yield mult', src:'Crafted tonic', color:'#86efac' },
                          { n:'5', layer:'🎒 Gather Gear',   effect:'×gear yield % bonus', src:'Gathering equipment', color:'#a78bfa' },
                          { n:'6', layer:'🌿 Meadow Potion', effect:'×2 during event window', src:'Crafted potion (event)', color:'#4ade80' },
                          { n:'7', layer:'📈 Node Level',    effect:'+0.1% yield per gather level', src:'Auto — just keep gathering', color:'#67e8f9' },
                        ] as const).map((r, i) => (
                          <tr key={r.n} style={{ background: i % 2 === 0 ? 'rgba(0,0,0,0.25)' : '' }}>
                            <td className="px-2 py-1 tabular-nums font-bold" style={{ color: G.boneDim }}>{r.n}</td>
                            <td className="px-2 py-1 font-semibold" style={{ color: r.color }}>{r.layer}</td>
                            <td className="px-2 py-1" style={{ color: G.boneDim }}>{r.effect}</td>
                            <td className="px-2 py-1 text-xs" style={{ color: G.accent }}>{r.src}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs mt-1.5 leading-relaxed" style={{ color: G.accent }}>All 7 multipliers stack multiplicatively — high-level rushes with a tonic and twin proc can produce 10× or more in one tick.</p>
                </div>

                {/* Gather XP & Node Level */}
                <div className="p-2.5 rounded-xl mb-2" style={{ border: '1px solid rgba(103,232,249,0.2)', background: 'rgba(5,20,30,0.7)' }}>
                  <p className="text-xs font-black mb-1" style={{ color: '#67e8f9' }}>📈 Gather XP &amp; Node Level</p>
                  <div className="grid grid-cols-2 gap-x-4 text-xs" style={{ color: G.boneDim }}>
                    <div className="flex flex-col gap-0.5">
                      <p><span className="font-semibold" style={{ color: G.bright }}>XP per tick</span> = final yield × 0.25 × XP tonic × level bonus + title bonus</p>
                      <p className="mt-0.5"><span className="font-semibold" style={{ color: G.bright }}>XP to level</span> = 41 × 2<sup>(level−1)</sup> — doubles each level</p>
                      <p className="mt-0.5"><span className="font-semibold" style={{ color: G.bright }}>Rare drops</span> award flat bonus XP on top of the formula</p>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <p><span className="font-semibold" style={{ color: G.bright }}>Level yield bonus</span>: +0.1% per level (layer 7 above)</p>
                      <p className="mt-0.5"><span className="font-semibold" style={{ color: G.bright }}>Level XP bonus</span>: +0.1% XP earned per level</p>
                      <p className="mt-0.5">Levels are tracked <span className="font-semibold" style={{ color: G.bright }}>per node type</span> — forest, mountain, quarry, fishing each level independently</p>
                    </div>
                  </div>
                </div>

                {/* Field Nodes */}
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl" style={{ border: '1px solid rgba(74,222,128,0.3)', background: 'rgba(6,30,15,0.7)' }}>
                    <p className="text-xs font-black mb-1" style={{ color: '#4ade80' }}>⚔️ Field Nodes (mid-combat)</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
                      Killing enemies has a small chance to spawn a <span className="font-semibold" style={{ color: G.bright }}>Field Node</span> on-screen. Tap <span className="font-semibold" style={{ color: G.bright }}>Gather</span> to activate it — this <span className="text-yellow-200 font-semibold">doubles its attempt count</span> and starts auto-gathering immediately while combat continues. Up to 8 nodes can queue at once; they expire after 10 minutes if untouched. All 7 yield layers apply exactly the same as Meadow nodes. Spawn rate is boosted by the Zone Tower's <span className="font-semibold" style={{ color: G.bright }}>Node Attunement</span> upgrade.
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl" style={{ border: '1px solid rgba(251,191,36,0.3)', background: 'rgba(30,20,5,0.7)' }}>
                    <p className="text-xs font-black mb-1" style={{ color: '#fbbf24' }}>✨ Rare Drops</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
                      Every tick rolls a material from the node's drop table. Most rolls return <span className="font-semibold" style={{ color: G.bright }}>T1 (Common)</span> material, but higher tiers can appear — up through T10. Rare finds (T2+) trigger an animated popup and award <span className="font-semibold" style={{ color: G.bright }}>bonus XP</span>. The <span className="text-violet-300 font-semibold">Rich Vein</span> Gathering Tower upgrade adds an extra independent rare-roll per tick, and the <span className="text-violet-300 font-semibold">Gather Blitz Tonic</span> adds even more rolls on top of that. A <span className="font-semibold" style={{ color: G.bright }}>5% chance per tick</span> also drops a random piece of gathering gear directly into your bag.
                    </p>
                  </div>
                </div>

                {/* Gathering Tower */}
                <div className="p-2.5 rounded-xl mb-2" style={{ border: '1px solid rgba(74,222,128,0.25)', background: 'rgba(6,22,12,0.8)' }}>
                  <p className="text-xs font-black mb-1" style={{ color: '#4ade80' }}>🌿 Gathering Tower (Zone 12)</p>
                  <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                    Open the <span className="font-semibold" style={{ color: G.bright }}>🌿 Gathering Tower</span> sidebar tab. Each of the 4 node types has <span className="font-semibold" style={{ color: G.bright }}>4 upgrades</span>, all with a cap of 1,000 levels. Upgrades apply globally to that resource type everywhere — Meadow nodes, field nodes, and the Meadow Window event all benefit. Costs are paid in the matching resource type.
                  </p>
                  <div className="rounded overflow-hidden mb-1.5" style={{ border: '1px solid rgba(50,70,50,0.4)' }}>
                    <table className="w-full text-xs">
                      <thead>
                        <tr style={{ background: 'rgba(10,30,15,0.9)' }}>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: G.bone }}>Upgrade</th>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: G.bone }}>What It Does</th>
                          <th className="text-right px-2 py-1 font-bold uppercase tracking-wide" style={{ color: G.bone }}>Per Level</th>
                        </tr>
                      </thead>
                      <tbody>
                        {([
                          { icon:'🌾', name:'Abundance',     desc:'Boosts base yield every tick. First upgrade you should max.', val:'+5% yield', color:'#4ade80' },
                          { icon:'⚡', name:'Twin Harvest',  desc:'Each tick has a chance to count twice — full yield ×2.', val:'+0.5% twin chance', color:'#fbbf24' },
                          { icon:'🔥', name:'Zerk Rush',     desc:'Each tick has a chance to trigger a 2-minute rush: gather interval drops from 10s → 3s and yield is ×2. Only one rush can be active at a time.', val:'+0.3% rush chance', color:'#f97316' },
                          { icon:'💎', name:'Rich Vein',     desc:'Each tick rolls an extra independent rare-drop check — you can get T2-T10 bonus materials on top of the normal drop.', val:'+0.5% bonus roll chance', color:'#a78bfa' },
                        ] as const).map((r, i) => (
                          <tr key={r.name} style={{ background: i % 2 === 0 ? 'rgba(0,0,0,0.3)' : '' }}>
                            <td className="px-2 py-1.5 font-black whitespace-nowrap" style={{ color: r.color }}>{r.icon} {r.name}</td>
                            <td className="px-2 py-1.5 leading-relaxed" style={{ color: G.boneDim }}>{r.desc}</td>
                            <td className="px-2 py-1.5 text-right font-bold tabular-nums whitespace-nowrap" style={{ color: r.color }}>{r.val}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: G.accent }}>Each of the 4 node types (Forest, Mountain, Quarry, Fishing) has its own independent copy of all 4 upgrades. Upgrade all 16 to maximise gathering.</p>
                </div>

                {/* Zone Tower field-node upgrades */}
                <div className="p-2.5 rounded-xl mb-2" style={{ border: '1px solid rgba(99,102,241,0.2)', background: 'rgba(10,10,30,0.7)' }}>
                  <p className="text-xs font-black mb-1" style={{ color: '#818cf8' }}>🏰 Zone Tower — Field Node Upgrades</p>
                  <p className="text-xs mb-1.5 leading-relaxed" style={{ color: G.boneDim }}>
                    Each combat zone's <span className="font-semibold" style={{ color: G.bright }}>Zone Tower</span> has four upgrades that affect field nodes spawned <span className="font-semibold" style={{ color: G.bright }}>in that specific zone</span>:
                  </p>
                  <div className="flex flex-col gap-0.5">
                    <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>🌿 Node Attunement</span><span className="font-bold" style={{ color: '#818cf8' }}>Spawn rate +0.1%/lvl</span></div>
                    <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>🪨 Node Fortification</span><span className="font-bold" style={{ color: '#818cf8' }}>+1 attempt/lvl per node spawn</span></div>
                    <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>✨ Node Rarity</span><span className="font-bold" style={{ color: '#818cf8' }}>Rare drop chance +0.15%/lvl</span></div>
                    <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>🎲 Drop Rate</span><span className="font-bold" style={{ color: '#818cf8' }}>Enemy drop chance +0.13%/lvl (gold only)</span></div>
                  </div>
                  <p className="text-xs mt-1.5 leading-relaxed" style={{ color: G.accent }}>Levels 0–9 cost T1 base resources (Lumber / Ore / Stone / Fish) rather than combat materials — upgrade immediately after clearing Zone 12.</p>
                </div>

                {/* Tonics & Potions */}
                <div className="p-2.5 rounded-xl mb-2" style={{ border: '1px solid rgba(134,239,172,0.2)', background: 'rgba(5,20,10,0.7)' }}>
                  <p className="text-xs font-black mb-1.5" style={{ color: '#86efac' }}>⚗️ Gathering Consumables</p>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs" style={{ color: G.boneDim }}>
                    <div>
                      <p className="font-black mb-0.5" style={{ color: '#6ee7b7' }}>🌿 Gathering Tonic (XP)</p>
                      <p className="mb-1">Multiplies XP gained per tick. Measured in <span className="font-semibold" style={{ color: G.bright }}>gather ticks</span> — not time. Active while you gather, pauses when you don't.</p>
                      <div className="flex flex-col gap-px">
                        {[['Minor','×1.25 · 100 ticks'],['Lesser','×1.5 · 250 ticks'],['Standard','×2.0 · 500 ticks'],['Greater','×3.0 · 1,000 ticks'],['Supreme','×5.0 · 2,500 ticks']].map(([n,v])=>(
                          <div key={n} className="flex justify-between"><span>{n}</span><span className="font-bold" style={{ color:'#6ee7b7' }}>{v}</span></div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="font-black mb-0.5" style={{ color: '#86efac' }}>⚔️ Gather Rage Tonic (Yield)</p>
                      <p className="mb-1">Multiplies <span className="font-semibold" style={{ color: G.bright }}>item yield</span> per tick (layer 4 in the stack). Stacks on top of Tower and gear bonuses.</p>
                      <div className="flex flex-col gap-px">
                        {[['Minor','×1.25 · 100 ticks'],['Lesser','×1.5 · 250 ticks'],['Standard','×2.0 · 500 ticks'],['Greater','×3.0 · 1,000 ticks'],['Supreme','×5.0 · 2,500 ticks']].map(([n,v])=>(
                          <div key={n} className="flex justify-between"><span>{n}</span><span className="font-bold" style={{ color:'#86efac' }}>{v}</span></div>
                        ))}
                      </div>
                      <p className="font-black mt-1.5 mb-0.5" style={{ color: '#c4b5fd' }}>💥 Gather Blitz Tonic (Extra Rolls)</p>
                      <p className="mb-1">Adds <span className="font-semibold" style={{ color: G.bright }}>N extra rare-drop rolls</span> per tick on top of the normal roll. Each roll independently checks the full drop table (T1–T10). Best for farming rare materials fast.</p>
                      <div className="flex flex-col gap-px">
                        {[['Minor','+1 roll · 50 ticks'],['Lesser','+2 rolls · 100 ticks'],['Standard','+3 rolls · 200 ticks'],['Greater','+5 rolls · 500 ticks'],['Supreme','+10 rolls · 1,000 ticks']].map(([n,v])=>(
                          <div key={n} className="flex justify-between"><span>{n}</span><span className="font-bold" style={{ color:'#c4b5fd' }}>{v}</span></div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 pt-2 border-t" style={{ borderColor: 'rgba(74,100,74,0.3)' }}>
                    <p className="text-xs font-black mb-0.5" style={{ color: '#4ade80' }}>🌿 Meadow Potion</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Craft it from the Alchemy section. When used during an active <span className="font-semibold" style={{ color: G.bright }}>Meadow Window event</span>, all yield is multiplied by ×2 (layer 6 in the stack). Has no effect outside the event window — save it until the window opens.</p>
                  </div>
                </div>

                {/* Gathering Gear */}
                <div className="p-2.5 rounded-xl mb-2" style={{ border: '1px solid rgba(167,139,250,0.2)', background: 'rgba(15,10,30,0.7)' }}>
                  <p className="text-xs font-black mb-1" style={{ color: '#a78bfa' }}>🎒 Gathering Gear</p>
                  <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
                    Every gather tick has a <span className="font-semibold" style={{ color: G.bright }}>5% chance</span> to drop a piece of gathering gear directly into your bag (the <span className="font-semibold" style={{ color: G.bright }}>🎒 Gathering Gear sub-tab</span> in the Inventorium). Equip up to 5 slots — each piece adds a yield %, node find %, or tier luck % bonus. Gear can be enchanted (+N) to increase its bonuses and traded in the market.
                  </p>
                  <div className="grid grid-cols-3 gap-1 mt-1.5">
                    {([['🌾 Yield %','More material per tick','#4ade80'],['🔍 Node Find %','Increases field node spawn rate','#67e8f9'],['✨ Tier Luck %','Higher chance of T2+ rare drops','#fbbf24']] as const).map(([n,d,c])=>(
                      <div key={n} className="rounded p-1.5" style={{ background: 'rgba(0,0,0,0.35)' }}>
                        <p className="text-xs font-black mb-0.5" style={{ color: c }}>{n}</p>
                        <p className="text-xs leading-tight" style={{ color: G.boneDim }}>{d}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <Tip>Priority order: (1) Level Tower Abundance to 100 for each node type first — that's +500% base yield. (2) Then Twin Harvest — a Lv100 twin procs on 50% of ticks for an average of 1.5× on top. (3) Zerk Rush turns your 10s ticks into 3s for 2 full minutes — with Rush active you get ~4× as many gathers. (4) Use a Rage Tonic + Blitz Tonic together during Zerk Rush for maximum burst. (5) Save Meadow Potions for the event window.</Tip>

                {/* ── Crafting ── */}
                <div id="guide-crafting"><SectionTitle icon="⚗️" color="text-orange-300">Crafting — Elixirs, Tonics &amp; Gear</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  The <span className="text-orange-300 font-semibold">⚗ Crafting tab</span> is unlocked after clearing <span className="font-semibold" style={{ color: G.bright }}>Zone 1</span>. It has two pillars: <span className="text-blue-300 font-semibold">Alchemy</span> (consumable boosts) and <span className="text-orange-300 font-semibold">Gear Crafting</span> (equippable items). Materials for all recipes drop from enemies in combat zones — earlier recipes need Zone 1–3 mats, later ones require drops from deeper zones. Recipes are hidden/locked until you've reached the zone that drops their ingredients.
                </p>

                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-blue-700/40 bg-blue-900/10">
                    <p className="text-xs font-black text-blue-300 mb-1">🧪 XP Elixirs (5 tiers)</p>
                    <p className="text-xs leading-relaxed mb-1" style={{ color: G.boneDim }}>Multiply your combat XP for a limited time. Craft them, store them, and pop one before a boss push or event weekend for maximum gains.</p>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Minor</span><span className="text-blue-300 font-bold">×1.25 XP · 30 min</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Lesser</span><span className="text-blue-300 font-bold">×1.5 XP · 30 min</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Standard</span><span className="text-blue-300 font-bold">×2.0 XP · 45 min</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Greater</span><span className="text-blue-300 font-bold">×3.0 XP · 60 min</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Supreme</span><span className="text-blue-300 font-bold">×5.0 XP · 60 min</span></div>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl border border-emerald-700/40 bg-emerald-900/10">
                    <p className="text-xs font-black text-emerald-300 mb-1">🌿 Gathering Tonics (5 tiers)</p>
                    <p className="text-xs leading-relaxed mb-1" style={{ color: G.boneDim }}>Multiply Gather XP earned per gather tick. Unlike Elixirs, Tonics are measured in total gather attempts (ticks) rather than time.</p>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Minor</span><span className="text-emerald-300 font-bold">×1.25 · 100 gathers</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Lesser</span><span className="text-emerald-300 font-bold">×1.5 · 250 gathers</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Standard</span><span className="text-emerald-300 font-bold">×2.0 · 500 gathers</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Greater</span><span className="text-emerald-300 font-bold">×3.0 · 1,000 gathers</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Supreme</span><span className="text-emerald-300 font-bold">×5.0 · 2,500 gathers</span></div>
                    </div>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl border border-orange-700/40 bg-orange-900/10 mb-2">
                  <p className="text-xs font-black text-orange-300 mb-1.5">⚔ Crafted Gear — 5 Slots × 20 Types × 20 Tiers</p>
                  <p className="text-xs leading-relaxed mb-1.5" style={{ color: G.boneDim }}>
                    Craft gear for <span className="font-semibold" style={{ color: G.bright }}>Weapon, Armor, Ring, Necklace, and Talisman</span> slots. Each slot has up to <span className="font-semibold" style={{ color: G.bright }}>20 distinct gear types</span>, each with a unique stat focus, and <span className="font-semibold" style={{ color: G.bright }}>20 tiers</span> of power per type. Choose your type, choose your tier, collect the combat-material recipe, and craft it into your bag.
                  </p>
                  <div className="grid grid-cols-5 gap-1.5 mb-1.5">
                    {[
                      { slot: '⚔ Weapon',   desc: 'ATK / Crit focused'   },
                      { slot: '🛡 Armor',    desc: 'DEF / HP focused'     },
                      { slot: '💍 Ring',     desc: 'Mixed offensive'      },
                      { slot: '📿 Necklace', desc: 'Utility / Gold / XP'  },
                      { slot: '🔮 Talisman', desc: 'Crit / Dodge / Atk'  },
                    ].map(s => (
                      <div key={s.slot} className="p-1.5 rounded-lg border border-orange-800/40 bg-orange-950/20 flex flex-col gap-0.5">
                        <span className="text-[13px] font-black text-orange-200">{s.slot}</span>
                        <span className="text-[12px] leading-tight" style={{ color: G.boneDim }}>{s.desc}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Crafted gear goes into your <span className="font-semibold" style={{ color: G.bright }}>🎒 Bag</span> — view and equip it from the <span className="font-semibold" style={{ color: G.bright }}>Inventorium tab</span>. Each slot can hold one equipped item; you can store multiple in the bag. Equipping and unequipping is free and instant.</p>
                </div>

                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                    <p className="text-xs font-black mb-1" style={{ color: G.bone }}>🔒 Zone-Locked Recipes</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Recipes whose ingredients drop in zones you haven't reached yet are shown as locked placeholders — you see the recipe exists but not its details. Reach the required zone to unlock it.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/10">
                    <p className="text-xs font-black text-amber-300 mb-1">📈 Crafting Level</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Every craft awards Crafting XP. Your Crafting Level reduces the fail rate and adds a small chance of a bonus tier upgrade on gear crafts. Level up by crafting regularly.</p>
                  </div>
                </div>
                <Tip>Elixir + Event weekend stack multiplicatively — pop a ×5 Supreme XP Elixir during the Friday–Sunday event for a combined ×8.75 XP multiplier on every kill.</Tip>

                {/* ── Tier Gates ── */}
                <div id="guide-tiergates"><SectionTitle icon="🔐" color="text-amber-400">Crafting Tier Gates</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Every gear type has a <span className="text-amber-300 font-semibold">tier gate</span> system — before you can craft Tier N of any gear, you must first craft <span className="font-semibold" style={{ color: G.bright }}>10 copies of Tier N−1</span> for the same slot and type. This ensures you earn crafting experience and materials before advancing.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/10">
                    <p className="text-xs font-black text-amber-300 mb-1">🔐 How Gates Work</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Each gear slot × type combination tracks how many crafts you've completed at each tier. Hit 10 crafts at Tier N and the 🔓 lock disappears on Tier N+1. Progress is shown in the crafting UI as a bar below each locked tier.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/10">
                    <p className="text-xs font-black text-amber-300 mb-1">📈 Progression Strategy</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Craft 10 of your chosen base tier to unlock the next — the crafts count even if you dismantle or sell the gear afterward. Tier gates encourage breadth first: unlock the tier, then decide how many to keep vs. sell on the market.</p>
                  </div>
                </div>
                <Tip>Tier gates track per slot × type — unlocking Tier 2 on one weapon type doesn't affect other weapon types. Choose a focus type and run 10 crafts to advance it quickly.</Tip>

                {/* ── Enchanting ── */}
                <div id="guide-enchanting"><SectionTitle icon="✨" color="text-purple-300">Enchanting</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  The <span className="text-purple-300 font-semibold">✨ Enchant tab</span> (left sidebar) lets you fuse 5 identical copies of the same gear into a single <span className="font-semibold" style={{ color: '#c084fc' }}>enchanted item</span> with a chance of gaining +1 plus level. Each +1 adds <span className="font-semibold" style={{ color: '#c084fc' }}>+5% to all stats</span> on that item.
                </p>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-purple-700/40 bg-purple-900/10">
                    <p className="text-xs font-black text-purple-300 mb-1">💜 Enchant Cost</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>5 copies of the <span className="font-semibold" style={{ color: G.bright }}>exact same gear</span> (same slot, type, tier, and current plus level) are consumed. On success you receive 1 copy at +1. On failure all 5 are lost.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-purple-700/40 bg-purple-900/10">
                    <p className="text-xs font-black text-purple-300 mb-1">🎲 Success Chance</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}><span className="font-semibold text-purple-200">+0 → +1:</span> 25% base<br/><span className="font-semibold text-purple-200">+5 → +6:</span> 20% base<br/><span className="font-semibold text-purple-200">+10 → +11:</span> 15% base<br/><span className="font-semibold text-purple-200">+30 → +31:</span> 10% base<br/>Enchanter Lv adds +0.25% per level.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-purple-700/40 bg-purple-900/10">
                    <p className="text-xs font-black text-purple-300 mb-1">📊 Stat Bonus</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Each plus level multiplies <span className="font-semibold" style={{ color: G.bright }}>all stats</span> on the item by <span className="font-semibold text-purple-200">1 + (plusLevel × 5%)</span>. A +10 weapon deals <span className="font-semibold text-purple-200">+50%</span> ATK compared to +0.</p>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl border border-purple-700/40 bg-purple-900/10 mb-2">
                  <p className="text-xs font-black text-purple-300 mb-1">✨ Enchanter Skill</p>
                  <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Every successful enchant raises your <span className="font-semibold text-purple-200">Enchanter Level</span>, which permanently adds +0.25% success chance per level. Your Enchanter level and XP bar are visible in the right-side stats panel under Crafting Skills. Enchanted items show a purple <span className="font-semibold text-purple-200">+N</span> badge everywhere they appear — in the Inventorium, stats panel, and market.</p>
                </div>
                <Tip>Enchant your main combat slot first — Weapon +5 gives +25% ATK with only 5^5 = 3,125 base crafts theoretically needed. In practice, target a T10+ weapon type you've already unlocked and batch-craft duplicates to feed the enchant machine.</Tip>

                {/* ── Player-to-Player Trading ── */}
                <div id="guide-trading"><SectionTitle icon="🤝" color="text-orange-300">Player-to-Player Trading</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  The <span className="text-orange-300 font-semibold">🤝 Trading tab</span> lets you trade items directly with another player in real time — both sides propose offers, then both confirm before anything is exchanged. Unlike the Market, trades are free, instant, and private.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-orange-700/40 bg-orange-900/10">
                    <p className="text-xs font-black text-orange-300 mb-1">📤 Sending a Trade</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Open the Trading tab and search for the player by name. Add items (materials, potions, gold, gear) to your offer and hit <span className="font-semibold" style={{ color: G.bright }}>Send Trade</span>. The other player sees the offer and can counter or accept.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-orange-700/40 bg-orange-900/10">
                    <p className="text-xs font-black text-orange-300 mb-1">📥 Receiving &amp; Confirming</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Incoming trade offers appear in your Trading tab. Review the offer — both sides must confirm before items leave inventories. Either side can cancel at any time before both confirm.</p>
                  </div>
                </div>
                <Tip>Use Trading to send gear to alts, gift rare materials to guildmates, or arrange fair swaps for items you can't find on the Market. Locked items cannot be traded — unlock them in the Inventorium first.</Tip>

                {/* ── Player Market ── */}
                <div id="guide-market"><SectionTitle icon="🏬" color="text-red-300">Player Market</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  The <span className="text-red-300 font-semibold">Player Market</span> is a live player-to-player exchange — buy and sell gathered materials, potions, and loot directly with other adventurers. Access it from the <span className="font-semibold" style={{ color: G.bright }}>🏬 Market</span> tab at the bottom of the screen.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div className="p-2.5 rounded-xl border border-red-700/40 bg-red-900/10">
                    <p className="text-xs font-black text-red-300 mb-1">📋 Listing Items</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Open the <span className="font-semibold" style={{ color: G.bright }}>Sell</span> tab, pick an item from your inventory, set a quantity and a price per unit in gold, then confirm. Your listing goes live instantly. You can have up to <span className="font-semibold" style={{ color: G.bright }}>10 active listings</span> at once.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-red-700/40 bg-red-900/10">
                    <p className="text-xs font-black text-red-300 mb-1">🛒 Buying Items</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Browse the <span className="font-semibold" style={{ color: G.bright }}>All</span> or <span className="font-semibold" style={{ color: G.bright }}>Materials / Potions</span> tabs to see what others are selling. Each row shows the item, rarity, seller, quantity, and price per unit. Hit <span className="font-semibold" style={{ color: G.bright }}>BUY</span> to instantly purchase — gold is deducted and the item lands in your inventory.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/10">
                    <p className="text-xs font-black text-amber-300 mb-1">⏳ Listing Expiry</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Listings stay live for <span className="font-semibold" style={{ color: G.bright }}>90 days</span>. If your item doesn't sell, open the <span className="font-semibold" style={{ color: G.bright }}>My Listings</span> tab and hit <span className="font-semibold" style={{ color: G.bright }}>✗ CANCEL</span> to pull it back to your inventory at any time.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-emerald-700/40 bg-emerald-900/10">
                    <p className="text-xs font-black text-emerald-300 mb-1">💡 Tips</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Rare-tier materials (Scarce and above) fetch far more than base T1 resources. Check the market before crafting Foundation Stones — you may be able to sell surplus stock for a premium and buy what you need cheaper.</p>
                  </div>
                </div>
                <Tip>The Market is fully live — no cooldowns, no fees. Price is set by the seller; the buyer pays exactly what is listed. Keep an eye on My Listings to cancel and relist at a better price if the market shifts.</Tip>

                {/* ── Bonus Weekend Event ── */}
                <div id="guide-event"><SectionTitle icon="⚡" color="text-amber-300">Bonus Weekend Event</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Every weekend a <span className="text-amber-300 font-semibold">Bonus Weekend Event</span> goes live — every kill awards <span className="text-amber-300 font-bold">+75% XP and +100% Gold (×2)</span>. This applies to all kills: normal, rare, boss, and Beyond enemies alike. The bonus stacks on top of rarity multipliers.
                </p>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/10">
                    <p className="text-xs font-black text-amber-300 mb-1">📅 Schedule</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
                      <span className="font-semibold" style={{ color: G.bright }}>Every Friday 5:00 pm ET</span> through <span className="font-semibold" style={{ color: G.bright }}>Sunday 11:00 pm ET</span>. Repeats every week automatically — no action needed.
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-yellow-700/40 bg-yellow-900/10">
                    <p className="text-xs font-black text-yellow-300 mb-1">⚡ What's Boosted</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
                      All XP is increased by <span className="text-yellow-300 font-bold">+75%</span> and all Gold is doubled (<span className="text-yellow-300 font-bold">+100%</span>). Includes rare variants, zone bosses, mid-bosses, and Beyond enemies. Pit kills are <span style={{ color: G.boneDim }}>not</span> in the XP/Gold loop, so the event won't affect Soul earnings.
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-orange-700/40 bg-orange-900/10">
                    <p className="text-xs font-black text-orange-300 mb-1">⏳ Live Countdown</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
                      The <span className="font-semibold" style={{ color: G.bright }}>event box</span> in the game header shows whether the event is active and a live countdown to the next start (or time remaining). All times are automatically converted from Eastern Time.
                    </p>
                  </div>
                </div>
                {/* Numbered event schedule */}
                {(() => {
                  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
                  const days   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
                  const now = new Date();
                  // ET timezone via getUTC* on pre-shifted timestamp — avoids browser tz bugs
                  const nowET_ms = now.getTime() - 4 * 3600 * 1000; // shift clock to ET
                  const etDateObj = new Date(nowET_ms);
                  const etDow  = etDateObj.getUTCDay();   // ET day-of-week, always correct
                  const etHour = etDateObj.getUTCHours(); // ET hour, always correct

                  // Is event currently active?
                  const active =
                    (etDow === 5 && etHour >= 17) ||
                    etDow === 6 ||
                    (etDow === 0 && etHour < 23);

                  // Absolute event numbering — Event #1 = midnight ET Fri Jul 11 2026 = 04:00 UTC
                  const EPOCH_MS = Date.UTC(2026, 6, 11, 4, 0, 0);
                  const WEEK_MS  = 7 * 24 * 3600 * 1000;
                  const absNum   = (fri: Date) => Math.max(1, Math.round((fri.getTime() - EPOCH_MS) / WEEK_MS) + 1);

                  const eventList: { num: number; fri: string; sun: string; live: boolean }[] = [];
                  const fmt = (d: Date) => `${days[d.getDay()]} ${months[d.getMonth()]} ${d.getDate()}`;

                  if (active) {
                    // Find the Friday that started the current event
                    const thisFri = new Date(now);
                    thisFri.setDate(now.getDate() - (etDow === 0 ? 2 : etDow === 6 ? 1 : 0));
                    const thisSun = new Date(thisFri);
                    thisSun.setDate(thisFri.getDate() + 2);
                    eventList.push({ num: absNum(thisFri), fri: fmt(thisFri), sun: fmt(thisSun), live: true });
                    for (let i = 1; i <= 5; i++) {
                      const fri = new Date(thisFri);
                      fri.setDate(thisFri.getDate() + i * 7);
                      const sun = new Date(fri);
                      sun.setDate(fri.getDate() + 2);
                      eventList.push({ num: absNum(fri), fri: fmt(fri), sun: fmt(sun), live: false });
                    }
                  } else {
                    const daysToFri = (5 - etDow + 7) % 7; // 0 = today is Friday ET (before 5pm)
                    const nextFri = new Date(now);
                    nextFri.setDate(now.getDate() + daysToFri);
                    for (let i = 0; i < 6; i++) {
                      const fri = new Date(nextFri);
                      fri.setDate(nextFri.getDate() + i * 7);
                      const sun = new Date(fri);
                      sun.setDate(fri.getDate() + 2);
                      eventList.push({ num: absNum(fri), fri: fmt(fri), sun: fmt(sun), live: false });
                    }
                  }

                  return (
                    <div className="rounded-xl overflow-hidden mb-2" style={{ border: G.rowBdr }}>
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b" style={{ borderColor: 'rgba(50,65,85,0.5)', background: 'rgba(30,32,50,0.8)' }}>
                            <th className="text-left px-2.5 py-1.5 font-bold uppercase tracking-wider w-14" style={{ color: G.bone }}>#</th>
                            <th className="text-left px-2.5 py-1.5 font-bold uppercase tracking-wider" style={{ color: G.bone }}>Starts</th>
                            <th className="text-left px-2.5 py-1.5 font-bold uppercase tracking-wider" style={{ color: G.bone }}>Ends</th>
                            <th className="text-right px-2.5 py-1.5 font-bold uppercase tracking-wider" style={{ color: G.bone }}>Bonus</th>
                          </tr>
                        </thead>
                        <tbody>
                          {eventList.map(ev => (
                            <tr key={ev.num} className={`border-b ${ev.live ? 'bg-amber-900/20' : ev.num === 1 ? 'bg-yellow-900/10' : ev.num % 2 === 0 ? '' : ''}`} style={{ borderColor: 'rgba(30,42,60,0.8)' }}>
                              <td className="px-2.5 py-1.5 font-black tabular-nums whitespace-nowrap" style={{ color: ev.live ? '#fde047' : ev.num === 1 ? '#fbbf24' : G.boneDim }}>
                                #{ev.num}
                                {ev.live && <span className="ml-1 text-xs font-black text-amber-400 uppercase tracking-wide">live</span>}
                                {ev.num === 1 && !ev.live && (
                                  <span className="ml-1.5 text-xs font-black uppercase tracking-wide px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.4)', color: '#fde047' }}>
                                    🎉 First Ever!
                                  </span>
                                )}
                              </td>
                              <td className="px-2.5 py-1.5 font-semibold" style={{ color: ev.live ? '#fde068' : ev.num === 1 ? '#fde68a' : G.bone }}>
                                {ev.fri} · 5:00 pm ET
                              </td>
                              <td className="px-2.5 py-1.5" style={{ color: ev.live ? '#fca5a5' : G.boneDim }}>
                                {ev.sun} · 11:00 pm ET
                              </td>
                              <td className="px-2.5 py-1.5 text-right font-black" style={{ color: '#fde047' }}>+75% XP &amp; ×2 Gold</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
                <Tip>The best time to push a new zone, farm gear, or grind rare enemies is during the event — XP is +75% and Gold is doubled. Plan your biggest grinds for the weekend.</Tip>

                {/* ── Meadow Window ── */}
                <div id="guide-meadowwindow"><SectionTitle icon="🌿" color="text-green-400">Meadow Window — Peaceful Gathering Hours</SectionTitle></div>
                <p className="text-xs mb-3 leading-relaxed" style={{ color: G.boneDim }}>
                  Twice every day, the Meadow opens to <span className="text-green-400 font-semibold">all players</span> — no unlock required. For two hours you're automatically transported to the Meadow zone where enemies are <span className="text-green-300 font-semibold">weakened to Level 5</span> for the full duration, making them easy to dispatch while four gathering nodes collect higher-tier materials. When the window closes, you're automatically sent to <span className="font-semibold" style={{ color: G.bright }}>Dark Woods</span> with AUTO combat enabled so your grind never stops.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div className="p-2.5 rounded-xl border border-green-900/50 bg-green-950/20">
                    <p className="text-xs font-black text-green-400 mb-1">🕛 Window Schedule (Daily)</p>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black" style={{ color: G.bright }}>🌙 12:00am – 2:00am ET</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black" style={{ color: G.bright }}>☀️ 12:00pm – 2:00pm ET</span>
                      </div>
                      <p className="text-xs mt-1 leading-relaxed" style={{ color: G.boneDim }}>2 hours each window · Every single day · No action needed</p>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl border border-emerald-900/40 bg-emerald-950/15">
                    <p className="text-xs font-black text-emerald-400 mb-1">🌿 What Happens</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>You're moved to the <span className="text-green-300 font-semibold">Meadow zone</span> automatically. Four gathering nodes — Forest, Mountain, Quarry, Fishing — collect higher-tier materials every 10 seconds. Enemies spawn but are <span className="text-green-300 font-semibold">weakened to Level 5</span> for the full window, so they're trivial to kill while resources flow in.</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <div className="p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                    <p className="text-xs font-black mb-1" style={{ color: G.bone }}>📊 Header Reminder</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>A <span className="text-green-400 font-semibold">🌿 Meadow Window</span> badge always shows in the top bar — green when the window is open with a live countdown, gray with the time until the next window opens.</p>
                  </div>
                  <div className="p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                    <p className="text-xs font-black mb-1" style={{ color: G.bone }}>⚔️ After the Window</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>When the 2-hour window ends the game automatically moves you back to <span className="font-semibold" style={{ color: G.bright }}>Dark Woods</span> and enables AUTO combat. Your grind resumes instantly — no input needed.</p>
                  </div>
                  <div className="p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                    <p className="text-xs font-black mb-1" style={{ color: G.bone }}>🌙 Best Use</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>The midnight window is perfect for passive overnight gathering. Enable <span className="text-red-400 font-semibold">Shadow Mode</span>, set your monitor aside, and wake up to a stockpile of Meadow materials.</p>
                  </div>
                </div>
                <Tip>The Meadow Window is great paired with Shadow Mode — cast the shadow, let the gathering run silently in the dark, and check back after the window for your haul.</Tip>

                {/* ── Zone Tower ── */}
                <div id="guide-zonetower"><SectionTitle icon="🏰" color="text-indigo-300">Zone Tower — Per-Zone Permanent Upgrades</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  The <span className="text-indigo-300 font-semibold">Zone Tower</span> lets you permanently upgrade every zone individually. Upgrades apply only to the zone they're purchased in and stack indefinitely up to level 1,000. Costs scale with level — early levels are cheap gold only; higher levels require gathered materials.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  {[
                    { color: 'border-red-700/40 bg-red-900/10', tc: 'text-red-300', icon: '🛡', title: 'Enemy HP Reduction', desc: '−0.5% enemy HP per level. At Lv 100 enemies have half HP in that zone — massively speeds up kill quota grinding.' },
                    { color: 'border-yellow-700/40 bg-yellow-900/10', tc: 'text-yellow-300', icon: '💰', title: 'Gold Drop', desc: '+1% gold per kill per level. Costs Lumber-tier materials. Stack high to turn any zone into a gold farm.' },
                    { color: 'border-violet-700/40 bg-violet-900/10', tc: 'text-violet-300', icon: '✨', title: 'XP Gain', desc: '+1% XP per kill per level. Costs Stone-tier materials. Pair with an XP Elixir for dramatic level speed.' },
                    { color: 'border-pink-700/40 bg-pink-900/10', tc: 'text-pink-300', icon: '🎲', title: 'Drop Rate', desc: '+0.13% enemy drop chance per level. Gold-only cost. Boosts the chance that any kill drops a field material or rare item.' },
                  ].map(u => (
                    <div key={u.title} className={`p-2.5 rounded-xl border ${u.color}`}>
                      <p className={`text-xs font-black ${u.tc} mb-1`}>{u.icon} {u.title}</p>
                      <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>{u.desc}</p>
                    </div>
                  ))}
                </div>
                <Tip>Enemy HP Reduction is the highest-value upgrade early on — halving enemy HP in your current grind zone doubles your effective kill speed. Prioritise it before Gold or XP upgrades.</Tip>

                {/* ── Sky Fortress ── */}
                <div id="guide-skyfortress"><SectionTitle icon="🏰" color="text-sky-300">Sky Fortress</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Defeat the <span className="text-sky-300 font-semibold">Zone 12 Boss</span> to permanently unlock your <span className="text-sky-300 font-semibold">Sky Fortress</span> — your endgame stronghold. Upgrade it to higher levels using <span className="text-amber-300 font-semibold">Foundation Stones 🧱</span> from the Sky Fortress tab. Each upgrade unlocks a new name and increases your prestige.
                </p>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-sky-700/40 bg-sky-900/10">
                    <p className="text-xs font-black text-sky-300 mb-1">🏰 Foundation Stones</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Buy stones with gathered materials (one random resource per purchase). Stone cost scales with how many you've bought: 10K → 50K → 100K → 250K → 500K each.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/10">
                    <p className="text-xs font-black text-amber-300 mb-1">🧱 Stone Cost Tiers</p>
                    <div className="flex flex-col gap-0.5 mt-0.5">
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>0–99 bought</span><span className="text-amber-300 font-bold">10K each</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>100–499</span><span className="text-amber-300 font-bold">50K each</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>500–999</span><span className="text-amber-300 font-bold">100K each</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>1,000–1,999</span><span className="text-amber-300 font-bold">250K each</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>2,000+</span><span className="text-amber-300 font-bold">500K each</span></div>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl border border-violet-700/40 bg-violet-900/10">
                    <p className="text-xs font-black text-violet-300 mb-1">⚡ Bulk Buying</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Buy ×1, ×10, or ×100 Foundation Stones at once from the SF tab. The random resource is chosen fresh per purchase. Stock up during high-material gathering sessions.</p>
                  </div>
                </div>

                {/* ── The Pit ── */}
                <div id="guide-pit"><SectionTitle icon="💀" color="text-purple-300">The Pit &amp; Souls</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  The <span className="text-purple-300 font-semibold">Pit</span> is an endless survival gauntlet. Enemies drawn from your kill history spawn in waves — each wave is one level higher than the last. Survive as long as you can: every wave cleared earns <span className="text-purple-300 font-semibold">1 Soul 💀</span>. Die and the run ends — Souls are kept permanently.
                </p>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-purple-700/40 bg-purple-900/15">
                    <p className="text-xs font-black text-purple-300 mb-1">💀 Souls</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Earned 1 per wave in the Pit. Never lost on death. Also drops from rare enemies outside the Pit (20% chance, 1–4 souls).</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-fuchsia-700/40 bg-fuchsia-900/15">
                    <p className="text-xs font-black text-fuchsia-300 mb-1">⏱ 3 Runs / Day</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>You get 3 Pit entries per day. The counter resets at midnight. Use them wisely — go for your best wave.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/15">
                    <p className="text-xs font-black text-amber-300 mb-1">💡 Strategy</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Max your gear and ATK Surge before entering. The Pit scales infinitely — no zone bonuses apply inside.</p>
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-yellow-500/25 bg-yellow-500/8 mb-2">
                  <p className="text-xs font-black text-yellow-300 mb-1.5">⚡ Skip-to-Floor (Veteran Reward)</p>
                  <p className="text-xs leading-relaxed mb-2" style={{ color: G.boneDim }}>
                    Once you have proven yourself in the Pit, skip buttons appear next to the Enter button. Choosing a skip floor teleports you there immediately and credits <span className="font-semibold" style={{ color: '#fbbf24' }}>all souls for bypassed waves</span> — no XP or gold though; those still require killing enemies wave by wave.
                  </p>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-start gap-2 text-xs">
                      <span className="font-black w-24 flex-shrink-0" style={{ color: '#fbbf24' }}>Best: Wave 1,124</span>
                      <span style={{ color: G.boneDim }}>Unlocks ⚡ Wave 1,000 skip (+999 💀 souls credited at run start)</span>
                    </div>
                    <div className="flex items-start gap-2 text-xs">
                      <span className="font-black w-24 flex-shrink-0" style={{ color: '#fbbf24' }}>Best: Wave 6,302</span>
                      <span style={{ color: G.boneDim }}>Unlocks ⚡ Wave 1k / 2k / 3k / 4k / 5k / 6k skip buttons — credit up to 5,999 💀 souls instantly</span>
                    </div>
                  </div>
                </div>
                <Tip>Unlock the 💀 Souls tab by reaching Zone 4. The Pit pulls from enemies you have already killed — a bigger Hunter's DB means tougher (and more varied) waves.</Tip>

                {/* ── Titles ── */}
                <div id="guide-titles"><SectionTitle icon="🏆" color="text-yellow-300">Titles &amp; Bonding</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  There are <span className="text-yellow-300 font-semibold">{TITLES.length} Titles</span> to earn by hitting milestones — total kills, zone clears, deaths, rare enemy kills, Sky Fortress levels, Foundation Stones, Meadow node levels, crafting levels, items crafted, and more. Earning a title is permanent. <span className="font-semibold" style={{ color: G.bright }}>Bond</span> a title to steadily unlock its powerful permanent stat bonus. All title bonuses are <span className="text-green-300 font-semibold">3× their base values</span> — greatly rewarding consistent play.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="grid grid-cols-1 gap-2">
                    <div className="p-2.5 rounded-xl border border-yellow-700/40 bg-yellow-900/10">
                      <p className="text-xs font-black text-yellow-300 mb-1">🏆 Earning Titles</p>
                      <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Titles unlock automatically when you meet their requirements. Check the Titles tab to see all {TITLES.length} titles, your progress, and newly earned ones.</p>
                    </div>
                    <div className="p-2.5 rounded-xl border" style={{ borderColor: 'rgba(55,70,90,0.65)', background: G.rowBg }}>
                      <p className="text-xs font-black mb-1" style={{ color: G.bright }}>⚡ Bonding</p>
                      <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Bond one title at a time. Progress accrues while it stays bonded. Swap anytime — each title remembers its own bond progress independently.</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    <div className="p-2.5 rounded-xl border border-green-700/40 bg-green-900/10">
                      <p className="text-xs font-black text-green-300 mb-1">⏱ Bond Time</p>
                      <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Weaker titles bond in ~4 hours; powerful diamond titles take up to ~160 hours. Beyond Arena: <span className="font-semibold" style={{ color: G.bright }}>13h</span>. Void: <span className="font-semibold" style={{ color: G.bright }}>19h</span>.</p>
                    </div>
                    <div className="p-2.5 rounded-xl border border-violet-700/40 bg-violet-900/10">
                      <p className="text-xs font-black text-violet-300 mb-1">📌 Display Title</p>
                      <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Any earned title can be <span className="font-semibold" style={{ color: G.bright }}>pinned as your Display Title</span> — it appears under your name in the sidebar and header for all to see. Independent from bonding; pin any title you're proud of.</p>
                    </div>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/10 mb-2">
                  <p className="text-xs font-black text-amber-300 mb-1.5">💡 Bonus Power — What 3× Means</p>
                  <div className="grid grid-cols-3 gap-x-4 gap-y-0.5">
                    {[
                      ['ATK titles',   'e.g. +2 → +6 ATK'],
                      ['DEF titles',   'e.g. +5 → +15 DEF'],
                      ['HP titles',    'e.g. +100 → +300 HP'],
                      ['Gold %',       'e.g. 5% → 15% gold'],
                      ['XP %',         'e.g. 20% → 60% XP'],
                      ['Crit chance',  'e.g. 0.5% → 1.5%'],
                    ].map(([label, val]) => (
                      <div key={label} className="flex justify-between text-xs">
                        <span style={{ color: G.boneDim }}>{label}</span>
                        <span className="text-green-300 font-bold">{val}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <Tip>Bond high-tier diamond titles (Pit God, Void Sovereign, Arena Sovereign) for their ATK+gold combos — the 3× multiplier makes them game-changing for late-game progression.</Tip>

                {/* ── The Beyond ── */}
                <div id="guide-beyond"><SectionTitle icon="🌌" color="text-violet-300">The Beyond</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Beyond zones are <span className="text-violet-300 font-semibold">permanent special zones</span> that open after all 51 cursed lands are cleared. They are harder than anything in the main world and are accessible from the <span className="text-violet-300 font-semibold">🌌 The Beyond</span> tab.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-yellow-600/40 bg-yellow-900/10">
                    <p className="text-xs font-black text-yellow-300 mb-1">⚔ Combat Arena # 3J9-H88</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>A gladiatorial arena featuring legendary fighters — Furjo Renki, Gojentaka, and Giest Talok, Paliden of Iserak. Enemies start at level 500+. Extreme difficulty.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-violet-600/40 bg-violet-900/10">
                    <p className="text-xs font-black text-violet-300 mb-1">👁 The Void</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Home of <span className="text-violet-300 font-semibold">Tarvokna, the Void Lord</span> — a level 10,000 entity. The hardest challenge in the game. Prepare everything before entering.</p>
                  </div>
                </div>
                <Warn>Beyond zones have no kill quota — you fight the same legendary enemies indefinitely. Only players at the peak of progression should attempt them.</Warn>
                {/* ── Shadow Mode ── */}
                {/* ── Options & Display ── */}
                <div id="guide-options"><SectionTitle icon="⚙" color="text-slate-300">Options &amp; Display Settings</SectionTitle></div>
                <Tip>🖼 <span className="font-semibold" style={{ color: G.bone }}>BG Mode</span> — the <span className="font-semibold" style={{ color: G.bone }}>BG</span> button in the combat panel replaces the flashing enemy image with a still zone landscape. Combat continues unaffected. Use this if rapid image transitions cause discomfort. Available for Zones 1–14; higher zones show a plain backdrop.</Tip>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Open the <span className="font-semibold" style={{ color: G.bone }}>⚙ gear icon</span> in the top-right (or the Settings entry at the bottom of the sidebar) to access all display and combat UI toggles. Every setting is saved to your browser and persists between sessions.
                </p>
                <div className="grid grid-cols-2 gap-1.5 mb-2">
                  <StatRow label="Animations"       value="On / Off"  sub="All in-game motion & CSS anims" />
                  <StatRow label="Sounds"           value="On / Off"  sub="(coming soon)" />
                  <StatRow label="World Announcements" value="On / Off" sub="Server-wide event banners" />
                  <StatRow label="Floating Popups"  value="On / Off"  sub="Damage #s, level-up, drops, OMEGA" />
                  <StatRow label="Last Drop Card"   value="On / Off"  sub="Recent combat drop panel" />
                  <StatRow label="Node Spawns"      value="On / Off"  sub="Field-node cards in combat view" />
                </div>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-emerald-600/30 bg-emerald-950/20">
                    <p className="text-xs font-black text-emerald-300 mb-1">📊 Floating Popups OFF</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Silences every in-game overlay at once: damage numbers, CRIT / OMEGA banners, gather floats, level-up popups, rare-drop alerts, gem drop and craft-fail toasts. Useful when you want a clean screen during long AFK sessions.</p>
                  </div>
                  <div className="p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                    <p className="text-xs font-black mb-1" style={{ color: G.bone }}>💾 Save Game</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>The <span className="font-semibold" style={{ color: G.bone }}>💾 Save Game</span> button in Options triggers an immediate cloud save. Your progress is also auto-saved to the cloud every 60 seconds and locally on every action. The cloud save indicator in the top bar shows the last save time.</p>
                  </div>
                </div>
                <Tip>All toggles in Options persist per browser. If you switch devices your cloud save carries your progress but display preferences reset to their defaults.</Tip>

                {/* ── Shadow Mode ── */}
                <div id="guide-shadow"><SectionTitle icon="🌑" color="text-red-400">Shadow Mode — Relax &amp; Auto in the Dark</SectionTitle></div>
                <p className="text-xs mb-3 leading-relaxed" style={{ color: G.boneDim }}>
                  See the glowing <span className="text-red-400 font-semibold">🌑 Shadow button</span> fixed in the bottom-right corner of your screen? That's Shadow Mode. One tap plunges the entire game into near-total darkness — a deep black and dark gray shroud that dims everything on your monitor. The Shadow button itself stays fully lit with its eerie cosmic red glow, so you can always find it.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div className="p-2.5 rounded-xl border border-red-900/50 bg-red-950/20">
                    <p className="text-xs font-black text-red-400 mb-1">🌑 What It Does</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Casts a near-black overlay across the whole game — brightness drops to almost nothing, colors are desaturated to dark gray. Your screen becomes dramatically easier on your eyes. Great for late-night sessions or just vibing while the AUTO grind runs itself.</p>
                  </div>
                  <div className="p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                    <p className="text-xs font-black mb-1" style={{ color: G.bone }}>☀️ How to Use It</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Tap <span className="text-red-400 font-semibold">Shadow</span> to cast the darkness — the button switches to <span className="font-semibold" style={{ color: G.bone }}>Resume</span>. Tap again to lift the shadow and restore full brightness. The game keeps running underneath; AUTO attack, gathering, and all timers continue uninterrupted.</p>
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-red-900/40 bg-black/30 mb-2">
                  <p className="text-xs font-black text-red-300 mb-1.5">💡 The IHA Shadow Experience</p>
                  <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Enable AUTO attack, turn on Shadow Mode, sit back, and let IHAsolo do the grind for you — invisible in the dark, quietly slaying enemies, farming gold, and racking up kills. Check back whenever you like. Tap <span className="font-semibold" style={{ color: G.bone }}>Resume</span> to see your progress, then dive back into the shadows.</p>
                </div>
                <Tip>Shadow Mode is purely cosmetic — it doesn't pause or slow the game. Everything runs at full speed in the background. Perfect for AFK grinding during a long session or before bed.</Tip>

                {/* ── Premium / Gems ── */}
                <div id="guide-premium"><SectionTitle icon="💎" color="text-purple-300">Premium — Gems &amp; Bonus Upgrades</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Gems are IHAsolo's <span className="text-purple-300 font-semibold">rare premium currency</span>. They can be spent in the <span className="text-purple-300 font-semibold">💎 Premium</span> tab on permanent stat bonuses that stack for the lifetime of your character.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-purple-600/40 bg-purple-950/30">
                    <p className="text-xs font-black text-purple-300 mb-1">💰 Premium Gems</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Purchase directly in the Premium tab: <span className="text-purple-200 font-semibold">10 Gems for $1</span> or <span className="text-purple-200 font-semibold">120 Gems for $10</span>. Spend on any of the 16 permanent bonuses below.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-violet-700/40 bg-violet-950/30">
                    <p className="text-xs font-black text-violet-300 mb-1">🔮 Bound Gems (Free-to-Play)</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}><span className="text-violet-200 font-semibold">Bound Gems 🔮</span> are earned in-game: rare drops from combat kills, field node gathering, and Meadow gathering. They spend on the same 16 bonuses as Premium Gems — F2P players can reach the same caps, just more slowly.</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5 mb-2">
                  {[
                    { icon: '⚔️',    label: 'Attack',        desc: '+1% base ATK per 10 gems' },
                    { icon: '🛡️',    label: 'Defense',       desc: '+1% base DEF per 10 gems' },
                    { icon: '❤️',    label: 'Max HP',         desc: '+1% max HP per 10 gems' },
                    { icon: '💰',    label: 'Gold Gain',      desc: '+1% gold drops per 10 gems' },
                    { icon: '✨',    label: 'XP Gain',        desc: '+1% XP per 10 gems' },
                    { icon: '⚔️⚔️', label: 'Double Hit',     desc: '+1% chance to strike twice' },
                    { icon: '💥',    label: 'Crit Damage',    desc: '+1% crit multiplier per 10' },
                    { icon: '🎁',    label: 'Drop Chance',    desc: '+1% item drop chance per 10' },
                    { icon: '⚡',    label: 'Agility',        desc: '+1% agility per 10 gems' },
                    { icon: '🌲',    label: 'Forest Yield',   desc: '+1% forest gather per 10' },
                    { icon: '⛰️',   label: 'Mountain Yield', desc: '+1% mountain gather per 10' },
                    { icon: '🪨',    label: 'Quarry Yield',   desc: '+1% quarry gather per 10' },
                    { icon: '🎣',    label: 'Fishing Yield',  desc: '+1% fishing gather per 10' },
                    { icon: '⚒️',   label: 'Crafting XP',    desc: '+1% crafting XP per 10' },
                    { icon: '🌿',    label: 'Gathering XP',   desc: '+1% gathering XP per 10' },
                    { icon: '🌀',    label: 'Overflow XP',    desc: '+1% overflow XP per 10' },
                  ].map(b => (
                    <div key={b.label} className="flex items-start gap-1.5 p-2 rounded-lg border border-purple-800/30 bg-purple-950/20">
                      <span className="text-sm flex-shrink-0">{b.icon}</span>
                      <div>
                        <p className="text-[13px] font-bold text-purple-200">{b.label}</p>
                        <p className="text-[12px] leading-tight" style={{ color: G.boneDim }}>{b.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <Tip>Gem bonuses apply in real time — no restart needed. Double Hit fires a second full strike in the same combat tick. Drop Chance multiplies your potion drop rate on every kill.</Tip>

                {/* ── Next Update ── */}
                <div className="mt-4 rounded-2xl border border-violet-500/30 bg-violet-500/8 px-4 py-3">
                  <p className="text-xs font-black uppercase tracking-widest text-violet-300 mb-2">🚀 What's Coming Next</p>
                  <div className="flex flex-col gap-2">
                    {[
                      { icon: '🏆', label: 'Leaderboard Seasons', desc: 'Competitive seasons with exclusive title rewards for top-ranked players.' },
                      { icon: '🌍', label: 'Guild System', desc: 'Form guilds, tackle group challenges, and share resources with your crew.' },
                      { icon: '🗡️', label: 'Raid Bosses', desc: 'Massive multi-player boss encounters that require coordination to defeat.' },
                    ].map(f => (
                      <div key={f.label} className="flex items-start gap-2.5">
                        <span className="text-base flex-shrink-0 mt-0.5">{f.icon}</span>
                        <div>
                          <p className="text-sm font-black" style={{ color: G.bone }}>{f.label}</p>
                          <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>{f.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* ── Special Thanks ── */}
                <div className="mt-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 px-4 py-3">
                  <p className="text-xs font-black uppercase tracking-widest text-amber-400 mb-1">✨ Special Thanks</p>
                  <p className="text-xs leading-relaxed" style={{ color: G.bone }}>
                    A huge shoutout to <span className="font-bold text-amber-300">Flashy</span> for suggesting we mellow out the layout and streamline the UI — cleaner panels, a slimmer sidebar, and an overall much easier-on-the-eyes experience. Your feedback shaped how the game looks today. 🙏
                  </p>
                </div>

                {/* ── Footer ── */}
                <div className="mt-4 pt-3 border-t flex items-center gap-2" style={{ borderColor: 'rgba(74,98,120,0.25)' }}>
                  <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" className="w-4 h-4 opacity-40" />
                  <span className="text-xs" style={{ color: G.boneDim }}>IHAsolo Wiki · All content subject to change with game updates.</span>
                </div>

                {/* ── Reset Character ── */}
                <div className="mt-6 rounded-2xl border border-red-800/40 bg-red-950/20 px-4 py-4">
                  <p className="text-xs font-black uppercase tracking-widest text-red-400 mb-1">⚠ Danger Zone</p>
                  <p className="text-xs leading-relaxed mb-3" style={{ color: G.boneDim }}>
                    Permanently wipe <span className="font-bold" style={{ color: G.bone }}>all</span> character progress — levels, gear, kills, titles, souls, gold, and zone progress. This cannot be undone.
                  </p>

                  {guideResetStep === 0 && (
                    <button
                      onClick={() => setGuideResetStep(1)}
                      className="w-full py-2 rounded-xl text-xs font-bold border border-red-700/50 bg-red-900/20 text-red-400 hover:bg-red-900/40 transition-colors"
                    >
                      🗑 Reset Character
                    </button>
                  )}

                  {guideResetStep === 1 && (
                    <div className="flex flex-col gap-2">
                      <p className="text-sm font-black text-red-300 text-center">Are you sure? All progress will be permanently deleted.</p>
                      <div className="flex gap-2 mt-1">
                        <button
                          onClick={() => setGuideResetStep(0)}
                          className="flex-1 py-2 rounded-xl text-xs font-semibold border transition-colors" style={{ border: G.rowBdr, background: G.ash, color: G.boneDim }}
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => setGuideResetStep(2)}
                          className="flex-1 py-2 rounded-xl text-xs font-black border border-red-600/60 bg-red-900/40 text-red-300 hover:bg-red-800/60 transition-colors"
                        >
                          I'm Sure →
                        </button>
                      </div>
                    </div>
                  )}

                  {guideResetStep === 2 && (
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-red-600/50 bg-red-900/30">
                        <span className="text-xl">☠</span>
                        <p className="text-xs font-black text-red-200 leading-snug">
                          FINAL WARNING — this is irreversible.<br />Every byte of your character data will be wiped forever.
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setGuideResetStep(0)}
                          className="flex-1 py-2 rounded-xl text-xs font-semibold border transition-colors" style={{ border: G.rowBdr, background: G.ash, color: G.boneDim }}
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => { resetGame(); setGuideResetStep(0); }}
                          className="flex-1 py-2 rounded-xl text-xs font-black border border-red-500/70 bg-red-800/50 text-red-200 hover:bg-red-700/60 transition-colors"
                        >
                          ☠ Yes, Wipe Everything
                        </button>
                      </div>
                    </div>
                  )}
                </div>

              </div>
            </div>
          );
}
