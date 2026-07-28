// ── Gathering Gear — 20 items across 5 slots ─────────────────────────────────
// Items drop at 5% per gather tick from any field node (combat or Meadow).
// They are NOT crafted — purely RNG drops.

import type { GatheringGearSlot, GatheringEquipment } from './types';

export type { GatheringGearSlot };

export interface GatheringGearDef {
  id: string;
  slot: GatheringGearSlot;
  name: string;
  emoji: string;
  rarity: 'uncommon' | 'rare' | 'epic' | 'legendary';
  color: string;
  /** Additive % yield per tick (5 = +5% gathered per tick) */
  yieldPct: number;
  /** Relative % node-find bonus (10 = spawn chance ×1.10) */
  nodeFindPct: number;
  /** Tier-luck percentage (8 = +0.008 rarityBonus in rollFieldNodeTier) */
  tierPct: number;
}

// ── 20 items: 4 per slot ─────────────────────────────────────────────────────

export const GATHERING_GEAR: GatheringGearDef[] = [
  // ── TOOLS (weapon slot) ─── primary: yield bonus ─────────────────────────
  {
    id: 'crude_harvest_pick',
    slot: 'tool', name: "Crude Harvest Pick", emoji: '🪓',
    rarity: 'uncommon', color: '#4ade80',
    yieldPct: 5, nodeFindPct: 0, tierPct: 0,
  },
  {
    id: 'iron_forager_blade',
    slot: 'tool', name: "Iron Forager's Blade", emoji: '⚒️',
    rarity: 'rare', color: '#60a5fa',
    yieldPct: 8, nodeFindPct: 5, tierPct: 0,
  },
  {
    id: 'runic_reaper_axe',
    slot: 'tool', name: "Runic Reaper's Axe", emoji: '🔱',
    rarity: 'epic', color: '#a78bfa',
    yieldPct: 12, nodeFindPct: 10, tierPct: 0,
  },
  {
    id: 'celestial_scythe',
    slot: 'tool', name: "Celestial Scythe", emoji: '🌙',
    rarity: 'legendary', color: '#fde047',
    yieldPct: 20, nodeFindPct: 15, tierPct: 0,
  },

  // ── ARMOR ─── primary: yield + node find ──────────────────────────────────
  {
    id: 'foragers_tunic',
    slot: 'armor', name: "Forager's Tunic", emoji: '🥼',
    rarity: 'uncommon', color: '#4ade80',
    yieldPct: 5, nodeFindPct: 0, tierPct: 0,
  },
  {
    id: 'wildstrider_cloak',
    slot: 'armor', name: "Wildstrider Cloak", emoji: '🧥',
    rarity: 'rare', color: '#60a5fa',
    yieldPct: 8, nodeFindPct: 5, tierPct: 0,
  },
  {
    id: 'earthbound_mantle',
    slot: 'armor', name: "Earthbound Mantle", emoji: '🪬',
    rarity: 'epic', color: '#a78bfa',
    yieldPct: 12, nodeFindPct: 8, tierPct: 0,
  },
  {
    id: 'gatherer_regalia',
    slot: 'armor', name: "Ancient Gatherer's Regalia", emoji: '✨',
    rarity: 'legendary', color: '#fde047',
    yieldPct: 20, nodeFindPct: 12, tierPct: 0,
  },

  // ── RING ─── mixed yield / node-find / tier ───────────────────────────────
  {
    id: 'ring_of_abundance',
    slot: 'ring', name: "Ring of Abundance", emoji: '💚',
    rarity: 'uncommon', color: '#4ade80',
    yieldPct: 5, nodeFindPct: 0, tierPct: 0,
  },
  {
    id: 'nodeseeker_band',
    slot: 'ring', name: "Node-Seeker's Band", emoji: '🔵',
    rarity: 'rare', color: '#60a5fa',
    yieldPct: 0, nodeFindPct: 10, tierPct: 0,
  },
  {
    id: 'verdant_fortune_ring',
    slot: 'ring', name: "Verdant Fortune Ring", emoji: '🍃',
    rarity: 'epic', color: '#a78bfa',
    yieldPct: 8, nodeFindPct: 0, tierPct: 8,
  },
  {
    id: 'titan_harvest_loop',
    slot: 'ring', name: "Titan's Harvest Loop", emoji: '🌟',
    rarity: 'legendary', color: '#fde047',
    yieldPct: 10, nodeFindPct: 10, tierPct: 10,
  },

  // ── NECKLACE ─── primary: node find + tier luck ───────────────────────────
  {
    id: 'woodsmans_pendant',
    slot: 'necklace', name: "Woodsman's Pendant", emoji: '🌲',
    rarity: 'uncommon', color: '#4ade80',
    yieldPct: 0, nodeFindPct: 5, tierPct: 0,
  },
  {
    id: 'lode_seekers_chain',
    slot: 'necklace', name: "Lode-Seeker's Chain", emoji: '⛓️',
    rarity: 'rare', color: '#60a5fa',
    yieldPct: 0, nodeFindPct: 10, tierPct: 0,
  },
  {
    id: 'deep_roots_necklace',
    slot: 'necklace', name: "Necklace of Deep Roots", emoji: '🌿',
    rarity: 'epic', color: '#a78bfa',
    yieldPct: 0, nodeFindPct: 8, tierPct: 8,
  },
  {
    id: 'oracle_amulet',
    slot: 'necklace', name: "Oracle's Gathering Amulet", emoji: '🔮',
    rarity: 'legendary', color: '#fde047',
    yieldPct: 0, nodeFindPct: 15, tierPct: 12,
  },

  // ── TALISMAN ─── primary: tier luck ──────────────────────────────────────
  {
    id: 'harvest_talisman',
    slot: 'talisman', name: "Talisman of the Harvest", emoji: '🍀',
    rarity: 'uncommon', color: '#4ade80',
    yieldPct: 0, nodeFindPct: 0, tierPct: 5,
  },
  {
    id: 'earthspeaker_token',
    slot: 'talisman', name: "Earthspeaker's Token", emoji: '🌍',
    rarity: 'rare', color: '#60a5fa',
    yieldPct: 5, nodeFindPct: 0, tierPct: 8,
  },
  {
    id: 'vein_touched_relic',
    slot: 'talisman', name: "Vein-Touched Relic", emoji: '💎',
    rarity: 'epic', color: '#a78bfa',
    yieldPct: 8, nodeFindPct: 0, tierPct: 12,
  },
  {
    id: 'confluence_medallion',
    slot: 'talisman', name: "Confluence Medallion", emoji: '⭐',
    rarity: 'legendary', color: '#fde047',
    yieldPct: 10, nodeFindPct: 10, tierPct: 15,
  },
];

