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

export function TitlesTab() {
  const { state, dispatch: _dispatch, saveGame, resetGame, sessionSeconds, liveTotalTimePlayed } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);
  const { player, zone, maxZoneReached, targetEnemyName, masteryShields } = state;
  const weapon    = WEAPONS[player.equipment.weaponTier];
  const armor     = ARMORS[player.equipment.armorTier];
  const accessory = ACCESSORIES[player.equipment.accessoryTier];
  const [titleFilter, setTitleFilter] = useState<'all'|'earned'|'locked'>('all');
  const [titleTierFilter, setTitleTierFilter] = useState<TitleTier|'all'>('all');
  const [huntExpanded, setHuntExpanded] = useState<string|null>(null);

          const earnedSet    = new Set(state.earnedTitles  ?? []);
          const bondedSet    = new Set(state.bondedTitles  ?? []);
          const equippedId   = state.equippedTitleId ?? null;
          const displayId    = state.displayTitleId  ?? null;
          const bondingSeconds = state.titleBondingSeconds ?? {};
          const bondedCount = bondedSet.size;
          const pendingCount = earnedSet.size;
          const unlockedCount = bondedCount + pendingCount;

          const totalBonuses = getTotalTitleBonuses(state.bondedTitles ?? []);
          const bonusParts: string[] = [];
          if (totalBonuses.attack)     bonusParts.push(`+${fmtN(totalBonuses.attack)} ATK`);
          if (totalBonuses.defense)    bonusParts.push(`+${fmtN(totalBonuses.defense)} DEF`);
          if (totalBonuses.maxHp)      bonusParts.push(`+${fmtN(totalBonuses.maxHp)} HP`);
          if (totalBonuses.critChance) bonusParts.push(`+${(totalBonuses.critChance*100).toFixed(1)}% Crit`);
          if (totalBonuses.goldMult)   bonusParts.push(`+${(totalBonuses.goldMult*100).toFixed(0)}% Gold`);
          if (totalBonuses.xpMult)     bonusParts.push(`+${(totalBonuses.xpMult*100).toFixed(0)}% XP`);

          function getTitleProgress(req: typeof TITLES[number]['requirement']): string {
            switch (req.type) {
              case 'totalKills':    return `${fmtN(player.totalKills)} / ${fmtN(req.value)} kills`;
              case 'level':         return `Lv ${player.level} / ${fmtN(req.value)}`;
              case 'maxZone':       return `Zone ${maxZoneReached + 1} / ${req.value + 1}`;
              case 'timePlayed': {
                const h = Math.floor(liveTotalTimePlayed / 3600);
                return `${h}h / ${Math.floor(req.value/3600)}h played`;
              }
              case 'deaths':        return `${fmtN(state.totalDeaths ?? 0)} / ${fmtN(req.value)} deaths`;
              case 'souls':         return `${fmtN(state.souls ?? 0)} / ${fmtN(req.value)} souls`;
              case 'pitBestWave':   return `Wave ${state.pitBestWave ?? 0} / ${req.value}`;
              case 'weaponTier':    return `Weapon T${player.equipment?.weaponTier ?? 0} / T${req.value}`;
              case 'armorTier':     return `Armor T${player.equipment?.armorTier ?? 0} / T${req.value}`;
              case 'accessoryTier': return `Acc T${player.equipment?.accessoryTier ?? 0} / T${req.value}`;
              case 'gold':          return `${fmtN(player.gold)} / ${fmtN(req.value)} gold`;
              case 'killsOfEnemy':  return `${fmtN(state.enemyKillCounts?.[req.enemyName ?? ''] ?? 0)} / ${fmtN(req.value)} kills`;
              case 'masteryMarks': {
                const total = Object.values(state.enemyKillCounts ?? {}).reduce((a, k) => a + Math.floor((k as number) / 50_000), 0);
                return `${total} / ${req.value} marks`;
              }
              case 'rarityKills': {
                let total = 0;
                for (const byTier of Object.values(state.rarityKillCounts ?? {}))
                  for (const c of Object.values(byTier as Record<number,number>)) total += c;
                return `${fmtN(total)} / ${fmtN(req.value)} rare kills`;
              }
              case 'beyondArenaComplete': {
                const kc = state.enemyKillCounts ?? {};
                const minKills = Math.min(kc['Furjo Renki'] ?? 0, kc['Gojentaka'] ?? 0, kc['Giest Talok, Paliden of Iserak'] ?? 0);
                return `${fmtN(minKills)} / ${fmtN(req.value)} arena kills`;
              }
              case 'skyFortressLevel':       return `Fortress Lv ${state.skyFortressLevel ?? 0} / ${req.value}`;
              case 'foundationStonesBought': return `${fmtN(state.foundationStonesBought ?? 0)} / ${fmtN(req.value)} stones`;
              case 'meadowNodeLevel': {
                const n = state.meadowNodeLevel ?? { forest: 1, mountain: 1, quarry: 1, fishing: 1 };
                const minLvl = Math.min(n.forest, n.mountain, n.quarry, n.fishing);
                return `Nodes Lv ${minLvl} / ${req.value}`;
              }
              case 'craftingLevel':      return `Crafting Lv ${player.craftingLevel ?? 1} / ${req.value}`;
              case 'craftedItemsTotal': {
                const total = (state.craftedBag ?? []).reduce((s: number, b: { qty?: number }) => s + (b.qty ?? 1), 0);
                return `${fmtN(total)} / ${fmtN(req.value)} crafted`;
              }
              default: return '';
            }
          }

          function getTitlePct(req: typeof TITLES[number]['requirement']): number {
            let cur = 0, max = 1;
            switch (req.type) {
              case 'totalKills':    cur = player.totalKills; max = req.value; break;
              case 'level':         cur = player.level; max = req.value; break;
              case 'maxZone':       cur = maxZoneReached; max = req.value; break;
              case 'timePlayed':    cur = liveTotalTimePlayed; max = req.value; break;
              case 'deaths':        cur = state.totalDeaths ?? 0; max = req.value; break;
              case 'souls':         cur = state.souls ?? 0; max = req.value; break;
              case 'pitBestWave':   cur = state.pitBestWave ?? 0; max = req.value; break;
              case 'weaponTier':    cur = player.equipment?.weaponTier ?? 0; max = req.value; break;
              case 'armorTier':     cur = player.equipment?.armorTier ?? 0; max = req.value; break;
              case 'accessoryTier': cur = player.equipment?.accessoryTier ?? 0; max = req.value; break;
              case 'gold':          cur = player.gold; max = req.value; break;
              case 'killsOfEnemy':  cur = state.enemyKillCounts?.[req.enemyName ?? ''] ?? 0; max = req.value; break;
              case 'masteryMarks':  cur = Object.values(state.enemyKillCounts ?? {}).reduce((a, k) => a + Math.floor((k as number) / 50_000), 0); max = req.value; break;
              case 'rarityKills': {
                let total = 0;
                for (const byTier of Object.values(state.rarityKillCounts ?? {}))
                  for (const c of Object.values(byTier as Record<number,number>)) total += c;
                cur = total; max = req.value; break;
              }
              case 'beyondArenaComplete': {
                const kc = state.enemyKillCounts ?? {};
                cur = Math.min(kc['Furjo Renki'] ?? 0, kc['Gojentaka'] ?? 0, kc['Giest Talok, Paliden of Iserak'] ?? 0);
                max = req.value; break;
              }
              case 'skyFortressLevel':       cur = state.skyFortressLevel ?? 0; max = req.value; break;
              case 'foundationStonesBought': cur = state.foundationStonesBought ?? 0; max = req.value; break;
              case 'meadowNodeLevel': {
                const n = state.meadowNodeLevel ?? { forest: 1, mountain: 1, quarry: 1, fishing: 1 };
                cur = Math.min(n.forest, n.mountain, n.quarry, n.fishing); max = req.value; break;
              }
              case 'craftingLevel':      cur = player.craftingLevel ?? 1; max = req.value; break;
              case 'craftedItemsTotal': {
                cur = (state.craftedBag ?? []).reduce((s: number, b: { qty?: number }) => s + (b.qty ?? 1), 0);
                max = req.value; break;
              }
              default: break;
            }
            return Math.min(100, (cur / Math.max(1, max)) * 100);
          }

          function fmtBonus(b: typeof TITLES[number]['bonus']): string {
            const p: string[] = [];
            if (b.attack)     p.push(`+${b.attack * 3} ATK`);
            if (b.defense)    p.push(`+${b.defense * 3} DEF`);
            if (b.maxHp)      p.push(`+${fmtN(b.maxHp * 3)} HP`);
            if (b.critChance) p.push(`+${(b.critChance*3*100).toFixed(1)}% Crit`);
            if (b.critDamage) p.push(`+${(b.critDamage*3*100).toFixed(0)}% CritDMG`);
            if (b.dodge)      p.push(`+${(b.dodge*3*100).toFixed(1)}% Dodge`);
            if (b.goldMult)   p.push(`+${(b.goldMult*3*100).toFixed(0)}% Gold`);
            if (b.xpMult)     p.push(`+${(b.xpMult*3*100).toFixed(0)}% XP`);
            if (b.agility)    p.push(`+${b.agility * 3} Agi`);
            return p.join(' · ');
          }

          function fmtTimeRemaining(seconds: number): string {
            if (seconds < 3600)  return `${Math.ceil(seconds/60)}m`;
            if (seconds < 86400) return `${Math.floor(seconds/3600)}h ${Math.ceil((seconds%3600)/60)}m`;
            return `${Math.floor(seconds/86400)}d ${Math.floor((seconds%86400)/3600)}h`;
          }

          const TIER_ORDER: TitleTier[] = ['bronze','silver','gold','platinum','diamond'];

          const filteredTitles = TITLES.filter(t => {
            const isBonded  = bondedSet.has(t.id);
            const isPending = earnedSet.has(t.id);
            const isUnlocked = isBonded || isPending;
            if (titleFilter === 'earned'  && !isUnlocked) return false;
            if (titleFilter === 'locked'  && isUnlocked)  return false;
            if (titleTierFilter !== 'all' && t.tier !== titleTierFilter) return false;
            return true;
          });

          return (
            <div className="flex flex-col gap-0">

              {/* ── Command header ── */}
              <div style={{ background: 'rgba(6,8,14,0.99)', borderBottom: '1px solid rgba(74,98,120,0.5)' }}>

                {/* Top bar: summary stats */}
                <div className="flex items-center gap-2 px-2 py-1" style={{ borderBottom: '1px solid rgba(50,65,85,0.4)' }}>
                  <span className="text-xs font-black text-yellow-300">🏆 Titles</span>
                  <span className="text-xs" style={{ color: G.boneDim }}>
                    <span className="text-emerald-400 font-bold">{bondedCount}</span> bonded ·{' '}
                    <span className="text-yellow-300 font-bold">{pendingCount}</span> pending ·{' '}
                    <span style={{ color: G.boneDim }}>{TITLES.length - unlockedCount}</span> locked
                  </span>
                  {equippedId && (() => {
                    const t = TITLES.find(x => x.id === equippedId);
                    if (!t) return null;
                    const req = (t.bondHours ?? getBondHours(t.bonus)) * 3600;
                    const done = bondingSeconds[equippedId] ?? 0;
                    const rem = Math.max(0, req - done);
                    const pct = Math.min(100, (done / req) * 100);
                    return (
                      <div className="ml-auto flex items-center gap-1.5">
                        <span className="text-xs font-semibold" style={{ color: G.bright }}>🔗 {t.name}</span>
                        <div style={{ width: 60, height: 4, background: 'rgba(255,255,255,0.06)', borderRadius: 2, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${pct}%`, background: 'linear-gradient(to right,#0891b2,#22d3ee)', borderRadius: 2 }} />
                        </div>
                        <span className="text-xs" style={{ color: G.boneDim }}>{fmtTimeRemaining(rem)}</span>
                      </div>
                    );
                  })()}
                  {bonusParts.length > 0 && !equippedId && (
                    <span className="ml-auto text-xs text-emerald-400/80">{bonusParts.join(' · ')}</span>
                  )}
                </div>

                {/* Filters row */}
                <div className="flex items-center gap-1 px-2 py-1 flex-wrap">
                  {(['all','earned','locked'] as const).map(f => (
                    <button key={f} onClick={() => setTitleFilter(f)}
                      className="px-1.5 py-px rounded text-xs font-semibold border transition-all"
                      style={titleFilter === f
                        ? { background: 'rgba(74,100,128,0.35)', color: G.bright, borderColor: 'rgba(100,140,180,0.7)', cursor: 'pointer' }
                        : { background: 'rgba(9,11,16,0.9)', color: G.boneDim, borderColor: 'rgba(50,65,85,0.45)', cursor: 'pointer' }}>
                      {f === 'all' ? `All (${TITLES.length})` : f === 'earned' ? `⭐ Unlocked (${unlockedCount})` : `🔒 Locked (${TITLES.length-unlockedCount})`}
                    </button>
                  ))}
                  <div className="flex gap-0.5 ml-auto">
                    {(['all', ...TIER_ORDER] as const).map(tier => {
                      const colors = tier === 'all' ? null : TIER_COLORS[tier];
                      const active = titleTierFilter === tier;
                      return (
                        <button key={tier} onClick={() => setTitleTierFilter(tier as TitleTier | 'all')}
                          className={`px-1.5 py-px rounded text-xs font-bold border transition-all ${active && colors ? `${colors.bg} ${colors.text} ${colors.border}` : ''}`}
                          style={active ? (colors ? { cursor: 'pointer' } : { background: 'rgba(74,100,128,0.35)', color: G.bright, borderColor: 'rgba(100,140,180,0.7)', cursor: 'pointer' })
                            : { background: 'rgba(9,11,16,0.9)', color: G.boneDim, borderColor: 'rgba(50,65,85,0.45)', cursor: 'pointer' }}>
                          {tier === 'all' ? 'All' : TIER_LABEL[tier]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* ── Column headers ── */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '16px 1fr 68px 1fr 100px',
                gap: '0 4px',
                alignItems: 'center',
                padding: '3px 8px',
                background: 'rgba(8,12,20,0.98)',
                borderBottom: '1px solid rgba(74,98,120,0.4)',
                position: 'sticky',
                top: 0,
                zIndex: 2,
              }}>
                {['', 'TITLE', 'TIER', 'BONUS', 'PROGRESS / ACTION'].map((h, i) => (
                  <span key={i} style={{ color: G.accent, fontSize: '12px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase' }}>{h}</span>
                ))}
              </div>

              {/* ── Rows ── */}
              {filteredTitles.length === 0 ? (
                <div className="text-center py-8 text-sm" style={{ color: G.boneDim }}>No titles match this filter.</div>
              ) : (
                <div>
                  {filteredTitles.map((title, idx) => {
                    const isBonded   = bondedSet.has(title.id);
                    const isPending  = earnedSet.has(title.id);
                    const isEquipped = equippedId === title.id;
                    const isExpanded = huntExpanded === title.id;
                    const bondH      = title.bondHours ?? getBondHours(title.bonus);
                    const bondSec    = bondH * 3600;
                    const doneSec    = bondingSeconds[title.id] ?? 0;
                    const bondPct    = isEquipped || isBonded ? Math.min(100, (doneSec / bondSec) * 100) : 0;
                    const remSec     = Math.max(0, bondSec - doneSec);
                    const reqPct     = isPending || isBonded ? 100 : getTitlePct(title.requirement);
                    const reqTxt     = getTitleProgress(title.requirement);
                    const c          = TIER_COLORS[title.tier];
                    const bonusStr   = fmtBonus(title.bonus);

                    const statusIcon = isBonded ? '⚡' : isEquipped ? '🔗' : isPending ? '⭐' : '🔒';
                    const nameColor  = isBonded ? c.text : isEquipped ? 'text-cyan-300' : isPending ? 'text-yellow-300' : '';

                    const rowBg = isEquipped
                      ? 'rgba(8,40,50,0.9)'
                      : isBonded
                      ? 'rgba(8,22,8,0.9)'
                      : idx % 2 === 0 ? 'rgba(9,11,16,0.97)' : 'rgba(6,8,12,0.97)';

                    return (
                      <div key={title.id}>
                        {/* Main row */}
                        <div
                          onClick={() => setHuntExpanded(isExpanded ? null : title.id)}
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '16px 1fr 68px 1fr 100px',
                            gap: '0 4px',
                            alignItems: 'center',
                            padding: '4px 8px',
                            background: rowBg,
                            borderBottom: '1px solid rgba(40,55,75,0.35)',
                            cursor: 'pointer',
                            opacity: !isPending && !isBonded && !isEquipped ? 0.65 : 1,
                          }}
                          onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.background = 'rgba(30,40,58,0.9)'; }}
                          onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.background = rowBg; }}
                        >
                          {/* Status icon */}
                          <span style={{ fontSize: '12px', lineHeight: 1 }}>{statusIcon}</span>

                          {/* Name */}
                          <div style={{ minWidth: 0 }}>
                            <div className={`text-xs font-bold truncate ${nameColor}`}
                              style={{ fontFamily: TITLE_FONTS[title.id] ? `'${TITLE_FONTS[title.id]}', serif` : undefined }}>
                              {title.name}
                            </div>
                            {displayId === title.id && (
                              <span style={{ fontSize: '12px', fontWeight: 700, color: '#fb923c' }}>📌 on profile</span>
                            )}
                          </div>

                          {/* Tier badge */}
                          <div className={`text-xs font-bold px-1 py-px rounded text-center truncate ${c.bg} ${c.text} ${c.border}`} style={{ border: undefined }}>
                            {TIER_LABEL[title.tier]}
                          </div>

                          {/* Bonus */}
                          <div className={`text-xs font-semibold truncate ${isBonded ? 'text-emerald-400' : isPending || isEquipped ? 'text-yellow-500/80' : ''}`}
                            style={{ color: !isBonded && !isPending && !isEquipped ? G.boneDim : undefined, minWidth: 0, overflow: 'hidden' }}>
                            {bonusStr}
                          </div>

                          {/* Progress / action */}
                          <div style={{ minWidth: 0 }}>
                            {isBonded ? (
                              <span className="text-xs text-emerald-500 font-semibold">⚡ Bonded</span>
                            ) : isEquipped ? (
                              <div>
                                <div style={{ height: 3, background: 'rgba(255,255,255,0.06)', borderRadius: 2, overflow: 'hidden', marginBottom: 2 }}>
                                  <div style={{ height: '100%', width: `${bondPct}%`, background: 'linear-gradient(to right,#0891b2,#22d3ee)' }} />
                                </div>
                                <span className="text-xs" style={{ color: G.boneDim }}>{fmtTimeRemaining(remSec)} left</span>
                              </div>
                            ) : isPending ? (
                              <div className="flex items-center gap-1">
                                {doneSec > 0 && (
                                  <div style={{ flex: 1, height: 3, background: 'rgba(255,255,255,0.06)', borderRadius: 2, overflow: 'hidden' }}>
                                    <div style={{ height: '100%', width: `${bondPct}%`, background: 'rgba(234,179,8,0.5)' }} />
                                  </div>
                                )}
                                <button
                                  onClick={e => { e.stopPropagation(); dispatch({ type: 'EQUIP_TITLE', payload: { titleId: title.id } }); }}
                                  disabled={!!equippedId}
                                  className="text-xs font-bold px-1.5 py-px rounded border transition-all"
                                  style={equippedId
                                    ? { background: 'rgba(9,11,16,0.9)', color: G.boneDim, borderColor: 'rgba(50,65,85,0.4)', cursor: 'not-allowed' }
                                    : { background: 'rgba(74,100,128,0.3)', color: G.bright, borderColor: 'rgba(100,140,180,0.6)', cursor: 'pointer' }}>
                                  {equippedId ? 'In use' : 'Equip'}
                                </button>
                              </div>
                            ) : (
                              <div>
                                <div style={{ height: 3, background: 'rgba(255,255,255,0.06)', borderRadius: 2, overflow: 'hidden', marginBottom: 2 }}>
                                  <div style={{ height: '100%', width: `${reqPct}%`, background: 'rgba(74,98,120,0.6)' }} />
                                </div>
                                <span className="text-xs truncate" style={{ color: G.boneDim }}>{reqTxt}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Expanded detail */}
                        {isExpanded && (
                          <div style={{
                            padding: '8px 12px',
                            background: 'rgba(4,7,14,0.99)',
                            borderBottom: '1px solid rgba(74,98,120,0.5)',
                            borderLeft: '3px solid rgba(74,98,120,0.5)',
                          }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px' }}>
                              <div>
                                <div className="text-sm italic mb-1.5" style={{ color: G.boneDim }}>{title.flavor}</div>
                                <div className={`text-sm font-semibold mb-2 ${isBonded ? 'text-emerald-400' : isPending || isEquipped ? 'text-yellow-500/80' : ''}`}>
                                  {bonusStr || '—'}
                                </div>
                                {!isBonded && <div className="text-sm" style={{ color: G.boneDim }}>Bond time: <span style={{ color: G.bone }}>{bondH}h</span></div>}
                              </div>
                              <div className="flex flex-col gap-1.5">
                                {isEquipped && (
                                  <button onClick={e => { e.stopPropagation(); dispatch({ type: 'UNEQUIP_TITLE' }); }}
                                    className="w-full py-1 rounded text-sm font-bold border"
                                    style={{ background: 'rgba(9,11,16,0.9)', color: G.bone, borderColor: 'rgba(50,65,85,0.5)', cursor: 'pointer' }}>
                                    Unequip
                                  </button>
                                )}
                                {isBonded && (
                                  <div className="text-sm text-emerald-500 font-medium">⚡ Permanently bonded</div>
                                )}
                                {(isBonded || isPending) && (
                                  <button
                                    onClick={e => { e.stopPropagation(); dispatch({ type: 'SET_DISPLAY_TITLE', payload: { titleId: displayId === title.id ? null : title.id } }); }}
                                    className="w-full py-1 rounded text-sm font-bold border"
                                    style={displayId === title.id
                                      ? { background: 'rgba(251,146,60,0.15)', color: '#fb923c', borderColor: 'rgba(251,146,60,0.45)', cursor: 'pointer' }
                                      : { background: 'rgba(9,11,16,0.9)', color: G.boneDim, borderColor: 'rgba(50,65,85,0.45)', cursor: 'pointer' }}>
                                    {displayId === title.id ? '✕ Remove from Profile' : '📌 Display on Profile'}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
}
