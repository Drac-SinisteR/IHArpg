import { useState, useRef, useEffect } from 'react';
import { useGame } from '@/game/useGame';
import { FIELD_NODE_DROPS, FIELD_DROP_RATES, GATHER_NODE_INFO, GOBLIN_BLOOD_BY_KEY, DEMON_BLOOD_BY_KEY, OCULUS_BY_KEY, MEADOW_POTION_ITEM_BY_KEY, POTION_TIERS, type GatherNodeKey, type FieldDropItem } from '@/game/data';
import { CRAFTING_MATERIALS, getGearDef, gearGoldValue, type CraftedGearSlot } from '@/game/craftingData';
import type { CraftedBagItem } from '@/game/types';
import { fmtN } from '@/lib/utils';

const NODE_KEYS: GatherNodeKey[] = ['forest', 'mountain', 'quarry', 'fishing'];

// ── Crafted Gear Section ─────────────────────────────────────────────────────

const SLOT_ORDER: CraftedGearSlot[] = ['weapon', 'armor', 'ring', 'necklace', 'talisman'];

const SLOT_META: Record<CraftedGearSlot, { label: string; emoji: string; color: string }> = {
  weapon:   { label: 'Weapon',   emoji: '⚔️',  color: '#fb923c' },
  armor:    { label: 'Armor',    emoji: '🛡️',  color: '#60a5fa' },
  ring:     { label: 'Ring',     emoji: '💍',  color: '#a78bfa' },
  necklace: { label: 'Necklace', emoji: '📿',  color: '#f472b6' },
  talisman: { label: 'Talisman', emoji: '🔮',  color: '#34d399' },
};

const STAT_LABEL_INV: Record<string, string> = {
  atk: 'ATK', def: 'DEF', hp: 'HP',
  critChance: 'Crit%', critDamage: 'CritDmg',
  xpBonus: 'XP%', goldBonus: 'Gold%',
  dodge: 'Dodge%', healOnKill: 'Lifesteal',
};

const TIER_ROM_INV = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'];

function fmtStatInv(key: string, val: number): string {
  if (['critChance','critDamage','xpBonus','goldBonus','dodge','healOnKill'].includes(key)) {
    const pct = val * 100;
    const rounded = Math.round(pct);
    return `+${rounded > 0 ? rounded : pct.toFixed(1)}%`;
  }
  return `+${fmtN(Math.round(val))}`;
}

function getPrimaryStatPower(def: ReturnType<typeof getGearDef>): number {
  if (!def) return 0;
  if (def.stats.atk) return def.stats.atk;
  if (def.stats.def) return def.stats.def;
  if (def.stats.hp) return def.stats.hp;
  const vals = Object.values(def.stats).filter((v): v is number => typeof v === 'number');
  return vals[0] ?? 0;
}

const SORT_OPTIONS = [
  { id: 'slot',      label: 'By Slot' },
  { id: 'tier-desc', label: 'Tier ↓' },
  { id: 'tier-asc',  label: 'Tier ↑' },
  { id: 'name',      label: 'A–Z' },
  { id: 'power',     label: 'Power' },
];

type PendingKey = string; // `${slot}:${typeId}:${tier}`
type PendingAction = 'dismantle' | 'npc_sell';

