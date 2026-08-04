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

export function SoulsTab() {
  const { state, dispatch: _dispatch, saveGame, resetGame, sessionSeconds, liveTotalTimePlayed } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);
  const { player, zone, maxZoneReached, targetEnemyName, masteryShields } = state;
  const weapon    = WEAPONS[player.equipment.weaponTier];
  const armor     = ARMORS[player.equipment.armorTier];
  const accessory = ACCESSORIES[player.equipment.accessoryTier];

          const { souls, pitUsesToday, pitLastResetDate, pitBestWave, pitMode, pitWave, pitSoulsThisRun } = state;
          const pitCrystals = state.pitCrystals ?? 0;
          const today = new Date().toISOString().split('T')[0];
          const freeRunsLeft = today !== pitLastResetDate ? 3 : Math.max(0, 3 - pitUsesToday);
          const canEnter = !pitMode && (freeRunsLeft > 0 || pitCrystals > 0) && state.phase === 'idle';
          const usingCrystal = freeRunsLeft === 0 && pitCrystals > 0;
          const killedNames = Object.keys(state.enemyKillCounts).filter(n => (state.enemyKillCounts[n] ?? 0) > 0);

          function handleEnterPit(startWave = 1) {
            if (!canEnter || killedNames.length === 0) return;
            const skippedSouls = Math.max(0, startWave - 1);
            const firstEnemy = spawnPitEnemy(startWave, killedNames);
            dispatch({ type: 'PIT_START', payload: { enemy: firstEnemy, today, startWave, skippedSouls } });
          }

          // Milestone floors unlocked by pitBestWave
          const skipMilestones: number[] = pitBestWave >= 6302
            ? [1000, 2000, 3000, 4000, 5000, 6000]
            : pitBestWave >= 1124
            ? [1000]
            : [];

          return (
            <div className="flex flex-col gap-0">

              {/* ── Command header ── */}
              <div style={{ background: 'rgba(6,8,14,0.99)', borderBottom: '1px solid rgba(74,98,120,0.5)' }}>
                <div className="flex items-center gap-3 px-3 py-1.5 flex-wrap">
                  <span className="text-sm font-black" style={{ color: '#c4b5fd' }}>💀 The Pit</span>
                  <span className="text-sm font-black tabular-nums" style={{ color: '#c4b5fd' }}>💀 {souls} souls</span>
                  <span className="text-sm font-bold" style={{ color: pitBestWave > 0 ? '#fbbf24' : G.boneDim }}>
                    Best: {pitBestWave > 0 ? `Wave ${pitBestWave}` : '—'}
                  </span>
                  <span className="text-sm font-bold" style={{ color: freeRunsLeft > 0 ? '#86efac' : G.boneDim }}>
                    {freeRunsLeft}/3 runs
                  </span>
                  {pitCrystals > 0 && <span className="text-sm font-bold" style={{ color: G.bright }}>💎 {pitCrystals}</span>}
                  {pitMode && <span className="text-sm font-bold text-green-400 animate-pulse">⚔ Wave {pitWave} · {pitSoulsThisRun}💀</span>}
                </div>
              </div>

              {/* ── Enter / Active banner ── */}
              <div style={{ background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)', padding: '8px 10px' }}>
                {pitMode ? (
                  <div className="flex items-center gap-2 px-3 py-2 rounded text-sm font-bold"
                    style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.3)', color: '#86efac' }}>
                    ⚔ Pit run in progress — Wave {pitWave}. Fight in the battle area above.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 w-full">
                    {/* Primary enter button row */}
                    <div className="flex items-center gap-3 flex-wrap">
                      <button onClick={() => handleEnterPit(1)} disabled={!canEnter || killedNames.length === 0}
                        className="text-sm font-black px-4 py-1.5 rounded border transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                        style={usingCrystal
                          ? { background: 'rgba(74,98,120,0.25)', borderColor: 'rgba(100,130,165,0.6)', color: G.bright }
                          : { background: 'rgba(139,92,246,0.18)', borderColor: 'rgba(139,92,246,0.5)', color: '#c4b5fd' }}>
                        {usingCrystal ? '💎 Use Crystal & Enter Pit' : '💀 Enter the Pit (Wave 1)'}
                      </button>
                      {/* run pips */}
                      <div className="flex items-center gap-1.5">
                        {[0,1,2].map(i => (
                          <div key={i} className="w-3.5 h-3.5 rounded-sm border"
                            style={i < (3 - freeRunsLeft)
                              ? { background: 'rgba(139,92,246,0.5)', borderColor: 'rgba(139,92,246,0.6)' }
                              : { borderColor: 'rgba(50,65,85,0.5)' }} />
                        ))}
                        <span className="text-sm" style={{ color: G.boneDim }}>{freeRunsLeft} left</span>
                      </div>
                      {killedNames.length === 0 && <span className="text-sm italic" style={{ color: G.boneDim }}>defeat enemies first</span>}
                      {freeRunsLeft === 0 && pitCrystals === 0 && <span className="text-sm italic" style={{ color: G.boneDim }}>resets tomorrow</span>}
                    </div>

                    {/* Skip-to milestone buttons (unlocked by pitBestWave) */}
                    {skipMilestones.length > 0 && (
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-bold" style={{ color: '#fbbf24' }}>
                          ⚡ Skip to floor — earn souls for bypassed waves, no XP/gold:
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {skipMilestones.map(wave => (
                            <button key={wave} onClick={() => handleEnterPit(wave)}
                              disabled={!canEnter || killedNames.length === 0}
                              className="text-xs font-black px-3 py-1 rounded border transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                              style={{ background: 'rgba(251,191,36,0.12)', borderColor: 'rgba(251,191,36,0.45)', color: '#fbbf24' }}>
                              ⚡ Wave {wave.toLocaleString()}
                              <span className="ml-1 font-normal opacity-75">(+{(wave - 1).toLocaleString()}💀)</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
                <p className="text-sm mt-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Endless gauntlet from your kill history. Each wave survived earns <span style={{ color: '#c4b5fd', fontWeight: 700 }}>1 Soul 💀</span>. 3 free runs/day — extra runs cost <span style={{ color: G.bright, fontWeight: 700 }}>💎 Pit Crystals</span> (1 000 000g in Shop).
                </p>
              </div>

              {/* ── Run history ── */}
              {state.pitRunHistory.length > 0 && (<>
                <div style={{ background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)', borderTop: '1px solid rgba(74,98,120,0.4)', padding: '3px 10px', marginTop: 2 }}>
                  <span style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>Recent Runs</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '32px 24px 1fr 60px 60px 80px 64px', gap: '0 8px', alignItems: 'center', padding: '4px 10px', background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)' }}>
                  {['#', '', 'KILLED BY', 'WAVE', 'SOULS', 'MAX HIT', 'DATE'].map((h, i) => (
                    <span key={i} style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>{h}</span>
                  ))}
                </div>
                <div>
                  {state.pitRunHistory.map((run, i) => {
                    const isBest = run.wave === pitBestWave && pitBestWave > 0;
                    const rowBg = i === 0 ? 'rgba(139,92,246,0.06)' : i % 2 === 0 ? 'rgba(9,11,16,0.97)' : 'rgba(6,8,12,0.97)';
                    return (
                      <div key={i} style={{ display: 'grid', gridTemplateColumns: '32px 24px 1fr 60px 60px 80px 64px', gap: '0 8px', alignItems: 'center', padding: '6px 10px', background: rowBg, borderBottom: '1px solid rgba(40,55,75,0.35)' }}>
                        <span className="text-sm font-black tabular-nums" style={{ color: i === 0 ? '#c4b5fd' : G.boneDim }}>#{i + 1}</span>
                        <span className="text-sm">{run.killedByEmoji}</span>
                        <span className="text-sm truncate" style={{ color: G.bone }}>{run.killedBy}</span>
                        <span className="text-sm font-bold tabular-nums" style={{ color: isBest ? '#fbbf24' : '#fcd34d' }}>
                          {isBest ? '★ ' : ''}W{run.wave}
                        </span>
                        <span className="text-sm font-bold tabular-nums" style={{ color: '#c4b5fd' }}>+{run.soulsEarned}💀</span>
                        <span className="text-sm tabular-nums" style={{ color: '#f87171' }}>⚔ {fmtN(run.maxDamage)}</span>
                        <span className="text-sm tabular-nums" style={{ color: G.boneDim }}>{run.date.slice(5)}</span>
                      </div>
                    );
                  })}
                </div>
              </>)}

            </div>
          );
}
