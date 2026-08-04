import { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useGame } from '@/game/useGame';
import { WEAPONS, ARMORS, ACCESSORIES, ZONES, spawnEnemy, spawnEnemyByName, spawnPitEnemy, ALL_ENEMY_TEMPLATES, RARITY_TIERS, getPotionTier, POTION_TIERS, getPotionCount, ZONE_ENEMIES, zoneBaseLevel, BEYOND_ARENA_ID, VOID_ZONE_ID, TRAINING_DUMMY_ZONE_ID, getZoneName, PORTAL_COSTS, GATHER_NODE_INFO, FIELD_NODE_DROPS, FIELD_DROP_RATES, ZONE_TOWER_UPGRADES, FIELD_DROP_BY_KEY, MEADOW_POTION_RECIPES, FIELD_DROP_RARITY_COLORS } from '@/game/data';
import type { WeaponTier, ArmorTier, AccessoryTier, CraftedGearSlot, CraftSkill, CraftingSkills } from '@/game/types';
import { WEAPON_TYPES, ARMOR_TYPES, RING_TYPES, NECKLACE_TYPES, TALISMAN_TYPES, getGearDef, MATERIAL_BY_ID, XP_POTION_DEFS, GATHER_POTION_DEFS, COMBAT_RAGE_POTION_DEFS, COMBAT_RAGE_POTION_BY_KEY, COMBAT_BLITZ_POTION_DEFS, COMBAT_BLITZ_POTION_BY_KEY, GATHER_RAGE_POTION_DEFS, GATHER_RAGE_POTION_BY_KEY, GATHER_BLITZ_POTION_DEFS, GATHER_BLITZ_POTION_BY_KEY, tierZone, craftFailChance, craftUpgradeChance } from '@/game/craftingData';
import { GATHERING_GEAR_BY_ID, GATHER_GEAR_RARITY_COLOR } from '@/game/gatheringGearData';
import { isMeadowWindowActive, getMeadowWindowInfo } from '@/lib/meadowWindowUtils';
import { setCraftingNavTarget, popCraftingNavTarget, type CraftingNavTarget } from '@/lib/craftingNavStore';
import { CombatLog } from './CombatLog';
import { InventoriumTab } from './InventoriumTab';
import { ChatLogTab } from './ChatLogTab';
import { HunterDossierModal } from './HunterDossierModal';
import { fmtN } from '@/lib/utils';
import { TITLES, TIER_COLORS, TIER_LABEL, checkTitleRequirement, getTotalTitleBonuses, getBondHours, TITLE_FONTS, TITLE_FONT_SIZES } from '@/game/titles';
import type { TitleTier } from '@/game/titles';
import { useGlobalStats } from '@/hooks/useGlobalStats';
import { TABS, type Tab } from '@/game/tabs';
import { MarketTab } from './MarketTab';
import { TradeTab } from './TradeTab';
import { EventsTab } from './EventsTab';

/* ── Gothic Iron Palette ──────────────────────────────────────────────────── */
const G = {
  sectionBg:  'rgba(4,5,8,0.98)',
  sectionBdr: '1px solid rgba(55,70,90,0.65)',
  rowBg:      'rgba(9,11,16,0.97)',
  rowBdr:     '1px solid rgba(50,65,85,0.45)',
  rowBdrHot:  '1px solid rgba(100,130,165,0.7)',
  accent:     '#4a6278',
  bright:     '#8aaac8',
  bone:       '#b8c8d8',
  boneDim:    '#a8c0d0',
  ash:        '#2a3a4a',
  ashDim:     '#161e28',
  pos:        '#7ab8a0',
  neg:        '#b87a7a',
};

const ENEMY_ZONE_MAP: Record<string, number> = (() => {
  const map: Record<string, number> = {};
  Object.entries(ZONE_ENEMIES).forEach(([zoneId, enemies]) => {
    enemies.forEach(e => { if (!(e.name in map)) map[e.name] = Number(zoneId); });
  });
  return map;
})();

/* ── chip ─────────────────────────────────────────────────────────── */
function Chip({ active, onClick, children, title }: { active: boolean; onClick: () => void; children: React.ReactNode; title?: string }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className="px-2 py-0.5 rounded text-xs font-semibold border transition-all duration-100 active:scale-95 whitespace-nowrap flex-shrink-0"
      style={active ? {
        background: 'rgba(74,100,128,0.35)', color: G.bright, border: G.rowBdrHot,
      } : {
        background: G.ash, color: G.boneDim, border: G.rowBdr,
      }}
    >
      {children}
    </button>
  );
}

/* ── tower total bonus helper ─────────────────────────────────────── */
/** Node Attunement scaling: +0.1%/level base, ×1.25 every 100 levels */
function nodeAttunementBonus(lv: number): number {
  if (lv <= 0) return 0;
  const fullTiers = Math.floor(lv / 100);
  const remainder = lv % 100;
  return (fullTiers > 0 ? 0.4 * (Math.pow(1.25, fullTiers) - 1) : 0)
       + 0.001 * Math.pow(1.25, fullTiers) * remainder;
}

/** Node Rarity scaling: +0.15%/level base, ×1.20 every 100 levels */
function nodeRarityBonusFn(lv: number): number {
  if (lv <= 0) return 0;
  const fullTiers = Math.floor(lv / 100);
  const remainder = lv % 100;
  return (fullTiers > 0 ? 0.75 * (Math.pow(1.2, fullTiers) - 1) : 0)
       + 0.0015 * Math.pow(1.2, fullTiers) * remainder;
}

/** Node Fortification scaling: +1 attempt/level base, ×1.20 every 100 levels */
function nodeFortBonusFn(lv: number): number {
  if (lv <= 0) return 0;
  const fullTiers = Math.floor(lv / 100);
  const remainder = lv % 100;
  return Math.round(
    (fullTiers > 0 ? 500 * (Math.pow(1.2, fullTiers) - 1) : 0)
    + Math.pow(1.2, fullTiers) * remainder
  );
}

function towerTotalBonus(effectPerLevel: string, curLevel: number): string {
  const match = effectPerLevel.match(/([+\u2212-])([\d.]+)(%?)/u);
  if (!match || curLevel <= 0) return '';
  const sign   = match[1] === '+' ? '+' : '\u2212';
  const value  = parseFloat(match[2]);
  const unit   = match[3];
  const total  = value * curLevel;
  const fmt    = Number.isInteger(total)
    ? total.toFixed(0)
    : total.toFixed(3).replace(/\.?0+$/, '');
  return `${sign}${fmt}${unit}`;
}

/* ── shop image helpers ───────────────────────────────────────────── */
const BASE = import.meta.env.BASE_URL;

/* ── base resource key → meadowResources field ───────────────────── */
// rough_lumber/iron_chunk/common_stone/river_fish live in state.meadowResources,
// not state.fieldMaterials.  Use this helper everywhere we check "have" qty.
const BASE_RES_TO_MEADOW: Record<string, 'forest'|'mountain'|'quarry'|'fishing'> = {
  rough_lumber: 'forest', iron_chunk: 'mountain', common_stone: 'quarry', river_fish: 'fishing',
};
function getMatHave(
  key: string,
  fm: Record<string, number>,
  mr: { forest: number; mountain: number; quarry: number; fishing: number },
): number {
  const mk = BASE_RES_TO_MEADOW[key];
  // Combine both pools: field combat drops (fieldMaterials) + meadow gathering (meadowResources)
  return mk !== undefined ? (fm[key] ?? 0) + (mr[mk] ?? 0) : (fm[key] ?? 0);
}

/* ── shop item ────────────────────────────────────────────────────── */
function ShopItem({ emoji, name, sub, cost, canAfford, maxed, onClick, image, accentHex = '#f59e0b', currentName }: {
  emoji: string; name: string; sub: string; cost: number; canAfford: boolean; maxed: boolean;
  onClick: () => void; image?: string; accentHex?: string; currentName?: string;
}) {
  const lastFiredRef = useRef(0);
  const icon = image
    ? <img src={image} alt={name} className="w-12 h-12 object-contain" style={{ filter: `drop-shadow(0 0 8px ${accentHex}66)` }} />
    : <span className="text-3xl leading-none">{emoji}</span>;

  if (maxed) return (
    <div className="flex flex-col items-center gap-1 rounded-xl overflow-hidden opacity-35" style={{ border: G.rowBdr, background: 'rgba(40,55,70,0.15)' }}>
      <div className="flex items-center justify-center p-3">{icon}</div>
      <div className="flex flex-col items-center gap-0.5 px-2 pb-2.5 flex-1">
        <span className="text-xs font-semibold text-center leading-tight" style={{ color: G.boneDim }}>{name}</span>
        <span className="text-[12px]" style={{ color: G.boneDim }}>{sub}</span>
      </div>
      <div className="w-full px-2 py-1.5 text-[12px] font-bold text-center uppercase tracking-wide" style={{ color: G.boneDim, borderTop: G.rowBdr }}>✓ Maxed</div>
    </div>
  );

  return (
    <button
      onClick={() => {
        const now = Date.now();
        if (now - lastFiredRef.current < 600) return;
        lastFiredRef.current = now;
        onClick();
      }}
      disabled={!canAfford}
      className="flex flex-col rounded-xl border transition-all duration-150 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed overflow-hidden"
      style={{
        background: `linear-gradient(160deg, ${accentHex}10 0%, rgba(13,17,23,0.75) 100%)`,
        borderColor: canAfford ? `${accentHex}45` : 'rgba(71,85,105,0.3)',
        boxShadow: canAfford ? `0 0 12px ${accentHex}18, inset 0 1px 0 ${accentHex}15` : 'none',
      }}
    >
      <div className="flex items-center justify-center px-3 pt-3 pb-2">{icon}</div>
      <div className="flex flex-col items-center gap-0.5 px-2 pb-2.5 flex-1">
        <span className="text-xs font-bold text-center leading-tight" style={{ color: G.bone }}>{name}</span>
        <span className="text-xs font-black tabular-nums" style={{ color: accentHex }}>{sub}</span>
        {currentName && <span className="text-[12px] mt-0.5 text-center leading-tight" style={{ color: G.boneDim }}>↑ {currentName}</span>}
      </div>
      <div
        className="w-full px-2 py-1.5 text-xs font-bold text-center transition-colors"
        style={{
          borderTop: `1px solid ${accentHex}20`,
          color: canAfford ? '#f59e0b' : G.boneDim,
          background: canAfford ? `${accentHex}08` : 'transparent',
        }}
      >
        💰 {fmtN(cost)}
      </div>
    </button>
  );
}


/* ── boards ───────────────────────────────────────────────────────── */
function BoardCard({ icon, label, value, sub, color: _color, glow: _glow }: { icon: string; label: string; value: string; sub?: string; color: string; glow: string }) {
  return (
    <div
      className="flex flex-col gap-1 px-4 py-3 rounded-xl"
      style={{ background: G.rowBg, border: G.sectionBdr }}
    >
      <div className="flex items-center gap-1.5">
        <span className="text-lg leading-none">{icon}</span>
        <span className="text-xs uppercase tracking-widest font-bold" style={{ color: G.boneDim }}>{label}</span>
      </div>
      <span className="text-xl font-black tabular-nums truncate" style={{ color: G.bright }}>{value}</span>
      {sub && <span className="text-xs truncate" style={{ color: G.boneDim }}>{sub}</span>}
    </div>
  );
}