export const GATHERING_GEAR_BY_ID: Record<string, GatheringGearDef> =
  Object.fromEntries(GATHERING_GEAR.map(g => [g.id, g]));

export const GATHERING_GEAR_BY_SLOT: Record<GatheringGearSlot, GatheringGearDef[]> = {
  tool:     GATHERING_GEAR.filter(g => g.slot === 'tool'),
  armor:    GATHERING_GEAR.filter(g => g.slot === 'armor'),
  ring:     GATHERING_GEAR.filter(g => g.slot === 'ring'),
  necklace: GATHERING_GEAR.filter(g => g.slot === 'necklace'),
  talisman: GATHERING_GEAR.filter(g => g.slot === 'talisman'),
};

export const GATHER_GEAR_RARITY_COLOR: Record<string, string> = {
  uncommon:  '#4ade80',
  rare:      '#60a5fa',
  epic:      '#a78bfa',
  legendary: '#fde047',
};

/**
 * Drop-weight per rarity tier.
 * Each tier up applies 5% more reduction than the previous step;
 * legendary is capped at 90% less than uncommon (weight 10 vs 100).
 *
 *   uncommon : 100  (base)
 *   rare     :  95  (−5 % from base)
 *   epic     :  90  (−10 % from base, 5 % more reduction than the previous step)
 *   legendary:  10  (−90 % from base)
 */
