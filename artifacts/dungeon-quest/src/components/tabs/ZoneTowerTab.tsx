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

export function ZoneTowerTab() {
  const { state, dispatch: _dispatch, saveGame, resetGame, sessionSeconds, liveTotalTimePlayed } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);
  const { player, zone, maxZoneReached, targetEnemyName, masteryShields } = state;
  const weapon    = WEAPONS[player.equipment.weaponTier];
  const armor     = ARMORS[player.equipment.armorTier];
  const accessory = ACCESSORIES[player.equipment.accessoryTier];

          const zoneName = getZoneName(zone.zoneId);
          const zoneLabel = `ZONE ${zone.zoneId + 1}`;
          const zoneUpgMap = (state.zoneUpgrades ?? {})[zone.zoneId] ?? {};
          const fm = state.fieldMaterials ?? {};
          const mRes = state.meadowResources ?? { forest: 0, mountain: 0, quarry: 0, fishing: 0 };
          const isMeadow = false; // zone 12 is now a combat zone; show combat-type tower upgrades

          return (
            <div className="flex flex-col gap-0 min-h-full" style={{ background: G.sectionBg }}>
              {/* Header */}
              <div className="flex-shrink-0 px-5 pt-5 pb-3 border-b" style={{ borderColor: 'rgba(74,98,120,0.3)' }}>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-[12px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded"
                    style={{ background: 'rgba(99,102,241,0.18)', color: G.bright, border: '1px solid rgba(99,102,241,0.35)' }}>
                    {zoneLabel}
                  </span>
                  <h2 className="text-2xl font-black tracking-tight" style={{ color: '#fbbf24', textShadow: '0 0 16px rgba(251,191,36,0.35)' }}>
                    🏰 {zoneName} Tower
                  </h2>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
                  {isMeadow ? 'Permanent Meadow gathering upgrades — purchased with gathered rare materials.' : 'Permanent per-zone upgrades — affects only this zone. Costs gold plus gathered materials.'}
                </p>
              </div>

              {/* Upgrade grid */}
              <div className="flex-1 p-4 flex flex-col gap-2 overflow-y-auto">
                {ZONE_TOWER_UPGRADES.filter(u => u.type === (isMeadow ? 'gather' : 'combat')).map((upg, idx, arr) => {
                  const showGrpHeader = isMeadow && (idx === 0 || upg.group !== arr[idx - 1].group);
                  const grpInfo = showGrpHeader && upg.group ? GATHER_NODE_INFO[upg.group as keyof typeof GATHER_NODE_INFO] : null;
                  const curLevel = zoneUpgMap[upg.key] ?? 0;
                  const maxed = curLevel >= upg.maxLevel;
                  const cost = maxed ? null : upg.getCost(curLevel);
                  const canAffordGold = cost ? player.gold >= cost.gold : false;
                  const canAffordSouls = cost ? (cost.souls ? (state.souls ?? 0) >= cost.souls : true) : false;
                  const matAffordability = cost
                    ? cost.mats.map(m => ({ ...m, have: getMatHave(m.key, fm, mRes), canAfford: getMatHave(m.key, fm, mRes) >= m.qty }))
                    : [];
                  const canAfford = canAffordGold && canAffordSouls && matAffordability.every(m => m.canAfford);

                  return (
                    <div key={upg.key}>
                      {showGrpHeader && grpInfo && (
                        <div className="flex items-center gap-2 mt-2 mb-2 pb-1.5 border-b" style={{ borderColor: `${grpInfo.color}30` }}>
                          <span style={{ fontSize: '16px' }}>{grpInfo.emoji}</span>
                          <span className="text-xs font-black uppercase tracking-widest" style={{ color: grpInfo.color }}>{grpInfo.label} Node</span>
                        </div>
                      )}
                      <div className="rounded-xl border p-4 flex flex-col gap-3"
                        style={{
                          background: maxed ? 'rgba(251,191,36,0.05)' : G.rowBg,
                          borderColor: maxed ? 'rgba(251,191,36,0.40)' : `${upg.accentColor}33`,
                          boxShadow: maxed ? `0 0 20px ${upg.accentColor}18` : 'none',
                        }}>

                      {/* Top row: icon + name + level counter */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="text-4xl leading-none" style={{ filter: `drop-shadow(0 0 8px ${upg.accentColor}88)` }}>
                            {upg.emoji}
                          </span>
                          <div>
                            <div className="text-base font-black leading-tight" style={{ color: upg.accentColor }}>{upg.label}</div>
                            <div className="text-xs mt-0.5 leading-snug" style={{ color: G.bone }}>{upg.desc}</div>
                          </div>
                        </div>
                        {/* Level counter + progress bar */}
                        <div className="flex flex-col items-end gap-1.5 flex-shrink-0 mt-0.5">
                          <span className="text-sm font-black tabular-nums" style={{ color: maxed ? upg.accentColor : G.bone }}>
                            {maxed ? 'MAX' : `${curLevel} / ${upg.maxLevel}`}
                          </span>
                          <div className="rounded-full overflow-hidden" style={{ width: '88px', height: '6px', background: 'rgba(74,98,120,0.3)' }}>
                            <div className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${(curLevel / upg.maxLevel) * 100}%`,
                                background: upg.accentColor,
                                boxShadow: curLevel > 0 ? `0 0 6px ${upg.accentColor}99` : 'none',
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Current effect */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs font-semibold min-w-0" style={{ color: G.bone }}>
                          {curLevel > 0 ? (
                            upg.key === 'node_spawn' ? (() => {
                              const tier = Math.floor(curLevel / 100);
                              const rate = (0.001 * Math.pow(1.25, tier) * 100).toFixed(3).replace(/\.?0+$/, '');
                              return <span>Current effect: <span style={{ color: upg.accentColor, fontWeight: 800 }}>+{rate}%/level (Tier {tier + 1})</span></span>;
                            })() : upg.key === 'node_rarity' ? (() => {
                              const tier = Math.floor(curLevel / 100);
                              const rate = (0.0015 * Math.pow(1.2, tier) * 100).toFixed(3).replace(/\.?0+$/, '');
                              return <span>Current effect: <span style={{ color: upg.accentColor, fontWeight: 800 }}>+{rate}%/level (Tier {tier + 1})</span></span>;
                            })() : upg.key === 'node_size' ? (() => {
                              const tier = Math.floor(curLevel / 100);
                              const rate = Math.pow(1.2, tier).toFixed(2).replace(/\.?0+$/, '');
                              return <span>Current effect: <span style={{ color: upg.accentColor, fontWeight: 800 }}>+{rate} attempts/level (Tier {tier + 1})</span></span>;
                            })() : (
                              <span>Current effect: <span style={{ color: upg.accentColor, fontWeight: 800 }}>{upg.effectPerLevel.replace('per level', `×${curLevel}`)}</span></span>
                            )
                          ) : (
                            <span style={{ color: G.boneDim }}>Not yet purchased for this zone</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {curLevel > 0 && (() => {
                            const total = upg.key === 'node_spawn'
                              ? `+${(nodeAttunementBonus(curLevel) * 100).toFixed(2).replace(/\.?0+$/, '')}%`
                              : upg.key === 'node_rarity'
                              ? `+${(nodeRarityBonusFn(curLevel) * 100).toFixed(2).replace(/\.?0+$/, '')}%`
                              : upg.key === 'node_size'
                              ? `+${nodeFortBonusFn(curLevel)} attempts`
                              : towerTotalBonus(upg.effectPerLevel, curLevel);
                            return total ? (
                              <span className="text-base font-black tabular-nums leading-none"
                                style={{ color: upg.accentColor, textShadow: `0 0 10px ${upg.accentColor}88` }}>
                                {total}
                              </span>
                            ) : null;
                          })()}
                          {maxed && (
                            <span className="text-xs font-black uppercase tracking-wide px-2.5 py-0.5 rounded-full"
                              style={{ background: 'rgba(251,191,36,0.18)', color: '#fbbf24', border: '1px solid rgba(251,191,36,0.4)' }}>
                              MAX
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Cost + buy (if not maxed) */}
                      {!maxed && cost && (
                        <div className="border-t pt-3 flex flex-col gap-2" style={{ borderColor: 'rgba(74,98,120,0.25)' }}>
                          <div className="text-[12px] font-black uppercase tracking-widest mb-1" style={{ color: G.boneDim }}>
                            Level {curLevel + 1} cost
                          </div>
                          {/* Gold cost */}
                          <div className="flex items-center gap-2">
                            <span className="text-sm">💰</span>
                            <span className="text-sm font-bold tabular-nums" style={{ color: canAffordGold ? '#fbbf24' : '#ef4444' }}>
                              {fmtN(cost.gold)} gold
                            </span>
                            <span className="text-xs ml-1" style={{ color: G.boneDim }}>
                              (have {fmtN(player.gold)})
                            </span>
                          </div>
                          {/* Souls cost */}
                          {cost.souls != null && cost.souls > 0 && (
                            <div className="flex items-center gap-2">
                              <span className="text-sm">💀</span>
                              <span className="text-sm font-bold tabular-nums" style={{ color: canAffordSouls ? '#c084fc' : '#ef4444' }}>
                                {fmtN(cost.souls)} souls
                              </span>
                              <span className="text-xs ml-1" style={{ color: G.boneDim }}>
                                (have {fmtN(state.souls ?? 0)})
                              </span>
                            </div>
                          )}
                          {/* Field material costs */}
                          {matAffordability.map(m => (
                            <div key={m.key} className="flex items-center gap-2">
                              <span className="text-sm">{m.emoji}</span>
                              <span className="text-sm font-bold tabular-nums" style={{ color: m.canAfford ? G.bone : '#ef4444' }}>
                                {fmtN(m.qty)} {m.label}
                              </span>
                              <span className="text-xs ml-1" style={{ color: G.boneDim }}>
                                (have {fmtN(m.have)})
                              </span>
                            </div>
                          ))}
                          {/* Buy button */}
                          <button
                            disabled={!canAfford}
                            onClick={() => dispatch({ type: 'ZONE_TOWER_UPGRADE', payload: { zoneId: zone.zoneId, upgradeKey: upg.key } })}
                            className="mt-1 w-full py-2.5 rounded-lg text-sm font-black uppercase tracking-wider transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                            style={{
                              background: canAfford ? `${upg.accentColor}28` : 'rgba(255,255,255,0.04)',
                              color: canAfford ? upg.accentColor : G.boneDim,
                              border: `1px solid ${canAfford ? upg.accentColor + '66' : 'rgba(74,98,120,0.3)'}`,
                            }}
                          >
                            {canAfford ? `⬆ Upgrade to Level ${curLevel + 1}` : '✕ Cannot Afford'}
                          </button>
                        </div>
                      )}
                    </div>
                    </div>
                  );
                })}
              </div>

              {/* Zone upgrade summary footer */}
              {ZONE_TOWER_UPGRADES.filter(u => u.type === (isMeadow ? 'gather' : 'combat') && (zoneUpgMap[u.key] ?? 0) > 0).length > 0 && (
                <div className="flex-shrink-0 px-5 py-3 border-t" style={{ borderColor: 'rgba(74,98,120,0.25)' }}>
                  <div className="text-[12px] font-black uppercase tracking-widest mb-2" style={{ color: G.boneDim }}>Active in {zoneName}</div>
                  <div className="flex flex-wrap gap-2">
                    {ZONE_TOWER_UPGRADES.filter(u => u.type === (isMeadow ? 'gather' : 'combat') && (zoneUpgMap[u.key] ?? 0) > 0).map(u => {
                      const lv = zoneUpgMap[u.key]!;
                      return (
                        <span key={u.key} className="text-xs font-bold px-2.5 py-1 rounded-lg"
                          style={{ background: `${u.accentColor}1a`, color: u.accentColor, border: `1px solid ${u.accentColor}44` }}>
                          {u.emoji} {u.label} Lv.{lv}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
}
