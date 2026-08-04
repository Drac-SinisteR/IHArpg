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

export function SkyFortressTab() {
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

          const sfLevel = state.skyFortressLevel ?? 0;
          const sfMats  = state.skyFortressMaterials ?? 0;
          const isMeadowPlayer = ['testIHAsolo','1ManMonsteR','DracSinisteR','SilverDragoN'].includes(state.player.name) || state.player.name.toLowerCase() === 'tester';
          const isTester    = isMeadowPlayer;
          const stones      = state.foundationStones ?? 0;
          const stonesBought = state.foundationStonesBought ?? 0;

          // SF level names
          const LEVEL_NAMES = ['Ruins','Foundation','Outpost','Stronghold','Citadel','Sky Citadel'];
          const sfLevelName = (lv: number) => {
            if (lv < LEVEL_NAMES.length) return LEVEL_NAMES[lv];
            if (lv < 10)  return 'Aerial Fortress';
            if (lv < 25)  return 'Storm Bastion';
            if (lv < 50)  return 'Cloud Palace';
            if (lv < 100) return 'Heaven Spire';
            if (lv < 250) return 'Divine Keep';
            if (lv < 500) return 'Celestial Citadel';
            if (lv < 1000) return 'Eternal Fortress';
            return 'Absolute Sky';
          };

          // Stone purchase cost tiers
          const stoneBuyCost = (b: number) => b < 100 ? 10_000 : b < 500 ? 50_000 : b < 1000 ? 100_000 : b < 2000 ? 250_000 : 500_000;
          const currentBuyCost = stoneBuyCost(stonesBought);
          const nextTierBought = stonesBought < 100 ? 100 : stonesBought < 500 ? 500 : stonesBought < 1000 ? 1000 : stonesBought < 2000 ? 2000 : null;
          const nextTierCost   = nextTierBought ? stoneBuyCost(nextTierBought) : null;

          // SF upgrade cost in Foundation Stones
          const sfStoneReq  = sfLevel >= 1000 ? null : sfLevel === 0 ? 25 : Math.floor(50 * Math.pow(2, sfLevel - 1));
          const canUpgrade  = sfStoneReq !== null && stones >= sfStoneReq;
          const progressPct = sfStoneReq ? Math.min(100, (stones / sfStoneReq) * 100) : 100;

          // Material resources
          const mRes = state.meadowResources ?? { forest: 0, mountain: 0, quarry: 0, fishing: 0 };
          const resIcons: Record<string,string> = { forest:'🌲', mountain:'⛰️', quarry:'🪨', fishing:'🐟' };
          const resLabels: Record<string,string> = { forest:'Lumber', mountain:'Ore', quarry:'Stone', fishing:'Fish' };
          const maxMat = Math.max(mRes.forest??0, mRes.mountain??0, mRes.quarry??0, mRes.fishing??0);

          const fmtG = (n: number) => n.toLocaleString('en-US');

          const pBuilt   = state.portalsBuilt ?? {};
          const gold     = player.gold;
          const souls    = state.souls ?? 0;
          const fm       = state.fieldMaterials ?? {};
          const sfGateOk = isTester || (state.zoneBossKilled?.[11] === true);
          const resOrder = ['forest','mountain','quarry','fishing'] as const;
          const nextResKey  = resOrder[stonesBought % 4];
          const nextResAmt  = mRes[nextResKey] ?? 0;
          const canBuyStone = nextResAmt >= currentBuyCost;

          // Reveal logic
          const bosses      = state.zoneBossKilled ?? {};
          const bossZones   = Object.keys(bosses).map(Number).filter(z => bosses[z]);
          const maxBossZone = isTester ? 50 : (bossZones.length > 0 ? Math.max(...bossZones) : 11);
          const isRevealed  = (zId: number) => isTester || zId <= 22 || pBuilt[zId] === true || bosses[zId - 1] === true;
          const isGlimpsed  = (zId: number) => !isRevealed(zId) && zId <= maxBossZone + 12;

          const borderColorToHex: Record<string, string> = {
            'border-emerald-700':'#059669','border-stone-600':'#78716c','border-violet-700':'#7c3aed',
            'border-purple-600':'#9333ea','border-red-700':'#b91c1c','border-cyan-700':'#0e7490',
            'border-orange-700':'#c2410c','border-blue-700':'#1d4ed8','border-lime-700':'#4d7c0f',
            'border-slate-600':'#475569','border-teal-600':'#0d9488','border-sky-600':'#0284c7',
            'border-green-600':'#16a34a','border-rose-700':'#be123c','border-indigo-800':'#3730a3',
            'border-green-800':'#166534','border-yellow-700':'#a16207','border-purple-800':'#5b21b6',
            'border-amber-500':'#f59e0b','border-fuchsia-700':'#a21caf','border-red-900':'#7f1d1d',
            'border-violet-500':'#8b5cf6','border-red-800':'#991b1b','border-cyan-600':'#0891b2',
            'border-gray-500':'#6b7280','border-orange-800':'#9a3412','border-blue-400':'#60a5fa',
            'border-slate-400':'#94a3b8','border-stone-700':'#44403c','border-orange-900':'#7c2d12',
            'border-sky-500':'#0ea5e9','border-fuchsia-600':'#c026d3','border-purple-400':'#c084fc',
            'border-yellow-600':'#ca8a04','border-orange-600':'#ea580c','border-pink-600':'#db2777',
            'border-amber-700':'#b45309','border-yellow-400':'#facc15','border-violet-900':'#2e1065',
            'border-amber-600':'#d97706','border-purple-900':'#4a1772','border-teal-500':'#14b8a6',
            'border-blue-300':'#93c5fd','border-indigo-900':'#1e1b4b','border-white':'#f8fafc',
            'border-red-950':'#450a0a',
          };
          const zoneAccent = (zId: number) => borderColorToHex[ZONES[zId]?.borderColor ?? ''] ?? '#7c3aed';

          return (
            <div className="flex flex-col gap-0">

              {/* ── Hero image ── */}
              <div className="relative overflow-hidden" style={{ boxShadow: '0 0 28px rgba(56,189,248,0.35)', border: '1px solid rgba(56,189,248,0.35)', borderRadius: '10px 10px 0 0' }}>
                <img src={`${import.meta.env.BASE_URL}enemies/sky_fortress.webp`} alt="Sky Fortress" className="w-full block" style={{ height: 'auto' }} />
                <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(to top, rgba(1,8,20,0.65) 0%, rgba(1,8,20,0.15) 35%, transparent 60%)' }} />
                <div className="absolute inset-x-0 bottom-0 px-4 pb-3 pt-2">
                  <div className="flex items-end justify-between gap-3 flex-wrap">
                    <div>
                      <div className="text-xs font-black uppercase tracking-[0.2em]" style={{ color: '#7dd3fc', textShadow: '0 0 10px rgba(56,189,248,1)' }}>Sky Fortress</div>
                      <div className="text-2xl font-black tracking-widest leading-tight" style={{ color: '#fff', textShadow: '0 0 24px rgba(56,189,248,1), 0 2px 4px rgba(0,0,0,0.9)' }}>{sfLevelName(sfLevel)}</div>
                      <div className="text-sm" style={{ color: '#bae6fd' }}>Level {sfLevel} · 🪨 {sfMats.toLocaleString()} frags</div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      {sfStoneReq !== null ? (
                        <>
                          <div className="text-sm" style={{ color: canUpgrade ? '#34d399' : '#bae6fd' }}>🧱 {stones.toLocaleString()} / {sfStoneReq.toLocaleString()}</div>
                          <div className="w-40 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(56,80,110,0.4)' }}>
                            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${progressPct}%`, background: canUpgrade ? 'linear-gradient(90deg,#065f46,#10b981,#34d399)' : 'linear-gradient(90deg,#0c4a6e,#0284c7,#38bdf8)', boxShadow: canUpgrade ? '0 0 8px rgba(52,211,153,0.9)' : '0 0 8px rgba(56,189,248,0.9)' }} />
                          </div>
                          <button onClick={() => dispatch({ type: 'UPGRADE_SKY_FORTRESS' })} disabled={!canUpgrade}
                            className="px-3 py-1 rounded-lg border text-sm font-black uppercase tracking-wider transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                            style={canUpgrade ? { background: 'rgba(5,46,22,0.5)', borderColor: 'rgba(52,211,153,0.7)', color: '#6ee7b7', backdropFilter: 'blur(8px)' } : { background: 'rgba(1,15,40,0.5)', borderColor: 'rgba(56,189,248,0.3)', color: '#7dd3fc', backdropFilter: 'blur(8px)' }}>
                            ⚒ Upgrade → Lv {sfLevel + 1}
                          </button>
                        </>
                      ) : (
                        <div className="text-sm font-bold" style={{ color: '#fcd34d' }}>✨ MAX — Absolute Sky!</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* ── Foundation Stones command header ── */}
              <div style={{ background: 'rgba(6,8,14,0.99)', borderBottom: '1px solid rgba(74,98,120,0.5)', borderTop: '1px solid rgba(251,191,36,0.3)' }}>
                <div className="flex items-center gap-3 px-3 py-1.5 flex-wrap">
                  <span className="text-sm font-black" style={{ color: '#fbbf24' }}>🧱 Foundation Stones</span>
                  <span className="text-sm font-black tabular-nums" style={{ color: '#fbbf24' }}>{stones.toLocaleString()}</span>
                  <span className="text-sm" style={{ color: G.boneDim }}>·</span>
                  <span className="text-sm" style={{ color: G.bone }}>Next: <span className="font-bold" style={{ color: '#fff' }}>{resIcons[nextResKey]} {resLabels[nextResKey]}</span> × <span className="font-bold text-amber-300">{currentBuyCost.toLocaleString()}</span></span>
                  {nextTierBought && nextTierCost && <span className="text-sm" style={{ color: G.boneDim }}>tier up @ {nextTierBought} → <span style={{ color: '#f87171' }}>{nextTierCost.toLocaleString()}</span></span>}
                  <div className="ml-auto flex items-center gap-2">
                    {([1, 10, 100] as const).map(qty => (
                      <button key={qty} onClick={() => dispatch({ type: 'BUY_FOUNDATION_STONE', payload: { quantity: qty } })} disabled={!canBuyStone}
                        className="px-2.5 py-0.5 rounded border text-sm font-black transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                        style={canBuyStone ? { background: 'rgba(92,58,0,0.4)', borderColor: 'rgba(251,191,36,0.6)', color: '#fbbf24' } : { background: G.ashDim, borderColor: 'rgba(50,65,85,0.35)', color: G.boneDim }}>
                        ×{qty}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Resource row */}
                <div className="grid grid-cols-4 gap-1.5 px-3 pb-2">
                  {resOrder.map(k => {
                    const amt    = mRes[k] ?? 0;
                    const isNext = k === nextResKey;
                    const enough = isNext && amt >= currentBuyCost;
                    return (
                      <div key={k} className="rounded px-2 py-1 flex items-center gap-1.5"
                        style={{ background: enough ? 'rgba(5,60,28,0.5)' : isNext ? 'rgba(92,58,0,0.3)' : 'rgba(255,255,255,0.04)', border: `1px solid ${enough ? 'rgba(52,211,153,0.4)' : isNext ? 'rgba(251,191,36,0.4)' : 'rgba(255,255,255,0.08)'}` }}>
                        <span className="text-base">{resIcons[k]}</span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold truncate" style={{ color: enough ? '#6ee7b7' : isNext ? '#fbbf24' : G.boneDim }}>{fmtG(amt)}</div>
                          <div className="text-sm leading-none" style={{ color: isNext ? G.bone : G.boneDim }}>{resLabels[k]}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* ── Gate Forge command header ── */}
              <div style={{ background: 'rgba(6,8,14,0.99)', borderBottom: '1px solid rgba(74,98,120,0.5)', borderTop: '1px solid rgba(167,139,250,0.25)' }}>
                <div className="flex items-center gap-3 px-3 py-1.5">
                  <span className="text-sm font-black" style={{ color: '#a78bfa' }}>🌀 Gate Forge</span>
                  <span className="text-sm" style={{ color: '#7dd3fc' }}>🪨 {fmtN(sfMats)}</span>
                  <span className="text-sm" style={{ color: '#fbbf24' }}>💰 {fmtN(gold)}</span>
                  <span className="text-sm" style={{ color: '#c4b5fd' }}>💀 {fmtN(souls)}</span>
                  {!sfGateOk && <span className="ml-auto text-sm italic" style={{ color: G.boneDim }}>🔒 Defeat Sky Fortress boss (Zone 12) to unlock</span>}
                </div>
              </div>

              {/* Gate Forge column headers */}
              {sfGateOk && (
                <div style={{
                  display: 'grid', gridTemplateColumns: '44px 1fr 130px 1fr 90px',
                  gap: '0 8px', alignItems: 'center', padding: '4px 10px',
                  background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)',
                  position: 'sticky', top: 0, zIndex: 2,
                }}>
                  {['ZONE', 'NAME', 'LEVEL RANGE', 'REQUIREMENTS', 'ACTION'].map((h, i) => (
                    <span key={i} style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>{h}</span>
                  ))}
                </div>
              )}

              {/* Gate Forge rows */}
              {sfGateOk && (
                <div>
                  {PORTAL_COSTS.map((p, idx) => {
                    const zId    = p.zoneId;
                    const built  = pBuilt[zId] === true;
                    const zn     = ZONES[zId];
                    const rev    = isRevealed(zId);
                    const glimp  = isGlimpsed(zId);
                    const sealed = !rev && !glimp;
                    const accent = zoneAccent(zId);

                    const sfOk    = sfLevel >= p.sfLvReq;
                    const sfMtOk  = sfMats  >= p.sfMats;
                    const goldOk  = gold    >= p.gold;
                    const soulsOk = souls   >= p.souls;
                    const matsOk  = Object.entries(p.mats).every(([k, v]) => getMatHave(k, fm, mRes) >= v);
                    const allOk   = !sealed && sfOk && sfMtOk && goldOk && soulsOk && matsOk;

                    const lvBase   = zoneBaseLevel(zId);
                    const lvMax    = lvBase + 150;
                    const lvApprox = Math.round(lvBase / 500) * 500;

                    const isExpanded = huntExpanded === `portal-${zId}`;
                    const rowBg = built ? 'rgba(40,10,80,0.6)' : allOk ? 'rgba(0,30,15,0.6)' : sealed ? 'rgba(10,14,28,0.95)' : idx % 2 === 0 ? 'rgba(9,11,16,0.97)' : 'rgba(6,8,12,0.97)';

                    const nameColor = built ? '#c4b5fd' : rev ? G.bone : sealed ? '#4b5e80' : G.boneDim;
                    const lvText    = rev ? `Lv ${lvBase.toLocaleString()}–${lvMax.toLocaleString()}` : glimp ? `~${lvApprox.toLocaleString()}+` : '???';

                    // cost summary for the inline column
                    const reqBits = sealed ? ['???'] : [
                      `🏰${p.sfLvReq}`,
                      `🪨${fmtN(p.sfMats)}`,
                      `💰${fmtN(p.gold)}`,
                      `💀${fmtN(p.souls)}`,
                    ];

                    return (
                      <div key={zId}>
                        <div
                          onClick={() => !sealed && setHuntExpanded(isExpanded ? null : `portal-${zId}`)}
                          style={{
                            display: 'grid', gridTemplateColumns: '44px 1fr 130px 1fr 90px',
                            gap: '0 8px', alignItems: 'center', padding: '5px 10px',
                            background: rowBg, borderBottom: '1px solid rgba(40,55,75,0.35)',
                            cursor: sealed ? 'default' : 'pointer',
                            opacity: sealed ? 0.45 : 1,
                          }}
                          onMouseEnter={e => { if (!sealed) (e.currentTarget as HTMLDivElement).style.background = 'rgba(30,40,58,0.9)'; }}
                          onMouseLeave={e => { if (!sealed) (e.currentTarget as HTMLDivElement).style.background = rowBg; }}
                        >
                          {/* Zone badge */}
                          <div className="flex flex-col items-center justify-center rounded" style={{ width: 36, height: 32, background: sealed ? 'rgba(25,32,65,0.9)' : `${accent}22`, border: `1px solid ${sealed ? 'rgba(55,70,115,0.6)' : `${accent}66`}` }}>
                            <span className="text-sm font-black leading-none" style={{ color: sealed ? '#4b5e80' : accent }}>{sealed ? '?' : zId + 1}</span>
                            {!sealed && <span style={{ color: `${accent}aa`, fontSize: '12px', lineHeight: 1.2 }}>ZONE</span>}
                          </div>

                          {/* Name */}
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-sm font-bold truncate" style={{ color: nameColor, textShadow: built ? `0 0 8px ${accent}88` : 'none' }}>
                              {rev ? (zn?.name ?? `Zone ${zId + 1}`) : sealed ? '??? Sealed' : '??? Shrouded'}
                            </span>
                            {built && <span className="text-sm font-black px-1 py-0.5 rounded flex-shrink-0" style={{ background: 'rgba(88,28,135,0.4)', border: '1px solid rgba(167,139,250,0.5)', color: '#a78bfa' }}>✦</span>}
                          </div>

                          {/* Level range */}
                          <div className="text-sm" style={{ color: G.boneDim }}>
                            {rev && zn?.difficulty && <span className="mr-1.5 font-semibold" style={{ color: `${accent}cc` }}>{zn.difficulty}</span>}
                            <span>{lvText}</span>
                          </div>

                          {/* Cost summary */}
                          <div className="flex flex-wrap gap-x-1.5 gap-y-0.5">
                            {reqBits.map((bit, i) => (
                              <span key={i} className="text-sm" style={{ color: sealed ? '#4b5e80' : G.boneDim }}>{bit}</span>
                            ))}
                          </div>

                          {/* Action */}
                          {built ? (
                            <span className="text-lg" style={{ filter: `drop-shadow(0 0 5px ${accent})` }}>🌀</span>
                          ) : sealed ? (
                            <span className="text-sm" style={{ color: '#4b5e80' }}>🔮 ???</span>
                          ) : (
                            <button
                              onClick={e => { e.stopPropagation(); dispatch({ type: 'BUILD_PORTAL', payload: { zoneId: zId } }); }}
                              disabled={!allOk}
                              className="px-2.5 py-1 rounded border text-sm font-black uppercase tracking-wider transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                              style={allOk ? { background: `${accent}30`, border: `1px solid ${accent}99`, color: accent, boxShadow: `0 0 10px ${accent}44` } : { background: G.ashDim, border: '1px solid rgba(50,65,85,0.4)', color: G.boneDim }}>
                              Forge
                            </button>
                          )}
                        </div>

                        {/* Expanded cost detail */}
                        {isExpanded && !sealed && (
                          <div style={{ padding: '8px 12px 10px', background: 'rgba(4,7,14,0.99)', borderBottom: '1px solid rgba(74,98,120,0.5)', borderLeft: `3px solid ${accent}66` }}>
                            <div className="flex flex-wrap gap-x-4 gap-y-1">
                              <span className="text-sm font-semibold" style={{ color: sfOk ? '#34d399' : G.boneDim }}>🏰 SF Lv {p.sfLvReq}</span>
                              <span className="text-sm font-semibold" style={{ color: sfMtOk ? '#34d399' : G.boneDim }}>🪨 {fmtN(p.sfMats)} frags</span>
                              <span className="text-sm font-semibold" style={{ color: goldOk ? '#34d399' : G.boneDim }}>💰 {fmtN(p.gold)}</span>
                              <span className="text-sm font-semibold" style={{ color: soulsOk ? '#34d399' : '#8a9ab8' }}>💀 {fmtN(p.souls)}</span>
                              {Object.entries(p.mats).map(([key, qty]) => {
                                const drop = FIELD_DROP_BY_KEY[key];
                                const ok   = getMatHave(key, fm, mRes) >= qty;
                                return <span key={key} className="text-sm font-semibold" style={{ color: ok ? '#34d399' : '#8a9ab8' }}>{drop?.emoji ?? '📦'} {fmtN(qty)} {drop?.label ?? key}</span>;
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="px-3 py-1.5" style={{ background: 'rgba(6,8,14,0.99)', borderTop: '1px solid rgba(40,55,75,0.35)' }}>
                <p className="text-sm" style={{ color: G.boneDim }}>🌾 Meadow nodes · 🪨 Skystone Fragments from Sky Fortress · 💀 Souls from the Pit</p>
              </div>

            </div>
          );
}