export const GATHER_GEAR_RARITY_WEIGHT: Record<GatheringGearDef['rarity'], number> = {
  uncommon:  100,
  rare:       95,
  epic:       90,
  legendary:  10,
};

/**
 * Weighted-random selection of a gathering gear piece.
 * Higher-rarity items drop progressively less often according to
 * GATHER_GEAR_RARITY_WEIGHT; legendary items are 90 % rarer than uncommon.
 */
export function rollRandomGatheringGear(): GatheringGearDef {
  const totalWeight = GATHERING_GEAR.reduce((sum, g) => sum + GATHER_GEAR_RARITY_WEIGHT[g.rarity], 0);
  let roll = Math.random() * totalWeight;
  for (const g of GATHERING_GEAR) {
    roll -= GATHER_GEAR_RARITY_WEIGHT[g.rarity];
    if (roll <= 0) return g;
  }
  return GATHERING_GEAR[GATHERING_GEAR.length - 1];
}

/** Human-readable bonus string for a gear item, optionally factoring in plusLevel */
export function gatherGearBonusLabel(def: GatheringGearDef, plusLevel = 0): string {
  const mult = 1 + plusLevel * 0.05;
  const parts: string[] = [];
  if (def.yieldPct)    parts.push(`+${(def.yieldPct * mult).toFixed(3).replace(/\.?0+$/, '')}% yield`);
  if (def.nodeFindPct) parts.push(`+${(def.nodeFindPct * mult).toFixed(3).replace(/\.?0+$/, '')}% node find`);
  if (def.tierPct)     parts.push(`+${(def.tierPct * mult).toFixed(3).replace(/\.?0+$/, '')}% tier luck`);
  return parts.join(' · ') || '—';
}

// ── Item key helpers (used by market + trade, mirrors craftingData's gearItemKey) ──

/** Canonical key for a gathering gear item in market / trade / inventory. */
export function gatherGearItemKey(id: string, plusLevel: number): string {
  return plusLevel > 0 ? `gather_gear:${id}:${plusLevel}` : `gather_gear:${id}`;
}

/** Parses a gather_gear key back to { id, plusLevel }, or returns null. */
export function parseGatherGearKey(key: string): { id: string; plusLevel: number } | null {
  if (!key.startsWith('gather_gear:')) return null;
  const rest = key.slice('gather_gear:'.length);
  const lastColon = rest.lastIndexOf(':');
  if (lastColon < 0) return { id: rest, plusLevel: 0 };
  const maybePl = parseInt(rest.slice(lastColon + 1), 10);
  if (!Number.isFinite(maybePl) || maybePl < 0) return { id: rest, plusLevel: 0 };
  return { id: rest.slice(0, lastColon), plusLevel: maybePl };
}

/**
 * Compute aggregated gathering bonuses from an equipped set.
 * Each +1 enchant level adds +5% to all bonuses on that item (same as combat gear).
 * Returns multipliers ready for direct use in game logic.
 */
export function computeGatheringBonuses(equipment: GatheringEquipment): {
  /** Multiply finalAmount by this (1.0 = no bonus) */
  yieldMult: number;
  /** Multiply spawn-chance by this (1.0 = no bonus) */
  nodeFindMult: number;
  /** Add to rarityBonus in rollFieldNodeTier (0 = no bonus) */
  tierBonus: number;
} {
  let totalYield    = 0;
  let totalNodeFind = 0;
  let totalTier     = 0;
  for (const equippedItem of Object.values(equipment) as ({ id: string; plusLevel: number } | undefined)[]) {
    if (!equippedItem) continue;
    const def = GATHERING_GEAR_BY_ID[equippedItem.id];
    if (!def) continue;
    const mult = 1 + (equippedItem.plusLevel ?? 0) * 0.05;
    totalYield    += def.yieldPct    * mult;
    totalNodeFind += def.nodeFindPct * mult;
    totalTier     += def.tierPct     * mult;
  }
  return {
    yieldMult:    1 + totalYield    / 100,
    nodeFindMult: 1 + totalNodeFind / 100,
    tierBonus:    totalTier * 0.001,
  };
}
