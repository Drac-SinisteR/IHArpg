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

export function AtlasTab() {
  const { state, dispatch: _dispatch, saveGame, resetGame, sessionSeconds, liveTotalTimePlayed } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);
  const { player, zone, maxZoneReached, targetEnemyName, masteryShields } = state;
  const weapon    = WEAPONS[player.equipment.weaponTier];
  const armor     = ARMORS[player.equipment.armorTier];
  const accessory = ACCESSORIES[player.equipment.accessoryTier];
  const [expandedZone, setExpandedZone] = useState<number | null>(null);
  const unlockedZones = useMemo(() => ZONES.filter(z => z.id < maxZoneReached), [maxZoneReached]);
  function travelTo(zoneId: number, closeTab = false) {
    const enemy = targetEnemyName
      ? spawnEnemyByName(targetEnemyName, state.enemyKillCounts, zoneId)
      : spawnEnemy(zoneId, 0, state.enemyKillCounts, zoneId === 12 && isMeadowWindowActive() ? 5 : undefined);
    dispatch({ type: 'TRAVEL_TO_ZONE', payload: { zoneId, enemy } });
  }

          const bossKilled = state.zoneBossKilled ?? {};
          const maxReached = state.maxZoneReached ?? 0;
          const isMeadowPlayer = ['testIHAsolo','1ManMonsteR','DracSinisteR','SilverDragoN'].includes(state.player.name) || state.player.name.toLowerCase() === 'tester';
          const portalsBuilt = state.portalsBuilt ?? {};
          const meadowOpen  = isMeadowWindowActive();
          const meadowInfo  = getMeadowWindowInfo();
          const meadowPotion = (state.meadowPotionExpiry ?? 0) > Date.now();
          const canEnterMeadow = meadowOpen || isMeadowPlayer || meadowPotion;
          const completedZones  = ZONES.filter(z => z.id <= 11 && bossKilled[z.id] === true);
          const inProgressZones = ZONES.filter(z => z.id <= 11 && z.id <= maxReached && !bossKilled[z.id]);
          const portalZones     = ZONES.filter(z => z.id >= 13 && z.id <= 50 && portalsBuilt[z.id] === true);
          const lockedZoneId = state.lockedZoneId ?? null;
          const lockedZone = lockedZoneId !== null ? (ZONES[lockedZoneId] ?? null) : null;

          const toggleLock = (zoneId: number) => {
            if (lockedZoneId === zoneId) {
              dispatch({ type: 'UNLOCK_ZONE' });
            } else {
              dispatch({ type: 'LOCK_ZONE', payload: { zoneId } });
            }
          };

          const ZoneRow = ({ z, badge, lockable }: { z: typeof ZONES[number]; badge: React.ReactNode; lockable?: boolean }) => {
            const isLocked = lockedZoneId === z.id;
            return (
              <div
                key={z.id}
                className={`flex items-center gap-2 px-2 py-1.5 rounded-lg border transition-all ${
                  zone.zoneId === z.id
                    ? 'border-[rgba(100,130,165,0.5)]'
                    : isLocked
                    ? 'bg-amber-900/20 border-amber-600/30'
                    : ''
                }`}
                style={zone.zoneId === z.id ? { background: 'rgba(30,45,70,0.5)' } : {}}
              >
                <button
                  onClick={() => travelTo(z.id, true)}
                  className="flex items-center gap-2 flex-1 min-w-0 text-left active:scale-[0.99]"
                >
                  <span className="text-xs font-mono font-bold w-5 text-center flex-shrink-0" style={{ color: G.boneDim }}>{z.id + 1}</span>
                  <span className={`text-sm font-semibold flex-1 truncate ${isLocked && zone.zoneId !== z.id ? 'text-amber-200' : ''}`} style={zone.zoneId === z.id ? { color: G.bright } : {}}>
                    {zone.zoneId === z.id && <span className="mr-1" style={{ color: G.bright }}>▶</span>}{z.name}
                  </span>
                  <span className="text-xs mr-1" style={{ color: G.boneDim }}>{z.difficulty}</span>
                  {badge}
                </button>
                {lockable && (
                  <button
                    onClick={() => toggleLock(z.id)}
                    title={isLocked ? 'Unlock zone (allow auto-advance)' : 'Lock zone (stay here, no auto-advance)'}
                    className={`flex-shrink-0 w-7 h-7 flex items-center justify-center rounded-md border text-sm transition-all active:scale-90 ${
                      isLocked
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 hover:bg-amber-500/30'
                        : ''
                    }`}
                  >
                    {isLocked ? '🔒' : '🔓'}
                  </button>
                )}
              </div>
            );
          };

          const totalCleared = completedZones.length + portalZones.filter(z => bossKilled[z.id]).length;

          return (
            <div className="flex flex-col gap-0">

              {/* ── Command header ── */}
              <div style={{ background: 'rgba(6,8,14,0.99)', borderBottom: '1px solid rgba(74,98,120,0.5)' }}>
                <div className="flex items-center gap-3 px-3 py-1.5 flex-wrap">
                  <span className="text-sm font-black" style={{ color: G.bone }}>🗺 Atlas</span>
                  <span className="text-sm font-bold tabular-nums" style={{ color: '#fbbf24' }}>☠ {fmtN(player.totalKills)} kills</span>
                  <span className="text-sm font-bold" style={{ color: '#4ade80' }}>✓ {totalCleared} cleared</span>
                  {lockedZone && (
                    <span className="text-sm font-bold text-amber-400">
                      🔒 Locked: {lockedZone.name}
                    </span>
                  )}
                  {lockedZone && (
                    <button onClick={() => dispatch({ type: 'UNLOCK_ZONE' })}
                      className="text-sm font-bold px-2 py-0.5 rounded border transition-all active:scale-95"
                      style={{ background: 'rgba(180,130,0,0.15)', borderColor: 'rgba(245,158,11,0.4)', color: '#fbbf24' }}>
                      Unlock
                    </button>
                  )}
                  <span className="ml-auto text-sm" style={{ color: G.boneDim }}>Zone {zone.zoneId + 1}</span>
                </div>
              </div>

              {/* ── IN-PROGRESS section ── */}
              {inProgressZones.length > 0 && (<>
                <div style={{ background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)', padding: '3px 10px', marginTop: 2 }}>
                  <span style={{ color: '#fbbf24', fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>
                    ⚔ In Progress <span style={{ color: G.boneDim, fontWeight: 400 }}>— {inProgressZones.length} zone{inProgressZones.length !== 1 ? 's' : ''}</span>
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '32px 1fr 80px 70px 60px', gap: '0 8px', alignItems: 'center', padding: '4px 10px', background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)' }}>
                  {['#', 'NAME', 'DIFFICULTY', 'STATUS', ''].map((h, i) => (
                    <span key={i} style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>{h}</span>
                  ))}
                </div>
                <div>
                  {inProgressZones.map((z, idx) => {
                    const isCurrent = zone.zoneId === z.id;
                    const rowBg = isCurrent ? 'rgba(251,191,36,0.06)' : idx % 2 === 0 ? 'rgba(9,11,16,0.97)' : 'rgba(6,8,12,0.97)';
                    return (
                      <button key={z.id} onClick={() => travelTo(z.id, true)}
                        className="w-full text-left transition-all active:scale-[0.99]"
                        style={{ display: 'grid', gridTemplateColumns: '32px 1fr 80px 70px 60px', gap: '0 8px', alignItems: 'center', padding: '6px 10px', background: rowBg, borderBottom: '1px solid rgba(40,55,75,0.35)', cursor: 'pointer' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(30,40,58,0.9)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = rowBg; }}>
                        <span className="text-sm font-bold tabular-nums" style={{ color: G.boneDim }}>{z.id + 1}</span>
                        <span className="text-sm font-bold truncate" style={{ color: isCurrent ? '#fbbf24' : G.bone }}>
                          {isCurrent && <span style={{ color: '#fbbf24' }}>▶ </span>}{z.name}
                        </span>
                        <span className="text-sm" style={{ color: G.boneDim }}>{z.difficulty}</span>
                        <span className="text-sm font-bold" style={{ color: '#fbbf24' }}>⚔ Active</span>
                        <span />
                      </button>
                    );
                  })}
                </div>
              </>)}

              {/* ── MEADOW EVENT row ── */}
              <div style={{ background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)', borderTop: inProgressZones.length > 0 ? '1px solid rgba(74,98,120,0.4)' : undefined, padding: '3px 10px', marginTop: 2 }}>
                <span style={{ color: '#4ade80', fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>🌿 Meadow Event</span>
              </div>
              {(() => {
                const isCurrent = state.zone.zoneId === 12;
                const rowBg = isCurrent ? 'rgba(74,222,128,0.06)' : canEnterMeadow ? 'rgba(9,11,16,0.97)' : 'rgba(6,8,12,0.97)';
                return (
                  <button onClick={() => canEnterMeadow && travelTo(12, true)} disabled={!canEnterMeadow}
                    className="w-full text-left disabled:cursor-default transition-all active:scale-[0.99]"
                    style={{ display: 'grid', gridTemplateColumns: '32px 1fr 1fr 120px', gap: '0 8px', alignItems: 'center', padding: '6px 10px', background: rowBg, borderBottom: '1px solid rgba(40,55,75,0.35)' }}
                    onMouseEnter={e => { if (canEnterMeadow) (e.currentTarget as HTMLButtonElement).style.background = 'rgba(30,40,58,0.9)'; }}
                    onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = rowBg; }}>
                    <span className="text-sm" style={{ color: '#4ade80' }}>🌿</span>
                    <span className="text-sm font-bold truncate" style={{ color: isCurrent ? '#4ade80' : canEnterMeadow ? '#86efac' : G.boneDim }}>
                      {isCurrent && <span style={{ color: '#4ade80' }}>▶ </span>}Verdant Meadow
                    </span>
                    <span className="text-sm" style={{ color: G.boneDim }}>12am–2am &amp; 12pm–2pm ET</span>
                    {canEnterMeadow ? (
                      <span className="text-sm font-bold" style={{ color: '#4ade80' }}>
                        {meadowInfo.active ? `OPEN · ${meadowInfo.endsIn}` : 'POTION ACTIVE'}
                      </span>
                    ) : (
                      <span className="text-sm" style={{ color: G.boneDim }}>opens {meadowInfo.startsIn}</span>
                    )}
                  </button>
                );
              })()}

              {/* ── COMPLETED ZONES section ── */}
              <div style={{ background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)', borderTop: '1px solid rgba(74,98,120,0.4)', padding: '3px 10px', marginTop: 2 }}>
                <span style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>
                  ✓ Completed <span style={{ color: G.boneDim, fontWeight: 400 }}>— {completedZones.length}/11</span>
                </span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '32px 1fr 80px 70px 60px', gap: '0 8px', alignItems: 'center', padding: '4px 10px', background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)' }}>
                {['#', 'NAME', 'DIFFICULTY', 'BOSS KILLS', 'LOCK'].map((h, i) => (
                  <span key={i} style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>{h}</span>
                ))}
              </div>
              <div>
                {completedZones.length === 0 ? (
                  <div className="px-3 py-2 text-sm italic" style={{ color: G.boneDim }}>Defeat a zone boss to record it here.</div>
                ) : completedZones.map((z, idx) => {
                  const count = (state.zoneBossKillCount ?? {})[z.id] ?? 1;
                  const isCurrent = zone.zoneId === z.id;
                  const isLocked = lockedZoneId === z.id;
                  const rowBg = isLocked ? 'rgba(180,130,0,0.06)' : isCurrent ? 'rgba(74,98,120,0.08)' : idx % 2 === 0 ? 'rgba(9,11,16,0.97)' : 'rgba(6,8,12,0.97)';
                  return (
                    <div key={z.id} style={{ display: 'grid', gridTemplateColumns: '32px 1fr 80px 70px 60px', gap: '0 8px', alignItems: 'center', padding: '6px 10px', background: rowBg, borderBottom: '1px solid rgba(40,55,75,0.35)' }}>
                      <span className="text-sm font-bold tabular-nums" style={{ color: G.boneDim }}>{z.id + 1}</span>
                      <button onClick={() => travelTo(z.id, true)}
                        className="text-sm font-bold truncate text-left active:scale-[0.99] transition-all"
                        style={{ color: isLocked ? '#fbbf24' : isCurrent ? G.bright : G.bone }}>
                        {isCurrent && <span style={{ color: G.bright }}>▶ </span>}{z.name}
                      </button>
                      <span className="text-sm" style={{ color: G.boneDim }}>{z.difficulty}</span>
                      <span className="text-sm font-bold tabular-nums" style={{ color: '#4ade80' }}>×{count}</span>
                      <button onClick={() => toggleLock(z.id)}
                        title={isLocked ? 'Unlock zone' : 'Lock zone (loop here)'}
                        className="text-sm font-bold px-1.5 py-0.5 rounded border transition-all active:scale-90"
                        style={isLocked
                          ? { background: 'rgba(180,130,0,0.2)', borderColor: 'rgba(245,158,11,0.5)', color: '#fbbf24' }
                          : { background: 'transparent', borderColor: 'rgba(50,65,85,0.4)', color: G.boneDim }}>
                        {isLocked ? '🔒' : '🔓'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* ── PORTAL ZONES section ── */}
              {portalZones.length > 0 && (<>
                <div style={{ background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)', borderTop: '1px solid rgba(74,98,120,0.4)', padding: '3px 10px', marginTop: 2 }}>
                  <span style={{ color: '#a78bfa', fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>
                    🌀 Portals <span style={{ color: G.boneDim, fontWeight: 400 }}>— {portalZones.length} built</span>
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '32px 1fr 80px 70px 60px', gap: '0 8px', alignItems: 'center', padding: '4px 10px', background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)' }}>
                  {['#', 'NAME', 'DIFFICULTY', 'STATUS', 'LOCK'].map((h, i) => (
                    <span key={i} style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>{h}</span>
                  ))}
                </div>
                <div>
                  {portalZones.map((z, idx) => {
                    const count = (state.zoneBossKillCount ?? {})[z.id] ?? 0;
                    const cleared = bossKilled[z.id] === true;
                    const isCurrent = zone.zoneId === z.id;
                    const isLocked = lockedZoneId === z.id;
                    const rowBg = isLocked ? 'rgba(180,130,0,0.06)' : isCurrent ? 'rgba(139,92,246,0.06)' : idx % 2 === 0 ? 'rgba(9,11,16,0.97)' : 'rgba(6,8,12,0.97)';
                    return (
                      <div key={z.id} style={{ display: 'grid', gridTemplateColumns: '32px 1fr 80px 70px 60px', gap: '0 8px', alignItems: 'center', padding: '6px 10px', background: rowBg, borderBottom: '1px solid rgba(40,55,75,0.35)' }}>
                        <span className="text-sm font-bold tabular-nums" style={{ color: G.boneDim }}>{z.id + 1}</span>
                        <button onClick={() => travelTo(z.id, true)}
                          className="text-sm font-bold truncate text-left active:scale-[0.99] transition-all"
                          style={{ color: isLocked ? '#fbbf24' : isCurrent ? '#c4b5fd' : G.bone }}>
                          {isCurrent && <span style={{ color: '#c4b5fd' }}>▶ </span>}{z.name}
                        </button>
                        <span className="text-sm" style={{ color: G.boneDim }}>{z.difficulty}</span>
                        <span className="text-sm font-bold" style={{ color: cleared ? '#4ade80' : '#a78bfa' }}>
                          {cleared ? `✓ ×${count}` : '🌀 Active'}
                        </span>
                        <button onClick={() => toggleLock(z.id)}
                          title={isLocked ? 'Unlock zone' : 'Lock zone (loop here)'}
                          className="text-sm font-bold px-1.5 py-0.5 rounded border transition-all active:scale-90"
                          style={isLocked
                            ? { background: 'rgba(180,130,0,0.2)', borderColor: 'rgba(245,158,11,0.5)', color: '#fbbf24' }
                            : { background: 'transparent', borderColor: 'rgba(50,65,85,0.4)', color: G.boneDim }}>
                          {isLocked ? '🔒' : '🔓'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>)}

            </div>
          );
}
