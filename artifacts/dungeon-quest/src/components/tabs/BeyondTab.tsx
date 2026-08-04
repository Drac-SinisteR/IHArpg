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

export function BeyondTab() {
  const { state, dispatch: _dispatch, saveGame, resetGame, sessionSeconds, liveTotalTimePlayed } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);
  const { player, zone, maxZoneReached, targetEnemyName, masteryShields } = state;
  const weapon    = WEAPONS[player.equipment.weaponTier];
  const armor     = ARMORS[player.equipment.armorTier];
  const accessory = ACCESSORIES[player.equipment.accessoryTier];
  const [huntExpanded, setHuntExpanded] = useState<string|null>(null);
  function travelTo(zoneId: number, closeTab = false) {
    const enemy = targetEnemyName
      ? spawnEnemyByName(targetEnemyName, state.enemyKillCounts, zoneId)
      : spawnEnemy(zoneId, 0, state.enemyKillCounts, zoneId === 12 && isMeadowWindowActive() ? 5 : undefined);
    dispatch({ type: 'TRAVEL_TO_ZONE', payload: { zoneId, enemy } });
  }

          const arenaKills = state.enemyKillCounts ?? {};
          const arenaFighters = [
            { name: 'Furjo Renki',                   level: 500, role: 'Samurai',  img: '/enemies/Furjo renki.png',                       emoji: '⚔️' },
            { name: 'Gojentaka',                     level: 600, role: 'Sorcerer', img: '/enemies/gojentaka.png',                         emoji: '🔮' },
            { name: 'Giest Talok, Paliden of Iserak',level: 700, role: 'Paladin',  img: '/enemies/giest talok paliden of iserak.png',      emoji: '🛡️' },
          ];
          const dummyKills = (state.enemyKillCounts ?? {})['Training Dummy'] ?? 0;
          const dummyLevel = 1 + Math.floor(dummyKills / 500);
          const voidKills  = (state.enemyKillCounts ?? {})['Tarvokna, the Void Lord'] ?? 0;
          const voidImg    = '/enemies/tarvokna the void lord.png';

          const beyondRows = [
            { id: 'training', icon: '🪆', name: 'Training Ground',         status: 'open-green',  diff: 'For beginners',   desc: `Lv ${dummyLevel} dummy · ${fmtN(dummyKills)} kills`, zoneId: TRAINING_DUMMY_ZONE_ID },
            { id: 'arena',    icon: '⚔️', name: 'Combat Arena # 3J9-H88',  status: 'open-amber',  diff: 'Extreme',         desc: 'Three legendary warriors stand eternal guard', zoneId: BEYOND_ARENA_ID },
            { id: 'void',     icon: '👁️', name: 'The Void',                status: 'open-violet', diff: '???',             desc: `Tarvokna, the Void Lord · ${fmtN(voidKills)} kills`, zoneId: VOID_ZONE_ID },
            { id: 'crimson',  icon: '🩸', name: 'The Crimson Wastes',       status: 'sealed',      diff: '—',               desc: 'A sea of red dust that remembers every death.', zoneId: -1 },
            { id: 'hollow',   icon: '🌑', name: 'The Hollow Dark',          status: 'sealed',      diff: '—',               desc: 'Where light has never reached and nothing hungers quietly.', zoneId: -1 },
            { id: 'vault',    icon: '⛓',  name: 'The Shattered Vault',      status: 'sealed',      diff: '—',               desc: 'Something enormous was locked here once. The locks are breaking.', zoneId: -1 },
            { id: 'abyss',   icon: '🌊', name: 'The Sunken Abyss',         status: 'sealed',      diff: '—',               desc: 'Leagues below where the ocean floor should be.', zoneId: -1 },
            { id: 'spire',   icon: '🔥', name: 'The Ashen Spire',          status: 'sealed',      diff: '—',               desc: 'A tower that burned for a thousand years and never fell.', zoneId: -1 },
          ];

          const statusBadge = (s: string) => {
            if (s === 'open-green')  return { bg: 'rgba(22,101,52,0.3)',  border: '1px solid rgba(22,163,74,0.4)',   color: '#4ade80',  label: '🔓 Open' };
            if (s === 'open-amber')  return { bg: 'rgba(78,46,0,0.4)',    border: '1px solid rgba(217,119,6,0.4)',   color: '#fbbf24',  label: '🔓 Open' };
            if (s === 'open-violet') return { bg: 'rgba(46,16,101,0.4)',  border: '1px solid rgba(109,40,217,0.4)', color: '#a78bfa',  label: '🔓 Open' };
            return { bg: G.ashDim, border: G.rowBdr, color: G.boneDim, label: '🔒 Sealed' };
          };

          const accentBorder = (s: string) => {
            if (s === 'open-green')  return 'rgba(34,197,94,0.5)';
            if (s === 'open-amber')  return 'rgba(217,119,6,0.5)';
            if (s === 'open-violet') return 'rgba(109,40,217,0.5)';
            return 'rgba(74,98,120,0.5)';
          };

          return (
            <div className="flex flex-col gap-0">

              {/* ── Command header ── */}
              <div style={{ background: 'rgba(6,8,14,0.99)', borderBottom: '1px solid rgba(74,98,120,0.5)' }}>
                <div className="flex items-center gap-3 px-3 py-1.5">
                  <span className="text-sm font-black text-violet-300">🌌 The Beyond</span>
                  <span className="flex items-center gap-1 text-sm px-2 py-0.5 rounded-full font-bold" style={{ background: 'rgba(6,78,59,0.4)', border: '1px solid rgba(16,185,129,0.4)', color: '#34d399' }}>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse inline-block" />
                    2 zones discovered
                  </span>
                  <span className="ml-auto text-sm italic" style={{ color: G.boneDim }}>Realms beyond the known world — each permanent once opened</span>
                </div>
              </div>

              {/* ── Column headers ── */}
              <div style={{
                display: 'grid', gridTemplateColumns: '28px 1fr 110px 1fr 110px',
                gap: '0 8px', alignItems: 'center', padding: '4px 10px',
                background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)',
                position: 'sticky', top: 0, zIndex: 2,
              }}>
                {['', 'ZONE', 'STATUS', 'DESCRIPTION', 'ACTION'].map((h, i) => (
                  <span key={i} style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>{h}</span>
                ))}
              </div>

              {/* ── Rows ── */}
              <div>
                {beyondRows.map((row, idx) => {
                  const isHere     = zone.zoneId === row.zoneId;
                  const isExpanded = huntExpanded === row.id;
                  const sealed     = row.status === 'sealed';
                  const badge      = statusBadge(row.status);
                  const rowBg      = isHere ? 'rgba(20,30,50,0.95)' : idx % 2 === 0 ? 'rgba(9,11,16,0.97)' : 'rgba(6,8,12,0.97)';

                  return (
                    <div key={row.id}>
                      <div
                        onClick={() => !sealed && setHuntExpanded(isExpanded ? null : row.id)}
                        style={{
                          display: 'grid', gridTemplateColumns: '28px 1fr 110px 1fr 110px',
                          gap: '0 8px', alignItems: 'center', padding: '6px 10px',
                          background: rowBg, borderBottom: '1px solid rgba(40,55,75,0.35)',
                          cursor: sealed ? 'default' : 'pointer',
                          opacity: sealed ? 0.5 : 1,
                        }}
                        onMouseEnter={e => { if (!sealed) (e.currentTarget as HTMLDivElement).style.background = 'rgba(30,40,58,0.9)'; }}
                        onMouseLeave={e => { if (!sealed) (e.currentTarget as HTMLDivElement).style.background = rowBg; }}
                      >
                        <span style={{ fontSize: '16px', filter: sealed ? 'grayscale(1)' : 'none' }}>{row.icon}</span>
                        <div className="text-sm font-bold truncate" style={{ color: sealed ? G.boneDim : G.bone }}>{row.name}</div>
                        <div className="text-sm font-bold px-1.5 py-0.5 rounded text-center" style={{ background: badge.bg, border: badge.border, color: badge.color }}>{badge.label}</div>
                        <div className="text-sm truncate" style={{ color: G.boneDim }}>{row.desc}</div>
                        {sealed ? (
                          <span className="text-sm" style={{ color: G.boneDim }}>—</span>
                        ) : (
                          <button
                            onClick={e => { e.stopPropagation(); travelTo(row.zoneId); }}
                            className="text-sm font-bold px-3 py-1 rounded border transition-all"
                            style={isHere
                              ? { background: 'rgba(74,100,128,0.5)', borderColor: 'rgba(100,140,180,0.7)', color: G.bright, cursor: 'pointer' }
                              : { background: 'rgba(9,11,16,0.9)', borderColor: 'rgba(74,98,120,0.5)', color: G.bone, cursor: 'pointer' }}>
                            {isHere ? '▶ Here' : 'Enter'}
                          </button>
                        )}
                      </div>

                      {/* Expanded detail */}
                      {isExpanded && (
                        <div style={{ padding: '10px 12px', background: 'rgba(4,7,14,0.99)', borderBottom: '1px solid rgba(74,98,120,0.5)', borderLeft: `3px solid ${accentBorder(row.status)}` }}>

                          {row.id === 'training' && (
                            <div className="flex items-center gap-4">
                              <div style={{ width: 62, height: 62, borderRadius: 8, overflow: 'hidden', border: G.rowBdr, flexShrink: 0 }}>
                                <img src="/enemies/training dummy.jpg" alt="Training Dummy" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                              </div>
                              <div className="flex flex-col gap-1">
                                <div className="text-sm font-bold" style={{ color: G.bone }}>Training Dummy — Lv {dummyLevel}</div>
                                <div className="text-sm" style={{ color: G.boneDim }}>HP {dummyLevel} · ATK 1 · DEF 1</div>
                                <div className="text-sm" style={{ color: G.boneDim }}>{fmtN(dummyKills)} kills · next level at {fmtN(dummyLevel * 500)}</div>
                                <div className="text-sm italic" style={{ color: G.boneDim }}>The dummy never attacks. Stats start at 1.</div>
                              </div>
                            </div>
                          )}

                          {row.id === 'arena' && (
                            <div className="flex flex-col gap-3">
                              <div className="text-sm italic" style={{ color: G.boneDim }}>Three legendary warriors stand eternal guard. No one knows who built this arena — or why they will not stop fighting.</div>
                              <div className="flex flex-col gap-2.5">
                                {arenaFighters.map(f => {
                                  const kills = arenaKills[f.name] ?? 0;
                                  return (
                                    <div key={f.name} className="flex items-center gap-3">
                                      <div style={{ width: 62, height: 62, borderRadius: 8, overflow: 'hidden', border: G.rowBdr, flexShrink: 0 }}>
                                        <img src={f.img} alt={f.name} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span className="text-sm font-bold" style={{ color: G.bone }}>{f.name}</span>
                                          {kills >= 50_000 && <span className="text-xs px-1 py-0.5 rounded" style={{ background: 'rgba(88,28,135,0.4)', border: '1px solid rgba(167,139,250,0.4)', color: '#c4b5fd' }}>✦ 100k</span>}
                                        </div>
                                        <div className="flex items-center gap-2 mt-0.5">
                                          <span className="text-sm font-bold text-amber-400">Lv {f.level}</span>
                                          <span className="text-sm" style={{ color: G.boneDim }}>{f.role}</span>
                                          <span className="text-sm" style={{ color: G.boneDim }}>· {fmtN(kills)} kills</span>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                              <div className="text-sm italic" style={{ color: G.boneDim }}>Kill 100k of any fighter → +10 ATK title · Kill 500k of all three → Arena Sovereign (+100 ATK, +25% gold)</div>
                            </div>
                          )}

                          {row.id === 'void' && (
                            <div className="flex items-center gap-4">
                              <div style={{ width: 62, height: 62, borderRadius: 8, overflow: 'hidden', border: '1px solid rgba(109,40,217,0.4)', flexShrink: 0 }}>
                                <img src={voidImg} alt="Tarvokna" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} />
                              </div>
                              <div className="flex flex-col gap-1">
                                <div className="text-sm font-bold text-violet-300">Tarvokna, the Void Lord</div>
                                <div className="text-sm" style={{ color: G.boneDim }}>Lv 10,000 · Demon</div>
                                <div className="text-sm" style={{ color: G.boneDim }}>
                                  Kills: <span className="text-violet-300 font-bold">{fmtN(voidKills)}</span>
                                  {voidKills >= 50_000 && <span className="ml-2 text-xs px-1.5 py-0.5 rounded" style={{ background: 'rgba(88,28,135,0.4)', border: '1px solid rgba(139,92,246,0.4)', color: '#c4b5fd' }}>✦50k</span>}
                                  {voidKills >= 1 && voidKills < 50_000 && <span className="ml-2 text-xs px-1.5 py-0.5 rounded" style={{ background: 'rgba(46,16,101,0.4)', border: '1px solid rgba(109,40,217,0.4)', color: '#a78bfa' }}>Slain</span>}
                                </div>
                                <div className="text-sm italic" style={{ color: G.boneDim }}>Slay once → Void Witness · Slay 50k → Void Sovereign</div>
                              </div>
                            </div>
                          )}

                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="text-center py-2">
                <p className="text-sm italic" style={{ color: G.boneDim }}>The veil grows thin. Watch this space.</p>
              </div>
            </div>
          );
}
