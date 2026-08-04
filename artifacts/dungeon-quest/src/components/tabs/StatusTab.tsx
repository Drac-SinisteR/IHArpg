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
import { HunterDossierModal } from '../HunterDossierModal';

export function StatusTab() {
  const { state, dispatch: _dispatch, saveGame, resetGame, sessionSeconds, liveTotalTimePlayed } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);
  const { player, zone, maxZoneReached, targetEnemyName, masteryShields } = state;
  const [hunterTierModal, setHunterTierModal] = useState<number | null>(null);
  const weapon    = WEAPONS[player.equipment.weaponTier];
  const armor     = ARMORS[player.equipment.armorTier];
  const accessory = ACCESSORIES[player.equipment.accessoryTier];

          const fmtTime = (s: number) => {
            const h = Math.floor(s / 3600);
            const m = Math.floor((s % 3600) / 60);
            const sec = s % 60;
            return h > 0
              ? `${h}h ${m.toString().padStart(2,'0')}m ${sec.toString().padStart(2,'0')}s`
              : `${m}m ${sec.toString().padStart(2,'0')}s`;
          };

          // Stat math
          const wpnBonus  = weapon.attackBonus;
          const armBonus  = armor.defenseBonus;
          const accHp     = accessory.hpBonus;
          const totalAtk  = player.baseAttack + wpnBonus;
          const totalDef  = player.baseDefense + armBonus;
          const hpFromLvl = player.maxHp - accHp;

          // Error checks
          const checks = [
            { label: 'Attack math', ok: totalAtk === player.baseAttack + wpnBonus, detail: `${player.baseAttack} + ${wpnBonus} = ${totalAtk}` },
            { label: 'Defense math', ok: totalDef === player.baseDefense + armBonus, detail: `${player.baseDefense} + ${armBonus} = ${totalDef}` },
            { label: 'HP math', ok: player.maxHp === hpFromLvl + accHp, detail: `${hpFromLvl} + ${accHp} = ${player.maxHp}` },
            { label: 'Crit chance bounds', ok: player.critChance >= 0.05 && player.critChance <= 0.60, detail: `${(player.critChance*100).toFixed(1)}% (5–60% range)` },
            { label: 'Dodge bounds', ok: player.dodge >= 0.03 && player.dodge <= 0.40, detail: `${(player.dodge*100).toFixed(1)}% (3–40% range)` },
            { label: 'HP not over max', ok: player.hp <= player.maxHp, detail: `${fmtN(player.hp)} / ${fmtN(player.maxHp)}` },
            { label: 'Potions ≥ 0', ok: player.potions >= 0, detail: `${player.potions} potions` },
            { label: 'Gold ≥ 0', ok: player.gold >= 0, detail: `${fmtN(player.gold)}g` },
          ];
          const allOk = checks.every(c => c.ok);

          const Row = ({ label, base, bonus, total, baseLabel, bonusLabel, color }: { label: string; base: number; bonus: number; total: number; baseLabel: string; bonusLabel: string; color: string }) => (
            <div className="flex flex-col gap-0.5 px-3 py-2 rounded-lg" style={{ background: G.rowBg, border: G.rowBdr }}>
              <span className="text-xs uppercase tracking-wider font-bold" style={{ color: G.bone }}>{label}</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-sm" style={{ color: G.boneDim }}>{fmtN(base)}</span>
                <span className="text-xs" style={{ color: G.boneDim }}>{baseLabel}</span>
                <span className="text-sm" style={{ color: G.boneDim }}>+</span>
                <span className="text-sm" style={{ color: G.boneDim }}>{fmtN(bonus)}</span>
                <span className="text-xs" style={{ color: G.boneDim }}>{bonusLabel}</span>
                <span className="text-sm" style={{ color: G.boneDim }}>=</span>
                <span className={`text-base font-black tabular-nums ${color}`}>{fmtN(total)}</span>
              </div>
            </div>
          );

          const StatPill = ({ icon, label, value, color = '' }: { icon: string; label: string; value: string; color?: string }) => (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg" style={{ background: G.rowBg, border: G.rowBdr }}>
              <span className="text-base">{icon}</span>
              <span className="text-sm uppercase tracking-wide font-semibold flex-1" style={{ color: G.bone }}>{label}</span>
              <span className={`text-base font-bold tabular-nums ${color}`}>{value}</span>
            </div>
          );

          const maxZoneName = ZONES[maxZoneReached]?.name ?? 'Dark Woods';

          const selectedTier = state.selectedPotionTier ?? 0;
          const potionCounts = [
            player.potions,
            player.midPotions ?? 0,
            player.largePotions ?? 0,
            player.superPotions ?? 0,
          ];

          return (
            <><div className="flex flex-col gap-3">

              {/* ── Statistics ── */}
              <div>
                <div className="text-xs uppercase tracking-widest font-bold mb-2" style={{ color: G.bone }}>📊 Statistics</div>
                {(() => {
                  const bossKills = Object.values(state.zoneBossKillCount ?? {}).reduce((a, b) => a + b, 0);
                  const midBossKills = Object.entries(state.enemyKillCounts ?? {})
                    .filter(([name]) => name.endsWith(' Mid'))
                    .reduce((a, [, n]) => a + n, 0);
                  const rarityKills = Object.values(state.rarityKillCounts ?? {}).reduce((sum, byTier) => {
                    return sum + Object.values(byTier as Record<number, number>).reduce((a, b) => a + b, 0);
                  }, 0);
                  const normalKills = Math.max(0, player.totalKills - bossKills - midBossKills - rarityKills);

                  const fm = state.fieldMaterials ?? {};
                  const allDrops = [
                    ...FIELD_NODE_DROPS.forest, ...FIELD_NODE_DROPS.mountain,
                    ...FIELD_NODE_DROPS.quarry, ...FIELD_NODE_DROPS.fishing,
                  ];
                  const dropByKey = Object.fromEntries(allDrops.map(d => [d.key, d]));
                  const RARITY_ORDER = ['common','uncommon','rare','epic','very_rare','scarce','ultra_rare','mythic','ancient','legendary'];
                  const RARITY_LABEL: Record<string, string> = {
                    common:'Common', uncommon:'Uncommon', rare:'Rare', epic:'Epic',
                    very_rare:'Very Rare', scarce:'Scarce', ultra_rare:'Ultra Rare',
                    mythic:'Mythic', ancient:'Ancient', legendary:'Legendary',
                  };
                  const RARITY_CLR: Record<string, string> = {
                    common: G.boneDim, uncommon:'#4ade80', rare:'#60a5fa', epic:'#a78bfa',
                    very_rare:'#e879f9', scarce:'#f59e0b', ultra_rare:'#fb923c',
                    mythic:'#f87171', ancient:'#fde047', legendary: G.bone,
                  };
                  const dropTotals = RARITY_ORDER.map(r => ({
                    rarity: r, label: RARITY_LABEL[r], color: RARITY_CLR[r],
                    total: Object.entries(fm).reduce((s, [key, qty]) => dropByKey[key]?.rarity === r ? s + qty : s, 0),
                  })).filter(d => d.total > 0);

                  return (
                    <>
                      <div className="grid grid-cols-2 gap-1.5 mb-3">
                        <StatPill icon="💀" label="Total Kills"   value={fmtN(player.totalKills)}       color="#fbbf24" />
                        <StatPill icon="☠"  label="Deaths"        value={fmtN(state.totalDeaths ?? 0)} color="#f87171" />
                        <StatPill icon="⚔"  label="Normal Kills"  value={fmtN(normalKills)}             color={G.bone} />
                        <StatPill icon="✦"  label="Rarity Kills"  value={fmtN(rarityKills)}             color="#c084fc" />
                        <StatPill icon="🗡"  label="Mid-Boss Kills" value={fmtN(midBossKills)}           color="text-orange-400" />
                        <StatPill icon="👑" label="Boss Kills"     value={fmtN(bossKills)}              color="#facc15" />
                      </div>
                      {dropTotals.length > 0 && (
                        <div>
                          <div className="text-xs uppercase tracking-widest font-bold mb-1.5" style={{ color: G.boneDim }}>🌿 Gathered Materials (by Tier)</div>
                          <div className="grid grid-cols-2 gap-1">
                            {dropTotals.map(d => (
                              <div key={d.rarity} className="flex items-center justify-between px-2.5 py-1 rounded-lg" style={{ background: G.rowBg, border: G.rowBdr }}>
                                <span className="text-xs font-semibold" style={{ color: d.color }}>{d.label}</span>
                                <span className="text-sm font-black tabular-nums" style={{ color: d.color }}>{fmtN(d.total)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* ── Kills by Rarity Tier ── */}
                      {(() => {
                        const tkc = state.tierKillCounts ?? [];
                        const tierRows = RARITY_TIERS.map((rt, i) => ({ name: rt.name, emoji: rt.emoji, count: tkc[i] ?? 0, tierIdx: i })).filter(r => r.count > 0);
                        const TIER_HEX = ['#cbd5e1','#60a5fa','#4ade80','#2dd4bf','#67e8f9','#c084fc','#fb923c','#f472b6','#fbbf24','#fef08a','#fca5a5','#a5b4fc','#6ee7b7','#fef9c3','#c4b5fd','#fda4af','#bae6fd','#d9f99d','#f5d0fe','#fecdd3'];
                        if (!tierRows.length) return null;
                        return (
                          <div>
                            <div className="text-xs uppercase tracking-widest font-bold mb-1.5" style={{ color: G.boneDim }}>☠ Rare Enemy Kills (by Tier)</div>
                            <div className="grid grid-cols-2 gap-1">
                              {tierRows.map((r) => {
                                const hex = TIER_HEX[r.tierIdx] ?? G.boneDim;
                                const isElite = r.tierIdx >= 17; // T18 Godlike, T19 Omnipotent, T20 Apocalyptic
                                return (
                                  <div
                                    key={r.name}
                                    className={`flex items-center justify-between px-2.5 py-1 rounded-lg${isElite ? ' cursor-pointer select-none' : ''}`}
                                    style={{
                                      background: isElite ? `${hex}12` : G.rowBg,
                                      border: isElite ? `1px solid ${hex}55` : G.rowBdr,
                                      boxShadow: isElite ? `0 0 10px ${hex}22` : 'none',
                                      transition: 'box-shadow 0.15s',
                                    }}
                                    onClick={isElite ? () => setHunterTierModal(r.tierIdx) : undefined}
                                  >
                                    <span className="text-xs font-semibold flex items-center gap-1" style={{ color: hex }}>
                                      <span className="font-black opacity-60" style={{ fontSize: '10px' }}>T{r.tierIdx + 1}</span>
                                      {r.emoji} {r.name}
                                      {isElite && <span style={{ fontSize: '9px', fontWeight: 900, letterSpacing: '0.1em', opacity: 0.7, marginLeft: '2px', textTransform: 'uppercase' }}>· view</span>}
                                    </span>
                                    <span className="text-sm font-black tabular-nums" style={{ color: hex }}>{fmtN(r.count)}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}

                      {/* ── Gather Actions by Type ── */}
                      {(() => {
                        const gac = state.gatherActionCounts ?? { forest: 0, mountain: 0, quarry: 0, fishing: 0 };
                        const total = gac.forest + gac.mountain + gac.quarry + gac.fishing;
                        if (!total) return null;
                        const rows = [
                          { icon: '🌲', label: 'Forest',   count: gac.forest,   color: '#4ade80' },
                          { icon: '⛰️', label: 'Mountain', count: gac.mountain, color: '#94a3b8' },
                          { icon: '🪨', label: 'Quarry',   count: gac.quarry,   color: '#fb923c' },
                          { icon: '🎣', label: 'Fishing',  count: gac.fishing,  color: '#60a5fa' },
                        ];
                        return (
                          <div>
                            <div className="text-xs uppercase tracking-widest font-bold mb-1.5" style={{ color: G.boneDim }}>⛏ Gathering Actions (by Type)</div>
                            <div className="grid grid-cols-2 gap-1">
                              {rows.map(r => (
                                <div key={r.label} className="flex items-center justify-between px-2.5 py-1 rounded-lg" style={{ background: G.rowBg, border: G.rowBdr }}>
                                  <span className="text-xs font-semibold" style={{ color: r.color }}>{r.icon} {r.label}</span>
                                  <span className="text-sm font-black tabular-nums" style={{ color: r.color }}>{fmtN(r.count)}</span>
                                </div>
                              ))}
                              <div className="flex items-center justify-between px-2.5 py-1 rounded-lg col-span-2" style={{ background: G.rowBg, border: G.rowBdr }}>
                                <span className="text-xs font-semibold" style={{ color: G.bone }}>📊 Total</span>
                                <span className="text-sm font-black tabular-nums" style={{ color: G.bone }}>{fmtN(total)}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </>
                  );
                })()}
              </div>

              {/* ── Class Levels ── */}
              <div>
                <div className="text-xs uppercase tracking-widest font-bold mb-2" style={{ color: G.bone }}>🎯 Class Levels</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    { icon: '⚔',  label: 'Combat',   value: player.level,                           color: '#f59e0b' },
                    { icon: '👊', label: 'Rage',      value: state.rageLevel      ?? 1,              color: '#f87171' },
                    { icon: '🛡', label: 'Ironskin',  value: state.ironskinLevel  ?? 1,              color: '#93c5fd' },
                    { icon: '⚡', label: 'Burst',     value: state.burstLevel     ?? 1,              color: '#86efac' },
                    { icon: '🌀', label: 'Overflow',  value: state.overflowLevel  ?? 1,              color: '#fbbf24' },
                    { icon: '🌿', label: 'Forest',    value: state.meadowNodeLevel?.forest   ?? 1,   color: '#4ade80' },
                    { icon: '⛰', label: 'Mountain',  value: state.meadowNodeLevel?.mountain  ?? 1,  color: G.boneDim },
                    { icon: '🪨', label: 'Quarry',    value: state.meadowNodeLevel?.quarry   ?? 1,   color: '#fb923c' },
                    { icon: '🎣', label: 'Fishing',   value: state.meadowNodeLevel?.fishing  ?? 1,   color: '#60a5fa' },
                    { icon: '⚗', label: 'Alchemy',   value: (player.craftingSkills?.alchemy ?? player.craftingLevel ?? 1),  color: '#fb923c' },
                  ].map(({ icon, label, value, color }) => (
                    <div key={label} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg" style={{ background: G.rowBg, border: G.rowBdr }}>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm leading-none">{icon}</span>
                        <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: G.boneDim }}>{label}</span>
                      </div>
                      <span className="text-sm font-black tabular-nums" style={{ color }}>{fmtN(value)}</span>
                    </div>
                  ))}
                </div>
              </div>


              {/* ── Auto Potions ── */}
              {(() => {
                const autoPotOn   = state.autoPotionEnabled ?? false;
                const potOrder    = state.autoPotionOrder ?? 'highest';
                const potThresh   = state.autoPotionThreshold ?? 60;
                const totalPots   = potionCounts.reduce((a, b) => a + b, 0);
                const hpPct       = player.maxHp > 0 ? player.hp / player.maxHp : 1;
                const threshPct   = potThresh / 100;
                const triggering  = autoPotOn && hpPct < threshPct;

                return (
                  <div>
                    <div className="text-xs uppercase tracking-widest font-bold mb-2" style={{ color: G.bone }}>🧪 Auto Potions</div>

                    {/* Main toggle */}
                    <button
                      onClick={() => dispatch({ type: 'SET_AUTO_POTION', payload: { enabled: !autoPotOn } })}
                      className="w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all mb-2"
                      style={{
                        background:   autoPotOn ? 'rgba(52,211,153,0.15)' : 'rgba(15,23,42,0.6)',
                        border:       autoPotOn ? '1px solid rgba(52,211,153,0.55)' : '1px solid rgba(71,85,105,0.4)',
                        boxShadow:    autoPotOn ? '0 0 16px rgba(52,211,153,0.18)' : 'none',
                      }}
                    >
                      <div className="flex items-center gap-2.5">
                        <span style={{ fontSize: '20px' }}>🧪</span>
                        <div className="text-left">
                          <div className="text-sm font-black uppercase tracking-widest" style={{ color: autoPotOn ? '#6ee7b7' : G.boneDim }}>
                            {autoPotOn ? '⚡ AUTO POTIONS ON' : 'AUTO POTIONS OFF'}
                          </div>
                          <div className="text-xs" style={{ color: autoPotOn ? '#4ade80' : G.boneDim }}>
                            {autoPotOn
                              ? triggering
                                ? `⚠ Healing now — HP below ${potThresh}%`
                                : totalPots === 0
                                  ? 'No potions left to use'
                                  : `Will heal below ${potThresh}% HP · ${totalPots} potion${totalPots !== 1 ? 's' : ''} ready`
                              : 'Enable to auto-use potions when HP drops'}
                          </div>
                        </div>
                      </div>
                      {/* Toggle pill */}
                      <div
                        className="relative flex-shrink-0 rounded-full transition-all"
                        style={{
                          width: '44px', height: '24px',
                          background: autoPotOn ? 'rgba(52,211,153,0.7)' : 'rgba(71,85,105,0.4)',
                        }}
                      >
                        <div
                          className="absolute top-0.5 rounded-full transition-all"
                          style={{
                            width: '20px', height: '20px',
                            background: '#fff',
                            left: autoPotOn ? '22px' : '2px',
                            boxShadow: '0 1px 3px rgba(0,0,0,0.4)',
                          }}
                        />
                      </div>
                    </button>

                    {/* Settings rows — always visible so players know they exist */}
                    <div className="flex flex-col gap-1.5">

                      {/* Potion Order */}
                      <div
                        className="flex items-center justify-between px-3 py-2 rounded-lg"
                        style={{
                          background: 'rgba(15,23,42,0.5)',
                          border: '1px solid rgba(71,85,105,0.35)',
                          opacity: autoPotOn ? 1 : 0.45,
                        }}
                      >
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide" style={{ color: G.bone }}>Potion Order</div>
                          <div className="text-xs" style={{ color: G.boneDim }}>
                            {potOrder === 'highest' ? 'Super → Large → Mid → Small' : 'Small → Mid → Large → Super'}
                          </div>
                        </div>
                        <div className="flex items-center gap-0 rounded-lg overflow-hidden" style={{ border: '1px solid rgba(71,85,105,0.5)' }}>
                          {(['highest', 'lowest'] as const).map(opt => (
                            <button
                              key={opt}
                              onClick={() => dispatch({ type: 'SET_AUTO_POTION_ORDER', payload: { order: opt } })}
                              className="px-2.5 py-1 text-xs font-bold uppercase tracking-wide transition-all"
                              style={{
                                background:  potOrder === opt ? 'rgba(99,102,241,0.55)' : 'rgba(15,23,42,0.5)',
                                color:       potOrder === opt ? '#c7d2fe'               : G.boneDim,
                                borderRight: opt === 'highest' ? '1px solid rgba(71,85,105,0.5)' : 'none',
                              }}
                            >
                              {opt === 'highest' ? '⬆ High' : '⬇ Low'}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* HP Threshold */}
                      <div
                        className="flex items-center justify-between px-3 py-2 rounded-lg"
                        style={{
                          background: 'rgba(15,23,42,0.5)',
                          border: '1px solid rgba(71,85,105,0.35)',
                          opacity: autoPotOn ? 1 : 0.45,
                        }}
                      >
                        <div>
                          <div className="text-xs font-bold uppercase tracking-wide" style={{ color: G.bone }}>HP Trigger</div>
                          <div className="text-xs" style={{ color: G.boneDim }}>
                            Drinks 1 potion/sec when HP drops below threshold
                          </div>
                        </div>
                        <div className="flex items-center gap-0 rounded-lg overflow-hidden" style={{ border: '1px solid rgba(71,85,105,0.5)' }}>
                          {([60, 30] as const).map(pct => (
                            <button
                              key={pct}
                              onClick={() => dispatch({ type: 'SET_AUTO_POTION_THRESHOLD', payload: { threshold: pct } })}
                              className="px-2.5 py-1 text-xs font-bold uppercase tracking-wide transition-all"
                              style={{
                                background:  potThresh === pct ? 'rgba(245,158,11,0.5)'  : 'rgba(15,23,42,0.5)',
                                color:       potThresh === pct ? '#fcd34d'                : G.boneDim,
                                borderRight: pct === 60 ? '1px solid rgba(71,85,105,0.5)' : 'none',
                              }}
                            >
                              {pct}%
                            </button>
                          ))}
                        </div>
                      </div>

                    </div>
                  </div>
                );
              })()}

              {/* ── Potion Selector ── */}
              <div>
                <div className="text-xs uppercase tracking-widest font-bold mb-1.5" style={{ color: G.bone }}>🧪 Potion Selection</div>
                <div className="grid grid-cols-5 gap-1.5">
                  {/* Auto option */}
                  {(() => {
                    const isSelected = selectedTier === 0;
                    const total = potionCounts.reduce((a, b) => a + b, 0);
                    return (
                      <button
                        key="auto"
                        onClick={() => dispatch({ type: 'SET_POTION_TIER', payload: { tier: 0 } })}
                        className="flex flex-col items-center gap-0.5 px-1 py-2 rounded-lg border transition-all"
                        style={{
                          background: isSelected ? 'rgba(99,102,241,0.2)' : G.ash,
                          borderColor: isSelected ? 'rgba(99,102,241,0.7)' : 'rgba(71,85,105,0.4)',
                          boxShadow: isSelected ? '0 0 8px rgba(99,102,241,0.3)' : 'none',
                        }}
                      >
                        <span className="text-lg leading-none">⚡</span>
                        <span className="text-xs font-bold uppercase tracking-wide leading-tight mt-0.5" style={{ color: G.boneDim }}>Auto</span>
                        <span className="text-sm font-black tabular-nums text-indigo-300">{fmtN(total)}</span>
                        <span className="text-xs leading-tight" style={{ color: G.boneDim }}>best first</span>
                      </button>
                    );
                  })()}
                  {/* One button per tier */}
                  {POTION_TIERS.map((pt, i) => {
                    const count = potionCounts[i];
                    const isSelected = selectedTier === pt.tier;
                    const locked = player.level < pt.minLevel;
                    const tierColors: Record<number, { border: string; glow: string; text: string }> = {
                      1: { border: 'rgba(52,211,153,0.7)',  glow: 'rgba(52,211,153,0.3)',  text: 'text-emerald-300' },
                      2: { border: 'rgba(96,165,250,0.7)',  glow: 'rgba(96,165,250,0.3)',  text: 'text-blue-300'    },
                      3: { border: 'rgba(251,146,60,0.7)',  glow: 'rgba(251,146,60,0.3)',  text: 'text-orange-300'  },
                      4: { border: 'rgba(192,132,252,0.7)', glow: 'rgba(192,132,252,0.3)', text: 'text-purple-300'  },
                    };
                    const col = tierColors[pt.tier] ?? tierColors[1];
                    return (
                      <button
                        key={pt.tier}
                        onClick={() => !locked && dispatch({ type: 'SET_POTION_TIER', payload: { tier: pt.tier } })}
                        disabled={locked}
                        className="flex flex-col items-center gap-0.5 px-1 py-2 rounded-lg border transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                        style={{
                          background: isSelected ? `rgba(30,41,59,0.8)` : G.ash,
                          borderColor: isSelected ? col.border : 'rgba(71,85,105,0.4)',
                          boxShadow: isSelected ? `0 0 8px ${col.glow}` : 'none',
                        }}
                      >
                        <span className="text-lg leading-none">{pt.emoji}</span>
                        <span className="text-xs font-bold uppercase tracking-wide leading-tight mt-0.5 text-center" style={{ color: G.boneDim }}>
                          {pt.label.replace(' HP Potion', '').replace('HP Potion', 'HP')}
                        </span>
                        <span className={`text-sm font-black tabular-nums ${count > 0 ? col.text : ''}`}>{fmtN(count)}</span>
                        {locked
                          ? <span className="text-xs leading-tight" style={{ color: G.boneDim }}>Lv.{fmtN(pt.minLevel)}</span>
                          : <span className="text-xs leading-tight" style={{ color: G.boneDim }}>+{pt.restore >= 1000 ? `${pt.restore/1000}k` : pt.restore} HP</span>
                        }
                      </button>
                    );
                  })}
                </div>
                {selectedTier > 0 && potionCounts[selectedTier - 1] === 0 && (
                  <div className="mt-1.5 px-2 py-1 rounded bg-amber-900/30 border border-amber-600/30 text-xs text-amber-300">
                    ⚠ No {POTION_TIERS[selectedTier - 1]?.label}s — will auto-use best available
                  </div>
                )}
              </div>

              {/* ── Stat Breakdown ── */}
              <div>
                <div className="text-xs uppercase tracking-widest font-bold mb-1.5" style={{ color: G.bone }}>⚔ Stat Breakdown</div>
                <div className="grid grid-cols-2 gap-2">
                  <Row label="Attack" base={player.baseAttack} bonus={wpnBonus} total={totalAtk} baseLabel="from leveling" bonusLabel={weapon.name} color="#fbbf24" />
                  <Row label="Defense" base={player.baseDefense} bonus={armBonus} total={totalDef} baseLabel="from leveling" bonusLabel={armor.name} color={G.bright} />
                  <Row label="Max HP" base={hpFromLvl} bonus={accHp} total={player.maxHp} baseLabel="from leveling" bonusLabel={accessory.tier > 0 ? accessory.name : 'no accessory'} color="text-emerald-400" />
                  <div className="flex flex-col gap-1 px-3 py-2 rounded-lg" style={{ background: G.rowBg, border: G.rowBdr }}>
                    <span className="text-xs uppercase tracking-wider font-bold" style={{ color: G.bone }}>Speed &amp; Luck</span>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-0.5">
                      <span className="text-xs" style={{ color: G.boneDim }}>⚡ Agility</span>
                      <span className="text-sm font-bold text-emerald-300 tabular-nums">{player.agility ?? 3}</span>
                      <span className="text-xs" style={{ color: G.boneDim }}>💨 Dodge</span>
                      <span className="text-sm font-bold tabular-nums" style={{ color: G.bright }}>{((player.dodge ?? 0.03) * 100).toFixed(1)}%</span>
                      <span className="text-xs" style={{ color: G.boneDim }}>🎯 Crit</span>
                      <span className="text-sm font-bold text-yellow-300 tabular-nums">{((player.critChance ?? 0.05) * 100).toFixed(1)}%</span>
                      <span className="text-xs" style={{ color: G.boneDim }}>💥 Crit ×</span>
                      <span className="text-sm font-bold text-orange-300 tabular-nums">×{(player.critDamage ?? 1.5).toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Gathering Skills (moved to Skills tab) ── */}
              {false && <div>
                <div className="text-xs uppercase tracking-widest font-bold mb-2" style={{ color: '#c9a227' }}>🌿 Gathering Skills</div>
                <div className="grid grid-cols-2 gap-2">
                  {(['forest', 'mountain', 'quarry', 'fishing'] as const).map(nodeType => {
                    const nInfo   = GATHER_NODE_INFO[nodeType];
                    const lvl     = (state.meadowNodeLevel ?? {})[nodeType] ?? 1;
                    const xp      = (state.meadowNodeXp   ?? {})[nodeType] ?? 0;
                    const xpReq   = Math.floor(41 * Math.pow(2, lvl - 1));
                    const xpPct   = Math.min(100, (xp / xpReq) * 100);
                    const drops   = FIELD_NODE_DROPS[nodeType];
                    const discovered = state.discoveredMaterials ?? [];
                    const foundDrops = drops.filter(d => discovered.includes(d.key));
                    const remaining  = drops.length - foundDrops.length;
                    return (
                      <div key={nodeType} className="flex flex-col gap-2 px-3 py-2.5 rounded-xl" style={{ background: G.rowBg, border: `1px solid ${nInfo.color}30` }}>
                        {/* Header */}
                        <div className="flex items-center gap-2">
                          <span style={{ fontSize: '20px', filter: `drop-shadow(0 0 6px ${nInfo.color})`, lineHeight: 1 }}>{nInfo.emoji}</span>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-black uppercase tracking-wide leading-none" style={{ color: nInfo.color }}>{nInfo.label}</div>
                            <div className="text-xs leading-none mt-0.5" style={{ color: G.boneDim }}>Gathering</div>
                          </div>
                          <div className="flex flex-col items-end">
                            <span className="text-base font-black tabular-nums leading-none" style={{ color: nInfo.color }}>Lv.{lvl}</span>
                          </div>
                        </div>

                        {/* XP bar */}
                        <div>
                          <div className="flex justify-between text-xs mb-0.5" style={{ color: G.boneDim }}>
                            <span>XP to next</span>
                            <span className="tabular-nums">{xp} / {xpReq}</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                            <div className="h-full rounded-full transition-all duration-500"
                              style={{ width: `${xpPct}%`, background: `linear-gradient(90deg, ${nInfo.color}88, ${nInfo.color})` }} />
                          </div>
                        </div>

                        {/* Discovered drops */}
                        {foundDrops.length > 0 ? (
                          <div className="flex flex-col gap-0.5">
                            <div className="text-xs uppercase tracking-widest font-bold mb-0.5" style={{ color: G.boneDim }}>Drops found</div>
                            {foundDrops.map(d => (
                              <div key={d.key} className="flex items-center justify-between">
                                <span className="text-xs font-bold truncate" style={{ color: d.color }}>{d.emoji} {d.label}</span>
                                <span className="text-xs tabular-nums font-bold ml-1 flex-shrink-0" style={{ color: G.boneDim }}>{FIELD_DROP_RATES[d.rarity]}</span>
                              </div>
                            ))}
                            {remaining > 0 && (
                              <div className="text-xs italic mt-0.5" style={{ color: G.boneDim }}>+{remaining} undiscovered…</div>
                            )}
                          </div>
                        ) : (
                          <div className="text-xs italic" style={{ color: G.pos }}>Gather from this node to reveal drops</div>
                        )}

                        {/* Tower upgrade bonuses for this node */}
                        {(() => {
                          const mUpg = (state.zoneUpgrades ?? {})[12] ?? {};
                          const baseLv = (mUpg[`${nodeType}_base`] ?? 0) as number;
                          const twinLv = (mUpg[`${nodeType}_twin`] ?? 0) as number;
                          const zerkLv = (mUpg[`${nodeType}_zerk`] ?? 0) as number;
                          const veinLv = (mUpg[`${nodeType}_vein`] ?? 0) as number;
                          const any = baseLv + twinLv + zerkLv + veinLv > 0;
                          return (
                            <div className="border-t pt-1.5" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                              {any ? (
                                <div className="grid grid-cols-2 gap-x-1.5 gap-y-0.5">
                                  {baseLv > 0 && <div className="text-xs font-bold" style={{ color: '#4ade80' }}>🌾 +{baseLv * 5}% yield</div>}
                                  {twinLv > 0 && <div className="text-xs font-bold" style={{ color: '#fbbf24' }}>⚡ {(twinLv * 0.5).toFixed(1)}% twin</div>}
                                  {zerkLv > 0 && <div className="text-xs font-bold" style={{ color: '#f97316' }}>🔥 {(zerkLv * 0.3).toFixed(1)}% rush</div>}
                                  {veinLv > 0 && <div className="text-xs font-bold" style={{ color: '#a78bfa' }}>💎 +{(veinLv * 0.5).toFixed(1)}% rare</div>}
                                </div>
                              ) : (
                                <div className="text-xs italic" style={{ color: G.boneDim }}>No tower upgrades yet — visit Tower tab</div>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })}
                </div>
              </div>}

              {/* ── Crafting Skill (moved to Skills tab) ── */}
              {false && <div>
                <div className="text-xs uppercase tracking-widest font-bold mb-2" style={{ color: '#fb923c' }}>⚗ Crafting Skill</div>
                {(() => {
                  const cLvl = player.craftingLevel ?? 1;
                  const cXp  = player.craftingXp    ?? 0;
                  const xpNeeded = cLvl * 50;
                  const pct = Math.min(100, (cXp / xpNeeded) * 100);
                  return (
                    <div className="flex flex-col gap-2 px-3 py-2.5 rounded-xl" style={{ background: G.rowBg, border: '1px solid rgba(251,146,60,0.25)' }}>
                      <div className="flex items-center gap-2">
                        <span style={{ fontSize: '20px', filter: 'drop-shadow(0 0 6px #fb923c)', lineHeight: 1 }}>⚗</span>
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-black uppercase tracking-wide leading-none" style={{ color: '#fb923c' }}>Alchemy</div>
                          <div className="text-xs leading-none mt-0.5" style={{ color: G.boneDim }}>Crafting</div>
                        </div>
                        <div className="flex flex-col items-end">
                          <span className="text-base font-black tabular-nums leading-none" style={{ color: '#fb923c' }}>Lv.{cLvl}</span>
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-0.5" style={{ color: G.boneDim }}>
                          <span>XP to next level</span>
                          <span className="tabular-nums">{Math.floor(cXp)} / {xpNeeded}</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                          <div className="h-full rounded-full transition-all duration-500"
                            style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #c2410cc0, #fb923c)' }} />
                        </div>
                      </div>
                      {(() => {
                        const failPct    = Math.max(0, 25 - (cLvl - 1) * 0.01);
                        const upgradePct = (cLvl - 1) * 0.01;
                        return (
                          <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-xs" style={{ color: G.boneDim }}>
                            <span>💥 Fail chance</span>
                            <span className="tabular-nums font-bold text-right" style={{ color: '#f87171' }}>{failPct.toFixed(2)}%</span>
                            <span>✨ Bonus tier chance</span>
                            <span className="tabular-nums font-bold text-right" style={{ color: '#fbbf24' }}>{upgradePct.toFixed(2)}%</span>
                          </div>
                        );
                      })()}
                    </div>
                  );
                })()}
              </div>}

              {/* ── Crafted Equipment ── */}
              {(() => {
                const ce = (state.craftedEquipment ?? {}) as Record<string, { typeId: string; tier: number } | undefined>;
                const slotOrder: CraftedGearSlot[] = ['weapon', 'armor', 'ring', 'necklace', 'talisman'];
                const slotMeta: Record<CraftedGearSlot, { label: string; emoji: string; color: string }> = {
                  weapon:   { label: 'Weapon',   emoji: '⚔️',  color: '#fb923c' },
                  armor:    { label: 'Armor',    emoji: '🛡️',  color: '#60a5fa' },
                  ring:     { label: 'Ring',     emoji: '💍',  color: '#a78bfa' },
                  necklace: { label: 'Necklace', emoji: '📿',  color: '#f472b6' },
                  talisman: { label: 'Talisman', emoji: '🔮',  color: '#34d399' },
                };
                const statMeta: Record<string, { label: string; color: string }> = {
                  atk:        { label: 'ATK',       color: '#fb923c' },
                  def:        { label: 'DEF',       color: '#60a5fa' },
                  hp:         { label: 'HP',        color: '#4ade80' },
                  critChance: { label: 'Crit%',     color: '#f87171' },
                  critDamage: { label: 'CritDmg',   color: '#fbbf24' },
                  xpBonus:    { label: 'XP%',       color: '#a78bfa' },
                  goldBonus:  { label: 'Gold%',     color: '#fbbf24' },
                  dodge:      { label: 'Dodge',     color: '#67e8f9' },
                  healOnKill: { label: 'Lifesteal', color: '#f9a8d4' },
                };
                const tierRom = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'];
                const fmtPct = (val: number) => {
                  const pct = val * 100;
                  const r = Math.round(pct);
                  return `+${r > 0 ? r : pct.toFixed(1)}%`;
                };
                const fmtStat = (key: string, val: number) =>
                  ['critChance','critDamage','xpBonus','goldBonus','dodge','healOnKill'].includes(key)
                    ? fmtPct(val)
                    : `+${fmtN(Math.round(val))}`;

                const equippedCount = slotOrder.filter(s => ce[s] != null).length;

                // Aggregate totals across all slots
                const totals: Record<string, number> = {};
                for (const slot of slotOrder) {
                  const eq = ce[slot];
                  if (!eq) continue;
                  const def = getGearDef(slot, eq.typeId, eq.tier);
                  if (!def) continue;
                  for (const [k, v] of Object.entries(def.stats)) {
                    if (typeof v === 'number' && v !== 0) totals[k] = (totals[k] ?? 0) + (v as number);
                  }
                }

                return (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="text-xs uppercase tracking-widest font-bold" style={{ color: G.bone }}>⚒️ Crafted Equipment</div>
                      {equippedCount > 0 && (
                        <span className="text-xs font-black px-1.5 py-px rounded-full"
                          style={{ background: 'rgba(74,222,128,0.12)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.2)' }}>
                          {equippedCount}/5
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1.5">
                      {slotOrder.map(slot => {
                        const meta = slotMeta[slot];
                        const eq   = ce[slot];
                        const def  = eq ? getGearDef(slot, eq.typeId, eq.tier) : null;

                        if (!def || !eq) {
                          return (
                            <div key={slot} className="flex items-center gap-2 px-3 py-1.5 rounded-lg"
                              style={{ background: G.ashDim, border: G.rowBdr }}>
                              <span className="text-base leading-none opacity-25">{meta.emoji}</span>
                              <span className="text-xs italic" style={{ color: G.boneDim, opacity: 0.5 }}>
                                {meta.label} — empty
                              </span>
                            </div>
                          );
                        }

                        const tierLabel = tierRom[eq.tier - 1] ?? `T${eq.tier}`;
                        const stats = Object.entries(def.stats).filter(([, v]) => typeof v === 'number' && (v as number) !== 0);

                        return (
                          <div key={slot} className="rounded-lg px-3 py-2"
                            style={{
                              background: `${meta.color}08`,
                              border: `1px solid ${meta.color}25`,
                              borderLeft: `3px solid ${meta.color}90`,
                            }}>
                            {/* Name row */}
                            <div className="flex items-center gap-1.5 mb-1.5">
                              <span className="text-sm leading-none flex-shrink-0">{meta.emoji}</span>
                              <span className="text-sm font-bold flex-1 leading-tight truncate" style={{ color: meta.color }}>
                                {def.name}
                              </span>
                              <span className="text-[12px] font-black flex-shrink-0 px-1.5 py-px rounded"
                                style={{ background: `${meta.color}1a`, color: meta.color }}>
                                {tierLabel}
                              </span>
                            </div>
                            {/* Stat rows */}
                            <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
                              {stats.map(([k, v]) => {
                                const sm = statMeta[k];
                                if (!sm) return null;
                                return (
                                  <div key={k} className="flex items-center justify-between">
                                    <span className="text-[12px] uppercase tracking-wider" style={{ color: G.boneDim }}>
                                      {sm.label}
                                    </span>
                                    <span className="text-[13px] font-black tabular-nums" style={{ color: sm.color }}>
                                      {fmtStat(k, v as number)}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Total bonuses summary */}
                    {equippedCount > 0 && Object.keys(totals).length > 0 && (
                      <div className="mt-2 px-3 py-2 rounded-lg"
                        style={{ background: G.rowBg, border: G.rowBdr }}>
                        <div className="text-[12px] font-black uppercase tracking-widest mb-1.5" style={{ color: G.bone }}>
                          Total from all gear
                        </div>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-0.5">
                          {Object.entries(totals).map(([k, v]) => {
                            const sm = statMeta[k];
                            if (!sm) return null;
                            return (
                              <div key={k} className="flex items-center justify-between">
                                <span className="text-[12px] uppercase tracking-wider" style={{ color: G.boneDim }}>
                                  {sm.label}
                                </span>
                                <span className="text-[13px] font-black tabular-nums" style={{ color: sm.color }}>
                                  {fmtStat(k, v)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {equippedCount === 0 && (
                      <p className="text-xs italic mt-1" style={{ color: G.boneDim }}>
                        No crafted gear equipped — visit the ⚗️ Crafting tab to forge and equip gear.
                      </p>
                    )}
                  </div>
                );
              })()}

              {/* ── Lifetime & Session ── */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="text-xs uppercase tracking-widest font-bold mb-1.5" style={{ color: G.bone }}>📜 Lifetime</div>
                  <div className="flex flex-col gap-1">
                    <StatPill icon="💀" label="Kills" value={fmtN(player.totalKills)} color="#fbbf24" />
                    <StatPill icon="☠" label="Deaths" value={fmtN(state.totalDeaths)} color="#f87171" />
                    <StatPill icon="👑" label="Best zone" value={maxZoneName} color={G.bright} />
                    <StatPill icon="💎" label="Souls" value={fmtN(state.souls)} color="#c084fc" />
                    <StatPill icon="🏆" label="Best kills" value={fmtN(state.recordKillsInZone)} color="#facc15" />
                  </div>
                </div>
                <div>
                  <div className="flex flex-col gap-1">
                    <StatPill icon="🗡" label="Zone" value={getZoneName(zone.zoneId)} color={G.bone} />
                    <StatPill icon="🧪" label="Potions" value={String(player.potions)} color={G.pos} />
                    <StatPill icon="💰" label="Gold" value={fmtN(player.gold)} color="#fbbf24" />
                  </div>
                </div>
              </div>

              {/* ── Mastery Marks (per-enemy) ── */}
              {(() => {
                const pools   = state.masteryMarkPools      ?? {};
                const allocs  = state.masteryMarkAllocations ?? {};
                const shields = state.masteryShields         ?? {};

                // Collect every enemy that has marks to spend or existing allocations
                const enemyNames = [...new Set([
                  ...Object.keys(pools).filter(n => (pools[n] ?? 0) > 0),
                  ...Object.keys(allocs).filter(n => {
                    const a = allocs[n];
                    return a && (a.xp > 0 || a.gold > 0 || a.hp > 0 || a.shield > 0);
                  }),
                  ...Object.keys(shields).filter(n => (shields[n] ?? 0) > 0),
                ])].sort();

                if (enemyNames.length === 0) return null;

                const totalAvail   = Object.values(pools).reduce((s, n) => s + (n ?? 0), 0);
                const totalHpMarks = Object.values(allocs).reduce((s, a) => s + (a?.hp ?? 0), 0);

                type Cat = 'xp' | 'gold' | 'hp' | 'shield';
                const buckets: { cat: Cat; icon: string; label: string }[] = [
                  { cat: 'xp',    icon: '⭐', label: 'XP'     },
                  { cat: 'gold',  icon: '💰', label: 'Gold'   },
                  { cat: 'hp',    icon: '💔', label: 'Foe −1%' },
                  { cat: 'shield',icon: '🛡', label: 'Shield' },
                ];

                return (
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="text-xs uppercase tracking-widest text-amber-500 font-bold">⚜ Mastery Marks</div>
                      {totalAvail > 0 && (
                        <span className="text-xs font-black text-amber-300 bg-amber-900/60 border border-amber-500/50 px-2 py-0.5 rounded-full animate-pulse">
                          {totalAvail} to spend
                        </span>
                      )}
                    </div>
                    <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                      Marks are earned per enemy (every 50,000 kills). Each mark can only be spent on the enemy it came from — boosting XP/Gold when fighting it, adding a death shield against it, or reducing that enemy's HP by 1% when it spawns.
                    </p>
                    <div className="flex flex-col gap-2">
                      {enemyNames.map(name => {
                        const avail = pools[name] ?? 0;
                        const a = allocs[name] ?? { xp: 0, gold: 0, hp: 0, shield: 0 };
                        const shieldCount = shields[name] ?? 0;

                        return (
                          <div key={name} className="rounded-xl border px-3 py-2.5" style={{ background: avail > 0 ? 'rgba(120,53,15,0.15)' : G.ash, border: avail > 0 ? '1px solid rgba(180,120,30,0.4)' : G.rowBdr }}>
                            {/* Header row */}
                            <div className="flex items-center gap-2 mb-2">
                              <span className="text-amber-500 text-sm leading-none">⚜</span>
                              <span className="text-sm font-bold flex-1 truncate" style={{ color: G.bone }}>{name}</span>
                              {avail > 0 ? (
                                <span className="text-xs font-black text-amber-300 bg-amber-900/60 border border-amber-600/40 px-1.5 py-0.5 rounded-full">
                                  {avail} mark{avail !== 1 ? 's' : ''}
                                </span>
                              ) : (
                                <span className="text-xs" style={{ color: G.boneDim }}>all spent</span>
                              )}
                            </div>

                            {/* 4 allocation buttons */}
                            <div className="grid grid-cols-4 gap-1">
                              {buckets.map(({ cat, icon, label }) => {
                                const curVal = cat === 'shield' ? shieldCount : (a[cat] ?? 0);
                                const hpCapped = cat === 'hp' && totalHpMarks >= 60;
                                const canPlace = avail > 0 && !hpCapped;

                                let valueLabel = '';
                                if (cat === 'xp')     valueLabel = a.xp    > 0 ? `+${a.xp}%`    : '—';
                                if (cat === 'gold')   valueLabel = a.gold  > 0 ? `+${a.gold}%`  : '—';
                                if (cat === 'hp')     valueLabel = a.hp    > 0 ? `−${a.hp}%`    : '—';
                                if (cat === 'shield') valueLabel = shieldCount > 0 ? `×${shieldCount}` : (a.shield > 0 ? 'spent' : '—');

                                const valueColor =
                                  cat === 'hp'     && a.hp    > 0 ? 'text-red-400'
                                : cat === 'shield' && shieldCount > 0 ? 'text-amber-300 font-bold'
                                : curVal          > 0 ? 'text-emerald-400'
                                : G.boneDim;

                                return (
                                  <button
                                    key={cat}
                                    onClick={() => dispatch({ type: 'ALLOCATE_MASTERY_MARK', payload: { enemyName: name, category: cat } })}
                                    disabled={!canPlace}
                                    title={
                                      hpCapped ? 'Enemy HP reduction capped at −60%'
                                      : avail <= 0 ? 'No marks available for this enemy'
                                      : `Place 1 mark → ${label}`
                                    }
                                    className={`flex flex-col items-center gap-0.5 py-2 px-1 rounded-lg border text-center transition-all ${
                                      canPlace
                                        ? cat === 'hp'
                                          ? 'bg-red-950/30 border-red-800/40 hover:bg-red-900/40 active:scale-95 cursor-pointer'
                                          : ''
                                        : ' cursor-not-allowed opacity-60'
                                    }`}
                                  >
                                    <span className="text-sm leading-none">{icon}</span>
                                    <span className="text-xs font-semibold mt-0.5" style={{ color: G.boneDim }}>{label}</span>
                                    <span className={`text-xs tabular-nums ${valueColor}`}>{valueLabel}</span>
                                    {canPlace && (
                                      <span className="text-xs text-amber-600 font-bold">+ place</span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Progress to next mark across all enemies */}
                    {(() => {
                      const top = Object.entries(state.enemyKillCounts ?? {})
                        .map(([n, k]) => {
                          const rem = (k as number) % 50_000;
                          return { name: n, toNext: 50_000 - rem, pct: Math.min(100, rem / 50_000 * 100) };
                        })
                        .filter(e => e.toNext < 50_000)
                        .sort((a, b) => a.toNext - b.toNext)[0];
                      if (!top) return null;
                      return (
                        <div className="flex items-center gap-2 mt-1 px-2 py-1.5 rounded-lg" style={{ background: G.ash, border: G.rowBdr }}>
                          <span className="text-xs flex-shrink-0" style={{ color: G.boneDim }}>Next mark:</span>
                          <span className="text-xs font-semibold flex-1 truncate" style={{ color: G.boneDim }}>{top.name}</span>
                          <div className="w-20 h-1.5 rounded-full overflow-hidden flex-shrink-0" style={{ background: 'rgba(255,255,255,0.06)' }}>
                            <div className="h-full rounded-full bg-amber-500/70" style={{ width: `${top.pct}%` }} />
                          </div>
                          <span className="text-xs flex-shrink-0" style={{ color: G.boneDim }}>{fmtN(top.toNext)} left</span>
                        </div>
                      );
                    })()}
                  </div>
                );
              })()}

              {/* ── Integrity Checks ── */}
              <div>
                <div className={`text-xs uppercase tracking-widest font-bold mb-1.5 ${allOk ? 'text-emerald-500' : 'text-red-400'}`}>
                  {allOk ? '✅ Integrity Checks — All Pass' : '⚠ Integrity Checks — Issues Found'}
                </div>
                <div className="flex flex-col gap-0.5">
                  {checks.map(c => (
                    <div key={c.label} className="flex items-center gap-2 px-2.5 py-1 rounded-md text-sm" style={{ background: c.ok ? 'rgba(5,46,22,0.3)' : 'rgba(69,10,10,0.5)', border: c.ok ? '1px solid rgba(21,128,61,0.3)' : '1px solid rgba(185,28,28,0.5)' }}>
                      <span className="flex-shrink-0">{c.ok ? '✓' : '✗'}</span>
                      <span className={`flex-1 font-semibold ${c.ok ? 'text-emerald-400' : 'text-red-300'}`}>{c.label}</span>
                      <span className="tabular-nums font-mono" style={{ color: c.ok ? G.boneDim : '#fca5a5', fontWeight: c.ok ? 'normal' : 'bold' }}>{c.detail}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── Titles Teaser ── */}
              <div className="px-3 py-2 rounded-lg border border-dashed border-yellow-700/40 bg-yellow-950/20 text-center">
                <span className="text-xs text-yellow-500">🏆 {(state.earnedTitles ?? []).length} / {TITLES.length} Titles Earned — see the Titles tab!</span>
              </div>

            </div>
            {hunterTierModal !== null && (
              <HunterDossierModal tidx={hunterTierModal} onClose={() => setHunterTierModal(null)} />
            )}
            </>
          );
}