function timeAgo(iso: string): string {
  const secs = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (secs < 60) return 'just now';
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

type BoardSort = 'kills' | 'level' | 'zone' | 'gather';

const GATHER_LABEL: Record<string, string> = {
  forest: 'Forestry', mountain: 'Mining', quarry: 'Quarrying', fishing: 'Fishing',
};

function fmtGather(skill: string, level: number): string {
  return level > 1 ? `${GATHER_LABEL[skill] ?? skill} Lv.${level}` : '—';
}

function BoardsTab() {
  const { state } = useGame();
  const stats = useGlobalStats();
  const { topPlayer, totalDeaths, onlinePlayers, todayPlayers } = stats;
  const [sortBy, setSortBy]   = useState<BoardSort>('kills');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const onlineSet = new Set(onlinePlayers.map(p => p.username));
  const DEV_ACCOUNTS = new Set(['1ManMonsteR', 'DracSinisteR', 'SilverDragoN']);

  function handleSort(col: BoardSort) {
    if (col === sortBy) setSortDir(d => d === 'desc' ? 'asc' : 'desc');
    else { setSortBy(col); setSortDir('desc'); }
  }

  const sortFn = (a: (typeof todayPlayers)[0], b: (typeof todayPlayers)[0]) => {
    let diff = 0;
    if (sortBy === 'kills')  diff = b.total_kills - a.total_kills;
    else if (sortBy === 'level')  diff = b.player_level - a.player_level;
    else if (sortBy === 'zone')   diff = (b.current_zone_id ?? 0) - (a.current_zone_id ?? 0);
    else if (sortBy === 'gather') diff = b.top_gather_level - a.top_gather_level;
    return sortDir === 'desc' ? diff : -diff;
  };

  const rankedPlayers = todayPlayers.filter(p => !DEV_ACCOUNTS.has(p.username)).sort(sortFn);
  const devPlayers    = todayPlayers.filter(p =>  DEV_ACCOUNTS.has(p.username));

  const bossCountMap = state.zoneBossKillCount ?? {};
  const clearedZoneIds = Object.keys(bossCountMap).map(Number).filter(id => bossCountMap[id] > 0);
  const furthestClearedId = clearedZoneIds.length > 0 ? Math.max(...clearedZoneIds) : -1;
  const furthestClearedZone = furthestClearedId >= 0 ? (ZONES[furthestClearedId] ?? null) : null;
  const furthestClearedCount = furthestClearedId >= 0 ? (bossCountMap[furthestClearedId] ?? 0) : 0;

  function SortBtn({ col, label, align, span }: { col: BoardSort; label: string; align: string; color?: string; span: string }) {
    const active = sortBy === col;
    const arrow = active ? (sortDir === 'desc' ? ' ▼' : ' ▲') : '';
    return (
      <button
        onClick={() => handleSort(col)}
        className={`${span} ${align} cursor-pointer transition-colors`}
        style={{ color: active ? G.bright : G.boneDim, textDecoration: active ? 'underline' : 'none', textUnderlineOffset: '2px' }}
      >{label}{arrow}</button>
    );
  }

  return (
    <div className="flex flex-col gap-4">

      {/* ── Personal bests ── */}
      <div>
        <div className="text-xs uppercase tracking-widest font-bold mb-1.5" style={{ color: G.bone }}>⭐ Personal Bests</div>
        <BoardCard
          icon="🏰" label="Furthest Zone Cleared" value={furthestClearedZone ? furthestClearedZone.name : '—'}
          sub={furthestClearedZone ? `Cleared ${furthestClearedCount} time${furthestClearedCount !== 1 ? 's' : ''}` : 'No zone cleared yet'}
          color="" glow=""
        />
      </div>

      {/* ── Summary cards ── */}
      <div className="grid grid-cols-3 gap-2">
        <BoardCard icon="👑" label="#1 Player" value={topPlayer?.username ?? '—'}
          sub={topPlayer ? `☠ ${fmtN(topPlayer.total_kills)} · ${getZoneName(topPlayer.furthest_zone_id)}` : 'No champion yet'}
          color="" glow="" />
        <BoardCard icon="💀" label="Global Deaths" value={totalDeaths.toLocaleString()}
          sub="all players, all time" color="" glow="" />
        <BoardCard icon="🟢" label="Players Online" value={String(onlinePlayers.length)}
          sub="active last 2 min" color="" glow="" />
      </div>

      {/* ── Active today ── */}
      <div>
        <div className="text-xs uppercase tracking-widest font-bold mb-1.5 flex items-center gap-1.5" style={{ color: G.bone }}>
          <span>📅 Active Today</span>
          <span className="normal-case tracking-normal font-semibold" style={{ color: G.boneDim }}>({todayPlayers.length} player{todayPlayers.length !== 1 ? 's' : ''})</span>
        </div>
        <div className="rounded-xl overflow-hidden" style={{ border: G.sectionBdr }}>
          {/* Header row — col layout: 3 name | 1 lv | 2 kills | 3 gather | 3 zone */}
          <div className="grid grid-cols-12 gap-1 px-3 py-1.5 text-xs uppercase tracking-widest font-bold select-none" style={{ background: G.ash }}>
            <span className="col-span-3" style={{ color: G.bone }}>Player</span>
            <SortBtn col="level"  label="Lv."    align="text-center" span="col-span-1" />
            <SortBtn col="kills"  label="Kills"  align="text-right"  span="col-span-2" />
            <SortBtn col="gather" label="Gather" align="text-right"  span="col-span-3" />
            <SortBtn col="zone"   label="Zone"   align="text-right"  span="col-span-3" />
          </div>
          <div className="max-h-72 overflow-y-auto">
            {todayPlayers.length === 0 ? (
              <div className="px-3 py-6 text-center text-sm" style={{ color: G.boneDim }}>No one has played today yet — be the first!</div>
            ) : (
              <>
                {rankedPlayers.map((p, i) => {
                  const isOnline = onlineSet.has(p.username);
                  return (
                    <div
                      key={p.username}
                      className="grid grid-cols-12 gap-1 items-center px-3 py-1.5 text-sm hover:bg-white/[0.02] transition-colors"
                      style={{ background: i % 2 === 0 ? 'rgba(9,11,16,0.5)' : 'transparent' }}
                    >
                      <span className="col-span-3 flex items-center gap-1 min-w-0">
                        {i === 0 && <span className="flex-shrink-0 text-sm">🥇</span>}
                        {i === 1 && <span className="flex-shrink-0 text-sm">🥈</span>}
                        {i === 2 && <span className="flex-shrink-0 text-sm">🥉</span>}
                        {i > 2   && <span className="flex-shrink-0 w-4" />}
                        <span className="inline-block w-1.5 h-1.5 rounded-full flex-shrink-0" style={isOnline ? { background: '#34d399', boxShadow: '0 0 6px rgba(52,211,153,0.9)' } : { background: '#2a3a4a' }} />
                        <span className="font-semibold truncate" style={{ color: G.bone }}>{p.username}</span>
                      </span>
                      <span className="col-span-1 text-center font-bold tabular-nums" style={{ color: G.bright }}>{p.player_level}</span>
                      <span className="col-span-2 text-right font-mono font-semibold tabular-nums" style={{ color: G.bright }}>{fmtN(p.total_kills)}</span>
                      <span className="col-span-3 text-right truncate text-xs" style={{ color: G.pos }}>{fmtGather(p.top_gather_skill ?? 'forest', p.top_gather_level ?? 1)}</span>
                      <span className="col-span-3 text-right truncate text-xs" style={{ color: G.bright }}>{getZoneName(p.current_zone_id ?? 0)}</span>
                    </div>
                  );
                })}

                {/* ── Dev section ── */}
                {devPlayers.length > 0 && (
                  <>
                    <div className="px-3 py-1 text-xs uppercase tracking-widest font-bold border-t" style={{ color: G.boneDim, background: 'rgba(9,11,16,0.4)', borderColor: 'rgba(50,65,85,0.3)' }}>
                      🛠 Dev Accounts
                    </div>
                    {devPlayers.map((p) => {
                      const isOnline = onlineSet.has(p.username);
                      return (
                        <div
                          key={p.username}
                          className="grid grid-cols-12 gap-1 items-center px-3 py-1.5 text-sm hover:bg-white/[0.02] transition-colors"
                          style={{ background: 'rgba(9,11,16,0.1)' }}
                        >
                          <span className="col-span-3 flex items-center gap-1.5 min-w-0">
                            <span className="inline-block w-1.5 h-1.5 rounded-full flex-shrink-0" style={isOnline ? { background: '#34d399', boxShadow: '0 0 6px rgba(52,211,153,0.9)' } : { background: '#2a3a4a' }} />
                            <span className="font-semibold truncate" style={{ color: G.boneDim }}>{p.username}</span>
                            {isOnline && <span className="text-[12px] font-bold flex-shrink-0" style={{ color: '#34d399' }}>ONLINE</span>}
                          </span>
                          <span className="col-span-1 text-center font-bold tabular-nums" style={{ color: G.bright, opacity: 0.7 }}>{p.player_level}</span>
                          <span className="col-span-2" />
                          <span className="col-span-3 text-right truncate text-xs" style={{ color: G.pos, opacity: 0.7 }}>{fmtGather(p.top_gather_skill ?? 'forest', p.top_gather_level ?? 1)}</span>
                          <span className="col-span-3" />
                        </div>
                      );
                    })}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}

/* ── CraftingTab ──────────────────────────────────────────────────── */
function fmtPotionCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
  return `${s}s`;
}

const PURCHASE_ACTIONS = new Set([
  'BUY_WEAPON','BUY_ARMOR','BUY_ACCESSORY','BUY_POTION','BUY_PIT_CRYSTAL',
  'BUY_ZERK_POTION','UPGRADE_POTIONS','UPGRADE_SKY_FORTRESS','BUY_FOUNDATION_STONE',
  'BUILD_PORTAL','ZONE_TOWER_UPGRADE','UNLOCK_ZONE','CRAFT_MEADOW_POTION',
  'ALLOCATE_MASTERY_MARK','EQUIP_TITLE','UNEQUIP_TITLE','PIT_START','UPGRADE_RAGE','UPGRADE_IRONSKIN','UPGRADE_BURST',
  'CRAFT_COMBAT_GEAR','CRAFT_XP_POTION','USE_XP_POTION','CRAFT_GATHER_POTION','USE_GATHER_POTION',
  'CRAFT_COMBAT_RAGE','CRAFT_COMBAT_BLITZ','CRAFT_GATHER_RAGE','CRAFT_GATHER_BLITZ',
  'DISMANTLE_GEAR','NPC_SELL_GEAR',
  'ENCHANT_GEAR','ENCHANT_GATHER_GEAR',
]);

// ── Gear crafting helpers ────────────────────────────────────────────────────

function fmtStatValue(key: string, val: number): string {
  if (['critChance','critDamage','xpBonus','goldBonus','dodge','healOnKill'].includes(key)) {
    return `+${(val * 100).toFixed(3).replace(/\.?0+$/, '')}%`;
  }
  return `+${fmtN(Math.round(val))}`;
}

const STAT_LABEL: Record<string, string> = {
  atk: '⚔️ ATK', def: '🛡️ DEF', hp: '❤️ HP',
  critChance: '🎯 Crit', critDamage: '💥 Crit Dmg',
  xpBonus: '⭐ XP', goldBonus: '💰 Gold',
  dodge: '💨 Dodge', healOnKill: '💚 Heal/Kill',
};

const TIER_LABEL_ROM = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'];

const MAT_RARITY_COL: Record<string, string> = {
  common: G.boneDim, uncommon: '#4ade80', rare: '#60a5fa', epic: '#a78bfa', legendary: '#f59e0b',
};

/** Unified mat info lookup — handles both combat drops (MATERIAL_BY_ID) and gather drops (FIELD_DROP_BY_KEY). */
function resolveMatInfo(id: string): { name: string; emoji: string; rarity: string; zone: number | null; description: string } | null {
  const cm = MATERIAL_BY_ID[id];
  if (cm) return { name: cm.name, emoji: cm.emoji, rarity: cm.rarity, zone: cm.zone, description: cm.description };
  const fd = FIELD_DROP_BY_KEY[id];
  if (!fd) return null;
  return { name: fd.label, emoji: fd.emoji, rarity: fd.rarity, zone: null, description: `A ${fd.rarity} gather drop.` };
}

// ── Material ingredient row ───────────────────────────────────────────────────

function MatIngredientRow({ materialId, qty, fm }: { materialId: string; qty: number; fm: Record<string, number> }) {
  const mat = resolveMatInfo(materialId);
  const have = fm[materialId] ?? 0;
  const enough = have >= qty;
  const rarityCol = mat ? (MAT_RARITY_COL[mat.rarity] ?? G.boneDim) : G.boneDim;

  return (
    <div className="flex items-start gap-3 px-3 py-3 rounded-xl"
      style={{
        background: enough ? 'rgba(74,222,128,0.07)' : 'rgba(248,113,113,0.07)',
        border: `1px solid ${enough ? 'rgba(74,222,128,0.25)' : 'rgba(248,113,113,0.25)'}`,
        cursor: 'default',
      }}>
      <span className="text-2xl flex-shrink-0 leading-none mt-0.5">{mat?.emoji ?? '❓'}</span>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-bold leading-tight" style={{ color: G.bone }}>{mat?.name ?? materialId}</div>
        {mat && (
          <>
            <div className="text-xs mt-0.5 font-semibold capitalize" style={{ color: rarityCol }}>
              {mat.rarity}{mat.zone !== null ? ` · Zone ${mat.zone + 1}` : ' · Gathered'}
            </div>
            <div className="text-xs mt-1 leading-snug" style={{ color: G.boneDim }}>
              {mat.description}
            </div>
          </>
        )}
      </div>
      <div className="text-right flex-shrink-0">
        <div className="text-base font-black tabular-nums leading-tight" style={{ color: enough ? '#4ade80' : '#f87171' }}>
          {fmtN(have)}<span style={{ color: G.boneDim, fontWeight: 400 }}>/</span>{fmtN(qty)}
        </div>
        <div className="text-xs font-semibold mt-0.5" style={{ color: enough ? '#4ade80' : '#f87171' }}>
          {enough ? '✓ Ready' : `Need ${fmtN(qty - have)} more`}
        </div>
      </div>
    </div>
  );
}

// ── Potion ingredient card ────────────────────────────────────────────────────

function PotIngChip({ materialId, qty, fm }: { materialId: string; qty: number; fm: Record<string, number> }) {
  const mat = resolveMatInfo(materialId);
  const have = fm[materialId] ?? 0;
  const ok = have >= qty;
  const rarityCol = mat ? (MAT_RARITY_COL[mat.rarity] ?? G.boneDim) : G.boneDim;

  return (
    <div className="flex items-start gap-2 px-2.5 py-2 rounded-xl"
      style={{
        background: ok ? 'rgba(74,222,128,0.08)' : 'rgba(248,113,113,0.08)',
        border: `1px solid ${ok ? 'rgba(74,222,128,0.25)' : 'rgba(248,113,113,0.25)'}`,
        cursor: 'default',
      }}>
      <span style={{ fontSize: '1.25rem', lineHeight: 1, flexShrink: 0, marginTop: 1 }}>{mat?.emoji ?? '❓'}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div style={{ color: G.bone, fontSize: '0.72rem', fontWeight: 700, lineHeight: 1.2 }}>{mat?.name ?? materialId}</div>
          <div style={{ color: ok ? '#4ade80' : '#f87171', fontSize: '0.68rem', fontWeight: 700, flexShrink: 0 }}>
            {fmtN(have)}/{fmtN(qty)} {ok ? '✓' : '✗'}
          </div>
        </div>
        {mat && (
          <>
            <div style={{ color: rarityCol, fontSize: '0.75rem', fontWeight: 600, textTransform: 'capitalize', marginTop: 1 }}>
              {mat.rarity}{mat.zone !== null ? ` · Zone ${mat.zone + 1}` : ' · Gathered'}
            </div>
            <div style={{ color: G.boneDim, fontSize: '0.75rem', lineHeight: 1.4, marginTop: 2 }}>
              {mat.description}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ── Zone-lock helper ─────────────────────────────────────────────────────────
/** Returns the highest zone index required to grind all ingredients in a list of materialIds. */
function recipeZone(materialIds: string[]): number {
  return Math.max(0, ...materialIds.map(id => MATERIAL_BY_ID[id]?.zone ?? 0));
}

// ── GearCraftingPane ─────────────────────────────────────────────────────────

function GearCraftingPane({ slot, typeDefs, initialTypeId }: {
  slot: CraftedGearSlot;
  typeDefs: Array<{ id: string; name: string; emoji: string; description: string }>;
  initialTypeId?: string;
}) {
  const { state, dispatch: _dispatch, saveGame } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);
  const [typeId, setTypeId] = useState(
    initialTypeId && typeDefs.some(t => t.id === initialTypeId) ? initialTypeId : typeDefs[0].id
  );
  const [tier, setTier] = useState(1);

  const fm = state.fieldMaterials ?? {};
  const maxZone = state.maxZoneReached ?? 0;
  const equipped = (state.craftedEquipment ?? {})[slot];
  const def = getGearDef(slot, typeId, tier);
  const tierLocked = tierZone(tier) > maxZone;
  // Tier gate: tier N (>1) requires 10 crafts of tier N-1 of this exact typeId
  const tierCounts = state.craftedTierCounts ?? {};
  const prevTierCount = tier > 1 ? (tierCounts[`${slot}:${typeId}:${tier - 1}`] ?? 0) : 10;
  const tierGateLocked = tier > 1 && prevTierCount < 10;
  const isEquipped = equipped?.typeId === typeId && equipped?.tier === tier && (equipped?.plusLevel ?? 0) === 0;
  const canCraft = !tierLocked && !tierGateLocked && (def ? def.recipe.every(ing => (fm[ing.materialId] ?? 0) >= ing.qty) : false);
  const equippedTypeDef = typeDefs.find(t => t.id === (equipped?.typeId ?? ''));
  const craftedBag = state.craftedBag ?? [];
  // Count only +0 copies (freshly crafted) in the craft pane
  const bagQty = craftedBag.find(b => b.slot === slot && b.typeId === typeId && b.tier === tier && (b.plusLevel ?? 0) === 0)?.qty ?? 0;
  const prevTypeDef = typeDefs.find(t => t.id === typeId);
  // Skill info for this slot
  const _gearSkillLvl   = ((state.player.craftingSkills ?? {}) as Record<string, number>)[slot] ?? 1;
  const _gearFailPct    = craftFailChance(_gearSkillLvl) * 100;
  const _gearUpgradePct = craftUpgradeChance(_gearSkillLvl) * 100;
  const _slotLabel = (slot as string).charAt(0).toUpperCase() + (slot as string).slice(1);

  return (
    <div className="flex flex-col gap-4">
      {/* Equipped indicator */}
      {equipped && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl"
          style={{ background: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.3)' }}>
          <span className="text-2xl">{equippedTypeDef?.emoji ?? '⚔️'}</span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-black" style={{ color: '#4ade80' }}>✓ Equipped in this slot</div>
            <div className="text-sm font-semibold truncate" style={{ color: G.bone }}>
              {equippedTypeDef?.name ?? ''} {TIER_LABEL_ROM[equipped.tier - 1]}
              {(equipped?.plusLevel ?? 0) > 0 && (
                <span style={{ color: '#a78bfa', fontWeight: 900 }}> +{equipped.plusLevel}</span>
              )}
            </div>
          </div>
          <div className="text-xs font-semibold flex-shrink-0" style={{ color: G.boneDim }}>
            Manage in Inventorium
          </div>
        </div>
      )}

      {/* Type grid: 4 columns */}
      <div>
        <div className="text-xs font-black uppercase tracking-widest mb-2" style={{ color: G.bone }}>Choose Type</div>
        <div className="grid grid-cols-4 gap-1.5">
          {typeDefs.map(t => {
            const isEq = equipped?.typeId === t.id;
            const isSel = typeId === t.id;
            return (
              <button key={t.id}
                onClick={() => { setTypeId(t.id); setTier(1); }}
                className="px-1 py-2 rounded-xl text-center transition-all active:scale-95"
                title={t.description}
                style={{
                  background: isSel ? 'rgba(74,100,128,0.35)' : isEq ? 'rgba(122,184,160,0.12)' : G.ash,
                  border: isSel ? G.rowBdrHot : isEq ? `1px solid rgba(122,184,160,0.4)` : G.rowBdr,
                  cursor: 'pointer',
                }}>
                <div className="text-lg leading-none">{t.emoji}</div>
                <div className="text-[12px] font-bold mt-1 leading-tight" style={{ color: isSel ? G.bright : isEq ? G.pos : G.bone }}>
                  {t.name.split(' ').slice(0, 2).join(' ').substring(0, 9)}
                </div>
                {isEq && <div className="text-[12px] font-black mt-0.5" style={{ color: G.pos }}>{TIER_LABEL_ROM[(equipped?.tier ?? 1) - 1]}</div>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tier grid: 5 columns — lock tiers requiring zones not yet reached */}
      <div>
        <div className="text-xs font-black uppercase tracking-widest mb-2" style={{ color: G.bone }}>Choose Tier</div>
        <div className="grid grid-cols-5 gap-1.5">
          {TIER_LABEL_ROM.map((lbl, i) => {
            const t = i + 1;
            const isSel = tier === t;
            const isEq = equipped?.typeId === typeId && equipped?.tier === t;
            const zoneLocked = tierZone(t) > maxZone;
            const gateLocked = t > 1 && (tierCounts[`${slot}:${typeId}:${t - 1}`] ?? 0) < 10;
            const isLocked = zoneLocked || gateLocked;
            const gateProgress = t > 1 ? (tierCounts[`${slot}:${typeId}:${t - 1}`] ?? 0) : 10;
            const lockTitle = zoneLocked
              ? `Reach ${getZoneName(tierZone(t))} to unlock`
              : gateLocked
              ? `Craft ${10 - gateProgress} more Tier ${t-1} to unlock`
              : undefined;
            return (
              <button key={t}
                onClick={() => !isLocked && setTier(t)}
                className="py-2 rounded-xl text-center transition-all active:scale-95"
                title={lockTitle}
                style={{
                  background: isLocked ? G.ashDim : isEq ? 'rgba(122,184,160,0.18)' : isSel ? 'rgba(74,100,128,0.35)' : G.ash,
                  border: isLocked ? `1px solid rgba(22,30,40,0.25)` : isEq ? `1px solid rgba(122,184,160,0.5)` : isSel ? G.rowBdrHot : G.rowBdr,
                  cursor: isLocked ? 'default' : 'pointer',
                  opacity: isLocked ? (gateLocked ? 0.55 : 0.45) : 1,
                }}>
                {isLocked
                  ? <div className="text-xs leading-none flex flex-col items-center gap-0.5">
                      <span>{zoneLocked ? '🔒' : '🔐'}</span>
                      {gateLocked && !zoneLocked && <span style={{ color: G.boneDim, fontSize: 9 }}>{gateProgress}/10</span>}
                    </div>
                  : <div className="text-sm font-black" style={{ color: isEq ? G.pos : isSel ? G.bright : G.bone }}>{lbl}</div>
                }
              </button>
            );
          })}
        </div>
      </div>

      {/* Recipe card — zone locked */}
      {tierLocked && (
        <div className="rounded-2xl border p-5 flex flex-col items-center gap-2 text-center"
          style={{ background: 'rgba(10,14,26,0.8)', borderColor: 'rgba(50,65,85,0.45)' }}>
          <span className="text-3xl">🔒</span>
          <div className="text-sm font-black" style={{ color: G.boneDim }}>Recipe Locked</div>
          <div className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
            Tier {tier} gear requires materials from{' '}
            <span style={{ color: G.boneDim, fontWeight: 700 }}>{getZoneName(tierZone(tier))}</span>.
            <br />Reach that zone to unlock this recipe.
          </div>
        </div>
      )}
      {/* Recipe card — tier gate locked (zone is fine but haven't crafted enough of prev tier) */}
      {!tierLocked && tierGateLocked && def && (
        <div className="rounded-2xl border p-5 flex flex-col items-center gap-2 text-center"
          style={{ background: 'rgba(10,14,26,0.8)', borderColor: 'rgba(80,55,20,0.5)' }}>
          <span className="text-3xl">🔐</span>
          <div className="text-sm font-black" style={{ color: '#c8a060' }}>Tier Gate</div>
          <div className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
            Craft{' '}
            <span style={{ color: '#c8a060', fontWeight: 700 }}>{10 - prevTierCount} more</span>{' '}
            {prevTypeDef?.name ?? typeId} Tier {tier - 1} to unlock Tier {tier}.
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(60,40,10,0.5)', width: 120 }}>
              <div className="h-full rounded-full transition-all" style={{ width: `${(prevTierCount / 10) * 100}%`, background: 'linear-gradient(90deg,#a07030,#e0a040)' }} />
            </div>
            <span className="text-xs font-bold" style={{ color: '#c8a060' }}>{prevTierCount}/10</span>
          </div>
        </div>
      )}

      {/* Recipe card — unlocked */}
      {!tierLocked && !tierGateLocked && def && (
        <div className="rounded-2xl border p-4" style={{ background: 'rgba(13,17,23,0.95)', borderColor: 'rgba(251,146,60,0.2)' }}>
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <div className="text-base font-black leading-tight" style={{ color: '#fb923c' }}>{def.name}</div>
              <div className="text-sm mt-1 leading-snug font-medium" style={{ color: G.bone }}>
                {typeDefs.find(t => t.id === typeId)?.description}
              </div>
            </div>
            <span className="text-3xl flex-shrink-0">{def.emoji}</span>
          </div>

          <div className="flex flex-wrap gap-1.5 mb-4">
            {Object.entries(def.stats).filter(([, v]) => v && (v as number) !== 0).map(([k, v]) => (
              <span key={k} className="text-xs font-bold px-2.5 py-1 rounded-full"
                style={{ background: 'rgba(74,100,128,0.18)', color: G.bright, border: G.rowBdr }}>
                {STAT_LABEL[k] ?? k} {fmtStatValue(k, v as number)}
              </span>
            ))}
            {isEquipped && (
              <span className="text-xs font-bold px-2.5 py-1 rounded-full"
                style={{ background: 'rgba(122,184,160,0.15)', color: G.pos, border: `1px solid rgba(122,184,160,0.3)` }}>✓ Equipped</span>
            )}
            {bagQty > 0 && (
              <span className="text-xs font-bold px-2.5 py-1 rounded-full"
                style={{ background: G.ash, color: G.bone, border: G.rowBdr }}>
                🎒 {bagQty} in bag
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2 mb-4">
            <div className="text-xs font-black uppercase tracking-widest" style={{ color: G.bone }}>
              Recipe
            </div>
            {def.recipe.map(ing => (
              <MatIngredientRow key={ing.materialId} materialId={ing.materialId} qty={ing.qty} fm={fm} />
            ))}
          </div>

          <button
            disabled={!canCraft}
            onClick={() => dispatch({ type: 'CRAFT_COMBAT_GEAR', payload: { slot, typeId, tier } })}
            className="w-full rounded-xl py-3 text-base font-black uppercase tracking-widest transition-all active:scale-95"
            style={canCraft ? {
              background: 'linear-gradient(135deg, rgba(74,98,120,0.85), rgba(55,75,100,0.9))', color: G.bright,
              boxShadow: `0 0 16px rgba(74,100,128,0.35)`, cursor: 'pointer', border: G.rowBdrHot,
            } : {
              background: G.ashDim, color: G.boneDim,
              cursor: 'not-allowed', border: G.rowBdr,
            }}>
            {canCraft
              ? `🔨 Craft — Add to Bag${bagQty > 0 ? ` (${bagQty} owned)` : ''}`
              : '🔨 Collect More Materials'}
          </button>

          {/* Equip / Unequip inline — no need to switch to Inventorium */}
          {(bagQty > 0 || isEquipped) && (
            <div className="flex gap-2 mt-2">
              {isEquipped ? (
                <button
                  onClick={() => dispatch({ type: 'UNEQUIP_CRAFTED_ITEM', payload: { slot } })}
                  className="flex-1 rounded-xl py-2.5 text-sm font-black uppercase tracking-widest transition-all active:scale-95"
                  style={{
                    background: 'rgba(122,184,160,0.1)', color: G.pos,
                    border: `1px solid rgba(122,184,160,0.35)`, cursor: 'pointer',
                  }}>
                  ✓ Equipped — Unequip
                </button>
              ) : (
                <button
                  onClick={() => dispatch({ type: 'EQUIP_CRAFTED_ITEM', payload: { slot, typeId, tier } })}
                  className="flex-1 rounded-xl py-2.5 text-sm font-black uppercase tracking-widest transition-all active:scale-95"
                  style={{
                    background: G.ash, color: G.bright,
                    cursor: 'pointer', border: G.rowBdrHot,
                  }}>
                  ⚡ Equip Now{equipped ? ' (replaces current)' : ''}
                </button>
              )}
            </div>
          )}

          <div className="flex items-center justify-between mt-2 text-[12px] gap-2">
            <span style={{ color: G.boneDim }}>
              {_slotLabel} Lv.{_gearSkillLvl} · {_gearFailPct.toFixed(3).replace(/\.?0+$/, '')}% fail · {_gearUpgradePct.toFixed(3).replace(/\.?0+$/, '')}% bonus tier
            </span>
            <span style={{ color: G.boneDim }}>Manage all gear in Inventorium</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ── XP Potion + Gather Potion panels ────────────────────────────────────────

function XpPotionPanel({ dispatch, fm }: { dispatch: (a: any) => void; fm: Record<string, number> }) {
  const { state } = useGame();
  const now = Date.now();
  const isActive = !!(state.combatXpPotionExpiry && state.combatXpPotionExpiry > now);
  const remaining = isActive ? state.combatXpPotionExpiry! - now : 0;
  const maxZone = state.maxZoneReached ?? 0;

  const unlocked = XP_POTION_DEFS.filter(p => recipeZone(p.recipe.map(i => i.materialId)) <= maxZone);
  const locked   = XP_POTION_DEFS.filter(p => recipeZone(p.recipe.map(i => i.materialId)) >  maxZone);

  return (
    <div>
      <div className="text-sm font-black uppercase tracking-widest mb-3" style={{ color: G.accent }}>⭐ XP Elixirs</div>
      {isActive && (
        <div className="mb-3 px-4 py-3 rounded-xl flex items-center gap-3"
          style={{ background: G.rowBg, border: G.rowBdrHot }}>
          <span className="text-2xl">⭐</span>
          <div className="text-sm font-semibold" style={{ color: G.bone }}>
            <span className="font-black" style={{ color: '#93c5fd' }}>×{state.combatXpPotionMult?.toFixed(3).replace(/\.?0+$/, '')} XP</span>
            {' '}active — {fmtPotionCountdown(remaining)} remaining
          </div>
        </div>
      )}
      <div className="flex flex-col gap-3">
        {unlocked.map(pot => {
          const have = fm[pot.key] ?? 0;
          const canCraft = pot.recipe.every(ing => (fm[ing.materialId] ?? 0) >= ing.qty);
          return (
            <div key={pot.key} className="rounded-2xl flex flex-col gap-3 p-4"
              style={{ background: G.rowBg, border: G.rowBdr }}>
              <div className="flex items-center gap-3">
                <span className="text-2xl flex-shrink-0">{pot.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-black" style={{ color: G.bright }}>{pot.name}</div>
                  <div className="text-sm font-semibold mt-0.5" style={{ color: G.bone }}>
                    ×{pot.xpMult} XP · {Math.round(pot.durationMs / 60000)} min · <span style={{ color: have > 0 ? G.pos : G.boneDim }}>{have} in stock</span>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button disabled={!canCraft} onClick={() => dispatch({ type: 'CRAFT_XP_POTION', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={canCraft ? { background: G.ash, color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Craft
                  </button>
                  <button disabled={have <= 0 || isActive} onClick={() => dispatch({ type: 'USE_XP_POTION', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={have > 0 && !isActive ? { background: 'rgba(74,100,128,0.35)', color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Use
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {pot.recipe.map(ing => (
                  <PotIngChip key={ing.materialId} materialId={ing.materialId} qty={ing.qty} fm={fm} />
                ))}
              </div>
            </div>
          );
        })}
        {/* Locked recipes — show name + zone hint only */}
        {locked.map(pot => {
          const zoneNeeded = recipeZone(pot.recipe.map(i => i.materialId));
          return (
            <div key={pot.key} className="rounded-xl px-4 py-3 flex items-center gap-3"
              style={{ background: G.ashDim, border: G.rowBdr }}>
              <span className="text-xl flex-shrink-0 opacity-40">{pot.emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-black" style={{ color: G.boneDim }}>{pot.name}</div>
                <div className="text-xs mt-0.5" style={{ color: G.boneDim }}>
                  🔒 Reach <span style={{ color: G.accent }}>{getZoneName(zoneNeeded)}</span> to unlock
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GatherPotionPanel({ dispatch, fm }: { dispatch: (a: any) => void; fm: Record<string, number> }) {
  const { state } = useGame();
  const isActive = (state.gatherPotionTicksLeft ?? 0) > 0;
  const maxZone = state.maxZoneReached ?? 0;

  const unlocked = GATHER_POTION_DEFS.filter(p => recipeZone(p.recipe.map(i => i.materialId)) <= maxZone);
  const locked   = GATHER_POTION_DEFS.filter(p => recipeZone(p.recipe.map(i => i.materialId)) >  maxZone);

  return (
    <div>
      <div className="text-sm font-black uppercase tracking-widest mb-3" style={{ color: G.accent }}>🌿 Gathering Tonics</div>
      {isActive && (
        <div className="mb-3 px-4 py-3 rounded-xl flex items-center gap-3"
          style={{ background: G.rowBg, border: G.rowBdrHot }}>
          <span className="text-2xl">🌿</span>
          <div className="text-sm font-semibold" style={{ color: G.bone }}>
            <span className="font-black" style={{ color: G.bright }}>×{state.gatherPotionMult?.toFixed(3).replace(/\.?0+$/, '')} Gather XP</span>
            {' '}— <span style={{ color: G.pos }}>{state.gatherPotionTicksLeft?.toLocaleString()}</span> gathers left
          </div>
        </div>
      )}
      <div className="flex flex-col gap-3">
        {unlocked.map(pot => {
          const have = fm[pot.key] ?? 0;
          const canCraft = pot.recipe.every(ing => (fm[ing.materialId] ?? 0) >= ing.qty);
          return (
            <div key={pot.key} className="rounded-2xl flex flex-col gap-3 p-4"
              style={{ background: G.rowBg, border: G.rowBdr }}>
              <div className="flex items-center gap-3">
                <span className="text-2xl flex-shrink-0">{pot.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-black" style={{ color: G.bright }}>{pot.name}</div>
                  <div className="text-sm font-semibold mt-0.5" style={{ color: G.bone }}>
                    ×{pot.xpMult} Gather XP · {pot.ticks.toLocaleString()} gathers · <span style={{ color: have > 0 ? G.pos : G.boneDim }}>{have} in stock</span>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button disabled={!canCraft} onClick={() => dispatch({ type: 'CRAFT_GATHER_POTION', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={canCraft ? { background: G.ash, color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Craft
                  </button>
                  <button disabled={have <= 0 || isActive} onClick={() => dispatch({ type: 'USE_GATHER_POTION', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={have > 0 && !isActive ? { background: 'rgba(74,100,128,0.35)', color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Use
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {pot.recipe.map(ing => (
                  <PotIngChip key={ing.materialId} materialId={ing.materialId} qty={ing.qty} fm={fm} />
                ))}
              </div>
            </div>
          );
        })}
        {locked.map(pot => {
          const zoneNeeded = recipeZone(pot.recipe.map(i => i.materialId));
          return (
            <div key={pot.key} className="rounded-xl px-4 py-3 flex items-center gap-3"
              style={{ background: G.ashDim, border: G.rowBdr }}>
              <span className="text-xl flex-shrink-0 opacity-40">{pot.emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-black" style={{ color: G.boneDim }}>{pot.name}</div>
                <div className="text-xs mt-0.5" style={{ color: G.boneDim }}>
                  🔒 Reach <span style={{ color: G.accent }}>{getZoneName(zoneNeeded)}</span> to unlock
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Combat Rage Potion Panel ─────────────────────────────────────────────────
function CombatRagePotionPanel({ dispatch, fm }: { dispatch: (a: any) => void; fm: Record<string, number> }) {
  const { state } = useGame();
  const now = Date.now();
  const isActive = !!(state.combatRagePotionExpiry && state.combatRagePotionExpiry > now);
  const remaining = isActive ? state.combatRagePotionExpiry! - now : 0;

  return (
    <div>
      <div className="text-sm font-black uppercase tracking-widest mb-3" style={{ color: G.accent }}>⚔️ Combat Rage Potions</div>
      <div className="text-xs mb-2 leading-snug" style={{ color: G.boneDim }}>
        Multiply your total ATK for a limited time. Does not stack with itself — use the strongest tier you have.
      </div>
      {isActive && (
        <div className="mb-3 px-4 py-3 rounded-xl flex items-center gap-3"
          style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.35)' }}>
          <span className="text-2xl">🔥</span>
          <div className="text-sm font-semibold" style={{ color: G.bone }}>
            <span className="font-black" style={{ color: '#fca5a5' }}>×{state.combatRagePotionMult?.toFixed(3).replace(/\.?0+$/, '')} ATK</span>
            {' '}active — {fmtPotionCountdown(remaining)} remaining
          </div>
        </div>
      )}
      <div className="flex flex-col gap-3">
        {COMBAT_RAGE_POTION_DEFS.map(pot => {
          const have = fm[pot.key] ?? 0;
          const canCraft = pot.recipe.every(ing => (fm[ing.materialId] ?? 0) >= ing.qty);
          return (
            <div key={pot.key} className="rounded-2xl flex flex-col gap-3 p-4"
              style={{ background: G.rowBg, border: G.rowBdr }}>
              <div className="flex items-center gap-3">
                <span className="text-2xl flex-shrink-0">{pot.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-black" style={{ color: G.bright }}>{pot.name}</div>
                  <div className="text-sm font-semibold mt-0.5" style={{ color: G.bone }}>
                    ×{pot.atkMult} ATK · {Math.round(pot.durationMs / 60000)} min · <span style={{ color: have > 0 ? G.pos : G.boneDim }}>{have} in stock</span>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button disabled={!canCraft} onClick={() => dispatch({ type: 'CRAFT_COMBAT_RAGE', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={canCraft ? { background: G.ash, color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Craft
                  </button>
                  <button disabled={have <= 0 || isActive} onClick={() => dispatch({ type: 'USE_COMBAT_RAGE', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={have > 0 && !isActive ? { background: 'rgba(74,100,128,0.35)', color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Use
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {pot.recipe.map(ing => (
                  <PotIngChip key={ing.materialId} materialId={ing.materialId} qty={ing.qty} fm={fm} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Combat Blitz Potion Panel ─────────────────────────────────────────────────
function CombatBlitzPotionPanel({ dispatch, fm }: { dispatch: (a: any) => void; fm: Record<string, number> }) {
  const { state } = useGame();
  const now = Date.now();
  const isActive = !!(state.combatBlitzPotionExpiry && state.combatBlitzPotionExpiry > now);
  const remaining = isActive ? state.combatBlitzPotionExpiry! - now : 0;

  return (
    <div>
      <div className="text-sm font-black uppercase tracking-widest mb-3" style={{ color: G.accent }}>💥 Combat Blitz Potions</div>
      <div className="text-xs mb-2 leading-snug" style={{ color: G.boneDim }}>
        Fire extra strikes every auto-attack tick. Each extra hit is a full damage roll — crits count!
      </div>
      {isActive && (
        <div className="mb-3 px-4 py-3 rounded-xl flex items-center gap-3"
          style={{ background: 'rgba(251,146,60,0.1)', border: '1px solid rgba(251,146,60,0.35)' }}>
          <span className="text-2xl">💨</span>
          <div className="text-sm font-semibold" style={{ color: G.bone }}>
            <span className="font-black" style={{ color: '#fdba74' }}>+{state.combatBlitzPotionHits} extra hit{(state.combatBlitzPotionHits ?? 0) > 1 ? 's' : ''}/tick</span>
            {' '}active — {fmtPotionCountdown(remaining)} remaining
          </div>
        </div>
      )}
      <div className="flex flex-col gap-3">
        {COMBAT_BLITZ_POTION_DEFS.map(pot => {
          const have = fm[pot.key] ?? 0;
          const canCraft = pot.recipe.every(ing => (fm[ing.materialId] ?? 0) >= ing.qty);
          return (
            <div key={pot.key} className="rounded-2xl flex flex-col gap-3 p-4"
              style={{ background: G.rowBg, border: G.rowBdr }}>
              <div className="flex items-center gap-3">
                <span className="text-2xl flex-shrink-0">{pot.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-black" style={{ color: G.bright }}>{pot.name}</div>
                  <div className="text-sm font-semibold mt-0.5" style={{ color: G.bone }}>
                    +{pot.extraHits} hit{pot.extraHits > 1 ? 's' : ''}/tick · {Math.round(pot.durationMs / 60000)} min · <span style={{ color: have > 0 ? G.pos : G.boneDim }}>{have} in stock</span>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button disabled={!canCraft} onClick={() => dispatch({ type: 'CRAFT_COMBAT_BLITZ', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={canCraft ? { background: G.ash, color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Craft
                  </button>
                  <button disabled={have <= 0 || isActive} onClick={() => dispatch({ type: 'USE_COMBAT_BLITZ', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={have > 0 && !isActive ? { background: 'rgba(74,100,128,0.35)', color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Use
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {pot.recipe.map(ing => (
                  <PotIngChip key={ing.materialId} materialId={ing.materialId} qty={ing.qty} fm={fm} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Gather Rage Tonic Panel ───────────────────────────────────────────────────
function GatherRagePotionPanel({ dispatch, fm }: { dispatch: (a: any) => void; fm: Record<string, number> }) {
  const { state } = useGame();
  const isActive = (state.gatherRagePotionTicksLeft ?? 0) > 0;

  return (
    <div>
      <div className="text-sm font-black uppercase tracking-widest mb-3" style={{ color: G.accent }}>🌱 Yield Tonics</div>
      <div className="text-xs mb-2 leading-snug" style={{ color: G.boneDim }}>
        Multiply how many items drop per gather action. Affects primary resource quantity.
      </div>
      {isActive && (
        <div className="mb-3 px-4 py-3 rounded-xl flex items-center gap-3"
          style={{ background: 'rgba(74,222,128,0.1)', border: '1px solid rgba(74,222,128,0.35)' }}>
          <span className="text-2xl">🌱</span>
          <div className="text-sm font-semibold" style={{ color: G.bone }}>
            <span className="font-black" style={{ color: '#86efac' }}>×{state.gatherRagePotionMult?.toFixed(3).replace(/\.?0+$/, '')} item yield</span>
            {' '}— <span style={{ color: '#4ade80' }}>{state.gatherRagePotionTicksLeft?.toLocaleString()}</span> gathers left
          </div>
        </div>
      )}
      <div className="flex flex-col gap-3">
        {GATHER_RAGE_POTION_DEFS.map(pot => {
          const have = fm[pot.key] ?? 0;
          const canCraft = pot.recipe.every(ing => (fm[ing.materialId] ?? 0) >= ing.qty);
          return (
            <div key={pot.key} className="rounded-2xl flex flex-col gap-3 p-4"
              style={{ background: G.rowBg, border: G.rowBdr }}>
              <div className="flex items-center gap-3">
                <span className="text-2xl flex-shrink-0">{pot.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-black" style={{ color: G.bright }}>{pot.name}</div>
                  <div className="text-sm font-semibold mt-0.5" style={{ color: G.bone }}>
                    ×{pot.yieldMult} yield · {pot.ticks.toLocaleString()} gathers · <span style={{ color: have > 0 ? G.pos : G.boneDim }}>{have} in stock</span>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button disabled={!canCraft} onClick={() => dispatch({ type: 'CRAFT_GATHER_RAGE', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={canCraft ? { background: G.ash, color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Craft
                  </button>
                  <button disabled={have <= 0 || isActive} onClick={() => dispatch({ type: 'USE_GATHER_RAGE', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={have > 0 && !isActive ? { background: 'rgba(74,100,128,0.35)', color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Use
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {pot.recipe.map(ing => (
                  <PotIngChip key={ing.materialId} materialId={ing.materialId} qty={ing.qty} fm={fm} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Gather Blitz Tonic Panel ──────────────────────────────────────────────────
function GatherBlitzPotionPanel({ dispatch, fm }: { dispatch: (a: any) => void; fm: Record<string, number> }) {
  const { state } = useGame();
  const isActive = (state.gatherBlitzPotionTicksLeft ?? 0) > 0;

  return (
    <div>
      <div className="text-sm font-black uppercase tracking-widest mb-3" style={{ color: G.accent }}>⚗️ Blitz Tonics</div>
      <div className="text-xs mb-2 leading-snug" style={{ color: G.boneDim }}>
        Add extra rare-drop rolls per gather tick. Each roll can yield epic or legendary materials independently.
      </div>
      {isActive && (
        <div className="mb-3 px-4 py-3 rounded-xl flex items-center gap-3"
          style={{ background: 'rgba(167,139,250,0.1)', border: '1px solid rgba(167,139,250,0.35)' }}>
          <span className="text-2xl">⚗️</span>
          <div className="text-sm font-semibold" style={{ color: G.bone }}>
            <span className="font-black" style={{ color: '#c4b5fd' }}>+{state.gatherBlitzPotionRolls} rare roll{(state.gatherBlitzPotionRolls ?? 0) > 1 ? 's' : ''}/gather</span>
            {' '}— <span style={{ color: '#a78bfa' }}>{state.gatherBlitzPotionTicksLeft?.toLocaleString()}</span> gathers left
          </div>
        </div>
      )}
      <div className="flex flex-col gap-3">
        {GATHER_BLITZ_POTION_DEFS.map(pot => {
          const have = fm[pot.key] ?? 0;
          const canCraft = pot.recipe.every(ing => (fm[ing.materialId] ?? 0) >= ing.qty);
          return (
            <div key={pot.key} className="rounded-2xl flex flex-col gap-3 p-4"
              style={{ background: G.rowBg, border: G.rowBdr }}>
              <div className="flex items-center gap-3">
                <span className="text-2xl flex-shrink-0">{pot.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-black" style={{ color: G.bright }}>{pot.name}</div>
                  <div className="text-sm font-semibold mt-0.5" style={{ color: G.bone }}>
                    +{pot.extraRolls} rare roll{pot.extraRolls > 1 ? 's' : ''}/gather · {pot.ticks.toLocaleString()} gathers · <span style={{ color: have > 0 ? G.pos : G.boneDim }}>{have} in stock</span>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button disabled={!canCraft} onClick={() => dispatch({ type: 'CRAFT_GATHER_BLITZ', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={canCraft ? { background: G.ash, color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Craft
                  </button>
                  <button disabled={have <= 0 || isActive} onClick={() => dispatch({ type: 'USE_GATHER_BLITZ', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={have > 0 && !isActive ? { background: 'rgba(74,100,128,0.35)', color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Use
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {pot.recipe.map(ing => (
                  <PotIngChip key={ing.materialId} materialId={ing.materialId} qty={ing.qty} fm={fm} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Gear sub-section with tabs ───────────────────────────────────────────────

const GEAR_TABS = [
  { id: 'weapons',   label: '⚔️',  title: 'Weapons',   typeDefs: WEAPON_TYPES,   slot: 'weapon'   as const },
  { id: 'armor',     label: '🛡️',  title: 'Armor',     typeDefs: ARMOR_TYPES,    slot: 'armor'    as const },
  { id: 'rings',     label: '💍',  title: 'Rings',     typeDefs: RING_TYPES,     slot: 'ring'     as const },
  { id: 'necklaces', label: '📿',  title: 'Necklaces', typeDefs: NECKLACE_TYPES, slot: 'necklace' as const },
  { id: 'talismans', label: '🔮',  title: 'Talismans', typeDefs: TALISMAN_TYPES, slot: 'talisman' as const },
];

function GearSubSection() {
  const [gearTab, setGearTab] = useState<string>('weapons');
  const active = GEAR_TABS.find(t => t.id === gearTab) ?? GEAR_TABS[0];
  return (
    <div>
      {/* Section header */}
      <div className="flex items-center gap-2 mb-3 pb-2 border-b" style={{ borderColor: 'rgba(55,70,90,0.45)' }}>
        <span className="text-lg">⚒️</span>
        <span className="text-sm font-black uppercase tracking-widest" style={{ color: G.accent }}>Gear Crafting</span>
        <span className="text-xs font-semibold ml-auto" style={{ color: G.bone }}>Craft & equip immediately</span>
      </div>
      {/* Gear type tab bar */}
      <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1">
        {GEAR_TABS.map(t => (
          <button key={t.id}
            onClick={() => setGearTab(t.id)}
            className="flex-shrink-0 px-3 py-2 rounded-xl text-sm font-black transition-all active:scale-95"
            style={gearTab === t.id ? {
              background: 'rgba(74,100,128,0.35)', color: G.bright, border: G.rowBdrHot,
            } : {
              background: G.ash, color: G.bone, border: G.rowBdr, cursor: 'pointer',
            }}>
            {t.label} {t.title}
          </button>
        ))}
      </div>
      {/* Pane */}
      <GearCraftingPane key={active.id} slot={active.slot} typeDefs={active.typeDefs} />
    </div>
  );
}

// ── EnchantPane ──────────────────────────────────────────────────────────────

function enchantBaseChance(pl: number): number {
  if (pl <= 4)       return 0.25;
  if (pl <= 9)       return 0.20;
  if (pl <= 19)      return 0.15;
  if (pl <= 29)      return 0.10;
  if (pl <= 49)      return 0.05;
  return 0.025;
}

function EnchantPane() {
  const { state, dispatch: _dispatch, saveGame } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    // ENCHANT_GEAR saves immediately (0ms) to minimize the window where
    // 5 consumed copies could be lost if the tab is closed before the save fires.
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);

  const enchanterLvl = state.player.enchanterLevel ?? 1;
  const bag = state.craftedBag ?? [];
  const modal = state.enchantModal ?? null;
  const enchantLog = state.enchantLog ?? [];

  // Track which card was last enchanted so we can overlay the result on it
  const [lastEnchantedKey, setLastEnchantedKey] = useState<string | null>(null);

  // Auto-dismiss the inline result after 2.2 s
  useEffect(() => {
    if (!modal) return;
    const t = setTimeout(() => dispatch({ type: 'DISMISS_ENCHANT_MODAL' }), 2200);
    return () => clearTimeout(t);
  }, [modal]);

  // Build list of eligible combat gear groups (≥5 identical copies)
  const eligibleGroups: Array<{
    slot: CraftedGearSlot; typeId: string; tier: number; pl: number;
    qty: number; def: ReturnType<typeof getGearDef>; chance: number;
  }> = [];
  for (const b of bag) {
    if (b.qty < 5) continue;
    const def = getGearDef(b.slot, b.typeId, b.tier);
    if (!def) continue;
    const pl = b.plusLevel ?? 0;
    const bonus = (enchanterLvl - 1) * 0.0025;
    const chance = Math.min(1, enchantBaseChance(pl) + bonus);
    eligibleGroups.push({ slot: b.slot, typeId: b.typeId, tier: b.tier, pl, qty: b.qty, def, chance });
  }
  eligibleGroups.sort((a, b) => {
    const slotOrder = ['weapon','armor','ring','necklace','talisman'];
    const sd = slotOrder.indexOf(a.slot) - slotOrder.indexOf(b.slot);
    if (sd) return sd;
    if (a.tier !== b.tier) return a.tier - b.tier;
    return a.pl - b.pl;
  });

  // Build list of eligible gathering gear groups (≥5 identical copies)
  const gatheringBag = state.gatheringBag ?? [];
  const eligibleGatherGroups: Array<{
    id: string; pl: number; qty: number;
    def: NonNullable<typeof GATHERING_GEAR_BY_ID[string]>; chance: number;
  }> = [];
  for (const b of gatheringBag) {
    if (b.qty < 5) continue;
    const def = GATHERING_GEAR_BY_ID[b.id];
    if (!def) continue;
    const pl = b.plusLevel ?? 0;
    const bonus = (enchanterLvl - 1) * 0.0025;
    const chance = Math.min(1, enchantBaseChance(pl) + bonus);
    eligibleGatherGroups.push({ id: b.id, pl, qty: b.qty, def, chance });
  }
  eligibleGatherGroups.sort((a, b) => {
    const rarityOrder = ['uncommon','rare','epic','legendary'];
    const rd = rarityOrder.indexOf(b.def.rarity) - rarityOrder.indexOf(a.def.rarity);
    if (rd) return rd;
    return a.pl - b.pl;
  });

  const totalEligible = eligibleGroups.length + eligibleGatherGroups.length;

  return (
    <div className="flex flex-col gap-4">
      {/* Header: enchanter level + how it works */}
      <div className="rounded-2xl border p-4 flex flex-col gap-2"
        style={{ background: 'rgba(40,10,80,0.35)', borderColor: 'rgba(120,60,200,0.4)' }}>
        <div className="flex items-center gap-3">
          <span className="text-3xl">✨</span>
          <div>
            <div className="text-sm font-black" style={{ color: '#c084fc' }}>Enchanting</div>
            <div className="text-xs" style={{ color: G.boneDim }}>
              Enchanter <span className="font-black" style={{ color: '#c084fc' }}>Lv.{enchanterLvl}</span>
              <span className="ml-2" style={{ color: G.boneDim }}>+{((enchanterLvl - 1) * 0.25).toFixed(3).replace(/\.?0+$/, '')}% bonus chance</span>
            </div>
          </div>
        </div>
        <div className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
          Combine <span style={{ color: '#c084fc', fontWeight: 700 }}>5 identical copies</span> of the same gear for a chance at +1.
          Each <span style={{ color: '#c084fc', fontWeight: 700 }}>+1</span> adds <span style={{ color: '#c084fc', fontWeight: 700 }}>+5%</span> to all stats or gathering bonuses.
          Levels up on success.
        </div>
      </div>


      {/* Eligible items */}
      {totalEligible === 0 ? (
        <div className="rounded-2xl border p-6 flex flex-col items-center gap-2 text-center"
          style={{ background: 'rgba(10,14,26,0.8)', borderColor: 'rgba(50,65,85,0.45)' }}>
          <span className="text-3xl">🎒</span>
          <div className="text-sm font-black" style={{ color: G.boneDim }}>No Eligible Items</div>
          <div className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
            You need <span style={{ color: '#c084fc', fontWeight: 700 }}>5 or more copies</span> of the same gear to enchant.
            Craft or gather duplicates to unlock enchanting.
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {/* Combat gear */}
          {eligibleGroups.length > 0 && (
            <>
              <div className="text-xs font-black uppercase tracking-widest px-1" style={{ color: '#a8c0d0' }}>⚔️ Combat Gear</div>
              {eligibleGroups.map(g => {
                const cardKey   = `${g.slot}:${g.typeId}:${g.tier}:${g.pl}`;
                const chancePct = (g.chance * 100).toFixed(3).replace(/\.?0+$/, '');
                const plMult   = 1 + g.pl * 0.05;
                const nextMult = 1 + (g.pl + 1) * 0.05;
                const stats    = Object.entries(g.def!.stats).filter(([, v]) => v && (v as number) !== 0);
                const goldCost = (g.pl + 1) * 100_000;
                const canAfford = state.player.gold >= goldCost;
                const showResult = modal && lastEnchantedKey === cardKey;
                return (
                  <div key={cardKey}
                    className="rounded-xl border p-3 flex flex-col gap-2"
                    style={{ background: 'rgba(40,10,80,0.18)', borderColor: 'rgba(120,60,200,0.25)', position: 'relative', overflow: 'hidden' }}>
                    {/* top row: icon · name · badges · enchant btn */}
                    <div className="flex items-center gap-3">
                      <span className="text-2xl flex-shrink-0">{g.def!.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-black" style={{ color: '#d4b896' }}>{g.def!.name}</span>
                          <span className="text-xs font-black px-1 rounded" style={{ background: 'rgba(60,20,120,0.45)', color: '#c084fc', border: '1px solid rgba(120,60,200,0.5)' }}>
                            +{g.pl}
                          </span>
                          <span className="text-xs font-bold px-1 rounded" style={{ background: G.ashDim, color: G.bright }}>T{g.tier}</span>
                        </div>
                        <div className="text-xs mt-0.5" style={{ color: G.boneDim }}>
                          <span style={{ color: '#c084fc', fontWeight: 700 }}>×{g.qty}</span> owned ·
                          <span style={{ color: '#fbbf24', fontWeight: 700 }}> {chancePct}%</span> chance → <span style={{ color: '#c084fc', fontWeight: 700 }}>+{g.pl + 1}</span>
                          {' · '}
                          <span style={{ color: canAfford ? '#fbbf24' : '#f87171', fontWeight: 700 }}>💰 {goldCost.toLocaleString()}g</span>
                        </div>
                      </div>
                      <button
                        onClick={() => { setLastEnchantedKey(cardKey); dispatch({ type: 'ENCHANT_GEAR', payload: { slot: g.slot, typeId: g.typeId, tier: g.tier, plusLevel: g.pl } }); }}
                        disabled={!canAfford}
                        className="flex-shrink-0 px-3 py-2 rounded-xl text-sm font-black transition-all active:scale-95"
                        style={{ background: canAfford ? 'rgba(80,20,160,0.5)' : 'rgba(40,40,40,0.4)', color: canAfford ? '#c084fc' : '#6b7280', border: `1px solid ${canAfford ? 'rgba(120,60,200,0.6)' : 'rgba(80,80,80,0.4)'}`, cursor: canAfford ? 'pointer' : 'not-allowed', opacity: canAfford ? 1 : 0.6 }}>
                        ✨ Enchant
                      </button>
                    </div>
                    {/* stat preview: current → next */}
                    {stats.length > 0 && (
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 pt-1.5 border-t" style={{ borderColor: 'rgba(120,60,200,0.18)' }}>
                        {stats.map(([k, v]) => {
                          const cur  = fmtStatValue(k, (v as number) * plMult);
                          const next = fmtStatValue(k, (v as number) * nextMult);
                          return (
                            <span key={k} className="text-xs" style={{ color: G.boneDim }}>
                              {STAT_LABEL[k] ?? k}{' '}
                              <span style={{ color: '#94a3b8' }}>{cur}</span>
                              <span style={{ color: 'rgba(140,160,185,0.4)', margin: '0 3px' }}>→</span>
                              <span style={{ color: '#c084fc', fontWeight: 700 }}>{next}</span>
                            </span>
                          );
                        })}
                      </div>
                    )}
                    {/* Inline result overlay */}
                    {showResult && (
                      <div
                        onClick={() => dispatch({ type: 'DISMISS_ENCHANT_MODAL' })}
                        style={{
                          position: 'absolute', inset: 0, zIndex: 10,
                          background: modal.success ? 'rgba(4,30,14,0.93)' : 'rgba(30,4,4,0.93)',
                          borderRadius: 'inherit',
                          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                          gap: 6, cursor: 'pointer',
                          border: `1px solid ${modal.success ? 'rgba(74,222,128,0.5)' : 'rgba(239,68,68,0.45)'}`,
                          boxShadow: modal.success ? 'inset 0 0 24px rgba(74,222,128,0.08)' : 'inset 0 0 24px rgba(239,68,68,0.08)',
                          animation: 'fadeInScale 0.18s ease-out',
                        }}>
                        <div style={{ fontSize: 28 }}>{modal.success ? '✨' : '💔'}</div>
                        <div style={{ fontWeight: 900, fontSize: 15, color: modal.success ? '#4ade80' : '#f87171' }}>
                          {modal.success ? 'Enchant Success!' : 'Enchant Failed'}
                        </div>
                        {modal.success && modal.newPlusLevel != null && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#4ade80', fontWeight: 700 }}>
                            <span style={{ color: G.boneDim }}>+{modal.fromPl}</span>
                            <span style={{ color: 'rgba(140,160,185,0.5)' }}>→</span>
                            <span style={{ background: 'rgba(60,20,120,0.6)', color: '#c084fc', fontWeight: 900, fontSize: 12, padding: '1px 6px', borderRadius: 4, border: '1px solid rgba(120,60,200,0.6)' }}>+{modal.newPlusLevel}</span>
                          </div>
                        )}
                        {!modal.success && (
                          <div style={{ fontSize: 11, color: '#f87171', opacity: 0.8 }}>5 copies consumed</div>
                        )}
                        <div style={{ fontSize: 11, color: '#fbbf24', opacity: 0.75 }}>💰 {modal.goldSpent.toLocaleString()}g</div>
                        <div style={{ fontSize: 10, color: G.boneDim, marginTop: 2 }}>tap to dismiss</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
          {/* Gathering gear */}
          {eligibleGatherGroups.length > 0 && (
            <>
              <div className="text-xs font-black uppercase tracking-widest px-1 mt-1" style={{ color: '#a8c0d0' }}>⛏️ Gathering Gear</div>
              {eligibleGatherGroups.map(g => {
                const cardKey   = `gg:${g.id}:${g.pl}`;
                const rc = GATHER_GEAR_RARITY_COLOR[g.def.rarity] ?? '#94a3b8';
                const chancePct = (g.chance * 100).toFixed(3).replace(/\.?0+$/, '');
                const plMult   = 1 + g.pl * 0.05;
                const nextMult = 1 + (g.pl + 1) * 0.05;
                const gStats: { key: string; cur: string; next: string }[] = [];
                if (g.def.yieldPct > 0)    gStats.push({ key: '🌿 Yield',     cur: `+${(g.def.yieldPct    * plMult).toFixed(3).replace(/\.?0+$/, '')}%`, next: `+${(g.def.yieldPct    * nextMult).toFixed(3).replace(/\.?0+$/, '')}%` });
                if (g.def.nodeFindPct > 0) gStats.push({ key: '🔍 Node Find', cur: `+${(g.def.nodeFindPct * plMult).toFixed(3).replace(/\.?0+$/, '')}%`, next: `+${(g.def.nodeFindPct * nextMult).toFixed(3).replace(/\.?0+$/, '')}%` });
                if (g.def.tierPct > 0)     gStats.push({ key: '💎 Tier Luck', cur: `+${(g.def.tierPct     * plMult).toFixed(3).replace(/\.?0+$/, '')}%`, next: `+${(g.def.tierPct     * nextMult).toFixed(3).replace(/\.?0+$/, '')}%` });
                const gGoldCost = (g.pl + 1) * 100_000;
                const gCanAfford = state.player.gold >= gGoldCost;
                const showResult = modal && lastEnchantedKey === cardKey;
                return (
                  <div key={`${g.id}:${g.pl}`}
                    className="rounded-xl border p-3 flex flex-col gap-2"
                    style={{ background: 'rgba(20,40,20,0.18)', borderColor: `${rc}30`, position: 'relative', overflow: 'hidden' }}>
                    {/* top row: icon · name · badges · enchant btn */}
                    <div className="flex items-center gap-3">
                      <span className="text-2xl flex-shrink-0">{g.def.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-black" style={{ color: rc }}>{g.def.name}</span>
                          <span className="text-xs font-black px-1 rounded" style={{ background: 'rgba(60,20,120,0.45)', color: '#c084fc', border: '1px solid rgba(120,60,200,0.5)' }}>
                            +{g.pl}
                          </span>
                        </div>
                        <div className="text-xs mt-0.5" style={{ color: G.boneDim }}>
                          <span style={{ color: '#c084fc', fontWeight: 700 }}>×{g.qty}</span> owned ·
                          <span style={{ color: '#fbbf24', fontWeight: 700 }}> {chancePct}%</span> chance → <span style={{ color: '#c084fc', fontWeight: 700 }}>+{g.pl + 1}</span>
                          {' · '}
                          <span style={{ color: gCanAfford ? '#fbbf24' : '#f87171', fontWeight: 700 }}>💰 {gGoldCost.toLocaleString()}g</span>
                        </div>
                      </div>
                      <button
                        onClick={() => { setLastEnchantedKey(cardKey); dispatch({ type: 'ENCHANT_GATHER_GEAR', payload: { id: g.id, plusLevel: g.pl } }); }}
                        disabled={!gCanAfford}
                        className="flex-shrink-0 px-3 py-2 rounded-xl text-sm font-black transition-all active:scale-95"
                        style={{ background: gCanAfford ? 'rgba(20,80,40,0.5)' : 'rgba(40,40,40,0.4)', color: gCanAfford ? '#4ade80' : '#6b7280', border: `1px solid ${gCanAfford ? `${rc}60` : 'rgba(80,80,80,0.4)'}`, cursor: gCanAfford ? 'pointer' : 'not-allowed', opacity: gCanAfford ? 1 : 0.6 }}>
                        ✨ Enchant
                      </button>
                    </div>
                    {/* stat preview: current → next */}
                    {gStats.length > 0 && (
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 pt-1.5 border-t" style={{ borderColor: `${rc}20` }}>
                        {gStats.map(({ key, cur, next }) => (
                          <span key={key} className="text-xs" style={{ color: G.boneDim }}>
                            {key}{' '}
                            <span style={{ color: '#94a3b8' }}>{cur}</span>
                            <span style={{ color: 'rgba(140,160,185,0.4)', margin: '0 3px' }}>→</span>
                            <span style={{ color: '#c084fc', fontWeight: 700 }}>{next}</span>
                          </span>
                        ))}
                      </div>
                    )}
                    {/* Inline result overlay */}
                    {showResult && (
                      <div
                        onClick={() => dispatch({ type: 'DISMISS_ENCHANT_MODAL' })}
                        style={{
                          position: 'absolute', inset: 0, zIndex: 10,
                          background: modal.success ? 'rgba(4,30,14,0.93)' : 'rgba(30,4,4,0.93)',
                          borderRadius: 'inherit',
                          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                          gap: 6, cursor: 'pointer',
                          border: `1px solid ${modal.success ? 'rgba(74,222,128,0.5)' : 'rgba(239,68,68,0.45)'}`,
                          boxShadow: modal.success ? 'inset 0 0 24px rgba(74,222,128,0.08)' : 'inset 0 0 24px rgba(239,68,68,0.08)',
                          animation: 'fadeInScale 0.18s ease-out',
                        }}>
                        <div style={{ fontSize: 28 }}>{modal.success ? '✨' : '💔'}</div>
                        <div style={{ fontWeight: 900, fontSize: 15, color: modal.success ? '#4ade80' : '#f87171' }}>
                          {modal.success ? 'Enchant Success!' : 'Enchant Failed'}
                        </div>
                        {modal.success && modal.newPlusLevel != null && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#4ade80', fontWeight: 700 }}>
                            <span style={{ color: G.boneDim }}>+{modal.fromPl}</span>
                            <span style={{ color: 'rgba(140,160,185,0.5)' }}>→</span>
                            <span style={{ background: 'rgba(60,20,120,0.6)', color: '#c084fc', fontWeight: 900, fontSize: 12, padding: '1px 6px', borderRadius: 4, border: '1px solid rgba(120,60,200,0.6)' }}>+{modal.newPlusLevel}</span>
                          </div>
                        )}
                        {!modal.success && (
                          <div style={{ fontSize: 11, color: '#f87171', opacity: 0.8 }}>5 copies consumed</div>
                        )}
                        <div style={{ fontSize: 11, color: '#fbbf24', opacity: 0.75 }}>💰 {modal.goldSpent.toLocaleString()}g</div>
                        <div style={{ fontSize: 10, color: G.boneDim, marginTop: 2 }}>tap to dismiss</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}

      {/* ── Enchant Log ── */}
      {enchantLog.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="text-xs font-black uppercase tracking-widest px-1 mt-1" style={{ color: '#a8c0d0' }}>📜 Enchant Log</div>
          <div className="rounded-xl border overflow-hidden" style={{ background: 'rgba(10,14,26,0.7)', borderColor: 'rgba(50,65,85,0.45)' }}>
            <div className="flex flex-col divide-y divide-slate-700/30" style={{ maxHeight: '280px', overflowY: 'auto' }}>
              {enchantLog.slice(0, 40).map((entry, i) => {
                const d = new Date(entry.ts);
                const timeStr = `${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}:${d.getSeconds().toString().padStart(2,'0')}`;
                return (
                  <div key={i} className="flex items-center gap-2 px-3 py-1.5"
                    style={{ borderColor: 'rgba(50,65,85,0.3)', background: entry.success ? 'rgba(20,50,20,0.18)' : 'rgba(50,10,10,0.18)' }}>
                    <span className="text-base flex-shrink-0">{entry.itemEmoji}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-black truncate" style={{ color: entry.success ? '#4ade80' : '#f87171' }}>
                          {entry.success ? '✨' : '💔'}
                        </span>
                        <span className="text-xs font-bold truncate" style={{ color: '#d4b896' }}>{entry.itemName}</span>
                        {entry.success && entry.newPlusLevel != null && (
                          <>
                            <span style={{ color: G.boneDim, fontSize: '12px' }}>→</span>
                            <span className="text-xs font-black px-1 rounded" style={{ background: 'rgba(60,20,120,0.55)', color: '#c084fc', border: '1px solid rgba(120,60,200,0.5)' }}>
                              +{entry.newPlusLevel}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="text-xs" style={{ color: G.boneDim }}>
                        💰 {entry.goldSpent.toLocaleString()}g · {timeStr}
                      </div>
                    </div>
                    <span className="text-xs flex-shrink-0 font-black" style={{ color: entry.kind === 'crafted' ? '#94a3b8' : '#86efac' }}>
                      {entry.kind === 'crafted' ? '⚔️' : '⛏️'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main CraftingTab ─────────────────────────────────────────────────────────

const CRAFTING_SECTIONS = [
  { id: 'alchemy',   emoji: '🧪', label: 'Alchemy'   },
  { id: 'weapons',   emoji: '⚔️', label: 'Weapons'   },
  { id: 'armor',     emoji: '🛡️', label: 'Armor'     },
  { id: 'rings',     emoji: '💍', label: 'Rings'     },
  { id: 'necklaces', emoji: '📿', label: 'Necklaces' },
  { id: 'talismans', emoji: '🔮', label: 'Talismans' },
] as const;
type CraftingSection = typeof CRAFTING_SECTIONS[number]['id'];

// Gear sections map to existing GEAR_TABS entries
const GEAR_SECTION_MAP: Record<string, (typeof GEAR_TABS)[number]> = Object.fromEntries(
  GEAR_TABS.map(t => [t.id, t])
);

// Maps a gear slot to the CraftingSection id used in CraftingTab
const SLOT_TO_CRAFTING_SECTION: Record<string, CraftingSection> = {
  weapon: 'weapons', armor: 'armor', ring: 'rings', necklace: 'necklaces', talisman: 'talismans',
};

function CraftingTab() {
  const { state, dispatch: _dispatch, saveGame } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);

  // Pop any pending nav target set by clicking a Tier Gate Progress row
  const [navTarget] = useState<CraftingNavTarget | null>(() => popCraftingNavTarget());

  const [section, setSection] = useState<CraftingSection>(
    navTarget ? (SLOT_TO_CRAFTING_SECTION[navTarget.slot] ?? 'alchemy') : 'alchemy'
  );
  const [selectedTier, setSelectedTier] = useState(5);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const fm = state.fieldMaterials ?? {};
  const discovered = state.discoveredMaterials ?? [];
  const recipe = MEADOW_POTION_RECIPES.find(r => r.tier === selectedTier) ?? MEADOW_POTION_RECIPES[0];
  const potionExpiry = state.meadowPotionExpiry ?? 0;
  const potionActive = potionExpiry > now;

  const ingredientStatus = recipe.ingredients.map(ing => {
    const isDiscovered = discovered.includes(ing.key);
    const have = fm[ing.key] ?? 0;
    const enough = have >= ing.qty;
    return { ...ing, isDiscovered, have, enough };
  });
  const canCraft = ingredientStatus.every(i => i.enough);

  // Per-section crafting skill info (used in header)
  const SECTION_SKILL_KEY: Record<CraftingSection, CraftSkill> = {
    alchemy: 'alchemy', weapons: 'weapon', armor: 'armor',
    rings: 'ring', necklaces: 'necklace', talismans: 'talisman',
  };
  const _skillKey  = SECTION_SKILL_KEY[section];
  const _skills    = state.player.craftingSkills   ?? { alchemy:1, weapon:1, armor:1, ring:1, necklace:1, talisman:1 };
  const _skillXps  = state.player.craftingSkillXps ?? { alchemy:0, weapon:0, armor:0, ring:0, necklace:0, talisman:0 };
  const cLvl     = _skills[_skillKey]   ?? 1;
  const cXp      = _skillXps[_skillKey] ?? 0;
  const xpNeeded = cLvl * 50;
  const xpPct    = Math.min(100, (cXp / xpNeeded) * 100);
  const failPct    = craftFailChance(cLvl) * 100;
  const upgradePct = craftUpgradeChance(cLvl) * 100;

  return (
    <div className="flex flex-col min-h-full gap-0" style={{ background: G.sectionBg }}>

      {/* ── Command header ── */}
      <div className="flex-shrink-0" style={{ background: 'rgba(6,8,14,0.99)', borderBottom: '1px solid rgba(74,98,120,0.5)' }}>
        <div className="flex items-center gap-3 px-3 py-1.5 flex-wrap">
          <span className="text-sm font-black" style={{ color: G.accent }}>⚒ Crafting</span>
          <span className="text-sm" style={{ color: G.boneDim }}>{CRAFTING_SECTIONS.find(s => s.id === section)?.emoji ?? '⚗'} {CRAFTING_SECTIONS.find(s => s.id === section)?.label ?? ''}{' '}
            <span className="font-bold" style={{ color: G.accent }}>Lv.{cLvl}</span>
          </span>
          <span className="text-sm" style={{ color: G.boneDim }}>{failPct.toFixed(1)}% fail · {upgradePct.toFixed(2)}% bonus</span>
          <span className="ml-auto text-sm tabular-nums" style={{ color: G.boneDim }}>{Math.floor(cXp)}/{xpNeeded} XP</span>
        </div>
        <div className="h-0.5" style={{ background: 'rgba(255,255,255,0.04)' }}>
          <div className="h-full transition-all duration-500" style={{ width: `${xpPct}%`, background: 'linear-gradient(90deg, #c2410c, #fb923c)' }} />
        </div>
      </div>

      {/* ── Section nav ── */}
      <div className="flex-shrink-0" style={{ background: 'rgba(6,8,14,0.99)', borderBottom: '1px solid rgba(55,70,90,0.5)' }}>
        <div className="flex gap-1 px-3 py-2 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          {CRAFTING_SECTIONS.map(s => {
            const active = section === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setSection(s.id)}
                className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1 rounded text-sm font-bold transition-all active:scale-95"
                style={active ? {
                  background: 'rgba(74,100,128,0.35)', color: G.bright, border: G.rowBdrHot,
                } : {
                  background: G.ash, color: G.boneDim, border: G.rowBdr, cursor: 'pointer',
                }}
              >
                <span style={{ fontSize: '0.9rem', lineHeight: 1 }}>{s.emoji}</span>
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Section content ── */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-5">

        {/* ── ALCHEMY ── */}
        {section === 'alchemy' && (
          <>
            {/* Active Meadow Potion banner */}
            {potionActive && (
              <div className="rounded-xl border px-4 py-3 flex items-center gap-3"
                style={{ background: 'rgba(129,140,248,0.08)', borderColor: 'rgba(129,140,248,0.35)' }}>
                <span className="text-2xl">🧪</span>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-black uppercase tracking-wide" style={{ color: '#a78bfa' }}>Meadow Potion Active</div>
                  <div className="text-xs mt-0.5" style={{ color: G.bone }}>
                    Expires in <span className="font-bold tabular-nums" style={{ color: '#818cf8' }}>{fmtPotionCountdown(potionExpiry - now)}</span>
                    <span className="ml-2 opacity-60">· x2 drops during events</span>
                  </div>
                </div>
              </div>
            )}

            {/* XP Elixirs */}
            <XpPotionPanel dispatch={dispatch} fm={fm} />

            {/* Gathering Tonics */}
            <GatherPotionPanel dispatch={dispatch} fm={fm} />

            {/* Combat Rage Potions */}
            <CombatRagePotionPanel dispatch={dispatch} fm={fm} />

            {/* Combat Blitz Potions */}
            <CombatBlitzPotionPanel dispatch={dispatch} fm={fm} />

            {/* Gather Yield Tonics */}
            <GatherRagePotionPanel dispatch={dispatch} fm={fm} />

            {/* Gather Blitz Tonics */}
            <GatherBlitzPotionPanel dispatch={dispatch} fm={fm} />

            {/* Meadow Potions */}
            <div>
              <div className="text-[12px] font-bold uppercase tracking-widest mb-2" style={{ color: G.accent }}>🌿 Meadow Potions</div>

              <div className="mb-3">
                <label className="block text-[12px] font-bold uppercase tracking-widest mb-1.5" style={{ color: G.boneDim }}>
                  Select Potion
                </label>
                <select
                  value={selectedTier}
                  onChange={e => setSelectedTier(Number(e.target.value))}
                  className="w-full rounded-lg px-3 py-2 text-sm font-semibold appearance-none cursor-pointer focus:outline-none"
                  style={{ background: G.rowBg, color: G.bone, border: G.rowBdr }}
                >
                  {MEADOW_POTION_RECIPES.map(r => (
                    <option key={r.tier} value={r.tier}>
                      🧪 {r.label} — {r.durationLabel} Meadow Access
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl p-4 flex flex-col gap-4"
                style={{ background: G.rowBg, border: G.rowBdr }}>

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-black" style={{ color: G.bright }}>{recipe.label}</div>
                    <div className="text-[13px] mt-0.5 leading-snug" style={{ color: G.boneDim }}>
                      Grants <span style={{ color: G.pos, fontWeight: 700 }}>{recipe.durationLabel}</span> of Meadow access.
                      {' '}×2 T1 base resource drops (Lumber / Ore / Stone / Fish) during 2-hour events while active.
                    </div>
                  </div>
                  <span className="text-2xl flex-shrink-0">🌿</span>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="text-[12px] font-bold uppercase tracking-widest" style={{ color: G.boneDim }}>Ingredients</div>
                  {ingredientStatus.map(ing => (
                    <div key={ing.key}
                      className="flex items-center gap-3 rounded-lg px-3 py-2.5"
                      style={{
                        background: ing.enough ? 'rgba(122,184,160,0.07)' : 'rgba(184,122,122,0.07)',
                        border: `1px solid ${ing.enough ? 'rgba(122,184,160,0.25)' : 'rgba(184,122,122,0.25)'}`,
                      }}>
                      <span className="text-xl flex-shrink-0">{ing.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold leading-tight" style={{ color: G.bone }}>{ing.label}</div>
                        <div className="text-[12px] mt-0.5 tabular-nums" style={{ color: ing.enough ? G.pos : G.neg }}>
                          {ing.enough ? '✓' : '✗'} {fmtN(ing.have)} / {ing.qty} needed
                        </div>
                      </div>
                      <span className="text-[12px] font-bold flex-shrink-0" style={{ color: ing.enough ? G.pos : G.neg }}>×{ing.qty}</span>
                    </div>
                  ))}
                </div>

                <button
                  disabled={!canCraft}
                  onClick={() => dispatch({ type: 'CRAFT_MEADOW_POTION', payload: { tier: recipe.tier } })}
                  className="w-full rounded-xl py-3 text-sm font-black uppercase tracking-widest transition-all duration-150 active:scale-95"
                  style={canCraft ? {
                    background: 'linear-gradient(135deg, rgba(74,98,120,0.85), rgba(55,75,100,0.9))', color: G.bright,
                    boxShadow: `0 0 14px rgba(74,100,128,0.3)`, cursor: 'pointer', border: G.rowBdrHot,
                  } : {
                    background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr,
                  }}>
                  {canCraft ? '⚗ Craft → Inventory' : '⚗ Missing Ingredients'}
                </button>

                <p className="text-[12px] text-center leading-relaxed" style={{ color: G.boneDim }}>
                  {canCraft
                    ? 'Crafted potions are stored in your Inventorium — use or sell from there'
                    : `T${recipe.tier} ingredients drop from T${recipe.tier} enemies — Goblin Blood from Goblins · Demon Blood from Demon Realm · Oculus from Eclipse Golem (Zone 10, 1%)`}
                </p>
              </div>
            </div>
          </>
        )}

        {/* ── GEAR SECTIONS ── */}
        {section !== 'alchemy' && (() => {
          const gearDef = GEAR_SECTION_MAP[section];
          if (!gearDef) return null;
          const initialTypeId = navTarget?.slot === gearDef.slot ? navTarget.typeId : undefined;
          return (
            <GearCraftingPane key={gearDef.id} slot={gearDef.slot} typeDefs={gearDef.typeDefs} initialTypeId={initialTypeId} />
          );
        })()}

      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════
   📜 DEV LOG TAB (dev accounts only — wraps Combat Log + Gem Purchases)
════════════════════════════════════════════════════════════════════ */
interface GemPurchase { player_name: string | null; gems_granted: number; plan_id: string; created_at: string; }

function DevLogTab({ playerName }: { playerName: string }) {
  const [subTab, setSubTab] = useState<'log' | 'purchases'>('log');
  const [purchases, setPurchases]   = useState<GemPurchase[]>([]);
  const [loading, setLoading]       = useState(false);
  const [lastFetch, setLastFetch]   = useState<Date | null>(null);

  function fetchPurchases() {
    setLoading(true);
    fetch(`${BASE}api/whop/purchase-log?playerName=${encodeURIComponent(playerName)}`, { credentials: 'include' })
      .then(r => r.json())
      .then(data => { if (data.purchases) { setPurchases(data.purchases); setLastFetch(new Date()); } })
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (subTab !== 'purchases') return;
    fetchPurchases();
    const id = setInterval(fetchPurchases, 30_000);
    return () => clearInterval(id);
  }, [subTab]);

  return (
    <div className="flex flex-col h-full">
      {/* Sub-tab bar */}
      <div className="flex gap-1 px-2 pt-2 pb-1 flex-shrink-0" style={{ borderBottom: G.rowBdr }}>
        <button
          onClick={() => setSubTab('log')}
          className="px-3 py-1 rounded text-xs font-semibold transition-all"
          style={subTab === 'log' ? { background: G.ash, color: G.bright, border: G.rowBdrHot } : { color: G.boneDim }}
        >
          📜 Combat Log
        </button>
        <button
          onClick={() => setSubTab('purchases')}
          className="px-3 py-1 rounded text-xs font-semibold transition-all"
          style={subTab === 'purchases' ? { background: G.ash, color: G.bright, border: G.rowBdrHot } : { color: G.boneDim }}
        >
          💎 Gem Purchases
        </button>
      </div>

      {subTab === 'log' && <CombatLog />}

      {subTab === 'purchases' && (
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: G.accent }}>All Gem Purchases</span>
            <button
              onClick={fetchPurchases}
              disabled={loading}
              className="text-xs disabled:opacity-40 transition-colors"
              style={{ color: G.bright }}
            >
              {loading ? '…' : '↻ Refresh'}
            </button>
          </div>
          {lastFetch && (
            <div className="text-[12px] mb-2" style={{ color: G.boneDim }}>Last updated: {lastFetch.toLocaleTimeString()} · auto-refreshes every 30s</div>
          )}
          {purchases.length === 0 && !loading && (
            <div className="text-xs text-center py-6" style={{ color: G.boneDim }}>No purchases yet.</div>
          )}
          {purchases.map((p, i) => {
            const planLabel = p.gems_granted === 120 ? '120 Gems — $10' : p.gems_granted === 10 ? '10 Gems — $1' : `${p.gems_granted} Gems`;
            const dt = new Date(p.created_at);
            return (
              <div key={i} className="flex items-center gap-3 rounded-lg px-3 py-2" style={{ background: G.rowBg, border: G.rowBdr }}>
                <span className="text-xl">💎</span>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold truncate" style={{ color: G.bone }}>{p.player_name ?? '(unknown)'}</div>
                  <div className="text-[12px]" style={{ color: G.accent }}>{planLabel}</div>
                </div>
                <div className="text-[12px] text-right flex-shrink-0" style={{ color: G.boneDim }}>
                  {dt.toLocaleDateString()}<br/>{dt.toLocaleTimeString()}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════
   💎 PREMIUM TAB
════════════════════════════════════════════════════════════════════ */
const GEM_BONUSES: { key: string; emoji: string; label: string; desc: string }[] = [
  { key: 'atk',         emoji: '⚔️',  label: 'Attack',        desc: '+1% base ATK per 10 gems' },
  { key: 'def',         emoji: '🛡️',  label: 'Defense',       desc: '+1% base DEF per 10 gems' },
  { key: 'hp',          emoji: '❤️',  label: 'Max HP',         desc: '+1% max HP per 10 gems'  },
  { key: 'gold',        emoji: '💰',  label: 'Gold Gain',      desc: '+1% gold drops per 10 gems' },
  { key: 'xp',          emoji: '✨',  label: 'XP Gain',        desc: '+1% XP gain per 10 gems' },
  { key: 'forest',      emoji: '🌲',  label: 'Forest Yield',   desc: '+1% forest gather per 10 gems' },
  { key: 'mountain',    emoji: '⛰️',  label: 'Mountain Yield', desc: '+1% mountain gather per 10 gems' },
  { key: 'quarry',      emoji: '🪨',  label: 'Quarry Yield',   desc: '+1% quarry gather per 10 gems' },
  { key: 'fishing',     emoji: '🎣',  label: 'Fishing Yield',  desc: '+1% fishing gather per 10 gems' },
  { key: 'double_hit',  emoji: '⚔️⚔️', label: 'Double Hit',     desc: '+1% chance to strike twice per 10 gems' },
  { key: 'crit_dmg',   emoji: '💥',   label: 'Crit Damage',    desc: '+1% crit multiplier per 10 gems' },
  { key: 'drop_chance', emoji: '🎁',  label: 'Drop Chance',    desc: '+1% item drop chance per 10 gems' },
  { key: 'agility',     emoji: '⚡',  label: 'Agility',        desc: '+1% agility per 10 gems' },
  { key: 'crafting_xp',  emoji: '⚒️',  label: 'Crafting XP',   desc: '+1% crafting XP per 10 gems' },
  { key: 'gathering_xp', emoji: '🌿',  label: 'Gathering XP',  desc: '+1% gathering XP per 10 gems' },
  { key: 'overflow_xp',  emoji: '🌀',  label: 'Overflow XP',   desc: '+1% overflow XP per 10 gems' },
];

const MAX_GEMS_PER_BONUS = 2000;

function PremiumTab() {
  const { state, dispatch } = useGame();
  const gems = state.gems ?? 0;
  const boundGems = state.boundGems ?? 0;
  const totalGems = gems + boundGems;
  const gemBonuses = state.gemBonuses ?? {};

  const [loading, setLoading]         = useState(false);
  const [spending, setSpending]       = useState<string | null>(null);
  const [spendAmt, setSpendAmt]       = useState<Record<string, number>>({});
  const [error, setError]             = useState<string | null>(null);
  const [verifying, setVerifying]     = useState(false);
  const [verifyMsg, setVerifyMsg]     = useState<string | null>(null);
  const [synced, setSynced]           = useState(false);

  // On first open, sync gem balance from server
  useEffect(() => {
    if (synced) return;
    setSynced(true);
    fetch(`${BASE}api/whop/gems`, { credentials: 'include' })
      .then(r => r.json())
      .then(data => {
        if (data.gems !== undefined) {
          dispatch({ type: 'SET_GEM_BONUSES', payload: { gems: data.gems, bonuses: data.bonuses ?? {} } });
        }
      })
      .catch(() => {});
  }, [synced, dispatch]);

  // Check for ?checkoutId= in URL on mount (Whop redirect-back)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const checkoutId = params.get('checkoutId');
    if (!checkoutId) return;
    setVerifying(true);
    // Remove from URL
    const url = new URL(window.location.href);
    url.searchParams.delete('checkoutId');
    window.history.replaceState({}, '', url.toString());

    fetch(`${BASE}api/whop/verify`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ checkoutId, playerName: state.player.name }),
    })
      .then(r => r.json())
      .then(data => {
        if (data.ok) {
          dispatch({ type: 'SET_GEM_BONUSES', payload: { gems: data.gems, bonuses: data.bonuses ?? {} } });
          setVerifyMsg(`💎 ${data.gemsGranted ?? ''} Gems added to your account!`);
        } else {
          setVerifyMsg(data.error ?? 'Payment could not be verified.');
        }
      })
      .catch(() => setVerifyMsg('Payment verification failed.'))
      .finally(() => setVerifying(false));
  }, [dispatch]);

  async function handleBuy(planId: string) {
    setLoading(true);
    setError(null);
    try {
      const redirectUrl = window.location.href.split('?')[0] + '?checkoutId=CHECKOUT_ID';
      const r = await fetch(`${BASE}api/whop/checkout`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId, redirectUrl }),
      });
      const data = await r.json();
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        setError(data.error ?? 'Could not start checkout.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSpend(bonusKey: string) {
    const amount = spendAmt[bonusKey] ?? 10;
    if (amount <= 0 || amount % 10 !== 0) { setError('Amount must be a multiple of 10.'); return; }
    if (amount > totalGems) { setError('Not enough gems.'); return; }
    const current = gemBonuses[bonusKey] ?? 0;
    if (current + amount > MAX_GEMS_PER_BONUS) { setError(`Max bonus reached (200%) for this stat.`); return; }
    // Use bound gems first, then premium gems
    const boundToUse = Math.min(amount, boundGems);
    const premiumToUse = amount - boundToUse;
    if (premiumToUse > gems) { setError('Not enough premium gems for the remainder.'); return; }
    setSpending(bonusKey);
    setError(null);
    try {
      const r = await fetch(`${BASE}api/whop/spend`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bonusKey, amount, boundAmount: boundToUse }),
      });
      const data = await r.json();
      if (data.ok) {
        dispatch({ type: 'SET_GEM_BONUSES', payload: { gems: data.gems, bonuses: data.bonuses ?? {} } });
        if (boundToUse > 0) dispatch({ type: 'ADD_BOUND_GEMS', payload: { amount: -boundToUse } });
      } else {
        setError(data.error ?? 'Could not spend gems.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSpending(null);
    }
  }

  const plan10  = import.meta.env.VITE_WHOP_PLAN_10_GEMS  ?? 'plan_KoYlIAgIS4SFo';
  const plan120 = import.meta.env.VITE_WHOP_PLAN_120_GEMS ?? 'plan_MohilPSHCXWmP';

  return (
    <div className="p-3 space-y-4">
      {/* ── Gem Balances ── */}
      <div className="rounded-xl px-4 py-3 space-y-2" style={{ background: G.rowBg, border: G.sectionBdr }}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">💎</span>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: G.accent }}>Premium Gems</div>
              <div className="text-xl font-bold" style={{ color: G.bright }}>{gems.toLocaleString()}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-2xl">🔮</span>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: '#a78bfa' }}>Bound Gems</div>
              <div className="text-xl font-bold" style={{ color: G.bright }}>{boundGems.toLocaleString()}</div>
            </div>
          </div>
        </div>
        <div className="text-[10px] pt-0.5" style={{ color: G.boneDim }}>
          Bound Gems drop in-game and are used first when spending. Total available: <span style={{ color: G.bone, fontWeight: 600 }}>{totalGems.toLocaleString()}</span>
        </div>
      </div>

      {/* ── Verify banner ── */}
      {verifying && (
        <div className="rounded-lg px-4 py-2 text-sm animate-pulse" style={{ background: G.rowBg, border: G.rowBdrHot, color: G.bright }}>
          ⏳ Verifying your purchase…
        </div>
      )}
      {verifyMsg && (
        <div className="rounded-lg px-4 py-2 text-sm" style={verifyMsg.startsWith('💎') ? { background: G.rowBg, border: G.rowBdrHot, color: G.bone } : { background: 'rgba(50,15,15,0.4)', border: '1px solid rgba(184,122,122,0.4)', color: '#f87171' }}>
          {verifyMsg}
        </div>
      )}

      {/* ── Buy Gems ── */}
      <div>
        <div className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: G.accent }}>Buy Gems</div>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => handleBuy(plan10)}
            disabled={loading}
            className="flex flex-col items-center gap-1 rounded-xl py-3 px-2 transition-all active:scale-95 disabled:opacity-50"
            style={{ background: G.ash, border: G.rowBdr }}
          >
            <span className="text-2xl">💎</span>
            <span className="font-bold text-sm" style={{ color: G.bone }}>10 Gems</span>
            <span className="text-xs" style={{ color: G.boneDim }}>$1.00</span>
          </button>
          <button
            onClick={() => handleBuy(plan120)}
            disabled={loading}
            className="relative flex flex-col items-center gap-1 rounded-xl py-3 px-2 transition-all active:scale-95 disabled:opacity-50"
            style={{ background: 'rgba(74,100,128,0.25)', border: G.rowBdrHot }}
          >
            <div className="absolute -top-2 text-[12px] font-bold px-2 py-0.5 rounded-full" style={{ background: G.accent, color: G.bright }}>BEST VALUE</div>
            <span className="text-2xl">💎💎</span>
            <span className="font-bold text-sm" style={{ color: G.bright }}>120 Gems</span>
            <span className="text-xs" style={{ color: G.boneDim }}>$10.00</span>
          </button>
        </div>
        {error && <div className="text-xs mt-1" style={{ color: G.neg }}>{error}</div>}
      </div>

      {/* ── Bonus Upgrades ── */}
      <div>
        <div className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: G.accent }}>Bonus Upgrades</div>
        <div className="text-xs mb-2" style={{ color: G.boneDim }}>1% per 10 gems · max 200% each</div>
        <div className="space-y-1.5">
          {GEM_BONUSES.map(b => {
            const spent = gemBonuses[b.key] ?? 0;
            const pct   = (spent / 10); // percentage points
            const maxed = spent >= MAX_GEMS_PER_BONUS;
            const pctBar = Math.min(100, (spent / MAX_GEMS_PER_BONUS) * 100);
            const inputAmt = spendAmt[b.key] ?? 10;
            return (
              <div key={b.key} className="rounded-lg px-3 py-2" style={{ background: G.rowBg, border: G.rowBdr }}>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-base">{b.emoji}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold" style={{ color: G.bone }}>{b.label}</span>
                      <span className="text-xs font-bold" style={{ color: maxed ? G.bright : G.accent }}>
                        +{pct.toFixed(0)}% {maxed && <span className="text-[12px]" style={{ color: G.boneDim }}>MAX</span>}
                      </span>
                    </div>
                    <div className="w-full rounded-full h-1 mt-0.5" style={{ background: 'rgba(255,255,255,0.06)' }}>
                      <div
                        className="h-1 rounded-full transition-all"
                        style={{ width: `${pctBar}%`, background: maxed ? G.bright : G.accent }}
                      />
                    </div>
                  </div>
                </div>
                {!maxed && (
                  <div className="flex items-center gap-1 mt-1">
                    <input
                      type="number"
                      min={10}
                      max={Math.min(MAX_GEMS_PER_BONUS - spent, totalGems)}
                      step={10}
                      value={inputAmt}
                      onChange={e => setSpendAmt(prev => ({ ...prev, [b.key]: Math.max(10, Number(e.target.value)) }))}
                      className="w-16 text-xs rounded px-1.5 py-0.5 focus:outline-none"
                      style={{ background: G.ashDim, border: G.rowBdr, color: G.bone }}
                    />
                    <span className="text-[12px]" style={{ color: G.boneDim }}>gems</span>
                    <button
                      onClick={() => handleSpend(b.key)}
                      disabled={spending === b.key || totalGems < inputAmt}
                      className="ml-auto text-xs font-semibold px-2 py-0.5 rounded transition-all active:scale-95 disabled:opacity-40"
                      style={{ background: G.ash, color: G.bright, border: G.rowBdrHot }}
                    >
                      {spending === b.key ? '…' : `Spend (+${(inputAmt/10).toFixed(0)}%)`}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ── tabs ─────────────────────────────────────────────────────────── */
export function BottomPanel({ activeTab, onTabChange }: { activeTab: Tab; onTabChange: (t: Tab) => void }) {
  const { state, dispatch: _dispatch, saveGame, resetGame, sessionSeconds, liveTotalTimePlayed } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);
  const { player, zone, maxZoneReached, targetEnemyName, masteryShields } = state;

  const setActiveTab = onTabChange;
  const upgradeLastFiredRef = useRef<Record<number, number>>({});
  const [huntSort, setHuntSort] = useState<'kills' | 'fewest' | 'abc' | 'type' | '123' | '321' | 'zone' | 'mastery' | 'xp' | 'gold'>('kills');
  const [huntSearch, setHuntSearch] = useState('');
  const [huntTypeFilter, setHuntTypeFilter] = useState<'all' | 'beast' | 'humanoid' | 'demon' | 'undead'>('all');
  const [huntZoneFilter, setHuntZoneFilter] = useState<number | 'all'>('all');
  const [huntExpanded, setHuntExpanded] = useState<string | null>(null);
  const [huntMasteryOnly, setHuntMasteryOnly] = useState(false);
  const [expandedZone, setExpandedZone] = useState<number | null>(null);
  const [titleFilter, setTitleFilter] = useState<'all'|'earned'|'locked'>('all');
  const [titleTierFilter, setTitleTierFilter] = useState<TitleTier|'all'>('all');
  const [logsSubTab, setLogsSubTab] = useState<'kill' | 'combat' | 'drops' | 'crafting' | 'whispers'>('kill');
  const [guideResetStep, setGuideResetStep] = useState(0);
  const [hunterTierModal, setHunterTierModal] = useState<number | null>(null);


  const weapon      = WEAPONS[player.equipment.weaponTier];
  const armor       = ARMORS[player.equipment.armorTier];
  const accessory   = ACCESSORIES[player.equipment.accessoryTier];

  const unlockedZones = useMemo(() => ZONES.filter(z => z.id < maxZoneReached), [maxZoneReached]);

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

  // ── Hunter's DB derived data — hoisted to top level to obey Rules of Hooks ──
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
    const enemy = targetEnemyName ? spawnEnemyByName(targetEnemyName, state.enemyKillCounts, zoneId) : spawnEnemy(zoneId, 0, state.enemyKillCounts, zoneId === 12 && isMeadowWindowActive() ? 5 : undefined);
    dispatch({ type: 'TRAVEL_TO_ZONE', payload: { zoneId, enemy } });
    if (closeTab) (onTabChange as unknown as (t: null) => void)(null);
  }
  function toggleTarget(name: string) {
    dispatch({ type: 'SET_TARGET_ENEMY', payload: { name: targetEnemyName === name ? null : name } });
  }

  return (
    <div className="bottom-panel-outer border-t border-border bg-card/95 backdrop-blur-sm flex-shrink-0 flex flex-col">

      {/* Tab content */}
      <div className="bottom-panel-content px-4 py-2.5">

        {/* ── Events ───────────────────────────────────────── */}
        {activeTab === '📅 Events' && <EventsTab />}

        {/* ── Zones + Atlas ────────────────────────────────── */}
        {activeTab === '🗺 Atlas' && (() => {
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
        })()}

        {/* ── Hunter's Database ─────────────────────────────── */}
        {activeTab === '🏹 Hunter\'s DB' && (() => {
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
        })()}

        {/* ── Shop ────────────────────────────────────────── */}
        {activeTab === '🏪 Shop' && (() => {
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
        })()}

        {/* ── Logs tab sub-nav ────────────────────────────── */}
        {activeTab === '📋 Logs' && (
          <div className="flex gap-1.5 mb-3 flex-shrink-0">
            {(['kill', 'combat', 'drops', 'crafting', 'whispers'] as const).map(t => (
              <button
                key={t}
                onClick={() => setLogsSubTab(t)}
                className="px-3 py-1 rounded-lg text-xs font-bold border transition-all"
                style={{
                  background: logsSubTab === t ? 'rgba(99,102,241,0.25)' : G.ashDim,
                  borderColor: logsSubTab === t ? 'rgba(129,140,248,0.6)' : 'rgba(50,65,85,0.4)',
                  color: logsSubTab === t ? '#a5b4fc' : G.boneDim,
                }}
              >
                {t === 'kill' ? '☠ Kill Log' : t === 'combat' ? '📜 Combat Log' : t === 'drops' ? '📦 Item Drops' : t === 'crafting' ? '⚒ Crafting' : '💬 Whispers'}
              </button>
            ))}
          </div>
        )}

        {/* ── Kill Log ────────────────────────────────────── */}
        {activeTab === '📋 Logs' && logsSubTab === 'kill' && (() => {
          const deathLog = state.deathLog ?? [];
          const enemyKillCounts = state.enemyKillCounts ?? {};
          if (deathLog.length === 0) {
            return <p className="text-sm italic" style={{ color: G.boneDim }}>You haven't died yet. Stay alive!</p>;
          }
          const last = deathLog[deathLog.length - 1];
          const recent = deathLog.slice(-10);
          const deathCounts: Record<string, number> = {};
          const lastDamage: Record<string, number> = {};
          const lastZone: Record<string, string> = {};
          const lastRarityTier: Record<string, number | undefined> = {};
          for (const e of recent) {
            deathCounts[e.enemyName] = (deathCounts[e.enemyName] ?? 0) + 1;
            lastDamage[e.enemyName] = e.damage;
            lastZone[e.enemyName] = e.zoneName;
            lastRarityTier[e.enemyName] = e.rarityTier;
          }
          const sorted = Object.entries(deathCounts).sort((a, b) => b[1] - a[1]);
          const template = (name: string) => ALL_ENEMY_TEMPLATES.find(t => t.name === name);
          const rarityBadge = (tierIdx: number | undefined) => {
            if (tierIdx == null) return null;
            const tier = RARITY_TIERS[tierIdx];
            if (!tier) return null;
            return (
              <span
                className={`text-xs px-1.5 py-0.5 rounded border font-bold ${tier.bgColor} ${tier.textColor} ${tier.borderColor}`}
                style={{ textShadow: `0 0 6px ${tier.glowColor}` }}
              >
                <span style={{ fontSize: '10px', opacity: 0.7 }}>T{tierIdx + 1}</span> {tier.emoji} {tier.name}
              </span>
            );
          };
          return (
            <div className="flex flex-col gap-3">
              {/* Last killed by */}
              <div className="px-3 py-2 rounded-lg bg-red-950/50 border border-red-700/50">
                <p className="text-xs uppercase tracking-widest text-red-400 font-bold mb-1">Last killed by</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xl">{template(last.enemyName)?.emoji ?? '👹'}</span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-bold text-red-200">{last.enemyName}</span>
                    {rarityBadge(last.rarityTier)}
                    <span className="text-xs text-red-400">— {last.damage} dmg</span>
                  </div>
                  <span className="ml-auto text-xs" style={{ color: G.boneDim }}>{last.zoneName}</span>
                </div>
              </div>
              {/* Death leaderboard */}
              <p className="text-xs uppercase tracking-widest font-bold px-1" style={{ color: G.bone }}>Deaths by enemy — last 10 ({state.totalDeaths ?? deathLog.length} total)</p>
              {sorted.map(([name, count]) => {
                const t = template(name);
                const killBonus = Math.floor((enemyKillCounts[name] ?? 0) / 500);
                const tierIdx = lastRarityTier[name];
                return (
                  <div key={name} className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg" style={{ background: G.rowBg, border: G.rowBdr }}>
                    <span className="text-lg flex-shrink-0">{t?.emoji ?? '👹'}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-bold" style={{ color: G.bone }}>{name}</span>
                        {rarityBadge(tierIdx)}
                        {(() => {
                          const kills = enemyKillCounts[name] ?? 0;
                          const nextAt = (killBonus + 1) * 500;
                          return killBonus > 0 ? (
                            <span className="text-xs px-1.5 py-0.5 rounded border bg-green-900/50 text-green-300 border-green-600/60 font-bold tabular-nums">
                              +{killBonus} lvl · {fmtN(kills)} kills · next at {fmtN(nextAt)}
                            </span>
                          ) : kills > 0 ? (
                            <span className="text-xs px-1.5 py-0.5 rounded tabular-nums" style={{ background: G.ash, color: G.boneDim, border: G.rowBdr }}>
                              {fmtN(kills)}/500 kills to +1 lvl
                            </span>
                          ) : null;
                        })()}
                      </div>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-xs" style={{ color: G.boneDim }}>Last dmg: <span className="text-red-300 font-semibold tabular-nums">{fmtN(lastDamage[name])}</span></span>
                        <span className="text-xs" style={{ color: G.boneDim }}>{lastZone[name]}</span>
                      </div>
                    </div>
                    <span className="text-sm font-extrabold text-red-400 tabular-nums flex-shrink-0">☠ ×{fmtN(count)}</span>
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* ── Guide ───────────────────────────────────────── */}
        {activeTab === '🌌 The Beyond' && (() => {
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
        })()}

        {activeTab === '📘 Guide' && (() => {
          const Kbd = ({ children }: { children: React.ReactNode }) => (
            <span className="inline-block text-xs px-1.5 py-0.5 rounded border font-bold tracking-wide" style={{ background: G.sectionBg, color: '#fbbf24', border: '1px solid rgba(180,130,30,0.5)' }}>{children}</span>
          );
          const SectionTitle = ({ icon, children, color = '' }: { icon: string; children: React.ReactNode; color?: string }) => (
            <div className="flex items-center gap-2 mt-4 mb-2 first:mt-0">
              <span className="text-base">{icon}</span>
              <h3 className={`text-sm font-black uppercase tracking-widest ${color}`}>{children}</h3>
              <div className="flex-1 h-px" style={{ background: 'rgba(74,98,120,0.25)' }} />
            </div>
          );
          const Tip = ({ children }: { children: React.ReactNode }) => (
            <div className="flex gap-2 items-start px-3 py-2 rounded-lg border border-amber-500/30 bg-amber-500/8 mb-1">
              <span className="text-amber-400 flex-shrink-0 mt-0.5">💡</span>
              <p className="text-sm text-amber-200 leading-relaxed">{children}</p>
            </div>
          );
          const Warn = ({ children }: { children: React.ReactNode }) => (
            <div className="flex gap-2 items-start px-3 py-2 rounded-lg border border-red-500/30 bg-red-500/8 mb-1">
              <span className="text-red-400 flex-shrink-0 mt-0.5">⚠</span>
              <p className="text-sm text-red-200 leading-relaxed">{children}</p>
            </div>
          );
          const StatRow = ({ label, value, sub }: { label: string; value: string; sub?: string }) => (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg" style={{ background: G.rowBg, border: G.rowBdr }}>
              <span className="text-sm w-28 flex-shrink-0" style={{ color: G.boneDim }}>{label}</span>
              <span className="text-sm font-bold" style={{ color: G.bone }}>{value}</span>
              {sub && <span className="text-xs ml-auto" style={{ color: G.boneDim }}>{sub}</span>}
            </div>
          );

          const zones = [
            { name: 'Dark Woods',             diff: 'Novice',         quota: '1,000',    color: 'text-emerald-400' },
            { name: 'Dark Cave',              diff: 'Apprentice',     quota: '2,000',    color: 'text-stone-300' },
            { name: 'Graveyard',              diff: 'Veteran',        quota: '3,000',    color: 'text-violet-400' },
            { name: 'Haunted Castle',         diff: 'Sinister',       quota: '4,000',    color: 'text-purple-400' },
            { name: 'Demon Realm',            diff: 'Nightmare',      quota: '6,000',    color: 'text-red-400' },
            { name: 'Frozen Tundra',          diff: 'Perilous',       quota: '8,000',    color: 'text-cyan-400' },
            { name: 'Volcanic Crater',        diff: 'Infernal',       quota: '10,000',   color: 'text-orange-400' },
            { name: 'Sunken Ruins',           diff: 'Treacherous',    quota: '15,000',   color: 'text-blue-400' },
            { name: 'Cursed Swamp',           diff: 'Blighted',       quota: '20,000',   color: 'text-lime-400' },
            { name: 'Shadow Realm',           diff: 'Obscure',        quota: '25,000',   color: 'text-zinc-400' },
            { name: 'Crystal Cavern',         diff: 'Prismatic',      quota: '30,000',   color: 'text-teal-400' },
            { name: 'Sky Fortress',           diff: 'Aerial',         quota: '35,000',   color: 'text-sky-400' },
            { name: 'Meadow',                 diff: 'Pastoral',       quota: '40,000',   color: 'text-green-400', note: '🌿 Gathering unlocks here' },
            { name: "Dragon's Lair",          diff: 'Draconic',       quota: '45,000',   color: 'text-rose-400' },
            { name: 'Abyssal Depths',         diff: 'Abyssal',        quota: '50,000',   color: 'text-indigo-400' },
            { name: 'Plague Wastes',          diff: 'Pestilent',      quota: '55,000',   color: 'text-green-300' },
            { name: 'Ancient Temple',         diff: 'Sacred',         quota: '60,000',   color: 'text-yellow-400' },
            { name: 'Void Rift',              diff: 'Dimensional',    quota: '65,000',   color: 'text-purple-300' },
            { name: 'Celestial Spire',        diff: 'Transcendent',   quota: '70,000',   color: 'text-amber-300' },
            { name: 'Chaos Realm',            diff: 'Chaotic',        quota: '75,000',   color: 'text-fuchsia-400' },
            { name: 'Infernal Core',          diff: 'Catastrophic',   quota: '80,000',   color: 'text-red-300' },
            { name: 'Astral Wastes',          diff: 'Ethereal',       quota: '85,000',   color: 'text-violet-300' },
            { name: 'Blood Ocean',            diff: 'Crimson',        quota: '90,000',   color: 'text-red-500' },
            { name: 'Forsaken Nexus',         diff: 'Forsaken',       quota: '95,000',   color: 'text-zinc-400' },
            { name: 'Iron Kingdom',           diff: 'Iron',           quota: '100,000',  color: 'text-stone-400' },
            { name: 'Burning Purgatory',      diff: 'Purgatorial',    quota: '105,000',  color: 'text-orange-300' },
            { name: 'Eternal Frost',          diff: 'Ancient',        quota: '110,000',  color: 'text-cyan-300' },
            { name: 'Ghost Realm',            diff: 'Spectral',       quota: '115,000',  color: 'text-zinc-200' },
            { name: 'Necropolis',             diff: 'Deathbound',     quota: '120,000',  color: 'text-purple-300' },
            { name: 'Lava Throne',            diff: 'Volcanic',       quota: '125,000',  color: 'text-amber-400' },
            { name: 'Storm Citadel',          diff: 'Tempestuous',    quota: '130,000',  color: 'text-blue-300' },
            { name: 'Jungle Ruins',           diff: 'Primal',         quota: '135,000',  color: 'text-green-300' },
            { name: 'Kingdom of Dread',       diff: 'Dreadful',       quota: '140,000',  color: 'text-rose-500' },
            { name: 'Shattered World',        diff: 'Fractured',      quota: '145,000',  color: 'text-pink-300' },
            { name: 'Twilight Abyss',         diff: 'Twilight',       quota: '150,000',  color: 'text-indigo-300' },
            { name: 'Underworld Gate',        diff: 'Hellbound',      quota: '155,000',  color: 'text-emerald-300' },
            { name: 'Volcanic Empire',        diff: 'Imperial',       quota: '160,000',  color: 'text-orange-400' },
            { name: 'Warp Rift',              diff: 'Warped',         quota: '165,000',  color: 'text-violet-400' },
            { name: "Titan's Throne",         diff: 'Titanic',        quota: '170,000',  color: 'text-blue-400' },
            { name: "God's Domain",           diff: 'Divine',         quota: '175,000',  color: 'text-yellow-200' },
            { name: 'Omega Wasteland',        diff: 'Omega',          quota: '180,000',  color: 'text-red-400' },
            { name: 'Soul Forges',            diff: 'Soulbound',      quota: '185,000',  color: 'text-emerald-400' },
            { name: "Demon Emperor's Keep",   diff: 'Emperial',       quota: '190,000',  color: 'text-red-600' },
            { name: "Void Emperor's Domain",  diff: 'Voidbound',      quota: '195,000',  color: 'text-purple-400' },
            { name: 'Dimension Break',        diff: 'Shattering',     quota: '200,000',  color: 'text-pink-400' },
            { name: "Eternity's End",         diff: 'Eternal',        quota: '205,000',  color: 'text-amber-200' },
            { name: 'Absolute Void',          diff: 'Absolute',       quota: '210,000',  color: 'text-zinc-300' },
            { name: "Creation's Edge",        diff: 'Primordial',     quota: '215,000',  color: 'text-sky-300' },
            { name: 'Final Abyss',            diff: 'Ultimate',       quota: '220,000',  color: 'text-indigo-300' },
            { name: 'The Singularity',        diff: 'Singular',       quota: '225,000',  color: 'text-teal-300' },
            { name: 'Origin of All',          diff: 'Omnipotent',     quota: '∞',        color: 'text-amber-300' },
          ];

          const rarities = [
            { name: 'Uncommon',     mult: '1.5×',   color: 'text-zinc-200',    bg: 'bg-zinc-700/60',    border: 'border-zinc-500' },
            { name: 'Rare',         mult: '2×',     color: 'text-blue-300',    bg: 'bg-blue-800/60',    border: 'border-blue-400' },
            { name: 'Elite',        mult: '2.5×',   color: 'text-green-300',   bg: 'bg-green-800/60',   border: 'border-green-400' },
            { name: 'Champion',     mult: '3×',     color: 'text-teal-300',    bg: 'bg-teal-800/60',    border: 'border-teal-400' },
            { name: 'Heroic',       mult: '4×',     color: 'text-cyan-300',    bg: 'bg-cyan-800/60',    border: 'border-cyan-400' },
            { name: 'Epic',         mult: '5×',     color: 'text-purple-300',  bg: 'bg-purple-800/60',  border: 'border-purple-400' },
            { name: 'Legendary',    mult: '7×',     color: 'text-orange-300',  bg: 'bg-orange-800/60',  border: 'border-orange-400' },
            { name: 'Mythic',       mult: '9×',     color: 'text-pink-300',    bg: 'bg-pink-800/60',    border: 'border-pink-400' },
            { name: 'Ancient',      mult: '12×',    color: 'text-amber-300',   bg: 'bg-amber-800/60',   border: 'border-amber-400' },
            { name: 'Celestial',    mult: '15×',    color: 'text-yellow-200',  bg: 'bg-yellow-800/60',  border: 'border-yellow-300' },
            { name: 'Infernal',     mult: '18×',    color: 'text-red-300',     bg: 'bg-red-800/60',     border: 'border-red-400' },
            { name: 'Abyssal',      mult: '22×',    color: 'text-indigo-300',  bg: 'bg-indigo-800/60',  border: 'border-indigo-400' },
            { name: 'Eternal',      mult: '28×',    color: 'text-emerald-300', bg: 'bg-emerald-800/60', border: 'border-emerald-400' },
            { name: 'Divine',       mult: '35×',    color: 'text-yellow-100',  bg: 'bg-yellow-700/60',  border: 'border-yellow-200' },
            { name: 'Cosmic',       mult: '45×',    color: 'text-violet-200',  bg: 'bg-violet-800/60',  border: 'border-violet-300' },
            { name: 'Primordial',   mult: '55×',    color: 'text-rose-200',    bg: 'bg-rose-800/60',    border: 'border-rose-300' },
            { name: 'Transcendent', mult: '70×',    color: 'text-sky-200',     bg: 'bg-sky-700/60',     border: 'border-sky-300' },
            { name: 'Godlike',      mult: '90×',    color: 'text-lime-200',    bg: 'bg-lime-700/60',    border: 'border-lime-300' },
            { name: 'Omnipotent',   mult: '120×',   color: 'text-fuchsia-200', bg: 'bg-fuchsia-800/60', border: 'border-fuchsia-300' },
            { name: 'Apocalyptic',  mult: '200×',   color: 'text-red-200',     bg: 'bg-red-950/90',     border: 'border-red-300' },
          ];

          return (
            <div className="pb-4" style={{  }}>

              {/* Wiki header */}
              <div className="sticky top-0 z-10 pb-2 pt-0.5" style={{ background: 'var(--color-card, #1e2030)' }}>
                <div className="flex items-center gap-3 px-1 py-2 border-b-2 border-amber-500/40">
                  <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="IHAsolo" className="w-6 h-6 opacity-90" />
                  <div>
                    <h2 className="text-base font-black tracking-wide" style={{ color: '#c9a227' }}>IHAsolo Wiki</h2>
                    <p className="text-xs font-sans" style={{ color: G.boneDim }}>Official Game Guide · All Mechanics Explained</p>
                  </div>
                  <div className="ml-auto flex flex-wrap gap-1 font-sans" style={{  }}>
                    {[
                      { label: 'Combat',    anchor: 'combat'    },
                      { label: 'Zones',     anchor: 'zones'     },
                      { label: '🔒 Zone Lock', anchor: 'zonelock' },
                      { label: 'Rarities',  anchor: 'rarities'  },
                      { label: 'Stats',     anchor: 'stats'     },
                      { label: 'Bosses',    anchor: 'bosses'    },
                      { label: 'Shop',      anchor: 'shop'      },
                      { label: 'Gathering', anchor: 'gathering' },
                      { label: '⚗️ Crafting', anchor: 'crafting' },
                      { label: '🔐 Tier Gates', anchor: 'tiergates' },
                      { label: '✨ Enchanting', anchor: 'enchanting' },
                      { label: '🤝 Trading', anchor: 'trading'    },
                      { label: '🏬 Market', anchor: 'market'      },
                      { label: '⚡ Event',  anchor: 'event'     },
                      { label: '🌿 Meadow Window', anchor: 'meadowwindow' },
                      { label: '🏰 Zone Tower', anchor: 'zonetower'   },
                      { label: '🏰 Sky Fortress', anchor: 'skyfortress' },
                      { label: 'The Pit',   anchor: 'pit'       },
                      { label: 'Titles',    anchor: 'titles'    },
                      { label: 'Beyond',    anchor: 'beyond'    },
                      { label: '⚙ Options', anchor: 'options'   },
                      { label: '🌑 Shadow', anchor: 'shadow'    },
                      { label: '💎 Premium', anchor: 'premium'  },
                    ].map(s => (
                      <a key={s.anchor} href={`#guide-${s.anchor}`}
                        className="text-xs px-2 py-0.5 rounded border transition-colors" style={{ background: G.ash, color: G.bone, border: G.rowBdr }}>
                        {s.label}
                      </a>
                    ))}
                  </div>
                </div>
              </div>

              <div className="px-1 font-sans" style={{  }}>

                {/* ── Quick Start ── */}
                <SectionTitle icon="🎮" color="text-amber-300">Quick Start</SectionTitle>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  {[
                    { icon: '⚔',  title: 'Fight',    desc: 'Click ATK or enable AUTO. Each exchange: you attack, then the enemy attacks back.' },
                    { icon: '📈', title: 'Level Up',  desc: 'Gain ATK, DEF, crit & dodge on every level. Spend gold on gear in the Shop.' },
                    { icon: '🗺', title: 'Explore',   desc: 'Kill enough enemies to fill the zone quota, then slay the Zone Boss to advance.' },
                  ].map(c => (
                    <div key={c.title} className="flex flex-col gap-1 p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                      <span className="text-xl">{c.icon}</span>
                      <span className="text-sm font-bold" style={{ color: G.bone }}>{c.title}</span>
                      <span className="text-xs leading-relaxed" style={{ color: G.boneDim }}>{c.desc}</span>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  {[
                    { icon: '💀', title: 'The Pit',   desc: 'Endless wave gauntlet. Each wave survived earns 1 Soul 💀. 3 runs per day.' },
                    { icon: '🏆', title: 'Titles',    desc: 'Earn titles by meeting milestones. Bond a title to gain its permanent bonus.' },
                    { icon: '🌌', title: 'The Beyond',desc: 'Secret zones that open after clearing all 51 lands. Extreme difficulty.' },
                  ].map(c => (
                    <div key={c.title} className="flex flex-col gap-1 p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                      <span className="text-xl">{c.icon}</span>
                      <span className="text-sm font-bold" style={{ color: G.bone }}>{c.title}</span>
                      <span className="text-xs leading-relaxed" style={{ color: G.boneDim }}>{c.desc}</span>
                    </div>
                  ))}
                </div>
                <Tip>On death you respawn at Dark Woods (Zone 1) with full HP — gold, XP, gear, and zone progress are never lost. The enemy that killed you is shown on the death screen.</Tip>

                {/* ── Combat ── */}
                <div id="guide-combat"><SectionTitle icon="⚔" color="text-red-300">Combat</SectionTitle></div>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="flex flex-col gap-1">
                    <StatRow label="ATK button"   value="One exchange per click"   sub="You hit → enemy hits back" />
                    <StatRow label="AUTO toggle"  value="Hands-free auto-attack"   sub="Repeats on a timer" />
                    <StatRow label="🔒 DB Lock"   value="Lock onto current enemy"  sub="Respawns same enemy every time" />
                    <StatRow label="+N Lv badge"  value="Hunter kill bonus (÷500)" sub="Shown in combat header" />
                    <StatRow label="🧪 Potion"    value="Tiered HP restore"        sub="Max 3 held at once" />
                    <StatRow label="⚡ ATK Surge" value="+50 flat ATK, 60 sec"     sub="Renews each session/respawn" />
                    <StatRow label="💚 Post-kill" value="Heal 1–30% max HP"        sub="Automatic after every kill" />
                    <StatRow label="🧪 Drop rate" value="~1.7% per kill"           sub="Potions drop from enemies" />
                  </div>
                  <div className="flex flex-col gap-1.5 p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                    <p className="text-xs uppercase tracking-widest font-bold" style={{ color: G.bone }}>Damage Formula</p>
                    <p className="text-sm leading-relaxed" style={{ color: G.boneDim }}>
                      <span className="text-amber-300 font-bold">DMG</span> = max(1, ATK − DEF ± variance)<br/>
                      <span className="text-amber-300 font-bold">Crit</span>: result × your Crit Damage multiplier<br/>
                      <span className="font-bold" style={{ color: G.bright }}>Dodge</span>: nullifies the enemy hit entirely<br/>
                      <span style={{ color: G.boneDim }}>Minimum damage is always 1.</span>
                    </p>
                    <div className="h-px my-1" style={{ background: 'rgba(74,98,120,0.25)' }} />
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
                      Use <Kbd>AUTO</Kbd> + <Kbd>🔒 DB Lock</Kbd> for efficient grinding — the lock button (right of the kill counter) pins combat to the current enemy so every respawn returns to the same target. Alternatively set a HUNT target in the 🏹 Hunter's DB tab. Your <span style={{ color: '#39ff14', fontWeight: 700 }}>+N Lv</span> hunter bonus (1 per 500 kills) is shown as a neon badge next to the kill count.
                    </p>
                  </div>
                </div>

                {/* ── Zones ── */}
                <div id="guide-zones"><SectionTitle icon="🗺" color="text-sky-300">Zone Progression</SectionTitle></div>
                <p className="text-xs mb-1 leading-relaxed" style={{ color: G.boneDim }}>
                  Fill the kill quota, then defeat the <span className="text-red-300 font-semibold">Zone Boss</span> to permanently unlock the next zone. Travel freely between all unlocked zones via the <span className="font-semibold" style={{ color: G.bright }}>🗺 Atlas</span> tab — which only shows zones where you have already killed the boss.
                </p>
                <div className="rounded-xl overflow-hidden mb-2" style={{ border: G.rowBdr }}>
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b" style={{ borderColor: 'rgba(50,65,85,0.5)', background: 'rgba(30,32,50,0.8)' }}>
                        <th className="text-left px-2.5 py-1.5 font-bold uppercase tracking-wider" style={{ color: G.bone }}>#</th>
                        <th className="text-left px-2.5 py-1.5 font-bold uppercase tracking-wider" style={{ color: G.bone }}>Zone</th>
                        <th className="text-left px-2.5 py-1.5 font-bold uppercase tracking-wider" style={{ color: G.bone }}>Difficulty</th>
                        <th className="text-right px-2.5 py-1.5 font-bold uppercase tracking-wider" style={{ color: G.bone }}>Kill Quota</th>
                      </tr>
                    </thead>
                    <tbody>
                      {zones.map((z, i) => (
                        <tr key={z.name} className="border-b transition-colors hover:bg-white/[0.02]" style={{ background: (z as any).note ? 'rgba(6,46,22,0.2)' : i % 2 === 0 ? G.rowBg : '' }}>
                          <td className="px-2.5 py-1 tabular-nums" style={{ color: G.boneDim }}>{i + 1}</td>
                          <td className={`px-2.5 py-1 font-semibold ${z.color}`}>
                            {z.name}
                            {(z as any).note && <span className="ml-1.5 text-[12px] font-bold text-green-400 opacity-80">{(z as any).note}</span>}
                          </td>
                          <td className="px-2.5 py-1" style={{ color: G.boneDim }}>{z.diff}</td>
                          <td className="px-2.5 py-1 text-right text-amber-400 font-bold tabular-nums">{z.quota}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* ── Zone Lock ── */}
                <div id="guide-zonelock"><SectionTitle icon="🔒" color="text-amber-300">Zone Lock</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Every zone row has a <span className="text-amber-300 font-semibold">🔒 lock button</span> in its header. Locking a zone tells the game to <span className="font-semibold" style={{ color: G.bright }}>loop that zone indefinitely</span> — after each kill the next enemy respawns there, and the auto-advance that would move you to the next zone is disabled. A banner at the top of the combat area reminds you which zone is locked.
                </p>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/10">
                    <p className="text-xs font-black text-amber-300 mb-1">🔒 How to Lock</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Open the <span className="font-semibold" style={{ color: G.bright }}>🗺 Atlas</span> tab, find any cleared zone, and click the <span className="text-amber-200 font-semibold">🔒</span> icon on its row. The icon turns amber to confirm the lock is active.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-emerald-700/40 bg-emerald-900/10">
                    <p className="text-xs font-black text-emerald-300 mb-1">✅ Best Use Cases</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Farm a specific enemy for kill-bonus milestones (500 / 50,000 kills), grind gold from high-value enemies, or stack field-node gather attempts in a favourite zone.</p>
                  </div>
                  <div className="p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                    <p className="text-xs font-black mb-1" style={{ color: G.bone }}>🔓 How to Unlock</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Click the same 🔒 button again, or tap the <span className="text-amber-200 font-semibold">× Unlock</span> button in the amber banner that appears above the combat area whenever a zone is locked.</p>
                  </div>
                </div>
                <Tip>Zone Lock does not affect any progression counters — kills, XP, gold, and materials all count normally while locked.</Tip>

                {/* ── Rarity ── */}
                <div id="guide-rarities"><SectionTitle icon="✦" color="text-purple-300">Rarity System</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  <span className="font-semibold" style={{ color: G.bright }}>1%</span> of enemies spawn as a rare variant with boosted HP, ATK, and DEF — and proportionally higher XP &amp; gold. Bosses are never rare.
                </p>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {rarities.map(r => (
                    <div key={r.name} className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border ${r.bg} ${r.border} ${r.color}`}>
                      <span className="text-xs font-bold">{r.name}</span>
                      <span className="text-xs opacity-70">·</span>
                      <span className="text-xs font-black tabular-nums">{r.mult}</span>
                    </div>
                  ))}
                </div>
                <div className="p-3 rounded-xl border border-purple-500/25 bg-purple-500/8 mb-2">
                  <p className="text-xs font-black text-purple-300 mb-2">⚔ Enemy Special Abilities (Uncommon and above)</p>
                  <div className="flex flex-col gap-1.5">
                    {([
                      { tier: 'Uncommon+',  icon: '⚔️', name: 'Hardened Shell',   color: 'text-zinc-300',   desc: '15% chance to fully deflect any player hit — deals 0 damage.' },
                      { tier: 'Elite+',     icon: '🔥', name: 'Enrage',           color: 'text-red-300',    desc: 'When HP drops to ≤50%, ATK permanently increases by ×1.5 for the rest of the fight.' },
                      { tier: 'Heroic+',    icon: '⚡', name: 'Counterattack',     color: 'text-cyan-300',   desc: '30% chance per player hit to riposte for 60% of its ATK as bonus damage.' },
                      { tier: 'Legendary+', icon: '🔩', name: 'Armor Pierce',      color: 'text-orange-300', desc: 'All attacks bypass 50% of your defense. Combat log marks these hits [ARMOR PIERCE].' },
                      { tier: 'Ancient+',   icon: '🛡️', name: 'Fortified Shield', color: 'text-amber-300',  desc: 'Spawns with a shield pool equal to 25% of max HP. The shield must be depleted before HP takes any damage.' },
                    ] as const).map(a => (
                      <div key={a.name} className="flex items-start gap-2">
                        <span className="text-xs font-black w-20 flex-shrink-0 tabular-nums" style={{ color: '#c084fc' }}>{a.tier}</span>
                        <span className="text-xs">{a.icon}</span>
                        <span className={`text-xs font-bold flex-shrink-0 w-32 ${a.color}`}>{a.name}</span>
                        <span className="text-xs leading-relaxed" style={{ color: G.boneDim }}>{a.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Rare enemies (Uncommon and above) also have a <span className="font-semibold" style={{ color: '#c4b5fd' }}>20% chance to drop 1–4 extra souls</span> on kill anywhere in the world — not just in the Pit.
                </p>
                <Tip>Never retreat from rare enemies — their rewards far outpace normal kills and accelerate your progression. Higher-tier enemies stack all lower abilities on top of new ones.</Tip>

                {/* ── Stats ── */}
                <div id="guide-stats"><SectionTitle icon="📊" color="text-green-300">Stats &amp; Scaling</SectionTitle></div>
                <div className="grid grid-cols-2 gap-1.5 mb-2">
                  <StatRow label="Crit Chance" value="5% + 0.015% / level"    sub="Cap: 60%" />
                  <StatRow label="Crit Damage" value="1.5× + 0.00375× / level" sub="Cap: 8.0×" />
                  <StatRow label="Dodge"        value="3% + 0.075% / level"    sub="Cap: 40%" />
                  <StatRow label="Agility"      value="Starts 3, +1 / 14 lvls" sub="Reduces incoming damage" />
                </div>
                <div className="p-3 rounded-xl border border-indigo-500/25 bg-indigo-500/8 mb-2">
                  <p className="text-xs font-bold text-indigo-300 mb-1">☠ Kill Bonus System</p>
                  <p className="text-sm leading-relaxed" style={{ color: G.boneDim }}>
                    Every <span className="text-amber-300 font-bold">500 kills</span> of the same enemy type → that enemy permanently gains <span className="text-green-300 font-bold">+1 level</span> (scaling HP, ATK, DEF, XP, and gold). Every <span className="text-amber-300 font-bold">50,000 kills</span> of the same enemy → gain a permanent <span className="text-amber-300 font-bold">⚜ Mastery Shield</span> (absorbs one hit). Track both in the 🏹 Hunter's DB.
                  </p>
                </div>

                {/* ── Combat Skills ── */}
                <div id="guide-skills"><SectionTitle icon="⚡" color="text-sky-300">Combat Skills</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Four active skills live in the <span className="font-semibold" style={{ color: G.bright }}>Skills panel</span> on the right sidebar. Level them up by spending Skill Points. Keep all three toggle skills active at the same time — that’s the requirement to trigger Overflow.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  {([
                    { icon: '🔥', name: 'Rage',     color: 'text-red-300',    border: 'border-red-700/40',    bg: 'bg-red-900/10',    desc: 'Boosts ATK by 5% at Lv 1, +0.1% per additional level. Duration 600 s at Lv 1, +10 s per level. Stacks with gear and gem ATK bonuses.' },
                    { icon: '🛡️', name: 'Ironskin', color: 'text-sky-300',    border: 'border-sky-700/40',    bg: 'bg-sky-900/10',    desc: 'Boosts DEF by 5% at Lv 1, +0.1% per additional level. Same duration formula as Rage. Reduces all incoming damage while active.' },
                    { icon: '💨', name: 'Burst',    color: 'text-green-300',  border: 'border-green-700/40',  bg: 'bg-green-900/10',  desc: 'Boosts Dodge by 5% at Lv 1, +0.1% per level. Stacks with Dodge gear to push toward the 40% cap faster.' },
                    { icon: '🌀', name: 'Overflow', color: 'text-violet-300', border: 'border-violet-700/40', bg: 'bg-violet-900/10', desc: 'While all three skills are active, a 0.5% (+0.1%/lv) chance fires every 60 s — carrying overkill damage into the next enemy (+1% bonus per level). Duration: 10 min per trigger.' },
                  ] as const).map(s => (
                    <div key={s.name} className={`p-2.5 rounded-xl border ${s.border} ${s.bg}`}>
                      <p className={`text-xs font-black ${s.color} mb-1`}>{s.icon} {s.name}</p>
                      <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>{s.desc}</p>
                    </div>
                  ))}
                </div>
                <div className="p-2.5 rounded-xl border border-violet-700/30 bg-violet-950/15 mb-2">
                  <p className="text-xs font-black text-violet-300 mb-1">📐 Skill Formulas</p>
                  <div className="grid grid-cols-2 gap-x-4 text-xs" style={{ color: G.boneDim }}>
                    <div className="flex flex-col gap-0.5">
                      <p><span className="font-semibold" style={{ color: G.bright }}>Rage / Ironskin / Burst</span> = 5% + (lv − 1) × 0.1%</p>
                      <p><span className="font-semibold" style={{ color: G.bright }}>Duration</span> = 600 s + (lv − 1) × 10 s</p>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <p><span className="font-semibold" style={{ color: G.bright }}>Overflow chance</span> = 0.5% + (lv − 1) × 0.1% every 60 s</p>
                      <p><span className="font-semibold" style={{ color: G.bright }}>Overflow dmg bonus</span> = overkill × (1 + (lv − 1) × 1%)</p>
                    </div>
                  </div>
                </div>
                <Tip>Keep Rage + Ironskin + Burst all active at all times — they unlock Overflow, and a high-level Overflow proc can delete tough enemies in one shot.</Tip>

                {/* ── Bosses ── */}
                <div id="guide-bosses"><SectionTitle icon="💀" color="text-red-400">Zone Bosses</SectionTitle></div>
                <Warn>Every one of the 51 zones has a Zone Boss. You must defeat it to advance. Bosses never get rarity variants — a pulsing red BOSS badge marks them. Hundreds more zones are arriving in upcoming updates.</Warn>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-orange-700/40 bg-orange-900/15">
                    <p className="text-xs font-black text-orange-300 mb-1">⚡ Mid-Boss 1 &amp; 2</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Forced as the 2nd and 3rd-to-last enemies of the zone. Massive HP &amp; ATK. Both must be slain to unlock the final boss.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-red-700/40 bg-red-900/15">
                    <p className="text-xs font-black text-red-300 mb-1">💀 Final Boss</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Always the very last enemy of the zone. Defeat it to advance and record the zone in your Atlas.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/15">
                    <p className="text-xs font-black text-amber-300 mb-1">💡 Strategy</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Stock potions, use ⚡ ATK Surge, and grind gear tiers before each boss attempt.</p>
                  </div>
                </div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>Zones 1–6 feature hand-crafted named bosses. Zones 7–51 use powerful zone-themed Lords that scale with zone level.</p>

                {/* ── Shop ── */}
                <div id="guide-shop"><SectionTitle icon="🏪" color="text-amber-300">Shop</SectionTitle></div>
                <div className="p-2.5 rounded-xl mb-2" style={{ border: G.rowBdr, background: G.rowBg }}>
                  <p className="text-xs font-black mb-1.5" style={{ color: G.bone }}>🧪 Potions (max 3)</p>
                  <div className="flex flex-col gap-1 mt-1">
                    <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Potion (lv &lt;300)</span><span className="text-green-300 font-bold">40 HP · 30g</span></div>
                    <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Super Potion (lv 300+)</span><span className="text-green-300 font-bold">250 HP · 500g</span></div>
                    <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Grand Potion (lv 1000+)</span><span className="text-green-300 font-bold">1,500 HP · 2,000g</span></div>
                  </div>
                </div>
                <Tip>All gear is crafted — head to the ⚗️ Crafting tab to forge weapons, armor, rings, necklaces, and talismans from materials you collect.</Tip>

                {/* ── Gathering ── */}
                <div id="guide-gathering"><SectionTitle icon="🌿" color="text-emerald-300">Gathering &amp; The Meadow</SectionTitle></div>
                <p className="text-xs mb-3 leading-relaxed" style={{ color: G.boneDim }}>
                  Unlocked when you clear <span className="text-emerald-300 font-semibold">Zone 12 — The Meadow</span>. Four resource nodes automatically gather materials every <span className="font-semibold" style={{ color: G.bright }}>10 seconds</span> while you fight (or 3 seconds during a Zerk Rush). Materials power the <span className="font-semibold" style={{ color: G.bright }}>Sky Fortress</span>, crafting recipes, and market trading. Each node has its own level, XP bar, and set of Gathering Tower upgrades.
                </p>

                {/* 4 resource types */}
                <div className="grid grid-cols-4 gap-2 mb-3">
                  {([
                    { icon: '🌲', name: 'Forest',   label: 'Lumber', color: '#4ade80', border: 'rgba(74,222,128,0.3)', bg: 'rgba(6,40,18,0.6)'  },
                    { icon: '⛰️', name: 'Mountain', label: 'Ore',    color: '#94a3b8', border: 'rgba(148,163,184,0.3)', bg: 'rgba(15,20,28,0.6)' },
                    { icon: '🪨', name: 'Quarry',   label: 'Stone',  color: '#fb923c', border: 'rgba(251,146,60,0.3)',  bg: 'rgba(35,15,5,0.6)'  },
                    { icon: '🐟', name: 'Fishing',  label: 'Fish',   color: '#38bdf8', border: 'rgba(56,189,248,0.3)',  bg: 'rgba(5,20,35,0.6)'  },
                  ] as const).map(n => (
                    <div key={n.name} className="p-2 rounded-xl flex flex-col items-center gap-1" style={{ border: `1px solid ${n.border}`, background: n.bg }}>
                      <span className="text-xl">{n.icon}</span>
                      <span className="text-xs font-black" style={{ color: n.color }}>{n.label}</span>
                      <span className="text-xs text-center" style={{ color: G.boneDim }}>{n.name} Node</span>
                    </div>
                  ))}
                </div>

                {/* Material Tier Chart */}
                <div className="p-2.5 rounded-xl mb-2" style={{ border: '1px solid rgba(74,222,128,0.25)', background: 'rgba(4,18,8,0.85)' }}>
                  <p className="text-xs font-black mb-1.5" style={{ color: '#4ade80' }}>📋 Field Material Tier Chart (T1–T6 = upgrade materials)</p>
                  <div className="rounded overflow-hidden" style={{ border: '1px solid rgba(50,70,50,0.4)' }}>
                    <table className="w-full text-xs">
                      <thead>
                        <tr style={{ background: 'rgba(10,30,15,0.9)' }}>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: G.bone }}>Tier</th>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: '#4ade80' }}>🌲 Forest</th>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: '#94a3b8' }}>⛰️ Mountain</th>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: '#fb923c' }}>🪨 Quarry</th>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: '#38bdf8' }}>🐟 Fishing</th>
                        </tr>
                      </thead>
                      <tbody>
                        {([
                          ['T1','common',    '🪵 Lumber',          '🪨 Ore',            '🧱 Stone',           '🐟 Fish'           ],
                          ['T2','uncommon',  '🌿 Forest Herb',     '⚫ Coal Seam',      '🔸 Flint Shard',     '🦐 Marsh Shrimp'   ],
                          ['T3','rare',      '🍄 Dusk Mushroom',   '🔩 Steel Scrap',    '🟠 Amber Chunk',     '🐠 Deepwater Fish' ],
                          ['T4','epic',      '🌸 Bloodbloom',      '❄️ Frost Vein',     '💙 Sapphire Dust',   '🦑 Dark Squid'     ],
                          ['T5','very_rare', '🐾 Beast Claw',      '⚡ Thunder Ore',    '🌟 Shattered Prism', '🐙 Abyssal Crawler'],
                           ['T6','scarce',    '🌳 Ancient Bark',    '🔮 Mana Stone',     '💜 Void Quartz',     '🌊 Tidal Rune'     ],
                        ] as const).map(([tier, rarity, f, m, q, fi], i) => (
                          <tr key={tier} style={{ background: i % 2 === 0 ? 'rgba(0,0,0,0.3)' : '' }}>
                            <td className="px-2 py-1 font-black whitespace-nowrap" style={{ color: FIELD_DROP_RARITY_COLORS[rarity] }}>{tier}</td>
                            <td className="px-2 py-1 whitespace-nowrap" style={{ color: G.boneDim }}>{f}</td>
                            <td className="px-2 py-1 whitespace-nowrap" style={{ color: G.boneDim }}>{m}</td>
                            <td className="px-2 py-1 whitespace-nowrap" style={{ color: G.boneDim }}>{q}</td>
                            <td className="px-2 py-1 whitespace-nowrap" style={{ color: G.boneDim }}>{fi}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs mt-1.5 leading-relaxed" style={{ color: G.accent }}>T1 base resources (Lumber / Ore / Stone / Fish) are the foundational drop — gathered every tick. T2–T6 named drops are used as upgrade cost materials in Towers and portals. T7–T10 are rare bonus-only drops and do not appear in upgrade costs.</p>
                </div>

                {/* How a tick works */}
                <div className="p-2.5 rounded-xl mb-2" style={{ border: '1px solid rgba(74,222,128,0.2)', background: 'rgba(6,25,12,0.7)' }}>
                  <p className="text-xs font-black mb-1.5" style={{ color: '#4ade80' }}>⏱ How a Gather Tick Works</p>
                  <p className="text-xs leading-relaxed mb-1.5" style={{ color: G.boneDim }}>
                    Every <span className="font-semibold" style={{ color: G.bright }}>10 seconds</span> (auto mode) the active node fires one gather tick. During a <span className="text-orange-300 font-semibold">Zerk Rush</span> that drops to <span className="text-orange-300 font-semibold">3 seconds</span>. Each tick rolls for a material and applies up to <span className="font-semibold" style={{ color: G.bright }}>7 bonus multipliers</span> in sequence:
                  </p>
                  <div className="rounded overflow-hidden" style={{ border: '1px solid rgba(50,70,50,0.4)' }}>
                    <table className="w-full text-xs">
                      <thead>
                        <tr style={{ background: 'rgba(10,30,15,0.8)' }}>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: G.bone }}>#</th>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: G.bone }}>Bonus Layer</th>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: G.bone }}>Effect</th>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: G.bone }}>Source</th>
                        </tr>
                      </thead>
                      <tbody>
                        {([
                          { n:'1', layer:'Tower Abundance', effect:'+5% yield per upgrade level', src:'Gathering Tower', color:'#4ade80' },
                          { n:'2', layer:'⚡ Twin Harvest',  effect:'0.5%/lv chance → ×2 that tick', src:'Gathering Tower', color:'#fbbf24' },
                          { n:'3', layer:'🔥 Zerk Rush',     effect:'×2 while rush is active (2 min)', src:'Gathering Tower', color:'#f97316' },
                          { n:'4', layer:'⚗️ Rage Tonic',    effect:'×tonic yield mult', src:'Crafted tonic', color:'#86efac' },
                          { n:'5', layer:'🎒 Gather Gear',   effect:'×gear yield % bonus', src:'Gathering equipment', color:'#a78bfa' },
                          { n:'6', layer:'🌿 Meadow Potion', effect:'×2 during event window', src:'Crafted potion (event)', color:'#4ade80' },
                          { n:'7', layer:'📈 Node Level',    effect:'+0.1% yield per gather level', src:'Auto — just keep gathering', color:'#67e8f9' },
                        ] as const).map((r, i) => (
                          <tr key={r.n} style={{ background: i % 2 === 0 ? 'rgba(0,0,0,0.25)' : '' }}>
                            <td className="px-2 py-1 tabular-nums font-bold" style={{ color: G.boneDim }}>{r.n}</td>
                            <td className="px-2 py-1 font-semibold" style={{ color: r.color }}>{r.layer}</td>
                            <td className="px-2 py-1" style={{ color: G.boneDim }}>{r.effect}</td>
                            <td className="px-2 py-1 text-xs" style={{ color: G.accent }}>{r.src}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs mt-1.5 leading-relaxed" style={{ color: G.accent }}>All 7 multipliers stack multiplicatively — high-level rushes with a tonic and twin proc can produce 10× or more in one tick.</p>
                </div>

                {/* Gather XP & Node Level */}
                <div className="p-2.5 rounded-xl mb-2" style={{ border: '1px solid rgba(103,232,249,0.2)', background: 'rgba(5,20,30,0.7)' }}>
                  <p className="text-xs font-black mb-1" style={{ color: '#67e8f9' }}>📈 Gather XP &amp; Node Level</p>
                  <div className="grid grid-cols-2 gap-x-4 text-xs" style={{ color: G.boneDim }}>
                    <div className="flex flex-col gap-0.5">
                      <p><span className="font-semibold" style={{ color: G.bright }}>XP per tick</span> = final yield × 0.25 × XP tonic × level bonus + title bonus</p>
                      <p className="mt-0.5"><span className="font-semibold" style={{ color: G.bright }}>XP to level</span> = 41 × 2<sup>(level−1)</sup> — doubles each level</p>
                      <p className="mt-0.5"><span className="font-semibold" style={{ color: G.bright }}>Rare drops</span> award flat bonus XP on top of the formula</p>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <p><span className="font-semibold" style={{ color: G.bright }}>Level yield bonus</span>: +0.1% per level (layer 7 above)</p>
                      <p className="mt-0.5"><span className="font-semibold" style={{ color: G.bright }}>Level XP bonus</span>: +0.1% XP earned per level</p>
                      <p className="mt-0.5">Levels are tracked <span className="font-semibold" style={{ color: G.bright }}>per node type</span> — forest, mountain, quarry, fishing each level independently</p>
                    </div>
                  </div>
                </div>

                {/* Field Nodes */}
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl" style={{ border: '1px solid rgba(74,222,128,0.3)', background: 'rgba(6,30,15,0.7)' }}>
                    <p className="text-xs font-black mb-1" style={{ color: '#4ade80' }}>⚔️ Field Nodes (mid-combat)</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
                      Killing enemies has a small chance to spawn a <span className="font-semibold" style={{ color: G.bright }}>Field Node</span> on-screen. Tap <span className="font-semibold" style={{ color: G.bright }}>Gather</span> to activate it — this <span className="text-yellow-200 font-semibold">doubles its attempt count</span> and starts auto-gathering immediately while combat continues. Up to 8 nodes can queue at once; they expire after 10 minutes if untouched. All 7 yield layers apply exactly the same as Meadow nodes. Spawn rate is boosted by the Zone Tower's <span className="font-semibold" style={{ color: G.bright }}>Node Attunement</span> upgrade.
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl" style={{ border: '1px solid rgba(251,191,36,0.3)', background: 'rgba(30,20,5,0.7)' }}>
                    <p className="text-xs font-black mb-1" style={{ color: '#fbbf24' }}>✨ Rare Drops</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
                      Every tick rolls a material from the node's drop table. Most rolls return <span className="font-semibold" style={{ color: G.bright }}>T1 (Common)</span> material, but higher tiers can appear — up through T10. Rare finds (T2+) trigger an animated popup and award <span className="font-semibold" style={{ color: G.bright }}>bonus XP</span>. The <span className="text-violet-300 font-semibold">Rich Vein</span> Gathering Tower upgrade adds an extra independent rare-roll per tick, and the <span className="text-violet-300 font-semibold">Gather Blitz Tonic</span> adds even more rolls on top of that. A <span className="font-semibold" style={{ color: G.bright }}>5% chance per tick</span> also drops a random piece of gathering gear directly into your bag.
                    </p>
                  </div>
                </div>

                {/* Gathering Tower */}
                <div className="p-2.5 rounded-xl mb-2" style={{ border: '1px solid rgba(74,222,128,0.25)', background: 'rgba(6,22,12,0.8)' }}>
                  <p className="text-xs font-black mb-1" style={{ color: '#4ade80' }}>🌿 Gathering Tower (Zone 12)</p>
                  <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                    Open the <span className="font-semibold" style={{ color: G.bright }}>🌿 Gathering Tower</span> sidebar tab. Each of the 4 node types has <span className="font-semibold" style={{ color: G.bright }}>4 upgrades</span>, all with a cap of 1,000 levels. Upgrades apply globally to that resource type everywhere — Meadow nodes, field nodes, and the Meadow Window event all benefit. Costs are paid in the matching resource type.
                  </p>
                  <div className="rounded overflow-hidden mb-1.5" style={{ border: '1px solid rgba(50,70,50,0.4)' }}>
                    <table className="w-full text-xs">
                      <thead>
                        <tr style={{ background: 'rgba(10,30,15,0.9)' }}>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: G.bone }}>Upgrade</th>
                          <th className="text-left px-2 py-1 font-bold uppercase tracking-wide" style={{ color: G.bone }}>What It Does</th>
                          <th className="text-right px-2 py-1 font-bold uppercase tracking-wide" style={{ color: G.bone }}>Per Level</th>
                        </tr>
                      </thead>
                      <tbody>
                        {([
                          { icon:'🌾', name:'Abundance',     desc:'Boosts base yield every tick. First upgrade you should max.', val:'+5% yield', color:'#4ade80' },
                          { icon:'⚡', name:'Twin Harvest',  desc:'Each tick has a chance to count twice — full yield ×2.', val:'+0.5% twin chance', color:'#fbbf24' },
                          { icon:'🔥', name:'Zerk Rush',     desc:'Each tick has a chance to trigger a 2-minute rush: gather interval drops from 10s → 3s and yield is ×2. Only one rush can be active at a time.', val:'+0.3% rush chance', color:'#f97316' },
                          { icon:'💎', name:'Rich Vein',     desc:'Each tick rolls an extra independent rare-drop check — you can get T2-T10 bonus materials on top of the normal drop.', val:'+0.5% bonus roll chance', color:'#a78bfa' },
                        ] as const).map((r, i) => (
                          <tr key={r.name} style={{ background: i % 2 === 0 ? 'rgba(0,0,0,0.3)' : '' }}>
                            <td className="px-2 py-1.5 font-black whitespace-nowrap" style={{ color: r.color }}>{r.icon} {r.name}</td>
                            <td className="px-2 py-1.5 leading-relaxed" style={{ color: G.boneDim }}>{r.desc}</td>
                            <td className="px-2 py-1.5 text-right font-bold tabular-nums whitespace-nowrap" style={{ color: r.color }}>{r.val}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: G.accent }}>Each of the 4 node types (Forest, Mountain, Quarry, Fishing) has its own independent copy of all 4 upgrades. Upgrade all 16 to maximise gathering.</p>
                </div>

                {/* Zone Tower field-node upgrades */}
                <div className="p-2.5 rounded-xl mb-2" style={{ border: '1px solid rgba(99,102,241,0.2)', background: 'rgba(10,10,30,0.7)' }}>
                  <p className="text-xs font-black mb-1" style={{ color: '#818cf8' }}>🏰 Zone Tower — Field Node Upgrades</p>
                  <p className="text-xs mb-1.5 leading-relaxed" style={{ color: G.boneDim }}>
                    Each combat zone's <span className="font-semibold" style={{ color: G.bright }}>Zone Tower</span> has four upgrades that affect field nodes spawned <span className="font-semibold" style={{ color: G.bright }}>in that specific zone</span>:
                  </p>
                  <div className="flex flex-col gap-0.5">
                    <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>🌿 Node Attunement</span><span className="font-bold" style={{ color: '#818cf8' }}>Spawn rate +0.1%/lvl</span></div>
                    <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>🪨 Node Fortification</span><span className="font-bold" style={{ color: '#818cf8' }}>+1 attempt/lvl per node spawn</span></div>
                    <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>✨ Node Rarity</span><span className="font-bold" style={{ color: '#818cf8' }}>Rare drop chance +0.15%/lvl</span></div>
                    <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>🎲 Drop Rate</span><span className="font-bold" style={{ color: '#818cf8' }}>Enemy drop chance +0.13%/lvl (gold only)</span></div>
                  </div>
                  <p className="text-xs mt-1.5 leading-relaxed" style={{ color: G.accent }}>Levels 0–9 cost T1 base resources (Lumber / Ore / Stone / Fish) rather than combat materials — upgrade immediately after clearing Zone 12.</p>
                </div>

                {/* Tonics & Potions */}
                <div className="p-2.5 rounded-xl mb-2" style={{ border: '1px solid rgba(134,239,172,0.2)', background: 'rgba(5,20,10,0.7)' }}>
                  <p className="text-xs font-black mb-1.5" style={{ color: '#86efac' }}>⚗️ Gathering Consumables</p>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs" style={{ color: G.boneDim }}>
                    <div>
                      <p className="font-black mb-0.5" style={{ color: '#6ee7b7' }}>🌿 Gathering Tonic (XP)</p>
                      <p className="mb-1">Multiplies XP gained per tick. Measured in <span className="font-semibold" style={{ color: G.bright }}>gather ticks</span> — not time. Active while you gather, pauses when you don't.</p>
                      <div className="flex flex-col gap-px">
                        {[['Minor','×1.25 · 100 ticks'],['Lesser','×1.5 · 250 ticks'],['Standard','×2.0 · 500 ticks'],['Greater','×3.0 · 1,000 ticks'],['Supreme','×5.0 · 2,500 ticks']].map(([n,v])=>(
                          <div key={n} className="flex justify-between"><span>{n}</span><span className="font-bold" style={{ color:'#6ee7b7' }}>{v}</span></div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="font-black mb-0.5" style={{ color: '#86efac' }}>⚔️ Gather Rage Tonic (Yield)</p>
                      <p className="mb-1">Multiplies <span className="font-semibold" style={{ color: G.bright }}>item yield</span> per tick (layer 4 in the stack). Stacks on top of Tower and gear bonuses.</p>
                      <div className="flex flex-col gap-px">
                        {[['Minor','×1.25 · 100 ticks'],['Lesser','×1.5 · 250 ticks'],['Standard','×2.0 · 500 ticks'],['Greater','×3.0 · 1,000 ticks'],['Supreme','×5.0 · 2,500 ticks']].map(([n,v])=>(
                          <div key={n} className="flex justify-between"><span>{n}</span><span className="font-bold" style={{ color:'#86efac' }}>{v}</span></div>
                        ))}
                      </div>
                      <p className="font-black mt-1.5 mb-0.5" style={{ color: '#c4b5fd' }}>💥 Gather Blitz Tonic (Extra Rolls)</p>
                      <p className="mb-1">Adds <span className="font-semibold" style={{ color: G.bright }}>N extra rare-drop rolls</span> per tick on top of the normal roll. Each roll independently checks the full drop table (T1–T10). Best for farming rare materials fast.</p>
                      <div className="flex flex-col gap-px">
                        {[['Minor','+1 roll · 50 ticks'],['Lesser','+2 rolls · 100 ticks'],['Standard','+3 rolls · 200 ticks'],['Greater','+5 rolls · 500 ticks'],['Supreme','+10 rolls · 1,000 ticks']].map(([n,v])=>(
                          <div key={n} className="flex justify-between"><span>{n}</span><span className="font-bold" style={{ color:'#c4b5fd' }}>{v}</span></div>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 pt-2 border-t" style={{ borderColor: 'rgba(74,100,74,0.3)' }}>
                    <p className="text-xs font-black mb-0.5" style={{ color: '#4ade80' }}>🌿 Meadow Potion</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Craft it from the Alchemy section. When used during an active <span className="font-semibold" style={{ color: G.bright }}>Meadow Window event</span>, all yield is multiplied by ×2 (layer 6 in the stack). Has no effect outside the event window — save it until the window opens.</p>
                  </div>
                </div>

                {/* Gathering Gear */}
                <div className="p-2.5 rounded-xl mb-2" style={{ border: '1px solid rgba(167,139,250,0.2)', background: 'rgba(15,10,30,0.7)' }}>
                  <p className="text-xs font-black mb-1" style={{ color: '#a78bfa' }}>🎒 Gathering Gear</p>
                  <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
                    Every gather tick has a <span className="font-semibold" style={{ color: G.bright }}>5% chance</span> to drop a piece of gathering gear directly into your bag (the <span className="font-semibold" style={{ color: G.bright }}>🎒 Gathering Gear sub-tab</span> in the Inventorium). Equip up to 5 slots — each piece adds a yield %, node find %, or tier luck % bonus. Gear can be enchanted (+N) to increase its bonuses and traded in the market.
                  </p>
                  <div className="grid grid-cols-3 gap-1 mt-1.5">
                    {([['🌾 Yield %','More material per tick','#4ade80'],['🔍 Node Find %','Increases field node spawn rate','#67e8f9'],['✨ Tier Luck %','Higher chance of T2+ rare drops','#fbbf24']] as const).map(([n,d,c])=>(
                      <div key={n} className="rounded p-1.5" style={{ background: 'rgba(0,0,0,0.35)' }}>
                        <p className="text-xs font-black mb-0.5" style={{ color: c }}>{n}</p>
                        <p className="text-xs leading-tight" style={{ color: G.boneDim }}>{d}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <Tip>Priority order: (1) Level Tower Abundance to 100 for each node type first — that's +500% base yield. (2) Then Twin Harvest — a Lv100 twin procs on 50% of ticks for an average of 1.5× on top. (3) Zerk Rush turns your 10s ticks into 3s for 2 full minutes — with Rush active you get ~4× as many gathers. (4) Use a Rage Tonic + Blitz Tonic together during Zerk Rush for maximum burst. (5) Save Meadow Potions for the event window.</Tip>

                {/* ── Crafting ── */}
                <div id="guide-crafting"><SectionTitle icon="⚗️" color="text-orange-300">Crafting — Elixirs, Tonics &amp; Gear</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  The <span className="text-orange-300 font-semibold">⚗ Crafting tab</span> is unlocked after clearing <span className="font-semibold" style={{ color: G.bright }}>Zone 1</span>. It has two pillars: <span className="text-blue-300 font-semibold">Alchemy</span> (consumable boosts) and <span className="text-orange-300 font-semibold">Gear Crafting</span> (equippable items). Materials for all recipes drop from enemies in combat zones — earlier recipes need Zone 1–3 mats, later ones require drops from deeper zones. Recipes are hidden/locked until you've reached the zone that drops their ingredients.
                </p>

                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-blue-700/40 bg-blue-900/10">
                    <p className="text-xs font-black text-blue-300 mb-1">🧪 XP Elixirs (5 tiers)</p>
                    <p className="text-xs leading-relaxed mb-1" style={{ color: G.boneDim }}>Multiply your combat XP for a limited time. Craft them, store them, and pop one before a boss push or event weekend for maximum gains.</p>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Minor</span><span className="text-blue-300 font-bold">×1.25 XP · 30 min</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Lesser</span><span className="text-blue-300 font-bold">×1.5 XP · 30 min</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Standard</span><span className="text-blue-300 font-bold">×2.0 XP · 45 min</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Greater</span><span className="text-blue-300 font-bold">×3.0 XP · 60 min</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Supreme</span><span className="text-blue-300 font-bold">×5.0 XP · 60 min</span></div>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl border border-emerald-700/40 bg-emerald-900/10">
                    <p className="text-xs font-black text-emerald-300 mb-1">🌿 Gathering Tonics (5 tiers)</p>
                    <p className="text-xs leading-relaxed mb-1" style={{ color: G.boneDim }}>Multiply Gather XP earned per gather tick. Unlike Elixirs, Tonics are measured in total gather attempts (ticks) rather than time.</p>
                    <div className="flex flex-col gap-0.5">
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Minor</span><span className="text-emerald-300 font-bold">×1.25 · 100 gathers</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Lesser</span><span className="text-emerald-300 font-bold">×1.5 · 250 gathers</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Standard</span><span className="text-emerald-300 font-bold">×2.0 · 500 gathers</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Greater</span><span className="text-emerald-300 font-bold">×3.0 · 1,000 gathers</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>Supreme</span><span className="text-emerald-300 font-bold">×5.0 · 2,500 gathers</span></div>
                    </div>
                  </div>
                </div>

                <div className="p-2.5 rounded-xl border border-orange-700/40 bg-orange-900/10 mb-2">
                  <p className="text-xs font-black text-orange-300 mb-1.5">⚔ Crafted Gear — 5 Slots × 20 Types × 20 Tiers</p>
                  <p className="text-xs leading-relaxed mb-1.5" style={{ color: G.boneDim }}>
                    Craft gear for <span className="font-semibold" style={{ color: G.bright }}>Weapon, Armor, Ring, Necklace, and Talisman</span> slots. Each slot has up to <span className="font-semibold" style={{ color: G.bright }}>20 distinct gear types</span>, each with a unique stat focus, and <span className="font-semibold" style={{ color: G.bright }}>20 tiers</span> of power per type. Choose your type, choose your tier, collect the combat-material recipe, and craft it into your bag.
                  </p>
                  <div className="grid grid-cols-5 gap-1.5 mb-1.5">
                    {[
                      { slot: '⚔ Weapon',   desc: 'ATK / Crit focused'   },
                      { slot: '🛡 Armor',    desc: 'DEF / HP focused'     },
                      { slot: '💍 Ring',     desc: 'Mixed offensive'      },
                      { slot: '📿 Necklace', desc: 'Utility / Gold / XP'  },
                      { slot: '🔮 Talisman', desc: 'Crit / Dodge / Atk'  },
                    ].map(s => (
                      <div key={s.slot} className="p-1.5 rounded-lg border border-orange-800/40 bg-orange-950/20 flex flex-col gap-0.5">
                        <span className="text-[13px] font-black text-orange-200">{s.slot}</span>
                        <span className="text-[12px] leading-tight" style={{ color: G.boneDim }}>{s.desc}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Crafted gear goes into your <span className="font-semibold" style={{ color: G.bright }}>🎒 Bag</span> — view and equip it from the <span className="font-semibold" style={{ color: G.bright }}>Inventorium tab</span>. Each slot can hold one equipped item; you can store multiple in the bag. Equipping and unequipping is free and instant.</p>
                </div>

                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                    <p className="text-xs font-black mb-1" style={{ color: G.bone }}>🔒 Zone-Locked Recipes</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Recipes whose ingredients drop in zones you haven't reached yet are shown as locked placeholders — you see the recipe exists but not its details. Reach the required zone to unlock it.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/10">
                    <p className="text-xs font-black text-amber-300 mb-1">📈 Crafting Level</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Every craft awards Crafting XP. Your Crafting Level reduces the fail rate and adds a small chance of a bonus tier upgrade on gear crafts. Level up by crafting regularly.</p>
                  </div>
                </div>
                <Tip>Elixir + Event weekend stack multiplicatively — pop a ×5 Supreme XP Elixir during the Friday–Sunday event for a combined ×8.75 XP multiplier on every kill.</Tip>

                {/* ── Tier Gates ── */}
                <div id="guide-tiergates"><SectionTitle icon="🔐" color="text-amber-400">Crafting Tier Gates</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Every gear type has a <span className="text-amber-300 font-semibold">tier gate</span> system — before you can craft Tier N of any gear, you must first craft <span className="font-semibold" style={{ color: G.bright }}>10 copies of Tier N−1</span> for the same slot and type. This ensures you earn crafting experience and materials before advancing.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/10">
                    <p className="text-xs font-black text-amber-300 mb-1">🔐 How Gates Work</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Each gear slot × type combination tracks how many crafts you've completed at each tier. Hit 10 crafts at Tier N and the 🔓 lock disappears on Tier N+1. Progress is shown in the crafting UI as a bar below each locked tier.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/10">
                    <p className="text-xs font-black text-amber-300 mb-1">📈 Progression Strategy</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Craft 10 of your chosen base tier to unlock the next — the crafts count even if you dismantle or sell the gear afterward. Tier gates encourage breadth first: unlock the tier, then decide how many to keep vs. sell on the market.</p>
                  </div>
                </div>
                <Tip>Tier gates track per slot × type — unlocking Tier 2 on one weapon type doesn't affect other weapon types. Choose a focus type and run 10 crafts to advance it quickly.</Tip>

                {/* ── Enchanting ── */}
                <div id="guide-enchanting"><SectionTitle icon="✨" color="text-purple-300">Enchanting</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  The <span className="text-purple-300 font-semibold">✨ Enchant tab</span> (left sidebar) lets you fuse 5 identical copies of the same gear into a single <span className="font-semibold" style={{ color: '#c084fc' }}>enchanted item</span> with a chance of gaining +1 plus level. Each +1 adds <span className="font-semibold" style={{ color: '#c084fc' }}>+5% to all stats</span> on that item.
                </p>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-purple-700/40 bg-purple-900/10">
                    <p className="text-xs font-black text-purple-300 mb-1">💜 Enchant Cost</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>5 copies of the <span className="font-semibold" style={{ color: G.bright }}>exact same gear</span> (same slot, type, tier, and current plus level) are consumed. On success you receive 1 copy at +1. On failure all 5 are lost.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-purple-700/40 bg-purple-900/10">
                    <p className="text-xs font-black text-purple-300 mb-1">🎲 Success Chance</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}><span className="font-semibold text-purple-200">+0 → +1:</span> 25% base<br/><span className="font-semibold text-purple-200">+5 → +6:</span> 20% base<br/><span className="font-semibold text-purple-200">+10 → +11:</span> 15% base<br/><span className="font-semibold text-purple-200">+30 → +31:</span> 10% base<br/>Enchanter Lv adds +0.25% per level.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-purple-700/40 bg-purple-900/10">
                    <p className="text-xs font-black text-purple-300 mb-1">📊 Stat Bonus</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Each plus level multiplies <span className="font-semibold" style={{ color: G.bright }}>all stats</span> on the item by <span className="font-semibold text-purple-200">1 + (plusLevel × 5%)</span>. A +10 weapon deals <span className="font-semibold text-purple-200">+50%</span> ATK compared to +0.</p>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl border border-purple-700/40 bg-purple-900/10 mb-2">
                  <p className="text-xs font-black text-purple-300 mb-1">✨ Enchanter Skill</p>
                  <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Every successful enchant raises your <span className="font-semibold text-purple-200">Enchanter Level</span>, which permanently adds +0.25% success chance per level. Your Enchanter level and XP bar are visible in the right-side stats panel under Crafting Skills. Enchanted items show a purple <span className="font-semibold text-purple-200">+N</span> badge everywhere they appear — in the Inventorium, stats panel, and market.</p>
                </div>
                <Tip>Enchant your main combat slot first — Weapon +5 gives +25% ATK with only 5^5 = 3,125 base crafts theoretically needed. In practice, target a T10+ weapon type you've already unlocked and batch-craft duplicates to feed the enchant machine.</Tip>

                {/* ── Player-to-Player Trading ── */}
                <div id="guide-trading"><SectionTitle icon="🤝" color="text-orange-300">Player-to-Player Trading</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  The <span className="text-orange-300 font-semibold">🤝 Trading tab</span> lets you trade items directly with another player in real time — both sides propose offers, then both confirm before anything is exchanged. Unlike the Market, trades are free, instant, and private.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-orange-700/40 bg-orange-900/10">
                    <p className="text-xs font-black text-orange-300 mb-1">📤 Sending a Trade</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Open the Trading tab and search for the player by name. Add items (materials, potions, gold, gear) to your offer and hit <span className="font-semibold" style={{ color: G.bright }}>Send Trade</span>. The other player sees the offer and can counter or accept.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-orange-700/40 bg-orange-900/10">
                    <p className="text-xs font-black text-orange-300 mb-1">📥 Receiving &amp; Confirming</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Incoming trade offers appear in your Trading tab. Review the offer — both sides must confirm before items leave inventories. Either side can cancel at any time before both confirm.</p>
                  </div>
                </div>
                <Tip>Use Trading to send gear to alts, gift rare materials to guildmates, or arrange fair swaps for items you can't find on the Market. Locked items cannot be traded — unlock them in the Inventorium first.</Tip>

                {/* ── Player Market ── */}
                <div id="guide-market"><SectionTitle icon="🏬" color="text-red-300">Player Market</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  The <span className="text-red-300 font-semibold">Player Market</span> is a live player-to-player exchange — buy and sell gathered materials, potions, and loot directly with other adventurers. Access it from the <span className="font-semibold" style={{ color: G.bright }}>🏬 Market</span> tab at the bottom of the screen.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div className="p-2.5 rounded-xl border border-red-700/40 bg-red-900/10">
                    <p className="text-xs font-black text-red-300 mb-1">📋 Listing Items</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Open the <span className="font-semibold" style={{ color: G.bright }}>Sell</span> tab, pick an item from your inventory, set a quantity and a price per unit in gold, then confirm. Your listing goes live instantly. You can have up to <span className="font-semibold" style={{ color: G.bright }}>10 active listings</span> at once.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-red-700/40 bg-red-900/10">
                    <p className="text-xs font-black text-red-300 mb-1">🛒 Buying Items</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Browse the <span className="font-semibold" style={{ color: G.bright }}>All</span> or <span className="font-semibold" style={{ color: G.bright }}>Materials / Potions</span> tabs to see what others are selling. Each row shows the item, rarity, seller, quantity, and price per unit. Hit <span className="font-semibold" style={{ color: G.bright }}>BUY</span> to instantly purchase — gold is deducted and the item lands in your inventory.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/10">
                    <p className="text-xs font-black text-amber-300 mb-1">⏳ Listing Expiry</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Listings stay live for <span className="font-semibold" style={{ color: G.bright }}>90 days</span>. If your item doesn't sell, open the <span className="font-semibold" style={{ color: G.bright }}>My Listings</span> tab and hit <span className="font-semibold" style={{ color: G.bright }}>✗ CANCEL</span> to pull it back to your inventory at any time.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-emerald-700/40 bg-emerald-900/10">
                    <p className="text-xs font-black text-emerald-300 mb-1">💡 Tips</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Rare-tier materials (Scarce and above) fetch far more than base T1 resources. Check the market before crafting Foundation Stones — you may be able to sell surplus stock for a premium and buy what you need cheaper.</p>
                  </div>
                </div>
                <Tip>The Market is fully live — no cooldowns, no fees. Price is set by the seller; the buyer pays exactly what is listed. Keep an eye on My Listings to cancel and relist at a better price if the market shifts.</Tip>

                {/* ── Bonus Weekend Event ── */}
                <div id="guide-event"><SectionTitle icon="⚡" color="text-amber-300">Bonus Weekend Event</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Every weekend a <span className="text-amber-300 font-semibold">Bonus Weekend Event</span> goes live — every kill awards <span className="text-amber-300 font-bold">+75% XP and +100% Gold (×2)</span>. This applies to all kills: normal, rare, boss, and Beyond enemies alike. The bonus stacks on top of rarity multipliers.
                </p>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/10">
                    <p className="text-xs font-black text-amber-300 mb-1">📅 Schedule</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
                      <span className="font-semibold" style={{ color: G.bright }}>Every Friday 5:00 pm ET</span> through <span className="font-semibold" style={{ color: G.bright }}>Sunday 11:00 pm ET</span>. Repeats every week automatically — no action needed.
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-yellow-700/40 bg-yellow-900/10">
                    <p className="text-xs font-black text-yellow-300 mb-1">⚡ What's Boosted</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
                      All XP is increased by <span className="text-yellow-300 font-bold">+75%</span> and all Gold is doubled (<span className="text-yellow-300 font-bold">+100%</span>). Includes rare variants, zone bosses, mid-bosses, and Beyond enemies. Pit kills are <span style={{ color: G.boneDim }}>not</span> in the XP/Gold loop, so the event won't affect Soul earnings.
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-orange-700/40 bg-orange-900/10">
                    <p className="text-xs font-black text-orange-300 mb-1">⏳ Live Countdown</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
                      The <span className="font-semibold" style={{ color: G.bright }}>event box</span> in the game header shows whether the event is active and a live countdown to the next start (or time remaining). All times are automatically converted from Eastern Time.
                    </p>
                  </div>
                </div>
                {/* Numbered event schedule */}
                {(() => {
                  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
                  const days   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
                  const now = new Date();
                  // ET timezone via getUTC* on pre-shifted timestamp — avoids browser tz bugs
                  const nowET_ms = now.getTime() - 4 * 3600 * 1000; // shift clock to ET
                  const etDateObj = new Date(nowET_ms);
                  const etDow  = etDateObj.getUTCDay();   // ET day-of-week, always correct
                  const etHour = etDateObj.getUTCHours(); // ET hour, always correct

                  // Is event currently active?
                  const active =
                    (etDow === 5 && etHour >= 17) ||
                    etDow === 6 ||
                    (etDow === 0 && etHour < 23);

                  // Absolute event numbering — Event #1 = midnight ET Fri Jul 11 2026 = 04:00 UTC
                  const EPOCH_MS = Date.UTC(2026, 6, 11, 4, 0, 0);
                  const WEEK_MS  = 7 * 24 * 3600 * 1000;
                  const absNum   = (fri: Date) => Math.max(1, Math.round((fri.getTime() - EPOCH_MS) / WEEK_MS) + 1);

                  const eventList: { num: number; fri: string; sun: string; live: boolean }[] = [];
                  const fmt = (d: Date) => `${days[d.getDay()]} ${months[d.getMonth()]} ${d.getDate()}`;

                  if (active) {
                    // Find the Friday that started the current event
                    const thisFri = new Date(now);
                    thisFri.setDate(now.getDate() - (etDow === 0 ? 2 : etDow === 6 ? 1 : 0));
                    const thisSun = new Date(thisFri);
                    thisSun.setDate(thisFri.getDate() + 2);
                    eventList.push({ num: absNum(thisFri), fri: fmt(thisFri), sun: fmt(thisSun), live: true });
                    for (let i = 1; i <= 5; i++) {
                      const fri = new Date(thisFri);
                      fri.setDate(thisFri.getDate() + i * 7);
                      const sun = new Date(fri);
                      sun.setDate(fri.getDate() + 2);
                      eventList.push({ num: absNum(fri), fri: fmt(fri), sun: fmt(sun), live: false });
                    }
                  } else {
                    const daysToFri = (5 - etDow + 7) % 7; // 0 = today is Friday ET (before 5pm)
                    const nextFri = new Date(now);
                    nextFri.setDate(now.getDate() + daysToFri);
                    for (let i = 0; i < 6; i++) {
                      const fri = new Date(nextFri);
                      fri.setDate(nextFri.getDate() + i * 7);
                      const sun = new Date(fri);
                      sun.setDate(fri.getDate() + 2);
                      eventList.push({ num: absNum(fri), fri: fmt(fri), sun: fmt(sun), live: false });
                    }
                  }

                  return (
                    <div className="rounded-xl overflow-hidden mb-2" style={{ border: G.rowBdr }}>
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b" style={{ borderColor: 'rgba(50,65,85,0.5)', background: 'rgba(30,32,50,0.8)' }}>
                            <th className="text-left px-2.5 py-1.5 font-bold uppercase tracking-wider w-14" style={{ color: G.bone }}>#</th>
                            <th className="text-left px-2.5 py-1.5 font-bold uppercase tracking-wider" style={{ color: G.bone }}>Starts</th>
                            <th className="text-left px-2.5 py-1.5 font-bold uppercase tracking-wider" style={{ color: G.bone }}>Ends</th>
                            <th className="text-right px-2.5 py-1.5 font-bold uppercase tracking-wider" style={{ color: G.bone }}>Bonus</th>
                          </tr>
                        </thead>
                        <tbody>
                          {eventList.map(ev => (
                            <tr key={ev.num} className={`border-b ${ev.live ? 'bg-amber-900/20' : ev.num === 1 ? 'bg-yellow-900/10' : ev.num % 2 === 0 ? '' : ''}`} style={{ borderColor: 'rgba(30,42,60,0.8)' }}>
                              <td className="px-2.5 py-1.5 font-black tabular-nums whitespace-nowrap" style={{ color: ev.live ? '#fde047' : ev.num === 1 ? '#fbbf24' : G.boneDim }}>
                                #{ev.num}
                                {ev.live && <span className="ml-1 text-xs font-black text-amber-400 uppercase tracking-wide">live</span>}
                                {ev.num === 1 && !ev.live && (
                                  <span className="ml-1.5 text-xs font-black uppercase tracking-wide px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.4)', color: '#fde047' }}>
                                    🎉 First Ever!
                                  </span>
                                )}
                              </td>
                              <td className="px-2.5 py-1.5 font-semibold" style={{ color: ev.live ? '#fde068' : ev.num === 1 ? '#fde68a' : G.bone }}>
                                {ev.fri} · 5:00 pm ET
                              </td>
                              <td className="px-2.5 py-1.5" style={{ color: ev.live ? '#fca5a5' : G.boneDim }}>
                                {ev.sun} · 11:00 pm ET
                              </td>
                              <td className="px-2.5 py-1.5 text-right font-black" style={{ color: '#fde047' }}>+75% XP &amp; ×2 Gold</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
                <Tip>The best time to push a new zone, farm gear, or grind rare enemies is during the event — XP is +75% and Gold is doubled. Plan your biggest grinds for the weekend.</Tip>

                {/* ── Meadow Window ── */}
                <div id="guide-meadowwindow"><SectionTitle icon="🌿" color="text-green-400">Meadow Window — Peaceful Gathering Hours</SectionTitle></div>
                <p className="text-xs mb-3 leading-relaxed" style={{ color: G.boneDim }}>
                  Twice every day, the Meadow opens to <span className="text-green-400 font-semibold">all players</span> — no unlock required. For two hours you're automatically transported to the Meadow zone where enemies are <span className="text-green-300 font-semibold">weakened to Level 5</span> for the full duration, making them easy to dispatch while four gathering nodes collect higher-tier materials. When the window closes, you're automatically sent to <span className="font-semibold" style={{ color: G.bright }}>Dark Woods</span> with AUTO combat enabled so your grind never stops.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div className="p-2.5 rounded-xl border border-green-900/50 bg-green-950/20">
                    <p className="text-xs font-black text-green-400 mb-1">🕛 Window Schedule (Daily)</p>
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black" style={{ color: G.bright }}>🌙 12:00am – 2:00am ET</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black" style={{ color: G.bright }}>☀️ 12:00pm – 2:00pm ET</span>
                      </div>
                      <p className="text-xs mt-1 leading-relaxed" style={{ color: G.boneDim }}>2 hours each window · Every single day · No action needed</p>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl border border-emerald-900/40 bg-emerald-950/15">
                    <p className="text-xs font-black text-emerald-400 mb-1">🌿 What Happens</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>You're moved to the <span className="text-green-300 font-semibold">Meadow zone</span> automatically. Four gathering nodes — Forest, Mountain, Quarry, Fishing — collect higher-tier materials every 10 seconds. Enemies spawn but are <span className="text-green-300 font-semibold">weakened to Level 5</span> for the full window, so they're trivial to kill while resources flow in.</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <div className="p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                    <p className="text-xs font-black mb-1" style={{ color: G.bone }}>📊 Header Reminder</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>A <span className="text-green-400 font-semibold">🌿 Meadow Window</span> badge always shows in the top bar — green when the window is open with a live countdown, gray with the time until the next window opens.</p>
                  </div>
                  <div className="p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                    <p className="text-xs font-black mb-1" style={{ color: G.bone }}>⚔️ After the Window</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>When the 2-hour window ends the game automatically moves you back to <span className="font-semibold" style={{ color: G.bright }}>Dark Woods</span> and enables AUTO combat. Your grind resumes instantly — no input needed.</p>
                  </div>
                  <div className="p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                    <p className="text-xs font-black mb-1" style={{ color: G.bone }}>🌙 Best Use</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>The midnight window is perfect for passive overnight gathering. Enable <span className="text-red-400 font-semibold">Shadow Mode</span>, set your monitor aside, and wake up to a stockpile of Meadow materials.</p>
                  </div>
                </div>
                <Tip>The Meadow Window is great paired with Shadow Mode — cast the shadow, let the gathering run silently in the dark, and check back after the window for your haul.</Tip>

                {/* ── Zone Tower ── */}
                <div id="guide-zonetower"><SectionTitle icon="🏰" color="text-indigo-300">Zone Tower — Per-Zone Permanent Upgrades</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  The <span className="text-indigo-300 font-semibold">Zone Tower</span> lets you permanently upgrade every zone individually. Upgrades apply only to the zone they're purchased in and stack indefinitely up to level 1,000. Costs scale with level — early levels are cheap gold only; higher levels require gathered materials.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  {[
                    { color: 'border-red-700/40 bg-red-900/10', tc: 'text-red-300', icon: '🛡', title: 'Enemy HP Reduction', desc: '−0.5% enemy HP per level. At Lv 100 enemies have half HP in that zone — massively speeds up kill quota grinding.' },
                    { color: 'border-yellow-700/40 bg-yellow-900/10', tc: 'text-yellow-300', icon: '💰', title: 'Gold Drop', desc: '+1% gold per kill per level. Costs Lumber-tier materials. Stack high to turn any zone into a gold farm.' },
                    { color: 'border-violet-700/40 bg-violet-900/10', tc: 'text-violet-300', icon: '✨', title: 'XP Gain', desc: '+1% XP per kill per level. Costs Stone-tier materials. Pair with an XP Elixir for dramatic level speed.' },
                    { color: 'border-pink-700/40 bg-pink-900/10', tc: 'text-pink-300', icon: '🎲', title: 'Drop Rate', desc: '+0.13% enemy drop chance per level. Gold-only cost. Boosts the chance that any kill drops a field material or rare item.' },
                  ].map(u => (
                    <div key={u.title} className={`p-2.5 rounded-xl border ${u.color}`}>
                      <p className={`text-xs font-black ${u.tc} mb-1`}>{u.icon} {u.title}</p>
                      <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>{u.desc}</p>
                    </div>
                  ))}
                </div>
                <Tip>Enemy HP Reduction is the highest-value upgrade early on — halving enemy HP in your current grind zone doubles your effective kill speed. Prioritise it before Gold or XP upgrades.</Tip>

                {/* ── Sky Fortress ── */}
                <div id="guide-skyfortress"><SectionTitle icon="🏰" color="text-sky-300">Sky Fortress</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Defeat the <span className="text-sky-300 font-semibold">Zone 12 Boss</span> to permanently unlock your <span className="text-sky-300 font-semibold">Sky Fortress</span> — your endgame stronghold. Upgrade it to higher levels using <span className="text-amber-300 font-semibold">Foundation Stones 🧱</span> from the Sky Fortress tab. Each upgrade unlocks a new name and increases your prestige.
                </p>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-sky-700/40 bg-sky-900/10">
                    <p className="text-xs font-black text-sky-300 mb-1">🏰 Foundation Stones</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Buy stones with gathered materials (one random resource per purchase). Stone cost scales with how many you've bought: 10K → 50K → 100K → 250K → 500K each.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/10">
                    <p className="text-xs font-black text-amber-300 mb-1">🧱 Stone Cost Tiers</p>
                    <div className="flex flex-col gap-0.5 mt-0.5">
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>0–99 bought</span><span className="text-amber-300 font-bold">10K each</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>100–499</span><span className="text-amber-300 font-bold">50K each</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>500–999</span><span className="text-amber-300 font-bold">100K each</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>1,000–1,999</span><span className="text-amber-300 font-bold">250K each</span></div>
                      <div className="flex justify-between text-xs"><span style={{ color: G.boneDim }}>2,000+</span><span className="text-amber-300 font-bold">500K each</span></div>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl border border-violet-700/40 bg-violet-900/10">
                    <p className="text-xs font-black text-violet-300 mb-1">⚡ Bulk Buying</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Buy ×1, ×10, or ×100 Foundation Stones at once from the SF tab. The random resource is chosen fresh per purchase. Stock up during high-material gathering sessions.</p>
                  </div>
                </div>

                {/* ── The Pit ── */}
                <div id="guide-pit"><SectionTitle icon="💀" color="text-purple-300">The Pit &amp; Souls</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  The <span className="text-purple-300 font-semibold">Pit</span> is an endless survival gauntlet. Enemies drawn from your kill history spawn in waves — each wave is one level higher than the last. Survive as long as you can: every wave cleared earns <span className="text-purple-300 font-semibold">1 Soul 💀</span>. Die and the run ends — Souls are kept permanently.
                </p>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-purple-700/40 bg-purple-900/15">
                    <p className="text-xs font-black text-purple-300 mb-1">💀 Souls</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Earned 1 per wave in the Pit. Never lost on death. Also drops from rare enemies outside the Pit (20% chance, 1–4 souls).</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-fuchsia-700/40 bg-fuchsia-900/15">
                    <p className="text-xs font-black text-fuchsia-300 mb-1">⏱ 3 Runs / Day</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>You get 3 Pit entries per day. The counter resets at midnight. Use them wisely — go for your best wave.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/15">
                    <p className="text-xs font-black text-amber-300 mb-1">💡 Strategy</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Max your gear and ATK Surge before entering. The Pit scales infinitely — no zone bonuses apply inside.</p>
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-yellow-500/25 bg-yellow-500/8 mb-2">
                  <p className="text-xs font-black text-yellow-300 mb-1.5">⚡ Skip-to-Floor (Veteran Reward)</p>
                  <p className="text-xs leading-relaxed mb-2" style={{ color: G.boneDim }}>
                    Once you have proven yourself in the Pit, skip buttons appear next to the Enter button. Choosing a skip floor teleports you there immediately and credits <span className="font-semibold" style={{ color: '#fbbf24' }}>all souls for bypassed waves</span> — no XP or gold though; those still require killing enemies wave by wave.
                  </p>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-start gap-2 text-xs">
                      <span className="font-black w-24 flex-shrink-0" style={{ color: '#fbbf24' }}>Best: Wave 1,124</span>
                      <span style={{ color: G.boneDim }}>Unlocks ⚡ Wave 1,000 skip (+999 💀 souls credited at run start)</span>
                    </div>
                    <div className="flex items-start gap-2 text-xs">
                      <span className="font-black w-24 flex-shrink-0" style={{ color: '#fbbf24' }}>Best: Wave 6,302</span>
                      <span style={{ color: G.boneDim }}>Unlocks ⚡ Wave 1k / 2k / 3k / 4k / 5k / 6k skip buttons — credit up to 5,999 💀 souls instantly</span>
                    </div>
                  </div>
                </div>
                <Tip>Unlock the 💀 Souls tab by reaching Zone 4. The Pit pulls from enemies you have already killed — a bigger Hunter's DB means tougher (and more varied) waves.</Tip>

                {/* ── Titles ── */}
                <div id="guide-titles"><SectionTitle icon="🏆" color="text-yellow-300">Titles &amp; Bonding</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  There are <span className="text-yellow-300 font-semibold">{TITLES.length} Titles</span> to earn by hitting milestones — total kills, zone clears, deaths, rare enemy kills, Sky Fortress levels, Foundation Stones, Meadow node levels, crafting levels, items crafted, and more. Earning a title is permanent. <span className="font-semibold" style={{ color: G.bright }}>Bond</span> a title to steadily unlock its powerful permanent stat bonus. All title bonuses are <span className="text-green-300 font-semibold">3× their base values</span> — greatly rewarding consistent play.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="grid grid-cols-1 gap-2">
                    <div className="p-2.5 rounded-xl border border-yellow-700/40 bg-yellow-900/10">
                      <p className="text-xs font-black text-yellow-300 mb-1">🏆 Earning Titles</p>
                      <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Titles unlock automatically when you meet their requirements. Check the Titles tab to see all {TITLES.length} titles, your progress, and newly earned ones.</p>
                    </div>
                    <div className="p-2.5 rounded-xl border" style={{ borderColor: 'rgba(55,70,90,0.65)', background: G.rowBg }}>
                      <p className="text-xs font-black mb-1" style={{ color: G.bright }}>⚡ Bonding</p>
                      <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Bond one title at a time. Progress accrues while it stays bonded. Swap anytime — each title remembers its own bond progress independently.</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    <div className="p-2.5 rounded-xl border border-green-700/40 bg-green-900/10">
                      <p className="text-xs font-black text-green-300 mb-1">⏱ Bond Time</p>
                      <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Weaker titles bond in ~4 hours; powerful diamond titles take up to ~160 hours. Beyond Arena: <span className="font-semibold" style={{ color: G.bright }}>13h</span>. Void: <span className="font-semibold" style={{ color: G.bright }}>19h</span>.</p>
                    </div>
                    <div className="p-2.5 rounded-xl border border-violet-700/40 bg-violet-900/10">
                      <p className="text-xs font-black text-violet-300 mb-1">📌 Display Title</p>
                      <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Any earned title can be <span className="font-semibold" style={{ color: G.bright }}>pinned as your Display Title</span> — it appears under your name in the sidebar and header for all to see. Independent from bonding; pin any title you're proud of.</p>
                    </div>
                  </div>
                </div>
                <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/10 mb-2">
                  <p className="text-xs font-black text-amber-300 mb-1.5">💡 Bonus Power — What 3× Means</p>
                  <div className="grid grid-cols-3 gap-x-4 gap-y-0.5">
                    {[
                      ['ATK titles',   'e.g. +2 → +6 ATK'],
                      ['DEF titles',   'e.g. +5 → +15 DEF'],
                      ['HP titles',    'e.g. +100 → +300 HP'],
                      ['Gold %',       'e.g. 5% → 15% gold'],
                      ['XP %',         'e.g. 20% → 60% XP'],
                      ['Crit chance',  'e.g. 0.5% → 1.5%'],
                    ].map(([label, val]) => (
                      <div key={label} className="flex justify-between text-xs">
                        <span style={{ color: G.boneDim }}>{label}</span>
                        <span className="text-green-300 font-bold">{val}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <Tip>Bond high-tier diamond titles (Pit God, Void Sovereign, Arena Sovereign) for their ATK+gold combos — the 3× multiplier makes them game-changing for late-game progression.</Tip>

                {/* ── The Beyond ── */}
                <div id="guide-beyond"><SectionTitle icon="🌌" color="text-violet-300">The Beyond</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Beyond zones are <span className="text-violet-300 font-semibold">permanent special zones</span> that open after all 51 cursed lands are cleared. They are harder than anything in the main world and are accessible from the <span className="text-violet-300 font-semibold">🌌 The Beyond</span> tab.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-yellow-600/40 bg-yellow-900/10">
                    <p className="text-xs font-black text-yellow-300 mb-1">⚔ Combat Arena # 3J9-H88</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>A gladiatorial arena featuring legendary fighters — Furjo Renki, Gojentaka, and Giest Talok, Paliden of Iserak. Enemies start at level 500+. Extreme difficulty.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-violet-600/40 bg-violet-900/10">
                    <p className="text-xs font-black text-violet-300 mb-1">👁 The Void</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Home of <span className="text-violet-300 font-semibold">Tarvokna, the Void Lord</span> — a level 10,000 entity. The hardest challenge in the game. Prepare everything before entering.</p>
                  </div>
                </div>
                <Warn>Beyond zones have no kill quota — you fight the same legendary enemies indefinitely. Only players at the peak of progression should attempt them.</Warn>
                {/* ── Shadow Mode ── */}
                {/* ── Options & Display ── */}
                <div id="guide-options"><SectionTitle icon="⚙" color="text-slate-300">Options &amp; Display Settings</SectionTitle></div>
                <Tip>🖼 <span className="font-semibold" style={{ color: G.bone }}>BG Mode</span> — the <span className="font-semibold" style={{ color: G.bone }}>BG</span> button in the combat panel replaces the flashing enemy image with a still zone landscape. Combat continues unaffected. Use this if rapid image transitions cause discomfort. Available for Zones 1–14; higher zones show a plain backdrop.</Tip>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Open the <span className="font-semibold" style={{ color: G.bone }}>⚙ gear icon</span> in the top-right (or the Settings entry at the bottom of the sidebar) to access all display and combat UI toggles. Every setting is saved to your browser and persists between sessions.
                </p>
                <div className="grid grid-cols-2 gap-1.5 mb-2">
                  <StatRow label="Animations"       value="On / Off"  sub="All in-game motion & CSS anims" />
                  <StatRow label="Sounds"           value="On / Off"  sub="(coming soon)" />
                  <StatRow label="World Announcements" value="On / Off" sub="Server-wide event banners" />
                  <StatRow label="Floating Popups"  value="On / Off"  sub="Damage #s, level-up, drops, OMEGA" />
                  <StatRow label="Last Drop Card"   value="On / Off"  sub="Recent combat drop panel" />
                  <StatRow label="Node Spawns"      value="On / Off"  sub="Field-node cards in combat view" />
                </div>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-emerald-600/30 bg-emerald-950/20">
                    <p className="text-xs font-black text-emerald-300 mb-1">📊 Floating Popups OFF</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Silences every in-game overlay at once: damage numbers, CRIT / OMEGA banners, gather floats, level-up popups, rare-drop alerts, gem drop and craft-fail toasts. Useful when you want a clean screen during long AFK sessions.</p>
                  </div>
                  <div className="p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                    <p className="text-xs font-black mb-1" style={{ color: G.bone }}>💾 Save Game</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>The <span className="font-semibold" style={{ color: G.bone }}>💾 Save Game</span> button in Options triggers an immediate cloud save. Your progress is also auto-saved to the cloud every 60 seconds and locally on every action. The cloud save indicator in the top bar shows the last save time.</p>
                  </div>
                </div>
                <Tip>All toggles in Options persist per browser. If you switch devices your cloud save carries your progress but display preferences reset to their defaults.</Tip>

                {/* ── Shadow Mode ── */}
                <div id="guide-shadow"><SectionTitle icon="🌑" color="text-red-400">Shadow Mode — Relax &amp; Auto in the Dark</SectionTitle></div>
                <p className="text-xs mb-3 leading-relaxed" style={{ color: G.boneDim }}>
                  See the glowing <span className="text-red-400 font-semibold">🌑 Shadow button</span> fixed in the bottom-right corner of your screen? That's Shadow Mode. One tap plunges the entire game into near-total darkness — a deep black and dark gray shroud that dims everything on your monitor. The Shadow button itself stays fully lit with its eerie cosmic red glow, so you can always find it.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div className="p-2.5 rounded-xl border border-red-900/50 bg-red-950/20">
                    <p className="text-xs font-black text-red-400 mb-1">🌑 What It Does</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Casts a near-black overlay across the whole game — brightness drops to almost nothing, colors are desaturated to dark gray. Your screen becomes dramatically easier on your eyes. Great for late-night sessions or just vibing while the AUTO grind runs itself.</p>
                  </div>
                  <div className="p-2.5 rounded-xl" style={{ border: G.rowBdr, background: G.rowBg }}>
                    <p className="text-xs font-black mb-1" style={{ color: G.bone }}>☀️ How to Use It</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Tap <span className="text-red-400 font-semibold">Shadow</span> to cast the darkness — the button switches to <span className="font-semibold" style={{ color: G.bone }}>Resume</span>. Tap again to lift the shadow and restore full brightness. The game keeps running underneath; AUTO attack, gathering, and all timers continue uninterrupted.</p>
                  </div>
                </div>
                <div className="p-3 rounded-xl border border-red-900/40 bg-black/30 mb-2">
                  <p className="text-xs font-black text-red-300 mb-1.5">💡 The IHA Shadow Experience</p>
                  <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Enable AUTO attack, turn on Shadow Mode, sit back, and let IHAsolo do the grind for you — invisible in the dark, quietly slaying enemies, farming gold, and racking up kills. Check back whenever you like. Tap <span className="font-semibold" style={{ color: G.bone }}>Resume</span> to see your progress, then dive back into the shadows.</p>
                </div>
                <Tip>Shadow Mode is purely cosmetic — it doesn't pause or slow the game. Everything runs at full speed in the background. Perfect for AFK grinding during a long session or before bed.</Tip>

                {/* ── Premium / Gems ── */}
                <div id="guide-premium"><SectionTitle icon="💎" color="text-purple-300">Premium — Gems &amp; Bonus Upgrades</SectionTitle></div>
                <p className="text-xs mb-2 leading-relaxed" style={{ color: G.boneDim }}>
                  Gems are IHAsolo's <span className="text-purple-300 font-semibold">rare premium currency</span>. They can be spent in the <span className="text-purple-300 font-semibold">💎 Premium</span> tab on permanent stat bonuses that stack for the lifetime of your character.
                </p>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-purple-600/40 bg-purple-950/30">
                    <p className="text-xs font-black text-purple-300 mb-1">💰 Premium Gems</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>Purchase directly in the Premium tab: <span className="text-purple-200 font-semibold">10 Gems for $1</span> or <span className="text-purple-200 font-semibold">120 Gems for $10</span>. Spend on any of the 16 permanent bonuses below.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-violet-700/40 bg-violet-950/30">
                    <p className="text-xs font-black text-violet-300 mb-1">🔮 Bound Gems (Free-to-Play)</p>
                    <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}><span className="text-violet-200 font-semibold">Bound Gems 🔮</span> are earned in-game: rare drops from combat kills, field node gathering, and Meadow gathering. They spend on the same 16 bonuses as Premium Gems — F2P players can reach the same caps, just more slowly.</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5 mb-2">
                  {[
                    { icon: '⚔️',    label: 'Attack',        desc: '+1% base ATK per 10 gems' },
                    { icon: '🛡️',    label: 'Defense',       desc: '+1% base DEF per 10 gems' },
                    { icon: '❤️',    label: 'Max HP',         desc: '+1% max HP per 10 gems' },
                    { icon: '💰',    label: 'Gold Gain',      desc: '+1% gold drops per 10 gems' },
                    { icon: '✨',    label: 'XP Gain',        desc: '+1% XP per 10 gems' },
                    { icon: '⚔️⚔️', label: 'Double Hit',     desc: '+1% chance to strike twice' },
                    { icon: '💥',    label: 'Crit Damage',    desc: '+1% crit multiplier per 10' },
                    { icon: '🎁',    label: 'Drop Chance',    desc: '+1% item drop chance per 10' },
                    { icon: '⚡',    label: 'Agility',        desc: '+1% agility per 10 gems' },
                    { icon: '🌲',    label: 'Forest Yield',   desc: '+1% forest gather per 10' },
                    { icon: '⛰️',   label: 'Mountain Yield', desc: '+1% mountain gather per 10' },
                    { icon: '🪨',    label: 'Quarry Yield',   desc: '+1% quarry gather per 10' },
                    { icon: '🎣',    label: 'Fishing Yield',  desc: '+1% fishing gather per 10' },
                    { icon: '⚒️',   label: 'Crafting XP',    desc: '+1% crafting XP per 10' },
                    { icon: '🌿',    label: 'Gathering XP',   desc: '+1% gathering XP per 10' },
                    { icon: '🌀',    label: 'Overflow XP',    desc: '+1% overflow XP per 10' },
                  ].map(b => (
                    <div key={b.label} className="flex items-start gap-1.5 p-2 rounded-lg border border-purple-800/30 bg-purple-950/20">
                      <span className="text-sm flex-shrink-0">{b.icon}</span>
                      <div>
                        <p className="text-[13px] font-bold text-purple-200">{b.label}</p>
                        <p className="text-[12px] leading-tight" style={{ color: G.boneDim }}>{b.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
                <Tip>Gem bonuses apply in real time — no restart needed. Double Hit fires a second full strike in the same combat tick. Drop Chance multiplies your potion drop rate on every kill.</Tip>

                {/* ── Next Update ── */}
                <div className="mt-4 rounded-2xl border border-violet-500/30 bg-violet-500/8 px-4 py-3">
                  <p className="text-xs font-black uppercase tracking-widest text-violet-300 mb-2">🚀 What's Coming Next</p>
                  <div className="flex flex-col gap-2">
                    {[
                      { icon: '🏆', label: 'Leaderboard Seasons', desc: 'Competitive seasons with exclusive title rewards for top-ranked players.' },
                      { icon: '🌍', label: 'Guild System', desc: 'Form guilds, tackle group challenges, and share resources with your crew.' },
                      { icon: '🗡️', label: 'Raid Bosses', desc: 'Massive multi-player boss encounters that require coordination to defeat.' },
                    ].map(f => (
                      <div key={f.label} className="flex items-start gap-2.5">
                        <span className="text-base flex-shrink-0 mt-0.5">{f.icon}</span>
                        <div>
                          <p className="text-sm font-black" style={{ color: G.bone }}>{f.label}</p>
                          <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>{f.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* ── Special Thanks ── */}
                <div className="mt-4 rounded-2xl border border-amber-500/20 bg-amber-500/5 px-4 py-3">
                  <p className="text-xs font-black uppercase tracking-widest text-amber-400 mb-1">✨ Special Thanks</p>
                  <p className="text-xs leading-relaxed" style={{ color: G.bone }}>
                    A huge shoutout to <span className="font-bold text-amber-300">Flashy</span> for suggesting we mellow out the layout and streamline the UI — cleaner panels, a slimmer sidebar, and an overall much easier-on-the-eyes experience. Your feedback shaped how the game looks today. 🙏
                  </p>
                </div>

                {/* ── Footer ── */}
                <div className="mt-4 pt-3 border-t flex items-center gap-2" style={{ borderColor: 'rgba(74,98,120,0.25)' }}>
                  <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" className="w-4 h-4 opacity-40" />
                  <span className="text-xs" style={{ color: G.boneDim }}>IHAsolo Wiki · All content subject to change with game updates.</span>
                </div>

                {/* ── Reset Character ── */}
                <div className="mt-6 rounded-2xl border border-red-800/40 bg-red-950/20 px-4 py-4">
                  <p className="text-xs font-black uppercase tracking-widest text-red-400 mb-1">⚠ Danger Zone</p>
                  <p className="text-xs leading-relaxed mb-3" style={{ color: G.boneDim }}>
                    Permanently wipe <span className="font-bold" style={{ color: G.bone }}>all</span> character progress — levels, gear, kills, titles, souls, gold, and zone progress. This cannot be undone.
                  </p>

                  {guideResetStep === 0 && (
                    <button
                      onClick={() => setGuideResetStep(1)}
                      className="w-full py-2 rounded-xl text-xs font-bold border border-red-700/50 bg-red-900/20 text-red-400 hover:bg-red-900/40 transition-colors"
                    >
                      🗑 Reset Character
                    </button>
                  )}

                  {guideResetStep === 1 && (
                    <div className="flex flex-col gap-2">
                      <p className="text-sm font-black text-red-300 text-center">Are you sure? All progress will be permanently deleted.</p>
                      <div className="flex gap-2 mt-1">
                        <button
                          onClick={() => setGuideResetStep(0)}
                          className="flex-1 py-2 rounded-xl text-xs font-semibold border transition-colors" style={{ border: G.rowBdr, background: G.ash, color: G.boneDim }}
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => setGuideResetStep(2)}
                          className="flex-1 py-2 rounded-xl text-xs font-black border border-red-600/60 bg-red-900/40 text-red-300 hover:bg-red-800/60 transition-colors"
                        >
                          I'm Sure →
                        </button>
                      </div>
                    </div>
                  )}

                  {guideResetStep === 2 && (
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-red-600/50 bg-red-900/30">
                        <span className="text-xl">☠</span>
                        <p className="text-xs font-black text-red-200 leading-snug">
                          FINAL WARNING — this is irreversible.<br />Every byte of your character data will be wiped forever.
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setGuideResetStep(0)}
                          className="flex-1 py-2 rounded-xl text-xs font-semibold border transition-colors" style={{ border: G.rowBdr, background: G.ash, color: G.boneDim }}
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => { resetGame(); setGuideResetStep(0); }}
                          className="flex-1 py-2 rounded-xl text-xs font-black border border-red-500/70 bg-red-800/50 text-red-200 hover:bg-red-700/60 transition-colors"
                        >
                          ☠ Yes, Wipe Everything
                        </button>
                      </div>
                    </div>
                  )}
                </div>

              </div>
            </div>
          );
        })()}

        {/* ── Sky Fortress ─────────────────────────────── */}
        {activeTab === '🏰 Sky Fortress' && (() => {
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
        })()}

        {/* ── Combat Log ──────────────────────────────────── */}
        {activeTab === '📋 Logs' && logsSubTab === 'combat' && (() => {
          const isDevPlayer = ['1ManMonsteR','DracSinisteR','SilverDragoN'].includes(state.player.name);
          return isDevPlayer ? <DevLogTab playerName={state.player.name} /> : <CombatLog />;
        })()}

        {/* ── Item Drop Log ────────────────────────────────── */}
        {activeTab === '📋 Logs' && logsSubTab === 'drops' && (() => {
          const dropLog = [...(state.dropLog ?? [])].reverse();
          if (dropLog.length === 0) {
            return <p className="text-sm italic" style={{ color: G.boneDim }}>No item drops recorded yet. Notable drops from enemies and gathering nodes will appear here.</p>;
          }
          return (
            <div className="space-y-1.5">
              {dropLog.map(entry => {
                const ago = Math.floor((Date.now() - entry.ts) / 1000);
                const agoStr = ago < 60 ? `${ago}s ago` : ago < 3600 ? `${Math.floor(ago / 60)}m ago` : `${Math.floor(ago / 3600)}h ago`;
                return (
                  <div key={entry.id} className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm" style={{ background: G.ashDim, borderLeft: `3px solid ${entry.color}` }}>
                    <span className="text-base leading-none">{entry.emoji}</span>
                    <span className="font-semibold" style={{ color: entry.color }}>{entry.label}</span>
                    {entry.qty > 1 && <span className="text-xs" style={{ color: G.boneDim }}>×{entry.qty}</span>}
                    <span className="text-xs" style={{ color: G.boneDim }}>from {entry.source}</span>
                    <span className="ml-auto text-xs shrink-0" style={{ color: G.boneDim }}>{agoStr}</span>
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* ── Crafting Log ─────────────────────────────────── */}
        {activeTab === '📋 Logs' && logsSubTab === 'crafting' && (() => {
          const craftLog = [...(state.craftLog ?? [])].reverse();

          // ── Stats header ─────────────────────────────────
          const total    = craftLog.length;
          const successes = craftLog.filter(e => e.result === 'success').length;
          const upgrades  = craftLog.filter(e => e.result === 'upgrade').length;
          const fails     = craftLog.filter(e => e.result === 'fail').length;
          const rate      = total > 0 ? Math.round(((successes + upgrades) / total) * 100) : 0;
          const totalXp   = craftLog.reduce((s, e) => s + e.xpGained, 0);

          // ── Per-skill breakdown ──────────────────────────
          const skillNames: Record<string, string> = {
            weapon: '⚔ Weapon', armor: '🛡 Armor', ring: '💍 Ring',
            necklace: '📿 Necklace', talisman: '🪬 Talisman', alchemy: '🧪 Alchemy',
          };
          const skillKeys = Object.keys(skillNames);
          const skillStats = skillKeys.map(sk => {
            const entries = craftLog.filter(e => e.skill === sk);
            const s = entries.filter(e => e.result === 'success').length;
            const u = entries.filter(e => e.result === 'upgrade').length;
            const f = entries.filter(e => e.result === 'fail').length;
            const xp = entries.reduce((a, e) => a + e.xpGained, 0);
            return { sk, label: skillNames[sk], total: entries.length, s, u, f, xp };
          }).filter(x => x.total > 0);

          const resultBadge = (r: string) => {
            if (r === 'upgrade') return { label: '✨ Upgrade', color: '#f59e0b', bg: 'rgba(245,158,11,0.15)' };
            if (r === 'success') return { label: '✓ Success', color: '#4ade80', bg: 'rgba(74,222,128,0.12)' };
            return { label: '✗ Failed',  color: '#f87171', bg: 'rgba(248,113,113,0.12)' };
          };

          const agoStr = (ts: number) => {
            const s = Math.floor((Date.now() - ts) / 1000);
            return s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m` : `${Math.floor(s / 3600)}h`;
          };

          if (total === 0) return (
            <p className="text-sm italic" style={{ color: G.boneDim }}>No crafts recorded yet. Head to the Crafting tab and make something!</p>
          );

          return (
            <div className="space-y-3">

              {/* ── Summary stats ───────────────────────────── */}
              <div style={{
                display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: '6px',
              }}>
                {[
                  { label: 'Total', value: total, color: G.boneDim },
                  { label: 'Successes', value: successes + upgrades, color: '#4ade80' },
                  { label: 'Upgrades', value: upgrades, color: '#f59e0b' },
                  { label: 'Fails', value: fails, color: '#f87171' },
                  { label: 'Success %', value: `${rate}%`, color: rate >= 80 ? '#4ade80' : rate >= 50 ? '#facc15' : '#f87171' },
                ].map(stat => (
                  <div key={stat.label} style={{
                    background: G.rowBg, borderRadius: '8px',
                    padding: '7px 6px', textAlign: 'center',
                  }}>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: stat.color }}>{stat.value}</div>
                    <div style={{ fontSize: '14px', color: G.boneDim, textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: '2px' }}>{stat.label}</div>
                  </div>
                ))}
              </div>
              <div style={{
                background: 'rgba(167,139,250,0.08)', borderRadius: '8px',
                padding: '6px 10px', fontSize: '14px', color: '#a78bfa', textAlign: 'center',
              }}>
                Total Craft XP earned: <span style={{ fontWeight: 700 }}>{totalXp.toLocaleString()}</span>
              </div>

              {/* ── Per-skill breakdown ──────────────────────── */}
              {skillStats.length > 0 && (
                <div>
                  <div style={{ fontSize: '14px', color: G.boneDim, textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '6px' }}>By Skill</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                    {skillStats.map(st => (
                      <div key={st.sk} style={{
                        background: G.rowBg, border: G.rowBdr,
                        borderRadius: '8px', padding: '6px 10px', minWidth: '130px', flex: '1 1 130px',
                      }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: '#c4b5fd', marginBottom: '4px' }}>{st.label}</div>
                        <div style={{ display: 'flex', gap: '8px', fontSize: '14px' }}>
                          <span style={{ color: '#4ade80' }}>✓ {st.s + st.u}</span>
                          {st.u > 0 && <span style={{ color: '#f59e0b' }}>✨ {st.u}</span>}
                          <span style={{ color: '#f87171' }}>✗ {st.f}</span>
                          <span style={{ color: G.boneDim, marginLeft: 'auto' }}>{st.total} crafts</span>
                        </div>
                        <div style={{ fontSize: '14px', color: '#a78bfa', marginTop: '2px' }}>+{st.xp} XP</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── Individual entries ───────────────────────── */}
              <div>
                <div style={{ fontSize: '14px', color: G.boneDim, textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '6px' }}>Recent Crafts (newest first)</div>
                <div className="space-y-1.5">
                  {craftLog.slice(0, 100).map(entry => {
                    const badge = resultBadge(entry.result);
                    const tierStr = entry.tier != null ? ` T${entry.tier}` : '';
                    const upgStr  = entry.result === 'upgrade' && entry.actualTier != null && entry.actualTier !== entry.tier
                      ? ` → T${entry.actualTier}` : '';
                    const skillLeveled = entry.skillLevelAfter > entry.skillLevelBefore;
                    return (
                      <div key={entry.id} style={{
                        background: badge.bg,
                        border: `1px solid ${badge.color}33`,
                        borderLeft: `3px solid ${badge.color}`,
                        borderRadius: '8px', padding: '7px 10px',
                        display: 'flex', alignItems: 'center', gap: '8px',
                      }}>
                        {/* Emoji */}
                        <span style={{ fontSize: '20px', flexShrink: 0 }}>{entry.itemEmoji}</span>

                        {/* Item info */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '14px', fontWeight: 700, color: G.bone }}>
                              {entry.itemName}{tierStr}{upgStr}
                            </span>
                            <span style={{
                              fontSize: '14px', fontWeight: 800, letterSpacing: '0.07em',
                              color: badge.color, background: `${badge.color}22`,
                              borderRadius: '4px', padding: '1px 5px',
                            }}>{badge.label}</span>
                            {skillLeveled && (
                              <span style={{
                                fontSize: '14px', fontWeight: 800, color: '#a78bfa',
                                background: 'rgba(167,139,250,0.15)', borderRadius: '4px', padding: '1px 5px',
                              }}>⬆ Lv.{entry.skillLevelAfter}</span>
                            )}
                          </div>
                          <div style={{ display: 'flex', gap: '10px', marginTop: '2px', fontSize: '14px', color: G.boneDim }}>
                            <span style={{ color: G.boneDim }}>{skillNames[entry.skill] ?? entry.skill}</span>
                            <span style={{ color: '#a78bfa' }}>+{Math.floor(entry.xpGained)} XP</span>
                            {!skillLeveled && (
                              <span>Lv.{entry.skillLevelAfter}</span>
                            )}
                          </div>
                        </div>

                        {/* Timestamp */}
                        <span style={{ fontSize: '14px', color: G.boneDim, flexShrink: 0 }}>{agoStr(entry.ts)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}

        {/* ── Whispers ─────────────────────────────────────── */}
        {activeTab === '📋 Logs' && logsSubTab === 'whispers' && <ChatLogTab username={state.player.name} />}

        {/* ════════════════════════════════════════════════════════
            🎒 INVENTORIUM TAB
        ════════════════════════════════════════════════════════ */}
        {activeTab === '🎒 Inventorium' && (
          <InventoriumTab
            onNavigateToCrafting={(target: CraftingNavTarget) => {
              setCraftingNavTarget(target);
              setActiveTab('⚒ Crafting');
            }}
          />
        )}

        {/* ══════════════════════════════════════════════════════
            ⚒ CRAFTING TAB
        ════════════════════════════════════════════════════════ */}
        {activeTab === '⚒ Crafting' && <CraftingTab />}
        {activeTab === '✨ Enchant' && <EnchantPane />}

        {/* ══════════════════════════════════════════════════════
            🏬 MARKET TAB
        ════════════════════════════════════════════════════════ */}
        {activeTab === '🏬 Market' && <MarketTab />}

        {/* ══════════════════════════════════════════════════════
            🤝 TRADING TAB
        ════════════════════════════════════════════════════════ */}
        {activeTab === '🤝 Trading' && <TradeTab />}

        {/* ══════════════════════════════════════════════════════
            📰 UPDATES TAB
        ════════════════════════════════════════════════════════ */}
        {activeTab === '📰 Updates' && (() => {
          const Entry = ({ date, title, tag, tagColor, children }: { date: string; title: string; tag: string; tagColor: string; children: React.ReactNode }) => (
            <div className="rounded-xl border overflow-hidden mb-3" style={{ background: G.rowBg, borderColor: 'rgba(55,70,90,0.5)' }}>
              <div className="flex items-center gap-2 px-3 py-2 border-b" style={{ borderColor: 'rgba(55,70,90,0.4)', background: 'rgba(9,12,18,0.7)' }}>
                <span className="text-xs font-bold tabular-nums px-1.5 py-px rounded" style={{ background: G.ash, color: G.boneDim }}>{date}</span>
                <span className="text-sm font-black flex-1" style={{ color: G.bone }}>{title}</span>
                <span className="text-xs font-bold px-2 py-px rounded-full" style={{ background: tagColor + '22', color: tagColor, border: `1px solid ${tagColor}44` }}>{tag}</span>
              </div>
              <ul className="px-3 py-2 flex flex-col gap-1" style={{ listStyle: 'none' }}>
                {children}
              </ul>
            </div>
          );
          const Li = ({ children }: { children: React.ReactNode }) => (
            <li className="flex items-start gap-2 text-sm leading-relaxed" style={{ color: G.boneDim }}>
              <span style={{ color: G.accent, flexShrink: 0, marginTop: '0.15rem' }}>▸</span>
              <span>{children}</span>
            </li>
          );
          const Hi = ({ children }: { children: React.ReactNode }) => (
            <span className="font-semibold" style={{ color: G.bright }}>{children}</span>
          );
          const Pu = ({ children }: { children: React.ReactNode }) => (
            <span className="font-semibold" style={{ color: '#c084fc' }}>{children}</span>
          );

          return (
            <div className="pb-6">
              <div className="sticky top-0 z-10 pb-2 pt-0.5" style={{ background: 'var(--color-card, #1e2030)' }}>
                <div className="flex items-center gap-3 px-1 py-2 border-b-2" style={{ borderColor: 'rgba(74,98,120,0.5)' }}>
                  <span className="text-lg">📰</span>
                  <div>
                    <h2 className="text-base font-black tracking-wide" style={{ color: G.bone }}>Game Updates</h2>
                    <p className="text-xs" style={{ color: G.boneDim }}>Patch notes · What's changed · New features</p>
                  </div>
                </div>
              </div>

              <div className="px-1 pt-2">

                <Entry date="Aug 3 2026" title="Zone Background Mode · Reduced Flashing · BG Button" tag="Feature" tagColor="#34d399">
                  <Li><Hi>🖼 BG Mode button</Hi> added to the combat panel — a small <Hi>BG</Hi> button sits beside the AUTO button. Click it to replace the flashing enemy image with a still, full-screen painting of the current zone's landscape. Combat continues normally in the background; click BG again to return to the enemy view.</Li>
                  <Li><Hi>Zone art available for zones 1–14</Hi> (Dark Woods through Dragon's Den). Zones beyond that show a plain backdrop when BG mode is on.</Li>
                  <Li><Hi>Accessibility</Hi> — BG mode was added specifically to reduce the rapid light-flashing effect caused by enemy images cycling during combat. Recommended for players sensitive to flashing or strobing visuals.</Li>
                </Entry>

                <Entry date="Aug 3 2026" title="Enemy Abilities · Zone Scaling · Soul Drops · Pit Skip Floors" tag="Feature" tagColor="#c084fc">
                  <Li><Hi>Enemy special abilities</Hi> — all non-common rarity enemies now fight back with unique mechanics. <Hi>Uncommon+: ⚔️ Hardened Shell</Hi> (15% deflect any hit). <Hi>Elite+: 🔥 Enrage</Hi> (×1.5 ATK when HP drops to ≤50%). <Hi>Heroic+: ⚡ Counterattack</Hi> (30% chance to deal a bonus 60%-ATK hit back). <Hi>Legendary+: 🔩 Armor Pierce</Hi> (bypasses 50% of your defense, logged as [ARMOR PIERCE]). <Hi>Ancient+: 🛡️ Fortified Shield</Hi> (spawns with a shield pool = 25% of max HP that must be broken before HP takes damage). Abilities are cumulative — higher tiers have all lower abilities too.</Li>
                  <Li><Hi>Steeper zone scaling</Hi> — enemies in higher zones are now substantially tougher. ATK multipliers increased: Zone 0 <Hi>2.5× → 3.5×</Hi>, Zones 1–2 <Hi>3.5× → 5×</Hi>, Zones 3–5 <Hi>4× → 7×</Hi>, Zones 6–10 <Hi>4.5× → 9.5×</Hi>, Zone 11+ <Hi>5× → 13×</Hi>. New HP multipliers added so enemies survive multiple hits: Zone 0 <Hi>1×</Hi>, Zones 1–2 <Hi>1.8×</Hi>, Zones 3–5 <Hi>3×</Hi>, Zones 6–10 <Hi>5×</Hi>, Zone 11+ <Hi>8×</Hi>.</Li>
                  <Li><Hi>Soul drops from rare enemies</Hi> — non-common enemies (Uncommon and above) now have a <Hi>20% chance to drop 1–4 souls</Hi> on kill outside of the Pit, adding a steady side income of souls for players fighting tougher variants.</Li>
                  <Li><Hi>Pit skip-to-floor buttons</Hi> — veteran Pit players can now teleport to milestone floors at the start of a run. Reach <Hi>Wave 1,124</Hi> for a ⚡ Wave 1,000 skip button. Reach <Hi>Wave 6,302</Hi> for skip buttons at Waves 1,000 / 2,000 / 3,000 / 4,000 / 5,000 / 6,000. Skipping credits souls for all bypassed floors instantly — no XP or gold; those still require killing enemies wave by wave.</Li>
                </Entry>

                <Entry date="Aug 3 2026" title="Guide Audit · Stats Corrected · Skills Section · Bound Gems" tag="Update" tagColor="#38bdf8">
                  <Li><Hi>Stats &amp; Scaling corrected</Hi> — Crit Chance scales <Hi>+0.015%/level</Hi> (was +0.2%), Crit Damage scales <Hi>+0.00375×/level</Hi> with cap <Hi>8.0×</Hi> (was +0.005×/cap 3.0×), Dodge is <Hi>+0.075%/level</Hi> (was +0.1%), Agility gains <Hi>+1 every 14 levels</Hi> (was every 8). All corrected to match true engine values.</Li>
                  <Li><Hi>Combat Skills section added to Guide</Hi> — new ⚡ Combat Skills section documents Rage, Ironskin, Burst, and Overflow with exact formulas: bonus %, duration, Overflow trigger chance and overkill carry mechanics.</Li>
                  <Li><Hi>Bound Gems 🔮 documented in Guide</Hi> — Premium section now explains Bound Gems as the free-to-play earning path: drops from combat kills, field nodes, and Meadow gathering, spendable on the same 16 permanent bonuses as Premium Gems.</Li>
                  <Li><Hi>Bound Gem drop rates reduced ×10</Hi> — combat kill: <Hi>0.0001% → 0.00001%</Hi>; field-node gather and Meadow gather: each reduced by 10× to better balance the F2P progression curve.</Li>
                </Entry>

                <Entry date="Aug 1 2026" title="DB Lock · Hunter Badge · Popup Controls · Layout" tag="Update" tagColor="#34d399">
                  <Li><Hi>🔒 DB Lock button</Hi> added to the combat area (right of kill count) — tap to lock combat onto the current enemy so every respawn stays on the same target. Glows neon green when active; tap again to unlock.</Li>
                  <Li><Hi>+N Lv hunter bonus badge</Hi> — a neon-green <Hi>+N Lv</Hi> badge now appears in the combat header next to the kill counter when your kill-bonus is active (every 500 kills = +1 level on that enemy). Hidden when the bonus is 0.</Li>
                  <Li><Hi>Floating Popups toggle</Hi> added to ⚙ Options — one switch silences all in-game popups: level-up, gather level-up, rare drop, gem drop, craft fail, floating damage numbers, gather floats, and OMEGA/CRIT banners. Persists across sessions.</Li>
                  <Li><Hi>Auto-dismiss popups</Hi> — level-up and gather level-up popup overlays now close on their own after <Hi>20 seconds</Hi> if you don't dismiss them manually.</Li>
                  <Li><Hi>Floating number improvements</Hi> — damage/gather numbers now stagger vertically and spread wider horizontally so rapid hits fan out cleanly instead of stacking in one spot. Restored the bounce-scale animation that was silently overridden by a duplicate CSS rule.</Li>
                  <Li><Hi>Options panel scroll fix</Hi> — the panel now caps at screen height and scrolls, so the Save Game button, Ko-fi link, and Log Out button are always reachable on shorter displays.</Li>
                  <Li><Hi>Sidebar alignment fix</Hi> — the player card in the left sidebar was 34 px shorter than the top bar, causing the nav/combat dividing line to be misaligned. Both are now the same height.</Li>
                </Entry>

                <Entry date="Jul 31 2026" title="Events Tab · Image Coverage · Event Corrections" tag="Update" tagColor="#a78bfa">
                  <Li><Hi>📅 Events tab</Hi> added to the left sidebar — one place to see every server-wide event (Meadow Window, Thursday Crit-Fit, Omega ×10, Personal Boost) with live status, timers, stat breakdowns, and tips.</Li>
                  <Li><Hi>TopBar pills are now clickable</Hi> — tapping any event pill in the header deep-links straight to that event's card in the Events tab.</Li>
                  <Li><Hi>Omega ×10 pill</Hi> in the header now shows the full active-state info (timer + stacks) — the floating banner overlay has been removed.</Li>
                  <Li><Hi>Chat bar glow</Hi> — when World Chat is collapsed and a new message arrives, the chat bar pulses cyan and shows a ● NEW badge until you open it.</Li>
                  <Li><Hi>Meadow event corrected</Hi> — enemies during the Meadow Window are <Hi>weakened to Level 5</Hi> (not a combat-free session). Guide updated to match.</Li>
                  <Li><Hi>Omega ×10 duration corrected</Hi> — the boost lasts <Hi>5 minutes</Hi> from trigger (the Events tab previously showed 30 minutes).</Li>
                  <Li><Hi>Zone 12 full image coverage</Hi> — 10 new portraits added: Grove Sentinel, Ancient Forest Guardian, Peak Sentinel, Ancient Mountain Guardian, Boulder Sentinel, Ancient Quarry Guardian, Fishing Warden, Current Sentinel, Ancient Fishing Guardian, Meadow Colossus. All 18 Meadow enemies now have portraits.</Li>
                  <Li><Hi>Zone 13 full image coverage</Hi> — 12 new portraits added: Whelpling, Dragonkin, Drake Guard, Fire Drake, Frost Drake, Acid Drake, Chaos Drake, Dragon Cultist, Dragon Champion, Ancient Drake, Elder Dragon, Goblin God-Slayer. All Dragon's Lair enemies now have portraits.</Li>
                </Entry>

                <Entry date="Jul 30 2026" title="Enemy Images — Zones 6–12" tag="Content" tagColor="#60a5fa">
                  <Li>Added <Hi>32 new enemy portrait images</Hi> spanning <Hi>Zones 6–12</Hi> — every cross-zone goblin invader, Eclipse Golem variant, and Meadow Guardian now has a full portrait in combat.</Li>
                  <Li><Hi>Zone 6 (Volcanic Crater):</Hi> Void Goblin, Cursed Goblin Lord, Demon Overlord, Void Demon.</Li>
                  <Li><Hi>Zone 7 (Sunken Ruins):</Hi> Chaos Goblin, Goblin Rift Walker.</Li>
                  <Li><Hi>Zone 8 (Cursed Swamp):</Hi> Plague Goblin Titan, Goblin Dreadlord, Infernal King.</Li>
                  <Li><Hi>Zone 9 (Shadow Realm):</Hi> Ancient Goblin Warlord, Goblin Harbinger, Dusk Golem, Void Eclipse Golem.</Li>
                  <Li><Hi>Zone 10 (Crystal Cavern):</Hi> Eclipse Goblin, Goblin Soul Reaper, Shadow Eclipse Golem, Chaos Eclipse Golem.</Li>
                  <Li><Hi>Zone 11 (Sky Fortress):</Hi> Omega Goblin, Omega Goblin Warlord, Ancient Eclipse Golem.</Li>
                  <Li><Hi>Zone 12 (Meadow):</Hi> Forest Sprite, Forest Warden, Stone Sprite, Mountain Warden, Pebble Sprite, Quarry Warden, River Sprite (partial — remaining 10 portraits added Jul 31).</Li>
                </Entry>

                <Entry date="Jul 29 2026" title="Gathering System Deep Improvements" tag="Feature" tagColor="#4ade80">
                  <Li><Hi>Zerk Rush timer fix</Hi> — when a Zerk Rush triggers, the gather interval now correctly drops from <Hi>10 s → 3 s</Hi> for the full 2-minute rush window. Previously the interval stayed at 10 s and only the ×2 yield applied.</Li>
                  <Li><Hi>Gathering Bonuses sidebar</Hi> rebuilt — the right-side Stats panel now shows every active source in three blocks: <Hi>Gear</Hi> (yield / node find / tier luck), <Hi>Gathering Tower per node type</Hi> (Lv × base, level yield, twin %, rush %, rare %), and <Hi>Active Buffs</Hi> (Zerk Rush countdown, Rage Tonic, XP Tonic, Blitz Tonic, Meadow Potion) — the section is hidden when no buffs are active.</Li>
                  <Li><Hi>Decimal display fix</Hi> — all gathering numbers (floating popups, drop feed, session summary total, item quantities) are now capped at 3 decimal places with trailing zeros stripped.</Li>
                  <Li><Hi>Guide expanded</Hi> — the Gathering &amp; Meadow section in the 📘 Guide now documents all 7 yield layers, the full Gathering Tower upgrade table, Field Nodes, XP / level formulas, all three tonic types, gathering gear, and a priority tip list.</Li>
                </Entry>

                <Entry date="Jul 27 2026" title="UI Polish & Number Formatting" tag="Fix" tagColor="#4ade80">
                  <Li><Hi>Floating damage and XP numbers</Hi> now render above every UI panel using a DOM portal — they can never be clipped or hidden behind menus.</Li>
                  <Li>Player-side numbers float on the left of the screen; enemy-side numbers float on the right, with no overlap.</Li>
                  <Li>All numbers across the entire game now display to exactly <Hi>3 decimal places</Hi> for consistency — popups, stat panels, logs, crafting, gathering, and enchanting.</Li>
                  <Li>Popup labels (Level Up, Gather Level Up, Rare Drop, Gem Drop, Craft Fail) bumped from 8–9 px to <Hi>12–13 px</Hi> so they're readable at a glance.</Li>
                  <Li>Dozens of sub-10 px labels in combat cards, chat, save status, and the Zone Tower upgraded to minimum 12 px throughout.</Li>
                </Entry>

                <Entry date="Jul 25 2026" title="Enchanting System" tag="New Feature" tagColor="#c084fc">
                  <Li>Added <Pu>✨ Enchant tab</Pu> to the left sidebar — a dedicated space to fuse gear copies into enchanted items with higher stats.</Li>
                  <Li>Combine <Hi>5 identical copies</Hi> of any crafted gear (same slot, type, tier, and plus level) for a chance to produce a <Pu>+1 enchanted item</Pu>.</Li>
                  <Li>Each <Pu>+1 plus level</Pu> permanently adds <Hi>+5% to all stats</Hi> on that item — a +10 weapon deals 50% more ATK than the base version.</Li>
                  <Li>Success chance ranges from <Hi>25%</Hi> at +0→+1 down to <Hi>2.5%</Hi> at very high plus levels. Your <Pu>Enchanter Level</Pu> adds +0.25% bonus chance per level.</Li>
                  <Li>Enchanted items show a <Pu>+N badge</Pu> in the Inventorium, Stats panel, and Market. Stats scale live in combat — no re-equip needed.</Li>
                  <Li>Enchanted gear can be <Hi>traded and listed on the Market</Hi> as distinct items — a +3 sword and a +0 sword are separate listings.</Li>
                </Entry>

                <Entry date="Jul 25 2026" title="Crafting Tier Gates" tag="New Feature" tagColor="#fb923c">
                  <Li>Gear crafting now has <Hi>tier gates</Hi> — you must craft <Hi>10 copies of Tier N</Hi> before Tier N+1 unlocks for that slot and type.</Li>
                  <Li>Progress is shown directly in the Crafting UI: a <Hi>🔐 lock icon</Hi> with a progress bar (e.g. 7/10) appears on locked tiers.</Li>
                  <Li>Gates are tracked per <Hi>slot × type combination</Hi> — advancing one weapon type doesn't affect others.</Li>
                  <Li>All existing crafted gear counts toward gate progress — your history migrated automatically on load.</Li>
                </Entry>

                <Entry date="Jul 25 2026" title="Enchant Sidebar Tab & Skill Panel" tag="UI" tagColor="#60a5fa">
                  <Li>Enchanting moved out of the Crafting tab sub-nav into its own <Pu>✨ Enchant</Pu> entry in the left sidebar under Gathering.</Li>
                  <Li>Added <Pu>Enchanter Level</Pu> card to the right-side Stats panel under Crafting Skills — shows level badge, bonus chance %, and XP bar.</Li>
                  <Li>Enchanted gear stats display in <Pu>purple</Pu> in the Inventorium with the scaled values (×(1 + plusLevel×0.05)).</Li>
                </Entry>

                <Entry date="Jul 24 2026" title="Enchant Crash Protection" tag="Fix" tagColor="#4ade80">
                  <Li>Enchanting operations are now <Hi>atomic</Hi> — if the browser crashes or the tab closes mid-enchant, <Hi>no items are lost</Hi>.</Li>
                  <Li>The enchant reducer now deducts the 5 source copies and adds the result in a single transaction before any save occurs.</Li>
                  <Li>Added migration to repair any saves that were caught mid-enchant from before this fix.</Li>
                </Entry>

                <Entry date="Jul 2026" title="Crafting Skills & Gear Overhaul" tag="Feature" tagColor="#fb923c">
                  <Li>Each crafting category (Weaponsmith, Armorsmith, Jeweler, Alchemy) now has an <Hi>independent skill level</Hi> that levels up as you craft.</Li>
                  <Li>Higher skill level reduces <Hi>fail chance</Hi> (starts at 25%, reaches 0% at level 251) and increases <Hi>upgrade chance</Hi> (up to 15% at level 301).</Li>
                  <Li>Gear crafting expanded to <Hi>5 slots × 20 types × 20 tiers</Hi> — 2,000 distinct craftable items across Weapon, Armor, Ring, Necklace, and Talisman slots.</Li>
                  <Li>All crafted gear drops into the <Hi>🎒 Inventorium bag</Hi> — equip, lock, dismantle, or sell from there. Equipped gear shows live stat scaling in the Stats panel.</Li>
                  <Li>Added XP Elixirs (5 tiers), Gathering Tonics (5 tiers), Combat Rage Potions, Combat Blitz Potions, Gather Rage Tonics, and Gather Blitz Tonics to the Alchemy section.</Li>
                </Entry>

                <Entry date="Jul 2026" title="Player-to-Player Trading" tag="Feature" tagColor="#fb923c">
                  <Li>Added the <Hi>🤝 Trading tab</Hi> — send real-time trade offers to any online player. Both sides must confirm before items move.</Li>
                  <Li>Tradeable items include materials, potions, gold, T1 base resources (Lumber / Ore / Stone / Fish), and crafted gear (including enchanted items).</Li>
                  <Li>Locked gear cannot be included in a trade offer — unlock it in the Inventorium first.</Li>
                  <Li>Trade history is recorded in the <Hi>📋 Logs → Crafting</Hi> sub-tab.</Li>
                </Entry>

                <Entry date="Jul 2026" title="Player Market" tag="Feature" tagColor="#f87171">
                  <Li>Launched the <Hi>🏬 Player Market</Hi> — list items for other players to buy at a price you set, with no fees or cooldowns.</Li>
                  <Li>Browse by category (All, Materials, Potions, Crafted Gear), see live listings with seller names and prices.</Li>
                  <Li>Place <Hi>buy orders</Hi> for items you need — sellers can fill your order directly from their inventory.</Li>
                  <Li>Listings expire after <Hi>90 days</Hi>; cancel anytime to retrieve your items instantly.</Li>
                </Entry>

                <Entry date="Jul 2026" title="Zone Tower" tag="Feature" tagColor="#38bdf8">
                  <Li>Added the <Hi>🏰 Zone Tower</Hi> — spend field materials in each zone to permanently upgrade XP gain, gold drops, rare enemy spawn rate, and more.</Li>
                  <Li>Upgrades are per-zone and stack indefinitely — the deeper the zone, the rarer the materials required.</Li>
                </Entry>

                <Entry date="Jul 2026" title="Combat & Background Timers" tag="Fix" tagColor="#4ade80">
                  <Li>All combat and event timers moved to a <Hi>Web Worker</Hi> — combat now runs at full speed even when the tab is minimized or the browser is in the background.</Li>
                  <Li>Fixed combat phase getting stuck on reload — transient combat states reset cleanly on game load.</Li>
                </Entry>

                <Entry date="Jun 2026" title="Sky Fortress" tag="Feature" tagColor="#38bdf8">
                  <Li>Unlocked after Zone 11 — build and upgrade the <Hi>🏰 Sky Fortress</Hi> using Wood, Ore, Stone, and Fish gathered from the Meadow.</Li>
                  <Li>Each Fortress level permanently increases ATK and DEF by a flat amount. The Fortress never resets.</Li>
                </Entry>

                <Entry date="Jun 2026" title="The Beyond" tag="Feature" tagColor="#a78bfa">
                  <Li>Added <Hi>🌌 The Beyond</Hi> — an infinite arena where enemies scale with your stats. Build portals to unlock multiple arena variants.</Li>
                  <Li>Beyond enemies drop the same materials as their zone counterparts but scale up faster — ideal for late-game farming.</Li>
                </Entry>

                <Entry date="May 2026" title="The Pit & Souls" tag="Feature" tagColor="#a78bfa">
                  <Li>Added <Hi>💀 The Pit</Hi> — a survival mode pulling enemies from your Hunter's DB. Survive as many waves as possible.</Li>
                  <Li>Soul drops feed the <Hi>Souls tab</Hi> which unlocks passive upgrades. Pit unlocks at Zone 4.</Li>
                </Entry>

                <Entry date="May 2026" title="Titles & Bonding" tag="Feature" tagColor="#fbbf24">
                  <Li>Earn <Hi>🏆 Titles</Hi> by hitting kill milestones, clearing zones, and surviving The Pit.</Li>
                  <Li><Hi>Bonding</Hi> a title for 24 hours activates its bonus permanently — ATK, gold, XP, or crit multipliers depending on the title tier.</Li>
                  <Li>Diamond titles offer up to <Hi>×3 multipliers</Hi> — the most impactful permanent bonuses in the game.</Li>
                </Entry>

              </div>
            </div>
          );
        })()}

        {/* ══════════════════════════════════════════════════════
            🏰 ZONE TOWER TAB
        ════════════════════════════════════════════════════════ */}
        {activeTab === '🏰 Zone Tower' && (() => {
          const { zone, player } = state;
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
        })()}

        {/* ══════════════════════════════════════════════════════
            🌿 GATHERING TOWER TAB
        ════════════════════════════════════════════════════════ */}
        {activeTab === '🌿 Gathering Tower' && (() => {
          const { player } = state;
          // Gathering tower upgrades are stored globally at zoneUpgrades[12]
          const gatherUpgMap = (state.zoneUpgrades ?? {})[12] ?? {};
          const fm = state.fieldMaterials ?? {};
          const mRes = state.meadowResources ?? { forest: 0, mountain: 0, quarry: 0, fishing: 0 };
          const gatherUpgrades = ZONE_TOWER_UPGRADES.filter(u => u.type === 'gather');

          return (
            <div className="flex flex-col gap-0 min-h-full" style={{ background: G.sectionBg }}>
              {/* Header */}
              <div className="flex-shrink-0 px-5 pt-5 pb-3 border-b" style={{ borderColor: 'rgba(74,98,120,0.3)' }}>
                <div className="flex items-center gap-2 mb-1.5">
                  <h2 className="text-2xl font-black tracking-tight" style={{ color: '#4ade80', textShadow: '0 0 16px rgba(74,222,128,0.35)' }}>
                    🌿 Gathering Tower
                  </h2>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
                  Permanent upgrades that affect <span style={{ color: '#4ade80', fontWeight: 700 }}>all gathering nodes in every zone</span>. Purchased with gathered resources and field materials.
                </p>
              </div>

              {/* Upgrade grid */}
              <div className="flex-1 p-4 flex flex-col gap-2 overflow-y-auto">
                {gatherUpgrades.map((upg, idx, arr) => {
                  const showGrpHeader = idx === 0 || upg.group !== arr[idx - 1].group;
                  const grpInfo = showGrpHeader && upg.group ? GATHER_NODE_INFO[upg.group as keyof typeof GATHER_NODE_INFO] : null;
                  const curLevel = (gatherUpgMap[upg.key] ?? 0) as number;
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
                          background: maxed ? 'rgba(74,222,128,0.05)' : G.rowBg,
                          borderColor: maxed ? 'rgba(74,222,128,0.40)' : `${upg.accentColor}33`,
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
                              <span>Current effect: <span style={{ color: upg.accentColor, fontWeight: 800 }}>{upg.effectPerLevel.replace('per level', `×${curLevel}`)}</span></span>
                            ) : (
                              <span style={{ color: G.boneDim }}>Not yet purchased</span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {curLevel > 0 && (() => {
                              const total = towerTotalBonus(upg.effectPerLevel, curLevel);
                              return total ? (
                                <span className="text-base font-black tabular-nums leading-none"
                                  style={{ color: upg.accentColor, textShadow: `0 0 10px ${upg.accentColor}88` }}>
                                  {total}
                                </span>
                              ) : null;
                            })()}
                            {maxed && (
                              <span className="text-xs font-black uppercase tracking-wide px-2.5 py-0.5 rounded-full"
                                style={{ background: 'rgba(74,222,128,0.18)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.4)' }}>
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
                            {/* Buy button — always dispatches to zoneId: 12 (global gathering storage) */}
                            <button
                              disabled={!canAfford}
                              onClick={() => dispatch({ type: 'ZONE_TOWER_UPGRADE', payload: { zoneId: 12, upgradeKey: upg.key } })}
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

              {/* Active upgrades summary footer */}
              {gatherUpgrades.filter(u => (gatherUpgMap[u.key] ?? 0) > 0).length > 0 && (
                <div className="flex-shrink-0 px-5 py-3 border-t" style={{ borderColor: 'rgba(74,98,120,0.25)' }}>
                  <div className="text-[12px] font-black uppercase tracking-widest mb-2" style={{ color: G.boneDim }}>Active globally</div>
                  <div className="flex flex-wrap gap-2">
                    {gatherUpgrades.filter(u => (gatherUpgMap[u.key] ?? 0) > 0).map(u => {
                      const lv = gatherUpgMap[u.key] as number;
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
        })()}

        {/* ── Souls / Pit ─────────────────────────────────── */}
        {activeTab === '💀 Souls' && (() => {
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
        })()}

        {/* ── Status ───────────────────────────────────────── */}
        {activeTab === '📊 Status' && (() => {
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
            <div className="flex flex-col gap-3">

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
          );
        })()}

        {/* ════════════════════════════════════════════════════════
            ⚔ SKILLS TAB
        ════════════════════════════════════════════════════════ */}
        {activeTab === '⚔ Skills' && (() => {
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
        })()}


        {/* ════════════════════════════════════════════════════════
            🏅 BOARDS TAB
        ════════════════════════════════════════════════════════ */}
        {activeTab === '🏅 Boards' && <BoardsTab />}

        {/* ════════════════════════════════════════════════════════
            🏆 TITLES TAB
        ════════════════════════════════════════════════════════ */}
        {activeTab === '🏆 Titles' && (() => {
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
        })()}

        {/* ════════════════════════════════════════════════════════
            💎 PREMIUM TAB
        ════════════════════════════════════════════════════════ */}
        {activeTab === '💎 Premium' && <PremiumTab />}

      </div>

      {hunterTierModal !== null && (
        <HunterDossierModal tidx={hunterTierModal} onClose={() => setHunterTierModal(null)} />
      )}
    </div>
  );
}
