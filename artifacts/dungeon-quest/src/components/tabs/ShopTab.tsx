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

export function ShopTab() {
  const { state, dispatch: _dispatch, saveGame, resetGame, sessionSeconds, liveTotalTimePlayed } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);
  const { player, zone, maxZoneReached, targetEnemyName, masteryShields } = state;
  const weapon    = WEAPONS[player.equipment.weaponTier];
  const armor     = ARMORS[player.equipment.armorTier];
  const accessory = ACCESSORIES[player.equipment.accessoryTier];
  const upgradeLastFiredRef = useRef<Record<number, number>>({});

          const today = new Date().toISOString().split('T')[0];
          const pitResetDay   = today !== state.pitCrystalResetDate;
          const pitBuysToday  = pitResetDay ? 0 : (state.pitCrystalBuysToday ?? 0);
          const pitCrystalsHeld = state.pitCrystals ?? 0;
          const pitCost       = player.level >= 500 ? 25_000_000 : player.level >= 100 ? 10_000_000 : 1_000_000;
          const pitMaxed      = pitCrystalsHeld >= 20;
          const pitLimitReached = pitBuysToday >= 5;
          const zerkActive    = !!(state.zerkExpiry && state.zerkExpiry > Date.now());
          const zerkResetDay  = today !== state.zerkResetDate;
          const zerkBuysToday = zerkResetDay ? 0 : (state.zerkBuysToday ?? 0);
          const zerkCost      = player.level >= 500 ? 5_000_000 : player.level >= 100 ? 2_000_000 : 500_000;
          const zerkLimitReached = zerkBuysToday >= 5;

          const TIER_ACCENTS = ['#34d399', '#60a5fa', '#fb923c', '#c084fc'];


          return (
            <div className="flex flex-col gap-0">

              {/* ── Command header ── */}
              <div style={{ background: 'rgba(6,8,14,0.99)', borderBottom: '1px solid rgba(74,98,120,0.5)' }}>
                <div className="flex items-center gap-3 px-3 py-1.5 flex-wrap">
                  <span className="text-sm font-black text-amber-400">🏪 Shop</span>
                  <span className="text-sm font-black tabular-nums text-amber-400">💰 {fmtN(player.gold)}</span>
                  {pitCrystalsHeld > 0 && <span className="text-sm font-bold tabular-nums" style={{ color: G.bright }}>💎 {pitCrystalsHeld} crystal{pitCrystalsHeld !== 1 ? 's' : ''}</span>}
                  {zerkActive && <span className="text-sm font-bold text-red-400 animate-pulse">⚡ Berserk Active</span>}
                  <span className="ml-auto text-sm" style={{ color: G.boneDim }}>Lv. {fmtN(player.level)}</span>
                </div>
              </div>

              {/* ── Consumables section label ── */}
              <div style={{ background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)', padding: '3px 10px' }}>
                <span style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>🧪 Consumables</span>
              </div>
              {/* column headers */}
              <div style={{ display: 'grid', gridTemplateColumns: '28px 1fr 130px 130px 80px', gap: '0 8px', alignItems: 'center', padding: '4px 10px', background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)', position: 'sticky', top: 0, zIndex: 2 }}>
                {['', 'ITEM', 'STOCK', 'COST', 'BUY'].map((h, i) => (
                  <span key={i} style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>{h}</span>
                ))}
              </div>

              {/* ── Potion rows ── */}
              <div>
                {POTION_TIERS.map((pt, i) => {
                  const count = getPotionCount(player, pt.tier);
                  const locked = player.level < pt.minLevel;
                  const accent = TIER_ACCENTS[i] ?? '#34d399';
                  const shortName = pt.label.replace(' HP Potion', '').replace('HP Potion', 'HP');
                  const canAfford = !locked && player.gold >= pt.cost;
                  const rowBg = i % 2 === 0 ? 'rgba(9,11,16,0.97)' : 'rgba(6,8,12,0.97)';
                  return (
                    <div key={pt.tier} style={{ display: 'grid', gridTemplateColumns: '28px 1fr 130px 130px 80px', gap: '0 8px', alignItems: 'center', padding: '6px 10px', background: rowBg, borderBottom: '1px solid rgba(40,55,75,0.35)', opacity: locked ? 0.5 : 1 }}>
                      <span style={{ fontSize: '18px' }}>{pt.emoji}</span>
                      <div>
                        <div className="text-sm font-bold" style={{ color: G.bone }}>{shortName}</div>
                        {locked && <div className="text-sm" style={{ color: G.boneDim }}>Req Lv.{fmtN(pt.minLevel)}</div>}
                      </div>
                      <div className="text-sm tabular-nums" style={{ color: G.boneDim }}>{locked ? '—' : `${fmtN(count)} held`}</div>
                      <div className="text-sm font-bold" style={{ color: canAfford ? '#fbbf24' : G.boneDim }}>💰 {fmtN(pt.cost)}</div>
                      <button disabled={locked || player.gold < pt.cost}
                        onClick={() => !locked && dispatch({ type: 'BUY_POTION', payload: { cost: pt.cost, potionTier: pt.tier } })}
                        className="text-sm font-bold px-2 py-1 rounded border transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                        style={canAfford ? { background: `${accent}22`, borderColor: `${accent}66`, color: accent } : { background: G.ashDim, borderColor: 'rgba(50,65,85,0.35)', color: G.boneDim }}>
                        Buy
                      </button>
                    </div>
                  );
                })}

                {/* Pit Crystal */}
                {(() => {
                  const canAfford = player.gold >= pitCost && !pitLimitReached && !pitMaxed;
                  return (
                    <div style={{ display: 'grid', gridTemplateColumns: '28px 1fr 130px 130px 80px', gap: '0 8px', alignItems: 'center', padding: '6px 10px', background: 'rgba(9,11,16,0.97)', borderBottom: '1px solid rgba(40,55,75,0.35)' }}>
                      <span style={{ fontSize: '18px' }}>💎</span>
                      <div>
                        <div className="text-sm font-bold" style={{ color: G.bone }}>Pit Crystal</div>
                        <div className="text-sm" style={{ color: G.boneDim }}>{pitMaxed ? '20/20 max' : `${pitBuysToday}/5 today`}</div>
                      </div>
                      <div className="text-sm tabular-nums" style={{ color: G.boneDim }}>{pitCrystalsHeld}/20</div>
                      <div className="text-sm font-bold" style={{ color: canAfford ? '#fbbf24' : G.boneDim }}>💰 {fmtN(pitCost)}</div>
                      <button disabled={!canAfford} onClick={() => dispatch({ type: 'BUY_PIT_CRYSTAL' })}
                        className="text-sm font-bold px-2 py-1 rounded border transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                        style={canAfford ? { background: 'rgba(34,211,238,0.15)', borderColor: 'rgba(34,211,238,0.4)', color: '#22d3ee' } : { background: G.ashDim, borderColor: 'rgba(50,65,85,0.35)', color: G.boneDim }}>
                        Buy
                      </button>
                    </div>
                  );
                })()}

                {/* Berserk */}
                {(() => {
                  const canAfford = player.gold >= zerkCost && !zerkLimitReached;
                  return (
                    <div style={{ display: 'grid', gridTemplateColumns: '28px 1fr 130px 130px 80px', gap: '0 8px', alignItems: 'center', padding: '6px 10px', background: 'rgba(6,8,12,0.97)', borderBottom: '1px solid rgba(40,55,75,0.35)' }}>
                      <span style={{ fontSize: '18px' }}>⚡</span>
                      <div>
                        <div className="text-sm font-bold" style={{ color: G.bone }}>Berserk</div>
                        <div className="text-sm" style={{ color: zerkActive ? '#f87171' : G.boneDim }}>{zerkActive ? '⚡ Active!' : zerkLimitReached ? '5/day max' : `×4 speed (${zerkBuysToday}/5 today)`}</div>
                      </div>
                      <div className="text-sm tabular-nums" style={{ color: G.boneDim }}>{zerkBuysToday}/5</div>
                      <div className="text-sm font-bold" style={{ color: canAfford ? '#fbbf24' : G.boneDim }}>💰 {fmtN(zerkCost)}</div>
                      <button disabled={!canAfford} onClick={() => dispatch({ type: 'BUY_ZERK_POTION' })}
                        className="text-sm font-bold px-2 py-1 rounded border transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                        style={canAfford ? { background: 'rgba(248,113,113,0.15)', borderColor: 'rgba(248,113,113,0.4)', color: '#f87171' } : { background: G.ashDim, borderColor: 'rgba(50,65,85,0.35)', color: G.boneDim }}>
                        Buy
                      </button>
                    </div>
                  );
                })()}
              </div>

              {/* ── Potion Upgrades section ── */}
              <div style={{ background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)', borderTop: '1px solid rgba(74,98,120,0.4)', padding: '3px 10px', marginTop: 2 }}>
                <span style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>⚗ Potion Upgrades</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 90px', gap: '0 8px', alignItems: 'center', padding: '4px 10px', background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)' }}>
                {['FROM', 'PROGRESS', 'TO', 'ACTION'].map((h, i) => (
                  <span key={i} style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>{h}</span>
                ))}
              </div>
              <div>
                {POTION_TIERS.slice(0, 3).map((fromTierDef, i) => {
                  const nextTierDef = POTION_TIERS[fromTierDef.tier];
                  const have = getPotionCount(player, fromTierDef.tier);
                  const need = nextTierDef.upgradeFrom;
                  const canUpgrade = have >= need;
                  const locked = player.level < nextTierDef.minLevel;
                  const pct = Math.min(100, Math.round(have / need * 100));
                  const accent = TIER_ACCENTS[i] ?? '#34d399';
                  const fromShort = fromTierDef.label.replace(' HP Potion', '').replace('HP Potion', 'HP');
                  const toShort   = nextTierDef.label.replace(' HP Potion', '').replace('HP Potion', 'HP');
                  const rowBg = i % 2 === 0 ? 'rgba(9,11,16,0.97)' : 'rgba(6,8,12,0.97)';
                  return (
                    <div key={fromTierDef.tier} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 90px', gap: '0 8px', alignItems: 'center', padding: '6px 10px', background: rowBg, borderBottom: '1px solid rgba(40,55,75,0.35)', opacity: locked ? 0.5 : 1 }}>
                      <div className="flex items-center gap-1.5">
                        <span style={{ fontSize: '16px' }}>{fromTierDef.emoji}</span>
                        <span className="text-sm font-bold" style={{ color: G.bone }}>{fromShort}</span>
                      </div>
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-sm tabular-nums" style={{ color: canUpgrade ? accent : G.boneDim }}>{fmtN(have)}/{fmtN(need)}</span>
                          <span className="text-sm font-bold" style={{ color: canUpgrade ? accent : G.boneDim }}>{pct}%</span>
                        </div>
                        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(71,85,105,0.4)' }}>
                          <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, background: canUpgrade ? accent : G.boneDim }} />
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span style={{ fontSize: '16px' }}>{nextTierDef.emoji}</span>
                        <span className="text-sm font-bold" style={{ color: G.bone }}>{toShort}</span>
                      </div>
                      <button
                        disabled={!canUpgrade || locked}
                        onClick={() => {
                          const now = Date.now();
                          const last = upgradeLastFiredRef.current[fromTierDef.tier] ?? 0;
                          if (now - last < 600) return;
                          upgradeLastFiredRef.current[fromTierDef.tier] = now;
                          dispatch({ type: 'UPGRADE_POTIONS', payload: { fromTier: fromTierDef.tier } });
                        }}
                        className="text-sm font-bold px-2 py-1 rounded border transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                        style={canUpgrade && !locked ? { background: `${accent}22`, borderColor: `${accent}66`, color: accent } : { background: G.ashDim, borderColor: 'rgba(50,65,85,0.35)', color: G.boneDim }}>
                        {locked ? `Lv.${fmtN(nextTierDef.minLevel)}` : 'Upgrade'}
                      </button>
                    </div>
                  );
                })}
              </div>

            </div>
          );
}
