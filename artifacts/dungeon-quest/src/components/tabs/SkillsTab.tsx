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

export function SkillsTab() {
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

          const nowMs = Date.now();
          const SKILL_MAX = 10_000;
          const rageLvl  = state.rageLevel     ?? 1;
          const ironLvl  = state.ironskinLevel  ?? 1;
          const burstLvl = state.burstLevel     ?? 1;
          const ovLvl    = state.overflowLevel  ?? 1;
          const ovXp     = state.overflowXp     ?? 0;
          const ovAct    = state.overflowTotalActivations ?? 0;
          const rageActive      = !!(state.rageExpiry     && state.rageExpiry     > nowMs);
          const ironActive      = !!(state.ironskinExpiry && state.ironskinExpiry > nowMs);
          const burstActive     = !!(state.burstExpiry    && state.burstExpiry    > nowMs);
          const overflowActive  = !!(state.overflowExpiry && nowMs < state.overflowExpiry);
          const exhaustionActive= !!(state.exhaustionExpiry && nowMs < state.exhaustionExpiry) && !overflowActive;
          const skillUpgCost = (lvl: number) => lvl >= SKILL_MAX ? 0
            : lvl >= 500 ? 32_000_000 + 1_000_000 * (lvl - 500)
            : lvl >= 200 ? 2_000_000  +   100_000 * (lvl - 200)
            :                             10_000   * lvl;
          const skillDurStr = (lvl: number) => { const s = 600 + (lvl-1)*10; return `${Math.floor(s/60)}m${s%60>0?` ${s%60}s`:''}`; };
          const combatSkills = [
            { id:'rage',     emoji:'👊', name:'Rage',     statLabel:'ATK',   color:'#f87171', accentRgb:'239,68,68',  lvl:rageLvl,  active:rageActive,  bonus:(5+(rageLvl-1)*0.1).toFixed(1),  dur:skillDurStr(rageLvl),  nextBonus:(5+rageLvl*0.1).toFixed(1),  nextDur:skillDurStr(rageLvl+1)  },
            { id:'ironskin', emoji:'🛡', name:'Ironskin', statLabel:'DEF',   color:'#93c5fd', accentRgb:'59,130,246',  lvl:ironLvl,  active:ironActive,  bonus:(5+(ironLvl-1)*0.1).toFixed(1),  dur:skillDurStr(ironLvl),  nextBonus:(5+ironLvl*0.1).toFixed(1),  nextDur:skillDurStr(ironLvl+1)  },
            { id:'burst',    emoji:'⚡', name:'Burst',    statLabel:'Dodge', color:'#86efac', accentRgb:'34,197,94',   lvl:burstLvl, active:burstActive, bonus:(5+(burstLvl-1)*0.1).toFixed(1), dur:skillDurStr(burstLvl), nextBonus:(5+burstLvl*0.1).toFixed(1), nextDur:skillDurStr(burstLvl+1) },
          ];
          const upgradeSkill = (id: string) => {
            if (id==='rage')     dispatch({ type: 'UPGRADE_RAGE' });
            else if (id==='ironskin') dispatch({ type: 'UPGRADE_IRONSKIN' });
            else if (id==='burst')    dispatch({ type: 'UPGRADE_BURST' });
          };
          const craftSkills   = player.craftingSkills   ?? { alchemy:1, weapon:1, armor:1, ring:1, necklace:1, talisman:1 };
          const craftSkillXps = player.craftingSkillXps ?? { alchemy:0, weapon:0, armor:0, ring:0, necklace:0, talisman:0 };
          const CRAFT_DEFS = [
            { key:'alchemy',  emoji:'⚗',  label:'Alchemy',  color:'#fb923c' },
            { key:'weapon',   emoji:'⚔️', label:'Weapon',   color:'#f87171' },
            { key:'armor',    emoji:'🛡️', label:'Armor',    color:'#60a5fa' },
            { key:'ring',     emoji:'💍', label:'Ring',     color:'#a78bfa' },
            { key:'necklace', emoji:'📿', label:'Necklace', color:'#f472b6' },
            { key:'talisman', emoji:'🔮', label:'Talisman', color:'#34d399' },
          ] as const;

          return (
            <div className="flex flex-col gap-0">

              {/* Command header */}
              <div style={{ background: 'rgba(6,8,14,0.99)', borderBottom: '1px solid rgba(74,98,120,0.5)' }}>
                <div className="flex items-center gap-3 px-3 py-1.5 flex-wrap">
                  <span className="text-sm font-black" style={{ color: G.bone }}>⚔ Skills</span>
                  <span className="text-sm" style={{ color: '#fbbf24' }}>💰 {fmtN(player.gold)}</span>
                  {(rageActive || ironActive || burstActive) && <span className="text-sm font-bold text-emerald-400 animate-pulse">● Skills Active</span>}
                  {overflowActive && <span className="text-sm font-bold text-yellow-400 animate-pulse">💥 Overflow!</span>}
                  {exhaustionActive && <span className="text-sm font-bold" style={{ color: G.boneDim }}>😴 Exhausted</span>}
                </div>
              </div>

              {/* ── COMBAT SKILLS ── */}
              <div style={{ background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)', padding: '3px 10px' }}>
                <span style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>⚔ Combat Skills</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '24px 1fr 72px 110px 80px 110px', gap: '0 8px', alignItems: 'center', padding: '4px 10px', background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)', position: 'sticky', top: 0, zIndex: 2 }}>
                {['', 'SKILL', 'LVL', 'BONUS', 'DUR', 'UPGRADE'].map((h, i) => (
                  <span key={i} style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>{h}</span>
                ))}
              </div>
              <div>
                {combatSkills.map((sk, idx) => {
                  const cost = skillUpgCost(sk.lvl);
                  const canAfford = player.gold >= cost && sk.lvl < SKILL_MAX;
                  const isExpanded = huntExpanded === `skill-${sk.id}`;
                  const rowBg = sk.active ? `rgba(${sk.accentRgb},0.07)` : idx % 2 === 0 ? 'rgba(9,11,16,0.97)' : 'rgba(6,8,12,0.97)';
                  return (
                    <div key={sk.id}>
                      <div onClick={() => setHuntExpanded(isExpanded ? null : `skill-${sk.id}`)}
                        style={{ display: 'grid', gridTemplateColumns: '24px 1fr 72px 110px 80px 110px', gap: '0 8px', alignItems: 'center', padding: '6px 10px', background: rowBg, borderBottom: '1px solid rgba(40,55,75,0.35)', cursor: 'pointer' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = 'rgba(30,40,58,0.9)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = rowBg; }}>
                        <span style={{ fontSize: '16px', filter: sk.active ? `drop-shadow(0 0 5px ${sk.color})` : 'none' }}>{sk.emoji}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold" style={{ color: sk.color }}>{sk.name}</span>
                          {sk.active && <span className="text-sm font-bold animate-pulse" style={{ color: sk.color }}>●</span>}
                        </div>
                        <span className="text-sm font-bold tabular-nums" style={{ color: sk.color }}>Lv.{fmtN(sk.lvl)}</span>
                        <span className="text-sm" style={{ color: G.bone }}>+{sk.bonus}% {sk.statLabel}</span>
                        <span className="text-sm" style={{ color: G.boneDim }}>{sk.dur}</span>
                        <button disabled={sk.lvl >= SKILL_MAX || !canAfford}
                          onClick={e => { e.stopPropagation(); upgradeSkill(sk.id); }}
                          className="text-sm font-bold px-2 py-1 rounded border transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                          style={sk.lvl >= SKILL_MAX ? { background: 'rgba(250,204,21,0.08)', borderColor: 'rgba(250,204,21,0.3)', color: '#fbbf24' } : canAfford ? { background: `rgba(${sk.accentRgb},0.15)`, borderColor: `${sk.color}66`, color: sk.color } : { background: G.ashDim, borderColor: 'rgba(50,65,85,0.35)', color: G.boneDim }}>
                          {sk.lvl >= SKILL_MAX ? '✦ MAX' : `⬆ ${fmtN(cost)}g`}
                        </button>
                      </div>
                      {isExpanded && (
                        <div style={{ padding: '8px 12px 10px', background: 'rgba(4,7,14,0.99)', borderBottom: '1px solid rgba(74,98,120,0.5)', borderLeft: `3px solid ${sk.color}55` }}>
                          <div className="text-sm" style={{ color: G.boneDim }}>
                            Next → <span className="font-bold" style={{ color: sk.color }}>+{sk.nextBonus}% {sk.statLabel}</span> · {sk.nextDur}
                            <span className="ml-3 italic">Activate in combat</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Overflow row */}
                {(() => {
                  const xpReq  = Math.floor(41 * Math.pow(2, ovLvl - 1));
                  const xpPct  = ovLvl >= 1000 ? 100 : Math.min(100, (ovXp / xpReq) * 100);
                  const triggerPct = (0.05 + (ovLvl - 1) * 0.01).toFixed(2);
                  const dmgBonus   = (1 + (ovLvl - 1) * 0.01).toFixed(2);
                  const overflowSecs = overflowActive ? Math.ceil((state.overflowExpiry! - nowMs) / 1000) : 0;
                  const exhaustSecs  = exhaustionActive ? Math.ceil((state.exhaustionExpiry! - nowMs) / 1000) : 0;
                  const isExpanded = huntExpanded === 'skill-overflow';
                  const rowBg = overflowActive ? 'rgba(250,204,21,0.06)' : 'rgba(9,11,16,0.97)';
                  return (
                    <div>
                      <div onClick={() => setHuntExpanded(isExpanded ? null : 'skill-overflow')}
                        style={{ display: 'grid', gridTemplateColumns: '24px 1fr 72px 110px 80px 110px', gap: '0 8px', alignItems: 'center', padding: '6px 10px', background: rowBg, borderBottom: '1px solid rgba(40,55,75,0.35)', cursor: 'pointer' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = 'rgba(30,40,58,0.9)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = rowBg; }}>
                        <span style={{ fontSize: '16px', filter: overflowActive ? 'drop-shadow(0 0 5px #fbbf24)' : 'none' }}>🌀</span>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-sm font-bold" style={{ color: '#fbbf24' }}>Overflow</span>
                          {overflowActive && <span className="text-sm font-bold text-yellow-400 animate-pulse">💥 {Math.floor(overflowSecs/60)}:{String(overflowSecs%60).padStart(2,'0')}</span>}
                          {exhaustionActive && <span className="text-sm" style={{ color: G.boneDim }}>😴 {Math.floor(exhaustSecs/60)}:{String(exhaustSecs%60).padStart(2,'0')}</span>}
                        </div>
                        <span className="text-sm font-bold tabular-nums" style={{ color: '#fbbf24' }}>Lv.{fmtN(ovLvl)}</span>
                        <span className="text-sm" style={{ color: G.bone }}>×{dmgBonus} overkill</span>
                        <span className="text-sm" style={{ color: G.boneDim }}>{triggerPct}%</span>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          {ovLvl < 1000 ? (
                            <>
                              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                                <div className="h-full rounded-full" style={{ width: `${xpPct}%`, background: 'linear-gradient(90deg,rgba(251,191,36,0.6),#fbbf24)' }} />
                              </div>
                              <span className="text-sm tabular-nums" style={{ color: G.boneDim }}>{ovXp}/{xpReq} XP</span>
                            </>
                          ) : <span className="text-sm font-bold" style={{ color: '#fbbf24' }}>✦ MAX</span>}
                        </div>
                      </div>
                      {isExpanded && (
                        <div style={{ padding: '8px 12px 10px', background: 'rgba(4,7,14,0.99)', borderBottom: '1px solid rgba(74,98,120,0.5)', borderLeft: '3px solid rgba(251,191,36,0.4)' }}>
                          <p className="text-sm" style={{ color: G.boneDim }}>Passive — triggers at <strong style={{ color:'#fbbf24' }}>{triggerPct}%</strong>/min when all 3 skills active. Overkill ×<strong style={{ color:'#fbbf24' }}>{dmgBonus}</strong> chains for 10 min. Exhaustion 30 min after. <span className="tabular-nums">{ovAct.toLocaleString()}</span> activations · 1 XP each.</p>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* ── GATHERING SKILLS ── */}
              <div style={{ background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)', borderTop: '1px solid rgba(74,98,120,0.4)', padding: '3px 10px', marginTop: 2 }}>
                <span style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>🌿 Gathering Skills</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '24px 1fr 72px 1fr 90px', gap: '0 8px', alignItems: 'center', padding: '4px 10px', background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)' }}>
                {['', 'NODE', 'LVL', 'XP PROGRESS', 'DROPS'].map((h, i) => (
                  <span key={i} style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>{h}</span>
                ))}
              </div>
              <div>
                {(['forest','mountain','quarry','fishing'] as const).map((nodeType, idx) => {
                  const nInfo = GATHER_NODE_INFO[nodeType];
                  const lvl   = (state.meadowNodeLevel ?? {})[nodeType] ?? 1;
                  const xp    = (state.meadowNodeXp   ?? {})[nodeType] ?? 0;
                  const xpReq = Math.floor(41 * Math.pow(2, lvl - 1));
                  const xpPct = Math.min(100, (xp / xpReq) * 100);
                  const drops = FIELD_NODE_DROPS[nodeType];
                  const discovered = state.discoveredMaterials ?? [];
                  const foundDrops = drops.filter(d => discovered.includes(d.key));
                  const mUpg = (state.zoneUpgrades ?? {})[12] ?? {};
                  const isExpanded = huntExpanded === `gather-${nodeType}`;
                  const rowBg = idx % 2 === 0 ? 'rgba(9,11,16,0.97)' : 'rgba(6,8,12,0.97)';
                  return (
                    <div key={nodeType}>
                      <div onClick={() => setHuntExpanded(isExpanded ? null : `gather-${nodeType}`)}
                        style={{ display: 'grid', gridTemplateColumns: '24px 1fr 72px 1fr 90px', gap: '0 8px', alignItems: 'center', padding: '6px 10px', background: rowBg, borderBottom: '1px solid rgba(40,55,75,0.35)', cursor: 'pointer' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = 'rgba(30,40,58,0.9)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = rowBg; }}>
                        <span style={{ fontSize: '16px', filter: `drop-shadow(0 0 5px ${nInfo.color})` }}>{nInfo.emoji}</span>
                        <span className="text-sm font-bold" style={{ color: nInfo.color }}>{nInfo.label}</span>
                        <span className="text-sm font-bold tabular-nums" style={{ color: nInfo.color }}>Lv.{lvl}</span>
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${xpPct}%`, background: `linear-gradient(90deg,${nInfo.color}88,${nInfo.color})` }} />
                          </div>
                          <span className="text-sm tabular-nums" style={{ color: G.boneDim }}>{xp}/{xpReq} XP</span>
                        </div>
                        <span className="text-sm" style={{ color: G.boneDim }}>{foundDrops.length}/{drops.length} drops</span>
                      </div>
                      {isExpanded && (
                        <div style={{ padding: '8px 12px 10px', background: 'rgba(4,7,14,0.99)', borderBottom: '1px solid rgba(74,98,120,0.5)', borderLeft: `3px solid ${nInfo.color}55` }}>
                          {foundDrops.length > 0 ? (
                            <div className="flex flex-col gap-0.5">
                              {foundDrops.map(d => (
                                <div key={d.key} className="flex items-center justify-between">
                                  <span className="text-sm font-bold" style={{ color: d.color }}>{d.emoji} {d.label}</span>
                                  <span className="text-sm tabular-nums" style={{ color: G.boneDim }}>{FIELD_DROP_RATES[d.rarity]}</span>
                                </div>
                              ))}
                              {drops.length - foundDrops.length > 0 && <div className="text-sm italic" style={{ color: G.boneDim }}>+{drops.length - foundDrops.length} undiscovered…</div>}
                            </div>
                          ) : <span className="text-sm italic" style={{ color: G.pos }}>Gather to reveal drops</span>}
                          {(() => {
                            const baseLv = (mUpg[`${nodeType}_base`] ?? 0) as number;
                            const twinLv = (mUpg[`${nodeType}_twin`] ?? 0) as number;
                            const zerkLv = (mUpg[`${nodeType}_zerk`] ?? 0) as number;
                            const veinLv = (mUpg[`${nodeType}_vein`] ?? 0) as number;
                            const any = baseLv + twinLv + zerkLv + veinLv > 0;
                            if (!any) return <div className="text-sm italic mt-1" style={{ color: G.boneDim }}>No tower upgrades yet</div>;
                            return (
                              <div className="flex flex-wrap gap-x-3 mt-1">
                                {baseLv > 0 && <span className="text-sm font-bold" style={{ color: '#4ade80' }}>🌾 +{baseLv*5}% yield</span>}
                                {twinLv > 0 && <span className="text-sm font-bold" style={{ color: '#fbbf24' }}>⚡ {(twinLv*0.5).toFixed(1)}% twin</span>}
                                {zerkLv > 0 && <span className="text-sm font-bold" style={{ color: '#f97316' }}>🔥 {(zerkLv*0.3).toFixed(1)}% rush</span>}
                                {veinLv > 0 && <span className="text-sm font-bold" style={{ color: '#a78bfa' }}>💎 +{(veinLv*0.5).toFixed(1)}% rare</span>}
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* ── CRAFTING SKILLS ── */}
              <div style={{ background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)', borderTop: '1px solid rgba(74,98,120,0.4)', padding: '3px 10px', marginTop: 2 }}>
                <span style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>⚒️ Crafting Skills</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '24px 1fr 72px 80px 90px 1fr', gap: '0 8px', alignItems: 'center', padding: '4px 10px', background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)' }}>
                {['', 'SKILL', 'LVL', 'FAIL%', 'BONUS%', 'XP PROGRESS'].map((h, i) => (
                  <span key={i} style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>{h}</span>
                ))}
              </div>
              <div>
                {CRAFT_DEFS.map(({ key, emoji, label, color }, idx) => {
                  const lvl      = (craftSkills as any)[key]   ?? 1;
                  const xp       = (craftSkillXps as any)[key] ?? 0;
                  const xpNeeded = lvl * 50;
                  const pct      = Math.min(100, (xp / xpNeeded) * 100);
                  const fail     = (craftFailChance(lvl) * 100).toFixed(1);
                  const bonus    = (craftUpgradeChance(lvl) * 100).toFixed(2);
                  const rowBg    = idx % 2 === 0 ? 'rgba(9,11,16,0.97)' : 'rgba(6,8,12,0.97)';
                  return (
                    <div key={key} style={{ display: 'grid', gridTemplateColumns: '24px 1fr 72px 80px 90px 1fr', gap: '0 8px', alignItems: 'center', padding: '6px 10px', background: rowBg, borderBottom: '1px solid rgba(40,55,75,0.35)' }}>
                      <span style={{ fontSize: '16px' }}>{emoji}</span>
                      <span className="text-sm font-bold" style={{ color }}>{label}</span>
                      <span className="text-sm font-bold tabular-nums" style={{ color }}>Lv.{lvl}</span>
                      <span className="text-sm tabular-nums" style={{ color: '#f87171' }}>{fail}%</span>
                      <span className="text-sm tabular-nums" style={{ color: '#fbbf24' }}>{bonus}%</span>
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: `linear-gradient(90deg,${color}70,${color})` }} />
                        </div>
                        <span className="text-sm tabular-nums" style={{ color: G.boneDim }}>{Math.floor(xp)}/{xpNeeded} XP</span>
                      </div>
                    </div>
                  );
                })}
                <div className="px-3 py-1.5" style={{ background: 'rgba(6,8,14,0.99)', borderTop: '1px solid rgba(40,55,75,0.35)' }}>
                  <p className="text-sm" style={{ color: G.boneDim }}>Each craft type levels independently · 25% fail at Lv.1 → 0% at Lv.251 · Bonus tier 0% → 15% cap at Lv.301</p>
                </div>
              </div>

              {/* ── ENCHANTING SKILL ── */}
              <div style={{ background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)', borderTop: '1px solid rgba(74,98,120,0.4)', padding: '3px 10px', marginTop: 2 }}>
                <span style={{ color: '#c084fc', fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>✨ Enchanting Skill</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '24px 1fr 72px 120px 1fr', gap: '0 8px', alignItems: 'center', padding: '4px 10px', background: 'rgba(8,12,20,0.98)', borderBottom: '1px solid rgba(74,98,120,0.4)' }}>
                {['', 'SKILL', 'LVL', 'BONUS CHANCE', 'XP PROGRESS'].map((h, i) => (
                  <span key={i} style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>{h}</span>
                ))}
              </div>
              {(() => {
                const encLvl     = player.enchanterLevel ?? 1;
                const encXp      = player.enchanterXp    ?? 0;
                const encXpNeeded = encLvl * 50;
                const encXpPct   = Math.min(100, (encXp / encXpNeeded) * 100);
                const bonusPct   = ((encLvl - 1) * 0.25).toFixed(2);
                return (
                  <div style={{ display: 'grid', gridTemplateColumns: '24px 1fr 72px 120px 1fr', gap: '0 8px', alignItems: 'center', padding: '6px 10px', background: 'rgba(9,11,16,0.97)', borderBottom: '1px solid rgba(40,55,75,0.35)' }}>
                    <span style={{ fontSize: '16px', filter: 'drop-shadow(0 0 4px #c084fc)' }}>✨</span>
                    <span className="text-sm font-bold" style={{ color: '#c084fc' }}>Enchanting</span>
                    <span className="text-sm font-bold tabular-nums" style={{ color: '#c084fc' }}>Lv.{fmtN(encLvl)}</span>
                    <span className="text-sm tabular-nums" style={{ color: '#e9d5ff' }}>+{bonusPct}% / level</span>
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${encXpPct}%`, background: 'linear-gradient(90deg,rgba(192,132,252,0.6),#c084fc)' }} />
                      </div>
                      <span className="text-sm tabular-nums" style={{ color: G.boneDim }}>{Math.floor(encXp)}/{encXpNeeded} XP · +1 per success</span>
                    </div>
                  </div>
                );
              })()}
              <div className="px-3 py-1.5" style={{ background: 'rgba(6,8,14,0.99)', borderTop: '1px solid rgba(40,55,75,0.35)' }}>
                <p className="text-sm" style={{ color: G.boneDim }}>Level up by successfully enchanting gear · Each level adds +0.25% success chance · Base chance 25% → ~2.5% at high +levels</p>
              </div>

            </div>
          );
}