function CraftedGearSection({
  bag, equipped, dispatch,
}: {
  bag: CraftedBagItem[];
  equipped: Record<string, { typeId: string; tier: number } | undefined>;
  dispatch: (a: any) => void;
}) {
  const [sort, setSort]       = useState<string>('slot');
  const [slotFilter, setSlotFilter] = useState<string>('all');
  const [pending, setPending] = useState<Record<PendingKey, PendingAction | undefined>>({});
  const timers = useRef<Record<PendingKey, ReturnType<typeof setTimeout>>>({});

  const arm = (key: PendingKey, action: PendingAction) => {
    clearTimeout(timers.current[key]);
    setPending(p => ({ ...p, [key]: action }));
    timers.current[key] = setTimeout(() => {
      setPending(p => { const n = { ...p }; delete n[key]; return n; });
    }, 3000);
  };
  const disarm = (key: PendingKey) => {
    clearTimeout(timers.current[key]);
    setPending(p => { const n = { ...p }; delete n[key]; return n; });
  };

  useEffect(() => () => { Object.values(timers.current).forEach(clearTimeout); }, []);

  const filtered = slotFilter === 'all' ? bag : bag.filter(b => b.slot === slotFilter);

  const enriched = filtered.map(b => {
    const def = getGearDef(b.slot, b.typeId, b.tier);
    const isEquipped = equipped[b.slot]?.typeId === b.typeId && equipped[b.slot]?.tier === b.tier;
    return { ...b, def, isEquipped, locked: b.locked ?? false };
  }).filter(e => e.def != null);

  const sorted = [...enriched].sort((a, b) => {
    switch (sort) {
      case 'slot': {
        const si = SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot);
        return si !== 0 ? si : b.tier - a.tier;
      }
      case 'tier-desc': return b.tier - a.tier;
      case 'tier-asc':  return a.tier - b.tier;
      case 'name':      return (a.def?.name ?? '').localeCompare(b.def?.name ?? '');
      case 'power':     return getPrimaryStatPower(b.def) - getPrimaryStatPower(a.def);
      default: return 0;
    }
  });

  const totalItems    = bag.reduce((s, b) => s + b.qty, 0);
  const equippedCount = Object.values(equipped).filter(Boolean).length;

  return (
    <div className="rounded-xl p-3" style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(251,146,60,0.2)' }}>

      {/* Header */}
      <div className="flex items-center gap-2 mb-2.5">
        <span className="text-base leading-none">⚒️</span>
        <span className="text-sm font-black uppercase tracking-widest" style={{ color: '#fb923c' }}>Crafted Gear</span>
        <div className="ml-auto flex items-center gap-1.5">
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
            style={{ background: 'rgba(251,146,60,0.12)', color: '#fb923c' }}>
            {totalItems} item{totalItems !== 1 ? 's' : ''}
          </span>
          {equippedCount > 0 && (
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
              style={{ background: 'rgba(74,222,128,0.12)', color: '#4ade80' }}>
              {equippedCount} eq
            </span>
          )}
        </div>
      </div>

      {/* Slot filter + Sort on same row */}
      <div className="flex gap-1.5 flex-wrap mb-2">
        {(['all', ...SLOT_ORDER] as const).map(s => {
          const active = slotFilter === s;
          const meta = s === 'all'
            ? { emoji: '⚡', label: 'All', color: '#e2e8f0' }
            : SLOT_META[s];
          return (
            <button key={s}
              onClick={() => setSlotFilter(s)}
              className="px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all active:scale-95"
              style={active ? {
                background: `${meta.color}25`, color: meta.color,
                border: `1px solid ${meta.color}60`,
              } : {
                background: 'rgba(30,41,59,0.6)', color: '#94a3b8',
                border: '1px solid rgba(51,65,85,0.4)', cursor: 'pointer',
              }}>
              {meta.emoji} {meta.label}
            </button>
          );
        })}
        <div className="ml-auto flex gap-1 items-center">
          {SORT_OPTIONS.map(({ id, label }) => (
            <button key={id}
              onClick={() => setSort(id)}
              className="px-1.5 py-0.5 rounded text-[9px] font-bold transition-all active:scale-95"
              style={sort === id ? {
                background: 'rgba(99,102,241,0.2)', color: '#818cf8',
                border: '1px solid rgba(99,102,241,0.45)',
              } : {
                background: 'rgba(30,41,59,0.5)', color: '#64748b',
                border: '1px solid rgba(51,65,85,0.35)', cursor: 'pointer',
              }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Items */}
      {sorted.length === 0 ? (
        <div className="text-xs italic px-1 py-2" style={{ color: '#475569' }}>
          {bag.length === 0
            ? 'No gear crafted yet — craft items in the Crafting tab and they appear here'
            : 'No items in this slot'}
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {sorted.map(({ slot, typeId, tier, qty, def, isEquipped, locked }) => {
            if (!def) return null;
            const slotMeta  = SLOT_META[slot];
            const statsEntries = Object.entries(def.stats).filter(([, v]) => v && (v as number) !== 0);
            const itemKey: PendingKey = `${slot}:${typeId}:${tier}`;
            const pendingAction = pending[itemKey];
            const npcGold = Math.round(gearGoldValue(tier) * 0.30);
            const canAct = !isEquipped && !locked;
            return (
              <div key={`${slot}-${typeId}-${tier}`}
                className="px-2.5 py-2 rounded-xl"
                style={{
                  background: isEquipped ? 'rgba(74,222,128,0.05)' : locked ? 'rgba(251,191,36,0.04)' : 'rgba(15,23,42,0.85)',
                  border: `1px solid ${isEquipped ? 'rgba(74,222,128,0.35)' : locked ? 'rgba(251,191,36,0.3)' : 'rgba(51,65,85,0.4)'}`,
                }}>
                {/* Main row */}
                <div className="flex items-center gap-2">
                  <span className="text-xl leading-none flex-shrink-0"
                    style={{ filter: isEquipped ? 'drop-shadow(0 0 6px #4ade80)' : 'none' }}>
                    {def.emoji}
                  </span>
                  <div className="flex-1 min-w-0">
                    {/* Name + tier + slot badges */}
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-xs font-black leading-tight"
                        style={{ color: isEquipped ? '#4ade80' : '#f1f5f9' }}>
                        {def.name}
                      </span>
                      <span className="text-[9px] font-black px-1 py-0.5 rounded"
                        style={{ background: 'rgba(251,146,60,0.15)', color: '#fb923c' }}>
                        T{tier} {TIER_ROM_INV[tier - 1]}
                      </span>
                      <span className="text-[9px] font-bold px-1 py-0.5 rounded"
                        style={{ background: `${slotMeta.color}18`, color: slotMeta.color }}>
                        {slotMeta.emoji} {slotMeta.label}
                      </span>
                      {isEquipped && (
                        <span className="text-[9px] font-black px-1 py-0.5 rounded"
                          style={{ background: 'rgba(74,222,128,0.15)', color: '#4ade80' }}>
                          ✓ Eq
                        </span>
                      )}
                      {locked && (
                        <span className="text-[9px] font-black px-1 py-0.5 rounded"
                          style={{ background: 'rgba(251,191,36,0.15)', color: '#fbbf24' }}>
                          🔒
                        </span>
                      )}
                      {qty > 1 && (
                        <span className="text-[9px] font-black px-1 py-0.5 rounded"
                          style={{ background: 'rgba(148,163,184,0.12)', color: '#cbd5e1' }}>
                          ×{qty}
                        </span>
                      )}
                    </div>
                    {/* Stats inline */}
                    <div className="flex flex-wrap gap-1 mt-1">
                      {statsEntries.slice(0, 4).map(([k, v]) => (
                        <span key={k} className="text-[9px] font-semibold px-1 py-0.5 rounded-full"
                          style={{ background: 'rgba(251,146,60,0.09)', color: '#fdba74' }}>
                          {STAT_LABEL_INV[k] ?? k} {fmtStatInv(k, v as number)}
                        </span>
                      ))}
                      {statsEntries.length > 4 && (
                        <span className="text-[9px] font-semibold px-1 py-0.5 rounded-full"
                          style={{ background: 'rgba(99,102,241,0.1)', color: '#818cf8' }}>
                          +{statsEntries.length - 4}
                        </span>
                      )}
                    </div>
                  </div>
                  {/* Action buttons — compact column */}
                  <div className="flex-shrink-0 flex flex-col gap-1 items-end">
                    {isEquipped ? (
                      <button
                        onClick={() => dispatch({ type: 'UNEQUIP_CRAFTED_ITEM', payload: { slot } })}
                        className="text-[10px] font-black px-2 py-1 rounded-lg transition-all active:scale-95"
                        style={{
                          background: 'rgba(74,222,128,0.1)', color: '#4ade80',
                          border: '1px solid rgba(74,222,128,0.3)', cursor: 'pointer',
                        }}>
                        Unequip
                      </button>
                    ) : (
                      <button
                        onClick={() => dispatch({ type: 'EQUIP_CRAFTED_ITEM', payload: { slot, typeId, tier } })}
                        className="text-[10px] font-black px-2 py-1 rounded-lg transition-all active:scale-95"
                        style={{
                          background: 'linear-gradient(135deg, #c2410c, #fb923c)',
                          color: '#fff', cursor: 'pointer',
                          boxShadow: '0 0 10px rgba(251,146,60,0.3)',
                        }}>
                        Equip
                      </button>
                    )}
                    <button
                      onClick={() => { disarm(itemKey); dispatch({ type: 'TOGGLE_GEAR_LOCK', payload: { slot, typeId, tier } }); }}
                      title={locked ? 'Unlock' : 'Lock'}
                      className="text-[10px] font-bold px-1.5 py-0.5 rounded transition-all active:scale-95"
                      style={locked ? {
                        background: 'rgba(251,191,36,0.15)', color: '#fbbf24',
                        border: '1px solid rgba(251,191,36,0.4)', cursor: 'pointer',
                      } : {
                        background: 'rgba(30,41,59,0.6)', color: '#64748b',
                        border: '1px solid rgba(51,65,85,0.4)', cursor: 'pointer',
                      }}>
                      {locked ? '🔒' : '🔓'}
                    </button>
                  </div>
                </div>

                {/* Dismantle / NPC Sell — only when actionable */}
                {canAct && (
                  <div className="flex gap-1.5 pt-1.5 mt-1 border-t border-white/5">
                    {pendingAction === 'dismantle' ? (
                      <div className="flex gap-1 flex-1">
                        <button
                          onClick={() => { disarm(itemKey); dispatch({ type: 'DISMANTLE_GEAR', payload: { slot, typeId, tier } }); }}
                          className="flex-1 text-[10px] font-black px-2 py-1 rounded-lg transition-all active:scale-95"
                          style={{ background: 'rgba(239,68,68,0.2)', color: '#f87171', border: '1px solid rgba(239,68,68,0.5)', cursor: 'pointer' }}>
                          ✓ Confirm Dismantle
                        </button>
                        <button onClick={() => disarm(itemKey)}
                          className="text-[10px] font-bold px-2 py-1 rounded-lg"
                          style={{ background: 'rgba(30,41,59,0.6)', color: '#64748b', border: '1px solid rgba(51,65,85,0.4)', cursor: 'pointer' }}>
                          ✕
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => arm(itemKey, 'dismantle')}
                        title="Returns 38% of crafting materials"
                        className="flex-1 text-[10px] font-bold px-2 py-1 rounded-lg transition-all active:scale-95"
                        style={{ background: 'rgba(30,41,59,0.6)', color: '#94a3b8', border: '1px solid rgba(51,65,85,0.4)', cursor: 'pointer' }}>
                        🔨 Dismantle <span style={{ color: '#64748b' }}>(38%)</span>
                      </button>
                    )}

                    {pendingAction === 'npc_sell' ? (
                      <div className="flex gap-1 flex-1">
                        <button
                          onClick={() => { disarm(itemKey); dispatch({ type: 'NPC_SELL_GEAR', payload: { slot, typeId, tier } }); }}
                          className="flex-1 text-[10px] font-black px-2 py-1 rounded-lg transition-all active:scale-95"
                          style={{ background: 'rgba(251,191,36,0.2)', color: '#fbbf24', border: '1px solid rgba(251,191,36,0.5)', cursor: 'pointer' }}>
                          ✓ Confirm Sell
                        </button>
                        <button onClick={() => disarm(itemKey)}
                          className="text-[10px] font-bold px-2 py-1 rounded-lg"
                          style={{ background: 'rgba(30,41,59,0.6)', color: '#64748b', border: '1px solid rgba(51,65,85,0.4)', cursor: 'pointer' }}>
                          ✕
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => arm(itemKey, 'npc_sell')}
                        title={`NPC buys for ${npcGold.toLocaleString()} ◈ (30% value)`}
                        className="flex-1 text-[10px] font-bold px-2 py-1 rounded-lg transition-all active:scale-95"
                        style={{ background: 'rgba(30,41,59,0.6)', color: '#94a3b8', border: '1px solid rgba(51,65,85,0.4)', cursor: 'pointer' }}>
                        💰 NPC <span style={{ color: '#64748b' }}>{npcGold.toLocaleString()} ◈</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <p className="text-[10px] mt-2.5 text-center font-medium" style={{ color: '#475569' }}>
        You permanently own everything you craft — stack multiples, swap freely
      </p>
    </div>
  );
}

// ── Compact grid card for stackable resources ────────────────────────────────

function ResourceCard({
  emoji, label, qty, color, sub,
}: { emoji: string; label: string; qty: number; color: string; sub?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-0.5 px-1.5 py-2 rounded-lg text-center"
      style={{ background: `${color}0d`, border: `1px solid ${color}26` }}>
      <span className="text-lg leading-none mb-0.5" style={{ filter: `drop-shadow(0 0 5px ${color})` }}>
        {emoji}
      </span>
      <span className="text-xs font-black tabular-nums leading-none" style={{ color }}>
        ×{fmtN(qty)}
      </span>
      <span className="text-[9px] font-semibold leading-tight line-clamp-2 mt-0.5" style={{ color: '#94a3b8' }}>
        {label}
      </span>
      {sub && (
        <span className="text-[8px] font-bold uppercase px-1 py-0.5 rounded mt-0.5"
          style={{ background: `${color}22`, color }}>
          {sub}
        </span>
      )}
    </div>
  );
}

const RARITY_ORDER: Record<string, number> = {
  common: 0, uncommon: 1, rare: 2, epic: 3, very_rare: 4,
  scarce: 5, ultra_rare: 6, mythic: 7, ancient: 8, legendary: 9,
};

export function InventoriumTab() {
  const { state, dispatch } = useGame();
  const fieldMaterials    = state.fieldMaterials ?? {};
  const craftedBag        = state.craftedBag ?? [];
  const craftedEquipment  = (state.craftedEquipment ?? {}) as Record<string, { typeId: string; tier: number } | undefined>;
  const meadowResources = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };

  const dropLookup: Record<string, { item: FieldDropItem; nodeType: GatherNodeKey }> = {};
  for (const nodeType of NODE_KEYS) {
    for (const item of FIELD_NODE_DROPS[nodeType]) {
      dropLookup[item.key] = { item, nodeType };
    }
  }

  const grouped: Record<GatherNodeKey, Array<{ item: FieldDropItem; qty: number }>> = {
    forest: [], mountain: [], quarry: [], fishing: [],
  };
  for (const [key, qty] of Object.entries(fieldMaterials)) {
    if (qty > 0 && dropLookup[key]) {
      const { item, nodeType } = dropLookup[key];
      grouped[nodeType].push({ item, qty });
    }
  }
  for (const nk of NODE_KEYS) {
    grouped[nk].sort((a, b) => RARITY_ORDER[a.item.rarity] - RARITY_ORDER[b.item.rarity]);
  }

  const totalDiscovered = Object.values(fieldMaterials).filter(q => q > 0).length;
  const totalPossible = 40;
  const totalQty = Object.values(fieldMaterials).reduce((s, q) => s + q, 0)
    + Object.values(meadowResources).reduce((s, q) => s + q, 0);

  const combatPotions = [
    { tier: 1, key: 'potion_t1',  def: POTION_TIERS[0], qty: state.player.potions ?? 0 },
    { tier: 2, key: 'potion_t2',  def: POTION_TIERS[1], qty: state.player.midPotions ?? 0 },
    { tier: 3, key: 'potion_t3',  def: POTION_TIERS[2], qty: state.player.largePotions ?? 0 },
    { tier: 4, key: 'potion_t4',  def: POTION_TIERS[3], qty: state.player.superPotions ?? 0 },
  ].filter(p => p.qty > 0);

  return (
    <div className="flex flex-col gap-3 pb-6">

      {/* ── Header ───────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <div>
          <h2 className="text-base font-black uppercase tracking-widest leading-tight" style={{ color: '#e2e8f0' }}>
            🎒 Inventorium
          </h2>
          <p className="text-[10px] mt-0.5" style={{ color: '#475569' }}>
            All items — gathered, dropped, bought, crafted &amp; gifted
          </p>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full"
            style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8' }}>
            {totalDiscovered}/{totalPossible} found
          </span>
          <span className="text-[9px] px-1.5 py-0.5 rounded-full"
            style={{ background: 'rgba(255,255,255,0.04)', color: '#334155' }}>
            {fmtN(totalQty)} total
          </span>
        </div>
      </div>

      {/* ── Crafted Gear ─────────────────────────────────────── */}
      <CraftedGearSection bag={craftedBag} equipped={craftedEquipment} dispatch={dispatch} />

      {/* ── Combat Potions ────────────────────────────────────── */}
      {combatPotions.length > 0 && (
        <div className="rounded-xl p-3" style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(255,255,255,0.06)' }}>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-base leading-none" style={{ filter: 'drop-shadow(0 0 5px #22d3ee)' }}>🧪</span>
            <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: '#22d3ee' }}>Combat Potions</span>
            <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
              style={{ background: 'rgba(34,211,238,0.12)', color: '#22d3ee' }}>
              {combatPotions.length} type{combatPotions.length !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {combatPotions.map(({ key, def, qty }) => (
              <div key={key}
                className="flex items-center gap-2 px-2 py-1.5 rounded-lg"
                style={{ background: 'rgba(34,211,238,0.06)', border: '1px solid rgba(34,211,238,0.18)' }}>
                <span className="text-xl leading-none flex-shrink-0"
                  style={{ filter: 'drop-shadow(0 0 5px #22d3ee)' }}>
                  {def.emoji}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-bold leading-tight truncate" style={{ color: '#e2e8f0' }}>
                    {def.label}
                  </div>
                  <div className="text-[9px] mt-0.5" style={{ color: '#64748b' }}>
                    ❤️ {fmtN(def.restore)} HP
                  </div>
                </div>
                <div className="text-base font-black tabular-nums flex-shrink-0"
                  style={{ color: '#22d3ee', textShadow: '0 0 8px rgba(34,211,238,0.5)' }}>
                  ×{fmtN(qty)}
                </div>
              </div>
            ))}
          </div>
          <p className="text-[9px] mt-1.5 px-1" style={{ color: '#334155' }}>
            Use from the combat panel · sell via Player Market
          </p>
        </div>
      )}

      {/* ── Base Resources ───────────────────────────────────── */}
      <div className="rounded-xl p-3" style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="text-[10px] font-bold uppercase tracking-widest mb-2" style={{ color: '#475569' }}>
          Base Resources
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          {NODE_KEYS.map(nk => {
            const nInfo = GATHER_NODE_INFO[nk];
            const qty = meadowResources[nk];
            return (
              <ResourceCard
                key={nk}
                emoji={nInfo.emoji}
                label={nInfo.resource}
                qty={qty}
                color={nInfo.color}
              />
            );
          })}
        </div>
      </div>

      {/* ── Discovered Field Materials by node type ───────────── */}
      {NODE_KEYS.map(nk => {
        const nInfo = GATHER_NODE_INFO[nk];
        const items = grouped[nk];
        const nodeTotal = FIELD_NODE_DROPS[nk].length;
        const nodeFound = items.length;

        return (
          <div key={nk} className="rounded-xl p-3"
            style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(255,255,255,0.06)' }}>

            {/* Node header */}
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm leading-none"
                style={{ filter: `drop-shadow(0 0 5px ${nInfo.color})` }}>
                {nInfo.emoji}
              </span>
              <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: nInfo.color }}>
                {nInfo.label} Materials
              </span>
              <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                style={{ background: `${nInfo.color}18`, color: nInfo.color }}>
                {nodeFound}/{nodeTotal}
              </span>
            </div>

            {items.length === 0 ? (
              <div className="text-xs italic px-1" style={{ color: '#334155' }}>
                Nothing found yet — gather at {nInfo.label} nodes to discover materials
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {items.map(({ item, qty }) => (
                  <ResourceCard
                    key={item.key}
                    emoji={item.emoji}
                    label={item.label}
                    qty={qty}
                    color={item.color}
                    sub={item.rarity.replace(/_/g, ' ')}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}

      {/* ── Sky Fortress Materials ───────────────────────────── */}
      {(state.skyFortressMaterials ?? 0) > 0 && (
        <div className="rounded-xl p-3" style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(129,140,248,0.18)' }}>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-sm leading-none" style={{ filter: 'drop-shadow(0 0 5px #818cf8)' }}>🏰</span>
            <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: '#818cf8' }}>Sky Fortress Materials</span>
            <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
              style={{ background: 'rgba(129,140,248,0.12)', color: '#818cf8' }}>
              Zone 13+
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <ResourceCard
              emoji="🪨"
              label="Skystone Fragment"
              qty={state.skyFortressMaterials ?? 0}
              color="#818cf8"
              sub="uncommon"
            />
          </div>
        </div>
      )}

      {/* ── Zone Drops ───────────────────────────────────────── */}
      {(() => {
        const ZONE_BLOOD_LOOKUP = { ...GOBLIN_BLOOD_BY_KEY, ...DEMON_BLOOD_BY_KEY, ...OCULUS_BY_KEY };
        const zoneDropItems = Object.entries(fieldMaterials)
          .filter(([k, qty]) => qty > 0 && ZONE_BLOOD_LOOKUP[k])
          .map(([k, qty]) => ({ item: ZONE_BLOOD_LOOKUP[k], qty }));
        if (zoneDropItems.length === 0) return null;
        return (
          <div className="rounded-xl p-3" style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm leading-none" style={{ filter: 'drop-shadow(0 0 5px #ef4444)' }}>🩸</span>
              <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: '#ef4444' }}>Zone Drops</span>
              <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                style={{ background: 'rgba(239,68,68,0.12)', color: '#ef4444' }}>
                {zoneDropItems.length} type{zoneDropItems.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {zoneDropItems.map(({ item, qty }) => (
                <ResourceCard
                  key={item.key}
                  emoji={item.emoji}
                  label={item.label}
                  qty={qty}
                  color={item.color}
                  sub={item.rarity.replace(/_/g, ' ')}
                />
              ))}
            </div>
          </div>
        );
      })()}

      {/* ── Crafted Potions ──────────────────────────────────── */}
      {(() => {
        const craftedPotions = Object.entries(MEADOW_POTION_ITEM_BY_KEY)
          .map(([key, def]) => ({ key, def, qty: fieldMaterials[key] ?? 0 }))
          .filter(p => p.qty > 0);
        if (craftedPotions.length === 0) return null;
        const now = Date.now();
        const potionActive = (state.meadowPotionExpiry ?? 0) > now;
        return (
          <div className="rounded-xl p-3" style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(167,139,250,0.18)' }}>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm leading-none" style={{ filter: 'drop-shadow(0 0 5px #a78bfa)' }}>🧪</span>
              <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: '#a78bfa' }}>Crafted Potions</span>
              <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                style={{ background: 'rgba(167,139,250,0.12)', color: '#a78bfa' }}>
                {craftedPotions.length} type{craftedPotions.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {craftedPotions.map(({ key, def, qty }) => (
                <div key={key}
                  className="flex items-center gap-2 px-2 py-1.5 rounded-lg"
                  style={{ background: 'rgba(167,139,250,0.07)', border: '1px solid rgba(167,139,250,0.18)' }}>
                  <span className="text-xl leading-none flex-shrink-0"
                    style={{ filter: 'drop-shadow(0 0 5px #a78bfa)' }}>
                    {def.emoji}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[10px] font-bold leading-tight truncate" style={{ color: '#e2e8f0' }}>
                      {def.label}
                    </div>
                    <div className="text-[9px] mt-0.5" style={{ color: '#94a3b8' }}>
                      🌿 {def.durationLabel}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <div className="text-sm font-black tabular-nums"
                      style={{ color: '#a78bfa' }}>
                      ×{fmtN(qty)}
                    </div>
                    <button
                      onClick={() => dispatch({ type: 'USE_MEADOW_POTION', payload: { key } })}
                      disabled={potionActive}
                      className="px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider transition-all active:scale-95"
                      style={potionActive ? {
                        background: 'rgba(30,41,59,0.5)',
                        color: '#334155',
                        cursor: 'not-allowed',
                        border: '1px solid rgba(51,65,85,0.3)',
                      } : {
                        background: 'linear-gradient(135deg, #7c3aed, #4f46e5)',
                        color: '#fff',
                        cursor: 'pointer',
                        boxShadow: '0 0 8px rgba(124,58,237,0.4)',
                        border: '1px solid transparent',
                      }}>
                      {potionActive ? 'Active' : 'Use'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {potionActive && (
              <p className="text-[9px] mt-1.5 text-center" style={{ color: '#475569' }}>
                A potion is already active — wait for it to expire
              </p>
            )}
          </div>
        );
      })()}

      {/* ── Combat Drop Materials ────────────────────────────── */}
      {(() => {
        const RARITY_ORDER_LOCAL = ['common','uncommon','rare','epic','legendary'];
        const RARITY_COLORS: Record<string, string> = {
          common: '#94a3b8', uncommon: '#4ade80', rare: '#60a5fa', epic: '#a78bfa', legendary: '#f59e0b',
        };

        const combatMats = CRAFTING_MATERIALS
          .map(mat => ({ mat, qty: fieldMaterials[mat.id] ?? 0 }))
          .filter(({ qty }) => qty > 0)
          .sort((a, b) => RARITY_ORDER_LOCAL.indexOf(b.mat.rarity) - RARITY_ORDER_LOCAL.indexOf(a.mat.rarity));

        if (combatMats.length === 0) return null;

        const byZone: Record<number, typeof combatMats> = {};
        for (const entry of combatMats) {
          const z = entry.mat.zone;
          if (!byZone[z]) byZone[z] = [];
          byZone[z].push(entry);
        }

        return (
          <div className="rounded-xl p-3" style={{ background: 'rgba(15,23,42,0.7)', border: '1px solid rgba(251,146,60,0.15)' }}>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm leading-none">⚔️</span>
              <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: '#fb923c' }}>Combat Materials</span>
              <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                style={{ background: 'rgba(251,146,60,0.1)', color: '#fb923c' }}>
                {combatMats.length} type{combatMats.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              {Object.entries(byZone).sort(([a], [b]) => Number(a) - Number(b)).map(([zone, mats]) => (
                <div key={zone}>
                  <div className="text-[9px] font-bold uppercase tracking-widest mb-1.5" style={{ color: '#475569' }}>
                    Zone {Number(zone) + 1}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {mats.map(({ mat, qty }) => (
                      <ResourceCard
                        key={mat.id}
                        emoji={mat.emoji}
                        label={mat.name}
                        qty={qty}
                        color={RARITY_COLORS[mat.rarity] ?? '#94a3b8'}
                        sub={mat.rarity}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* ── Coming Soon footer ───────────────────────────────── */}
      <div className="rounded-xl p-3 text-center"
        style={{ background: 'rgba(15,23,42,0.4)', border: '1px dashed rgba(255,255,255,0.05)' }}>
        <div className="text-xs font-bold uppercase tracking-widest mb-0.5" style={{ color: '#334155' }}>
          🛒 Player Market
        </div>
        <div className="text-[10px]" style={{ color: '#1e293b' }}>
          Trade crafted potions and rare materials with other players
        </div>
      </div>

    </div>
  );
}
