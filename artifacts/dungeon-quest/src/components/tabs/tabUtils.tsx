import { useRef } from 'react';
import { ZONE_ENEMIES, FIELD_DROP_BY_KEY } from '@/game/data';
import { MATERIAL_BY_ID } from '@/game/craftingData';
import { fmtN } from '@/lib/utils';

/* ── Gothic Iron Palette ──────────────────────────────────────────────────── */
export const G = {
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

export const ENEMY_ZONE_MAP: Record<string, number> = (() => {
  const map: Record<string, number> = {};
  Object.entries(ZONE_ENEMIES).forEach(([zoneId, enemies]) => {
    enemies.forEach(e => { if (!(e.name in map)) map[e.name] = Number(zoneId); });
  });
  return map;
})();

/* ── chip ─────────────────────────────────────────────────────────── */
export function Chip({ active, onClick, children, title }: { active: boolean; onClick: () => void; children: React.ReactNode; title?: string }) {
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
export function nodeAttunementBonus(lv: number): number {
  if (lv <= 0) return 0;
  const fullTiers = Math.floor(lv / 100);
  const remainder = lv % 100;
  return (fullTiers > 0 ? 0.4 * (Math.pow(1.25, fullTiers) - 1) : 0)
       + 0.001 * Math.pow(1.25, fullTiers) * remainder;
}

/** Node Rarity scaling: +0.15%/level base, ×1.20 every 100 levels */
export function nodeRarityBonusFn(lv: number): number {
  if (lv <= 0) return 0;
  const fullTiers = Math.floor(lv / 100);
  const remainder = lv % 100;
  return (fullTiers > 0 ? 0.75 * (Math.pow(1.2, fullTiers) - 1) : 0)
       + 0.0015 * Math.pow(1.2, fullTiers) * remainder;
}

/** Node Fortification scaling: +1 attempt/level base, ×1.20 every 100 levels */
export function nodeFortBonusFn(lv: number): number {
  if (lv <= 0) return 0;
  const fullTiers = Math.floor(lv / 100);
  const remainder = lv % 100;
  return Math.round(
    (fullTiers > 0 ? 500 * (Math.pow(1.2, fullTiers) - 1) : 0)
    + Math.pow(1.2, fullTiers) * remainder
  );
}

export function towerTotalBonus(effectPerLevel: string, curLevel: number): string {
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
export const BASE = import.meta.env.BASE_URL;

/* ── base resource key → meadowResources field ───────────────────── */
// rough_lumber/iron_chunk/common_stone/river_fish live in state.meadowResources,
// not state.fieldMaterials.  Use this helper everywhere we check "have" qty.
export const BASE_RES_TO_MEADOW: Record<string, 'forest'|'mountain'|'quarry'|'fishing'> = {
  rough_lumber: 'forest', iron_chunk: 'mountain', common_stone: 'quarry', river_fish: 'fishing',
};
export function getMatHave(
  key: string,
  fm: Record<string, number>,
  mr: { forest: number; mountain: number; quarry: number; fishing: number },
): number {
  const mk = BASE_RES_TO_MEADOW[key];
  // Combine both pools: field combat drops (fieldMaterials) + meadow gathering (meadowResources)
  return mk !== undefined ? (fm[key] ?? 0) + (mr[mk] ?? 0) : (fm[key] ?? 0);
}

/* ── shop item ────────────────────────────────────────────────────── */
export function ShopItem({ emoji, name, sub, cost, canAfford, maxed, onClick, image, accentHex = '#f59e0b', currentName }: {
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
export function BoardCard({ icon, label, value, sub, color: _color, glow: _glow }: { icon: string; label: string; value: string; sub?: string; color: string; glow: string }) {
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

export function timeAgo(iso: string): string {
  const secs = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (secs < 60) return 'just now';
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export type BoardSort = 'kills' | 'level' | 'zone' | 'gather';

export const GATHER_LABEL: Record<string, string> = {
  forest: 'Forestry', mountain: 'Mining', quarry: 'Quarrying', fishing: 'Fishing',
};

export function fmtGather(skill: string, level: number): string {
  return level > 1 ? `${GATHER_LABEL[skill] ?? skill} Lv.${level}` : '—';
}

/* ── CraftingTab ──────────────────────────────────────────────────── */
export function fmtPotionCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
  return `${s}s`;
}

export const PURCHASE_ACTIONS = new Set([
  // Shop purchases
  'BUY_WEAPON','BUY_ARMOR','BUY_ACCESSORY','BUY_POTION','BUY_PIT_CRYSTAL',
  'BUY_ZERK_POTION','UPGRADE_POTIONS','BUY_FOUNDATION_STONE',
  // Zone / tower / pit
  'BUILD_PORTAL','ZONE_TOWER_UPGRADE','UNLOCK_ZONE','PIT_START',
  // Crafting — combat gear & consumables
  'CRAFT_COMBAT_GEAR','CRAFT_XP_POTION','USE_XP_POTION',
  'CRAFT_COMBAT_RAGE','CRAFT_COMBAT_BLITZ','USE_COMBAT_RAGE','USE_COMBAT_BLITZ',
  // Crafting — gathering gear & consumables
  'CRAFT_GATHER_POTION','USE_GATHER_POTION',
  'CRAFT_GATHER_RAGE','CRAFT_GATHER_BLITZ','USE_GATHER_RAGE','USE_GATHER_BLITZ',
  // Meadow potion
  'CRAFT_MEADOW_POTION',
  // Gear management (equip, dismantle, sell, lock, sets)
  'EQUIP_CRAFTED_ITEM','UNEQUIP_CRAFTED_ITEM',
  'EQUIP_GATHER_GEAR','UNEQUIP_GATHER_GEAR',
  'DISMANTLE_GEAR','NPC_SELL_GEAR','TOGGLE_GEAR_LOCK',
  'SAVE_GEAR_SET','LOAD_GEAR_SET','DELETE_GEAR_SET',
  // Enchanting
  'ENCHANT_GEAR','ENCHANT_GATHER_GEAR',
  // Sky Fortress
  'UPGRADE_SKY_FORTRESS',
  // Skills / combat upgrades
  'UPGRADE_RAGE','UPGRADE_IRONSKIN','UPGRADE_BURST',
  // Mastery & titles
  'ALLOCATE_MASTERY_MARK','EQUIP_TITLE','UNEQUIP_TITLE','SET_DISPLAY_TITLE',
  // Market
  'MARKET_LIST_ITEM','MARKET_BUY_ITEM','MARKET_PLACE_BUY_ORDER',
  'MARKET_CANCEL_BUY_ORDER','MARKET_FILL_BUY_ORDER',
  // Trading
  'TRADE_DEDUCT_ITEMS','TRADE_RECEIVE_ITEMS',
  // Gems & premium
  'SET_GEM_BONUSES','ADD_BOUND_GEMS',
  // Settings that affect gameplay
  'SET_AUTO_POTION','SET_AUTO_POTION_ORDER','SET_AUTO_POTION_THRESHOLD','SET_POTION_TIER',
  // Gathering completions (materials / XP gained)
  'COMPLETE_GATHER','FIELD_NODE_GATHER',
]);

// ── Gear crafting helpers ────────────────────────────────────────────────────

export function fmtStatValue(key: string, val: number): string {
  if (['critChance','critDamage','xpBonus','goldBonus','dodge','healOnKill'].includes(key)) {
    return `+${(val * 100).toFixed(3).replace(/\.?0+$/, '')}%`;
  }
  return `+${fmtN(Math.round(val))}`;
}

export const STAT_LABEL: Record<string, string> = {
  atk: '⚔️ ATK', def: '🛡️ DEF', hp: '❤️ HP',
  critChance: '🎯 Crit', critDamage: '💥 Crit Dmg',
  xpBonus: '⭐ XP', goldBonus: '💰 Gold',
  dodge: '💨 Dodge', healOnKill: '💚 Heal/Kill',
};

export const TIER_LABEL_ROM = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'];

export const MAT_RARITY_COL: Record<string, string> = {
  common: G.boneDim, uncommon: '#4ade80', rare: '#60a5fa', epic: '#a78bfa', legendary: '#f59e0b',
};

/** Unified mat info lookup — handles both combat drops (MATERIAL_BY_ID) and gather drops (FIELD_DROP_BY_KEY). */
export function resolveMatInfo(id: string): { name: string; emoji: string; rarity: string; zone: number | null; description: string } | null {
  const cm = MATERIAL_BY_ID[id];
  if (cm) return { name: cm.name, emoji: cm.emoji, rarity: cm.rarity, zone: cm.zone, description: cm.description };
  const fd = FIELD_DROP_BY_KEY[id];
  if (!fd) return null;
  return { name: fd.label, emoji: fd.emoji, rarity: fd.rarity, zone: null, description: `A ${fd.rarity} gather drop.` };
}

// ── Material ingredient row ───────────────────────────────────────────────────

export function MatIngredientRow({ materialId, qty, fm, mr }: { materialId: string; qty: number; fm: Record<string, number>; mr?: { forest: number; mountain: number; quarry: number; fishing: number } }) {
  const mat = resolveMatInfo(materialId);
  const have = getMatHave(materialId, fm, mr ?? { forest: 0, mountain: 0, quarry: 0, fishing: 0 });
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

export function PotIngChip({ materialId, qty, fm, mr }: { materialId: string; qty: number; fm: Record<string, number>; mr?: { forest: number; mountain: number; quarry: number; fishing: number } }) {
  const mat = resolveMatInfo(materialId);
  const have = getMatHave(materialId, fm, mr ?? { forest: 0, mountain: 0, quarry: 0, fishing: 0 });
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
