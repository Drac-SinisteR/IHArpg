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

export function HuntersDbTab() {
  const { state, dispatch: _dispatch, saveGame, resetGame, sessionSeconds, liveTotalTimePlayed } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);
  const { player, zone, maxZoneReached, targetEnemyName, masteryShields } = state;
  const weapon    = WEAPONS[player.equipment.weaponTier];
  const armor     = ARMORS[player.equipment.armorTier];
  const accessory = ACCESSORIES[player.equipment.accessoryTier];
  const [huntSort, setHuntSort] = useState<'kills'|'fewest'|'abc'|'type'|'123'|'321'|'zone'|'mastery'|'xp'|'gold'>('kills');
  const [huntSearch, setHuntSearch] = useState('');
  const [huntTypeFilter, setHuntTypeFilter] = useState<'all'|'beast'|'humanoid'|'demon'|'undead'>('all');
  const [huntZoneFilter, setHuntZoneFilter] = useState<number|'all'>('all');
  const [huntExpanded, setHuntExpanded] = useState<string|null>(null);
  const [huntMasteryOnly, setHuntMasteryOnly] = useState(false);
  const [hunterTierModal, setHunterTierModal] = useState<number|null>(null);

  const defeatedEnemyNames = useMemo(
    () => Object.keys(state.enemyKillCounts).filter(n => (state.enemyKillCounts[n] ?? 0) > 0),
    [state.enemyKillCounts],
  );
  const defeatedTemplates = useMemo(
    () => defeatedEnemyNames
      .map(n => ALL_ENEMY_TEMPLATES.find(t => t.name === n))
      .filter((t): t is (typeof ALL_ENEMY_TEMPLATES)[number] => !!t && !t.isBoss),
    [defeatedEnemyNames],
  );
  const enemyKillCounts = state.enemyKillCounts ?? {};
  function enemyStats(name: string, baseLevel: number, zoneId: number | undefined) {
    const total      = enemyKillCounts[name] ?? 0;
    const killBonus  = Math.floor(total / 500);
    const effLevel   = zoneBaseLevel(zoneId ?? 0) + baseLevel + killBonus;
    const xpMin      = Math.round((10 + effLevel * 5) * 0.5);
    const xpMax      = Math.round((10 + effLevel * 5 + 5) * 0.5);
    const gMin       = Math.round((5 + effLevel * 3) * 0.5);
    const gMax       = Math.round((5 + effLevel * 3 + 8) * 0.5);
    const marks      = Math.floor(total / 50_000);
    const masteryPct = (total > 0 && total % 50_000 === 0) ? 100 : Math.min(100, ((total % 50_000) / 50_000) * 100);
    const killPct    = (total > 0 && total % 500 === 0) ? 100 : Math.min(100, ((total % 500) / 500) * 100);
    return { total, killBonus, effLevel, xpMin, xpMax, gMin, gMax, marks, masteryPct, killPct };
  }
  const hunterZoneOptions = useMemo(() => {
    const ids = new Set<number>();
    defeatedTemplates.forEach(t => { const z = ENEMY_ZONE_MAP[t.name]; if (z != null) ids.add(z); });
    return Array.from(ids).sort((a, b) => a - b);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defeatedTemplates]);
  const hunterFiltered = useMemo(() => {
    const _typeOrder: Record<string, number> = { beast: 0, humanoid: 1, demon: 2, undead: 3 };
    let list = [...defeatedTemplates];
    if (huntTypeFilter !== 'all') list = list.filter(t => t.category === huntTypeFilter);
    if (huntZoneFilter !== 'all') list = list.filter(t => ENEMY_ZONE_MAP[t.name] === huntZoneFilter);
    if (huntMasteryOnly) list = list.filter(t => Math.floor((enemyKillCounts[t.name] ?? 0) / 50_000) > 0);
    if (huntSearch.trim()) {
      const q = huntSearch.toLowerCase();
      list = list.filter(t => t.name.toLowerCase().includes(q));
    }
    list.sort((a, b) => {
      const sA = enemyStats(a.name, a.baseLevel, ENEMY_ZONE_MAP[a.name]);
      const sB = enemyStats(b.name, b.baseLevel, ENEMY_ZONE_MAP[b.name]);
      if (huntSort === 'kills')   return sB.total - sA.total;
      if (huntSort === 'fewest')  return sA.total - sB.total;
      if (huntSort === 'abc')     return a.name.localeCompare(b.name);
      if (huntSort === 'mastery') return sB.marks - sA.marks || sB.total - sA.total;
      if (huntSort === 'xp')     return sB.xpMax - sA.xpMax;
      if (huntSort === 'gold')   return sB.gMax - sA.gMax;
      if (huntSort === '123')    return sA.effLevel - sB.effLevel || a.name.localeCompare(b.name);
      if (huntSort === '321')    return sB.effLevel - sA.effLevel || a.name.localeCompare(b.name);
      if (huntSort === 'type') {
        const diff = (_typeOrder[a.category] ?? 99) - (_typeOrder[b.category] ?? 99);
        if (diff !== 0) return diff;
        return (ENEMY_ZONE_MAP[a.name] ?? 99) - (ENEMY_ZONE_MAP[b.name] ?? 99);
      }
      return (ENEMY_ZONE_MAP[a.name] ?? 99) - (ENEMY_ZONE_MAP[b.name] ?? 99) || a.name.localeCompare(b.name);
    });
    return list;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defeatedTemplates, huntSort, huntSearch, huntTypeFilter, huntZoneFilter, huntMasteryOnly, enemyKillCounts]);

  function travelTo(zoneId: number, closeTab = false) {
    const enemy = targetEnemyName
      ? spawnEnemyByName(targetEnemyName, state.enemyKillCounts, zoneId)
      : spawnEnemy(zoneId, 0, state.enemyKillCounts, zoneId === 12 && isMeadowWindowActive() ? 5 : undefined);
    dispatch({ type: 'TRAVEL_TO_ZONE', payload: { zoneId, enemy } });
  }
  function toggleTarget(name: string) {
    dispatch({ type: 'SET_TARGET_ENEMY', payload: { name: targetEnemyName === name ? null : name } });
  }

  const mainContent = (() => {
          const rarityKillCounts = state.rarityKillCounts ?? {};

          const TYPE_GLYPH: Record<string, string>  = { beast: '🐾', humanoid: '⚔', demon: '😈', undead: '💀' };
          const TYPE_COL:   Record<string, string>  = { beast: '#7ab8a0', humanoid: '#8aaac8', demon: '#e8836a', undead: '#a888d0' };

          // zoneOptions / filtered / enemyStats hoisted to top level (Rules of Hooks)
          const zoneOptions = hunterZoneOptions;
          const filtered    = hunterFiltered;

          const totalMarks = defeatedTemplates.reduce((s, t) => s + Math.floor((enemyKillCounts[t.name] ?? 0) / 50_000), 0);

          // sort button definition
          type SortKey = typeof huntSort;
          const SORT_GROUPS: { label: string; opts: { key: SortKey; label: string; title: string }[] }[] = [
            { label: 'KILLS', opts: [
              { key: 'kills',  label: '▼ KILLS', title: 'Most kills first' },
              { key: 'fewest', label: '▲ KILLS', title: 'Fewest kills first' },
            ]},
            { label: 'LEVEL', opts: [
              { key: '321', label: '▼ LVL', title: 'Highest level first' },
              { key: '123', label: '▲ LVL', title: 'Lowest level first' },
            ]},
            { label: 'YIELD', opts: [
              { key: 'xp',   label: '▼ XP',   title: 'Highest XP yield first' },
              { key: 'gold', label: '▼ GOLD', title: 'Highest gold yield first' },
            ]},
            { label: 'OTHER', opts: [
              { key: 'abc',     label: 'A–Z',    title: 'Alphabetical' },
              { key: 'zone',    label: 'ZONE',   title: 'Zone order' },
              { key: 'type',    label: 'TYPE',   title: 'Group by type' },
              { key: 'mastery', label: '⚜ MARK', title: 'Most mastery marks first' },
            ]},
          ];

          // gothic grid bg style
          const gridBg: React.CSSProperties = {
            backgroundImage: `
              linear-gradient(rgba(74,98,120,0.04) 1px, transparent 1px),
              linear-gradient(90deg, rgba(74,98,120,0.04) 1px, transparent 1px)
            `,
            backgroundSize: '24px 24px',
          };

          return (
            <div className="flex flex-col gap-0" style={{ }}>

              {/* ── COMMAND HEADER ── */}
              <div style={{ background: 'rgba(6,8,14,0.99)', borderBottom: '1px solid rgba(74,98,120,0.5)', ...gridBg }}>

                {/* Top bar: title + stats */}
                <div className="flex items-center gap-3 px-3 py-1.5" style={{ borderBottom: '1px solid rgba(50,65,85,0.4)' }}>
                  <div className="flex items-center gap-2">
                    <span style={{ color: '#4a6278', fontSize: '14px', fontWeight: 900, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                      ◈ FIELD DOSSIER
                    </span>
                    <span style={{ color: 'rgba(74,98,120,0.5)', fontSize: '14px' }}>//</span>
                    <span style={{ color: G.boneDim, fontSize: '14px', fontWeight: 700, letterSpacing: '0.03em' }}>
                      {defeatedTemplates.length}<span style={{ color: G.accent }}>/</span>{ALL_ENEMY_TEMPLATES.filter(t => !t.isBoss).length} LOGGED
                    </span>
                    {filtered.length !== defeatedTemplates.length && (
                      <span style={{ color: G.accent, fontSize: '14px', letterSpacing: '0.03em' }}>
                        · {filtered.length} SHOWN
                      </span>
                    )}
                  </div>
                  <div className="ml-auto flex items-center gap-3">
                    {totalMarks > 0 && (
                      <span style={{ color: '#d4a54a', fontSize: '14px', fontWeight: 700, letterSpacing: '0.03em' }}>
                        ⚜ {totalMarks} MARK{totalMarks !== 1 ? 'S' : ''}
                      </span>
                    )}
                    {targetEnemyName && (
                      <div className="flex items-center gap-1.5 px-2 py-0.5" style={{
                        background: 'rgba(180,40,40,0.15)', border: '1px solid rgba(220,50,50,0.4)',
                      }}>
                        <span style={{ color: '#ff4444', fontSize: '14px', fontWeight: 900, letterSpacing: '0.05em' }}>● ENGAGED</span>
                        <span style={{ color: '#fca5a5', fontSize: '14px', fontWeight: 700 }}>{targetEnemyName}</span>
                        <button
                          onClick={() => dispatch({ type: 'SET_TARGET_ENEMY', payload: { name: null } })}
                          style={{ color: '#ff4444', fontSize: '14px', fontWeight: 900, lineHeight: 1, background: 'none', border: 'none', cursor: 'pointer', padding: '0 2px' }}
                        >✕</button>
                      </div>
                    )}
                    {!targetEnemyName && (
                      <span style={{ color: G.boneDim, fontSize: '14px', letterSpacing: '0.03em' }}>● NO TARGET</span>
                    )}
                  </div>
                </div>

                {/* Search + sort + filters */}
                <div className="px-3 py-2 flex flex-col gap-2">

                  {/* Search row */}
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1" style={{ maxWidth: '220px' }}>
                      <span style={{ position: 'absolute', left: '8px', top: '50%', transform: 'translateY(-50%)', color: G.accent, fontSize: '14px', fontWeight: 900 }}>▶</span>
                      <input
                        type="text"
                        placeholder="SEARCH DESIGNATION…"
                        value={huntSearch}
                        onChange={e => setHuntSearch(e.target.value)}
                        style={{
                          width: '100%', paddingLeft: '22px', paddingRight: '8px', paddingTop: '4px', paddingBottom: '4px',
                          background: G.ashDim, border: '1px solid rgba(50,65,85,0.6)',
                          color: G.bone, caretColor: G.bright,
                          fontSize: '14px', fontWeight: 700, letterSpacing: '0.08em', outline: 'none',
                        }}
                      />
                    </div>

                    {/* Zone filter */}
                    <select
                      value={huntZoneFilter === 'all' ? 'all' : String(huntZoneFilter)}
                      onChange={e => setHuntZoneFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                      style={{
                        background: G.ashDim, border: '1px solid rgba(50,65,85,0.6)',
                        color: huntZoneFilter !== 'all' ? G.bone : G.boneDim,
                        fontSize: '14px', fontWeight: 700, letterSpacing: '0.08em',
                        padding: '4px 6px', outline: 'none', cursor: 'pointer',
                      }}
                    >
                      <option value="all">ALL ZONES</option>
                      {zoneOptions.map(zid => (
                        <option key={zid} value={String(zid)}>Z-{String(zid + 1).padStart(2, '0')} {ZONES[zid]?.name ?? ''}</option>
                      ))}
                    </select>

                    {/* Mastery-only toggle */}
                    <button
                      onClick={() => setHuntMasteryOnly(v => !v)}
                      style={{
                        padding: '4px 10px', fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em',
                        background: huntMasteryOnly ? 'rgba(180,140,40,0.25)' : G.ashDim,
                        border: huntMasteryOnly ? '1px solid rgba(212,165,74,0.6)' : '1px solid rgba(50,65,85,0.6)',
                        color: huntMasteryOnly ? '#d4a54a' : G.boneDim,
                        cursor: 'pointer',
                      }}
                    >⚜ MARKED</button>

                    {/* Clear all filters */}
                    {(huntSearch || huntTypeFilter !== 'all' || huntZoneFilter !== 'all' || huntMasteryOnly) && (
                      <button
                        onClick={() => { setHuntSearch(''); setHuntTypeFilter('all'); setHuntZoneFilter('all'); setHuntMasteryOnly(false); }}
                        style={{
                          padding: '4px 8px', fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em',
                          background: 'rgba(140,40,40,0.2)', border: '1px solid rgba(160,60,60,0.4)',
                          color: G.neg, cursor: 'pointer',
                        }}
                      >✕ CLEAR</button>
                    )}
                  </div>

                  {/* Type filter chips */}
                  <div className="flex items-center gap-1">
                    <span style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.05em', marginRight: '4px' }}>CLASS</span>
                    {(['all', 'beast', 'humanoid', 'demon', 'undead'] as const).map(cat => {
                      const active = huntTypeFilter === cat;
                      const col = cat === 'all' ? G.bone : TYPE_COL[cat];
                      const counts = cat === 'all' ? defeatedTemplates.length : defeatedTemplates.filter(t => t.category === cat).length;
                      return (
                        <button key={cat} onClick={() => setHuntTypeFilter(cat)} style={{
                          padding: '2px 8px', fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em',
                          background: active ? `${col}18` : 'transparent',
                          border: `1px solid ${active ? col + '60' : 'rgba(50,65,85,0.45)'}`,
                          color: active ? col : G.boneDim,
                          cursor: 'pointer',
                          transition: 'all 0.1s',
                        }}>
                          {cat === 'all' ? 'ALL' : `${TYPE_GLYPH[cat]} ${cat.toUpperCase()}`}
                          <span style={{ color: active ? col + 'aa' : 'rgba(74,98,120,0.6)', marginLeft: '4px', fontSize: '14px' }}>
                            {counts}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Sort strip */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.05em', marginRight: '2px' }}>SORT</span>
                    {SORT_GROUPS.map(group => (
                      <div key={group.label} className="flex items-center gap-0.5">
                        {group.opts.map(o => {
                          const active = huntSort === o.key;
                          return (
                            <button key={o.key} onClick={() => setHuntSort(o.key)} title={o.title} style={{
                              padding: '2px 7px', fontSize: '14px', fontWeight: 900, letterSpacing: '0.08em',
                              background: active ? 'rgba(74,100,128,0.4)' : 'transparent',
                              border: `1px solid ${active ? 'rgba(100,140,180,0.7)' : 'rgba(50,65,85,0.4)'}`,
                              color: active ? G.bright : G.boneDim,
                              cursor: 'pointer',
                              transition: 'all 0.1s',
                            }}>{o.label}</button>
                          );
                        })}
                        <span style={{ color: 'rgba(50,65,85,0.6)', fontSize: '14px', margin: '0 2px' }}>│</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* ── GRID ── */}
              {filtered.length === 0 ? (
                <div style={{ padding: '32px 16px', textAlign: 'center', ...gridBg }}>
                  <div style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                    {defeatedTemplates.length === 0 ? '// NO ENTRIES — DEFEAT ENEMIES TO POPULATE REGISTRY' : '// NO MATCH — ADJUST FILTERS'}
                  </div>
                </div>
              ) : (
                <div>
                  {/* Grid column headers */}
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: '16px 26px 1fr 110px 58px 72px 110px 96px',
                    gap: '0 8px',
                    alignItems: 'center',
                    padding: '4px 10px',
                    background: 'rgba(8,12,20,0.98)',
                    borderBottom: '1px solid rgba(74,98,120,0.4)',
                    position: 'sticky',
                    top: 0,
                    zIndex: 2,
                  }}>
                    {['', '', 'DESIGNATION', 'CLASS', 'ZONE', 'LVL', 'KILLS', 'MASTERY'].map((h, i) => (
                      <span key={i} style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.05em', textTransform: 'uppercase' }}>{h}</span>
                    ))}
                  </div>

                  {/* Rows */}
                  {(() => {
                    // Group by type when type sort is active
                    const renderRow = (t: typeof filtered[number], idx: number) => {
                      const zoneId    = ENEMY_ZONE_MAP[t.name];
                      const zoneName  = zoneId != null ? ZONES[zoneId]?.name : null;
                      const s         = enemyStats(t.name, t.baseLevel, zoneId);
                      const isTarget  = targetEnemyName === t.name;
                      const isExpanded = huntExpanded === t.name;
                      const typeCol   = TYPE_COL[t.category] ?? G.boneDim;
                      const hasMarks  = s.marks > 0;
                      const shields   = masteryShields?.[t.name] ?? 0;

                      // rarity breakdown
                      const rarityByTier  = rarityKillCounts[t.name] ?? {};
                      const rarityTotal   = Object.values(rarityByTier).reduce((sum, n) => sum + n, 0);
                      const normalKills   = s.total - rarityTotal;
                      const killedTiers   = (Object.entries(rarityByTier) as [string, number][])
                        .sort((a, b) => Number(a[0]) - Number(b[0]));

                      const alloc     = state.masteryMarkAllocations?.[t.name];
                      const poolAvail = state.masteryMarkPools?.[t.name] ?? 0;

                      const rowBg = isTarget
                        ? 'rgba(100,20,20,0.35)'
                        : idx % 2 === 0 ? 'rgba(9,11,16,0.97)' : 'rgba(6,8,12,0.97)';

                      return (
                        <div key={t.name}>
                          {/* Main row */}
                          <div
                            onClick={() => setHuntExpanded(isExpanded ? null : t.name)}
                            style={{
                              display: 'grid',
                              gridTemplateColumns: '16px 26px 1fr 110px 58px 72px 110px 96px',
                              gap: '0 8px',
                              alignItems: 'center',
                              padding: '5px 10px',
                              background: rowBg,
                              borderBottom: `1px solid ${isTarget ? 'rgba(180,40,40,0.3)' : 'rgba(40,55,75,0.35)'}`,
                              borderLeft: isTarget ? '3px solid rgba(220,50,50,0.8)' : '3px solid transparent',
                              cursor: 'pointer',
                              transition: 'background 0.08s',
                              position: 'relative',
                            }}
                            onMouseEnter={e => { if (!isTarget) (e.currentTarget as HTMLDivElement).style.background = 'rgba(30,40,58,0.9)'; }}
                            onMouseLeave={e => { if (!isTarget) (e.currentTarget as HTMLDivElement).style.background = rowBg; }}
                          >
                            {/* Status dot */}
                            <span style={{
                              display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%',
                              background: isTarget ? '#ef4444' : hasMarks ? '#d4a54a' : s.total > 0 ? 'rgba(74,98,120,0.6)' : 'rgba(50,65,85,0.3)',
                              boxShadow: isTarget ? '0 0 6px rgba(239,68,68,0.8)' : hasMarks ? '0 0 5px rgba(212,165,74,0.6)' : 'none',
                              flexShrink: 0,
                            }} />

                            {/* Emoji */}
                            <span style={{ fontSize: '14px', lineHeight: 1, flexShrink: 0 }}>{t.emoji}</span>

                            {/* Name */}
                            <div style={{ minWidth: 0, overflow: 'hidden' }}>
                              <div style={{
                                fontSize: '14px', fontWeight: 900, letterSpacing: '0.05em',
                                color: isTarget ? '#fca5a5' : G.bone,
                                whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                                textTransform: 'uppercase',
                              }}>{t.name}</div>
                              {isTarget && (
                                <div style={{ fontSize: '14px', fontWeight: 900, letterSpacing: '0.05em', color: '#ef4444' }}>● ENGAGED</div>
                              )}
                            </div>

                            {/* Class */}
                            <div style={{
                              fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', color: typeCol,
                              background: `${typeCol}14`, border: `1px solid ${typeCol}30`,
                              padding: '1px 5px', textAlign: 'center', whiteSpace: 'nowrap',
                            }}>
                              {TYPE_GLYPH[t.category]} {t.category.toUpperCase()}
                            </div>

                            {/* Zone code */}
                            <div style={{
                              fontSize: '14px', fontWeight: 700, letterSpacing: '0.08em', color: G.boneDim,
                              textAlign: 'center', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                            }}>
                              {zoneId != null ? `Z-${String(zoneId + 1).padStart(2, '0')}` : '—'}
                            </div>

                            {/* Level */}
                            <div style={{ fontSize: '14px', fontWeight: 700, color: s.killBonus > 0 ? '#7ab8a0' : G.boneDim, letterSpacing: '0.04em', textAlign: 'right' }}>
                              {s.killBonus > 0 ? (
                                <><span style={{ color: G.boneDim, fontSize: '14px' }}>{s.effLevel - s.killBonus}→</span>{s.effLevel}</>
                              ) : s.effLevel}
                            </div>

                            {/* Kill count */}
                            <div style={{ fontSize: '16px', fontWeight: 900, color: '#d4a020', textAlign: 'right', letterSpacing: '0.02em', fontVariantNumeric: 'tabular-nums' }}>
                              {fmtN(s.total)}
                            </div>

                            {/* Mastery mini-bar + marks */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                              <div style={{ height: '3px', background: 'rgba(30,42,60,0.8)', overflow: 'hidden' }}>
                                <div style={{
                                  height: '100%',
                                  width: `${s.killPct}%`,
                                  background: s.killBonus > 0 ? '#7ab8a0' : 'rgba(100,130,165,0.6)',
                                  transition: 'width 0.3s',
                                }} />
                              </div>
                              <div style={{ height: '2px', background: 'rgba(30,42,60,0.8)', overflow: 'hidden' }}>
                                <div style={{
                                  height: '100%',
                                  width: `${s.masteryPct}%`,
                                  background: hasMarks ? '#d4a54a' : 'rgba(74,98,120,0.35)',
                                  transition: 'width 0.3s',
                                }} />
                              </div>
                              {hasMarks && (
                                <div style={{ fontSize: '14px', fontWeight: 900, color: '#d4a54a', letterSpacing: '0.03em' }}>
                                  ⚜×{s.marks}{shields > 0 ? ` 🛡×${shields}` : ''}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Expanded dossier */}
                          {isExpanded && (
                            <div style={{
                              background: 'rgba(4,7,14,0.99)',
                              borderBottom: '1px solid rgba(74,98,120,0.5)',
                              borderLeft: '3px solid rgba(74,98,120,0.5)',
                              padding: '10px 12px',
                              ...gridBg,
                            }}>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px 12px' }}>

                                {/* ── INTEL ── */}
                                <div>
                                  <div style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.05em', marginBottom: '5px', borderBottom: '1px solid rgba(50,65,85,0.5)', paddingBottom: '2px' }}>
                                    // INTEL
                                  </div>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                                      <span style={{ color: G.boneDim }}>ZONE</span>
                                      <span style={{ color: G.bone, fontWeight: 700 }}>{zoneName ?? '—'}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                                      <span style={{ color: G.boneDim }}>BASE LVL</span>
                                      <span style={{ color: G.bone, fontWeight: 700 }}>{s.effLevel - s.killBonus}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                                      <span style={{ color: G.boneDim }}>EFF LVL</span>
                                      <span style={{ color: s.killBonus > 0 ? '#7ab8a0' : G.bone, fontWeight: 700 }}>{s.effLevel}{s.killBonus > 0 ? ` (+${s.killBonus})` : ''}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                                      <span style={{ color: G.boneDim }}>XP YIELD</span>
                                      <span style={{ color: '#8aaac8', fontWeight: 700 }}>{fmtN(s.xpMin)}–{fmtN(s.xpMax)}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                                      <span style={{ color: G.boneDim }}>GOLD YIELD</span>
                                      <span style={{ color: '#d4a020', fontWeight: 700 }}>{fmtN(s.gMin)}–{fmtN(s.gMax)}</span>
                                    </div>
                                  </div>

                                  {/* Engage / release */}
                                  <button
                                    onClick={e => { e.stopPropagation(); toggleTarget(t.name); if (!isTarget && zoneId != null) travelTo(zoneId); }}
                                    style={{
                                      marginTop: '8px', width: '100%', padding: '4px 0',
                                      fontSize: '14px', fontWeight: 900, letterSpacing: '0.03em', textTransform: 'uppercase',
                                      background: isTarget ? 'rgba(100,20,20,0.4)' : 'rgba(74,100,128,0.3)',
                                      border: isTarget ? '1px solid rgba(220,50,50,0.6)' : '1px solid rgba(100,140,180,0.5)',
                                      color: isTarget ? '#fca5a5' : G.bright,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    {isTarget ? '◼ DISENGAGE' : '🎯 ENGAGE TARGET'}
                                  </button>
                                </div>

                                {/* ── KILL LOG ── */}
                                <div>
                                  <div style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.05em', marginBottom: '5px', borderBottom: '1px solid rgba(50,65,85,0.5)', paddingBottom: '2px' }}>
                                    // KILL LOG
                                  </div>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                                      <span style={{ color: G.boneDim }}>TOTAL</span>
                                      <span style={{ color: '#d4a020', fontWeight: 900 }}>×{fmtN(s.total)}</span>
                                    </div>
                                    {normalKills > 0 && (
                                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                                        <span style={{ color: G.boneDim }}>NORMAL</span>
                                        <span style={{ color: G.bone, fontWeight: 700 }}>×{fmtN(normalKills)}</span>
                                      </div>
                                    )}
                                    {killedTiers.map(([tierIdx, count]) => {
                                      const tier = RARITY_TIERS[Number(tierIdx)];
                                      if (!tier) return null;
                                      return (
                                        <div key={tierIdx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                                          <span style={{ color: G.boneDim }}>
                                            <span style={{ fontSize: '11px', fontWeight: 900, opacity: 0.55 }}>T{Number(tierIdx) + 1}</span>
                                            {' '}{tier.emoji} {tier.name.toUpperCase()}
                                          </span>
                                          <span style={{ fontWeight: 700, textShadow: `0 0 6px ${tier.glowColor}` }} className={tier.textColor}>×{fmtN(count)}</span>
                                        </div>
                                      );
                                    })}
                                    {/* Kill-level progress */}
                                    <div style={{ marginTop: '4px' }}>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '2px' }}>
                                        <span style={{ color: G.boneDim }}>KILL LVL PROGRESS</span>
                                        <span style={{ color: G.boneDim }}>{fmtN(s.total % 500)}<span style={{ color: G.accent }}>/500</span></span>
                                      </div>
                                      <div style={{ height: '4px', background: 'rgba(20,30,45,0.9)' }}>
                                        <div style={{ height: '100%', width: `${s.killPct}%`, background: s.killBonus > 0 ? '#7ab8a0' : 'rgba(100,140,180,0.7)' }} />
                                      </div>
                                      {s.killBonus > 0 && (
                                        <div style={{ fontSize: '14px', color: '#7ab8a0', fontWeight: 700, marginTop: '2px' }}>+{s.killBonus} LVL BONUS · NEXT AT {fmtN((s.killBonus + 1) * 500)}</div>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* ── MASTERY ── */}
                                <div>
                                  <div style={{ color: G.accent, fontSize: '14px', fontWeight: 900, letterSpacing: '0.05em', marginBottom: '5px', borderBottom: '1px solid rgba(50,65,85,0.5)', paddingBottom: '2px' }}>
                                    // ⚜ MASTERY
                                  </div>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                                      <span style={{ color: G.boneDim }}>MARKS</span>
                                      <span style={{ color: s.marks > 0 ? '#d4a54a' : G.boneDim, fontWeight: 700 }}>{s.marks > 0 ? `⚜ ×${s.marks}` : '—'}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                                      <span style={{ color: G.boneDim }}>SHIELDS</span>
                                      <span style={{ color: shields > 0 ? '#d4a54a' : G.boneDim, fontWeight: 700 }}>{shields > 0 ? `🛡 ×${shields}` : '—'}</span>
                                    </div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                                      <span style={{ color: G.boneDim }}>UNSPENT</span>
                                      <span style={{ color: poolAvail > 0 ? '#a78bfa' : G.boneDim, fontWeight: 700 }}>{poolAvail > 0 ? `★ ×${poolAvail}` : '—'}</span>
                                    </div>
                                    {/* Mark progress */}
                                    <div style={{ marginTop: '2px' }}>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px', marginBottom: '2px' }}>
                                        <span style={{ color: G.boneDim }}>MARK PROGRESS</span>
                                        <span style={{ color: G.boneDim }}>{fmtN(s.total % 50_000)}<span style={{ color: G.accent }}>/50K</span></span>
                                      </div>
                                      <div style={{ height: '4px', background: 'rgba(20,30,45,0.9)' }}>
                                        <div style={{ height: '100%', width: `${s.masteryPct}%`, background: s.marks > 0 ? '#d4a54a' : 'rgba(74,98,120,0.5)' }} />
                                      </div>
                                    </div>
                                    {/* Allocated bonuses */}
                                    {alloc && (
                                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '3px', paddingTop: '4px', borderTop: '1px solid rgba(50,65,85,0.4)' }}>
                                        {(alloc.xp ?? 0) > 0 && <span style={{ fontSize: '14px', color: '#a78bfa', fontWeight: 700 }}>⭐ +{alloc.xp}% XP ALLOCATED</span>}
                                        {(alloc.gold ?? 0) > 0 && <span style={{ fontSize: '14px', color: '#a78bfa', fontWeight: 700 }}>💰 +{alloc.gold}% GOLD ALLOCATED</span>}
                                        {(alloc.shield ?? 0) > 0 && <span style={{ fontSize: '14px', color: '#a78bfa', fontWeight: 700 }}>🛡 {alloc.shield} SHIELD PLACED</span>}
                                        {(alloc.hp ?? 0) > 0 && <span style={{ fontSize: '14px', color: '#a78bfa', fontWeight: 700 }}>💔 −{alloc.hp}% ENEMY HP</span>}
                                      </div>
                                    )}
                                  </div>
                                </div>

                              </div>
                            </div>
                          )}
                        </div>
                      );
                    };

                    if (huntSort === 'type') {
                      return (
                        <div>
                          {(['beast','humanoid','demon','undead'] as const).map(cat => {
                            const group = filtered.filter(t => t.category === cat);
                            if (group.length === 0) return null;
                            const col = TYPE_COL[cat];
                            return (
                              <div key={cat}>
                                <div style={{
                                  padding: '4px 10px',
                                  background: `${col}0a`,
                                  borderBottom: `1px solid ${col}30`,
                                  borderTop: `1px solid ${col}20`,
                                  display: 'flex', alignItems: 'center', gap: '8px',
                                }}>
                                  <span style={{ color: col, fontSize: '14px', fontWeight: 900, letterSpacing: '0.05em' }}>
                                    {TYPE_GLYPH[cat]} {cat.toUpperCase()}
                                  </span>
                                  <span style={{ color: `${col}80`, fontSize: '14px' }}>{group.length} ENTRIES</span>
                                </div>
                                {group.map((t, i) => renderRow(t, i))}
                              </div>
                            );
                          })}
                        </div>
                      );
                    }

                    return <div>{filtered.map((t, i) => renderRow(t, i))}</div>;
                  })()}
                </div>
              )}
            </div>
          );
  })();

  return (
    <>
      {mainContent}
      {hunterTierModal !== null && (
        <HunterDossierModal tidx={hunterTierModal} onClose={() => setHunterTierModal(null)} />
      )}
    </>
  );
}
