import { useState, useRef, useEffect } from 'react';
import { useGame } from '@/game/useGame';
import { FIELD_NODE_DROPS, GATHER_NODE_INFO, GOBLIN_BLOOD_BY_KEY, DEMON_BLOOD_BY_KEY, OCULUS_BY_KEY, MEADOW_POTION_ITEM_BY_KEY, POTION_TIERS, type GatherNodeKey, type FieldDropItem } from '@/game/data';
import { CRAFTING_MATERIALS, getGearDef, gearGoldValue, type CraftedGearSlot } from '@/game/craftingData';
import type { CraftedBagItem } from '@/game/types';
import { fmtN } from '@/lib/utils';

// ── Gothic palette ────────────────────────────────────────────────────────────
const G = {
  sectionBg:   'rgba(8,2,2,0.97)',
  sectionBdr:  '1px solid rgba(110,14,14,0.55)',
  cardBg:      'rgba(14,4,4,0.95)',
  cardBdr:     '1px solid rgba(139,22,22,0.45)',
  cardBdrHot:  '1px solid rgba(180,30,30,0.65)',
  red:         '#991b1b',
  redBright:   '#c0392b',
  redDim:      '#5c1212',
  bone:        '#b8a07a',
  boneDim:     '#6b5540',
  ash:         '#3d2a2a',
  ashBright:   '#5c3d3d',
  textMuted:   '#4a3030',
};

const NODE_KEYS: GatherNodeKey[] = ['forest', 'mountain', 'quarry', 'fishing'];

const SLOT_ORDER: CraftedGearSlot[] = ['weapon', 'armor', 'ring', 'necklace', 'talisman'];

const SLOT_META: Record<CraftedGearSlot, { label: string; emoji: string }> = {
  weapon:   { label: 'Weapon',   emoji: '⚔️'  },
  armor:    { label: 'Armor',    emoji: '🛡️'  },
  ring:     { label: 'Ring',     emoji: '💍'  },
  necklace: { label: 'Necklace', emoji: '📿'  },
  talisman: { label: 'Talisman', emoji: '🔮'  },
};

const STAT_LABEL_INV: Record<string, string> = {
  atk: 'ATK', def: 'DEF', hp: 'HP',
  critChance: 'Crit%', critDamage: 'CDmg',
  xpBonus: 'XP%', goldBonus: 'Gold%',
  dodge: 'Dodge', healOnKill: 'LS',
};

const TIER_ROM = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'];

function fmtStat(key: string, val: number): string {
  if (['critChance','critDamage','xpBonus','goldBonus','dodge','healOnKill'].includes(key)) {
    const pct = val * 100;
    return `+${Math.round(pct) > 0 ? Math.round(pct) : pct.toFixed(1)}%`;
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
  { id: 'slot', label: 'Slot' },
  { id: 'tier-desc', label: 'T↓' },
  { id: 'tier-asc', label: 'T↑' },
  { id: 'name', label: 'A–Z' },
  { id: 'power', label: 'Pwr' },
];

type PendingKey = string;
type PendingAction = 'dismantle' | 'npc_sell';

// ── Section header ────────────────────────────────────────────────────────────
function SectionHeader({ icon, label, badge }: { icon: string; label: string; badge?: string }) {
  return (
    <div className="flex items-center gap-1.5 mb-1.5">
      <span className="text-sm leading-none">{icon}</span>
      <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: G.red }}>
        {label}
      </span>
      {badge && (
        <span className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded"
          style={{ background: 'rgba(100,14,14,0.25)', color: G.redBright, border: `1px solid ${G.redDim}` }}>
          {badge}
        </span>
      )}
    </div>
  );
}

// ── Compact gothic grid card ──────────────────────────────────────────────────
function GCard({ emoji, label, qty, sub }: { emoji: string; label: string; qty: number; sub?: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-1 py-1.5 rounded text-center"
      style={{ background: G.cardBg, border: G.cardBdr }}>
      <span className="text-base leading-none">{emoji}</span>
      <span className="text-[11px] font-black tabular-nums mt-0.5" style={{ color: G.redBright }}>
        {fmtN(qty)}
      </span>
      <span className="text-[8px] font-semibold leading-tight line-clamp-2 mt-0.5" style={{ color: G.bone }}>
        {label}
      </span>
      {sub && (
        <span className="text-[7px] uppercase tracking-wide mt-0.5" style={{ color: G.boneDim }}>
          {sub}
        </span>
      )}
    </div>
  );
}

// ── Crafted Gear ──────────────────────────────────────────────────────────────
function CraftedGearSection({
  bag, equipped, dispatch,
}: {
  bag: CraftedBagItem[];
  equipped: Record<string, { typeId: string; tier: number } | undefined>;
  dispatch: (a: any) => void;
}) {
  const [sort, setSort]           = useState<string>('slot');
  const [slotFilter, setSlotFilter] = useState<string>('all');
  const [pending, setPending]     = useState<Record<PendingKey, PendingAction | undefined>>({});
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
      case 'slot': { const si = SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot); return si !== 0 ? si : b.tier - a.tier; }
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
    <div className="rounded p-2" style={{ background: G.sectionBg, border: G.sectionBdr }}>
      {/* Header row */}
      <div className="flex items-center gap-1.5 mb-1.5">
        <span className="text-sm">⚒️</span>
        <span className="text-[10px] font-black uppercase tracking-widest" style={{ color: G.red }}>Crafted Gear</span>
        <span className="text-[9px] font-bold px-1 py-0.5 rounded ml-1"
          style={{ background: 'rgba(100,14,14,0.25)', color: G.redBright, border: `1px solid ${G.redDim}` }}>
          {totalItems}
        </span>
        {equippedCount > 0 && (
          <span className="text-[9px] font-bold px-1 py-0.5 rounded"
            style={{ background: 'rgba(60,14,14,0.3)', color: G.bone, border: `1px solid ${G.ash}` }}>
            {equippedCount} eq
          </span>
        )}

        {/* Sort — far right */}
        <div className="ml-auto flex gap-0.5">
          {SORT_OPTIONS.map(({ id, label }) => (
            <button key={id} onClick={() => setSort(id)}
              className="px-1 py-0.5 rounded text-[8px] font-bold transition-all active:scale-95"
              style={sort === id
                ? { background: 'rgba(120,14,14,0.4)', color: G.bone, border: `1px solid ${G.red}`, cursor: 'pointer' }
                : { background: 'rgba(20,6,6,0.6)', color: G.ashBright, border: `1px solid ${G.ash}`, cursor: 'pointer' }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Slot filter */}
      <div className="flex gap-0.5 flex-wrap mb-1.5">
        {(['all', ...SLOT_ORDER] as const).map(s => {
          const active = slotFilter === s;
          const meta = s === 'all' ? { emoji: '⚡', label: 'All' } : SLOT_META[s];
          return (
            <button key={s} onClick={() => setSlotFilter(s)}
              className="px-1.5 py-0.5 rounded text-[8px] font-bold transition-all active:scale-95"
              style={active
                ? { background: 'rgba(120,14,14,0.35)', color: G.bone, border: `1px solid ${G.red}`, cursor: 'pointer' }
                : { background: 'rgba(20,6,6,0.5)', color: G.ashBright, border: `1px solid ${G.ash}`, cursor: 'pointer' }}>
              {meta.emoji} {meta.label}
            </button>
          );
        })}
      </div>

      {/* Items */}
      {sorted.length === 0 ? (
        <div className="text-[10px] italic px-1 py-1" style={{ color: G.textMuted }}>
          {bag.length === 0 ? 'No gear crafted yet' : 'No items in this slot'}
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          {sorted.map(({ slot, typeId, tier, qty, def, isEquipped, locked }) => {
            if (!def) return null;
            const slotMeta = SLOT_META[slot];
            const statsEntries = Object.entries(def.stats).filter(([, v]) => v && (v as number) !== 0);
            const itemKey: PendingKey = `${slot}:${typeId}:${tier}`;
            const pendingAction = pending[itemKey];
            const npcGold = Math.round(gearGoldValue(tier) * 0.30);
            const canAct = !isEquipped && !locked;

            return (
              <div key={`${slot}-${typeId}-${tier}`} className="px-2 py-1.5 rounded"
                style={{
                  background: isEquipped ? 'rgba(60,14,14,0.4)' : locked ? 'rgba(40,20,0,0.4)' : G.cardBg,
                  border: isEquipped ? G.cardBdrHot : locked ? '1px solid rgba(100,60,0,0.4)' : G.cardBdr,
                }}>
                {/* Main row */}
                <div className="flex items-center gap-1.5">
                  <span className="text-base leading-none flex-shrink-0">{def.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-[11px] font-black leading-tight"
                        style={{ color: isEquipped ? G.bone : '#d4b896' }}>
                        {def.name}
                      </span>
                      <span className="text-[8px] font-bold px-1 py-0.5 rounded"
                        style={{ background: 'rgba(100,14,14,0.3)', color: G.redBright }}>
                        T{tier} {TIER_ROM[tier - 1]}
                      </span>
                      <span className="text-[8px] font-bold px-1 py-0.5 rounded"
                        style={{ background: 'rgba(30,10,10,0.6)', color: G.boneDim }}>
                        {slotMeta.emoji} {slotMeta.label}
                      </span>
                      {isEquipped && <span className="text-[8px] font-black px-1 py-0.5 rounded" style={{ background: 'rgba(100,14,14,0.3)', color: G.redBright }}>✓ EQ</span>}
                      {locked && <span className="text-[8px] px-1 py-0.5 rounded" style={{ color: G.boneDim }}>🔒</span>}
                      {qty > 1 && <span className="text-[8px] font-bold" style={{ color: G.ashBright }}>×{qty}</span>}
                    </div>
                    <div className="flex flex-wrap gap-0.5 mt-0.5">
                      {statsEntries.slice(0, 5).map(([k, v]) => (
                        <span key={k} className="text-[8px] font-semibold px-1 py-0.5 rounded"
                          style={{ background: 'rgba(80,12,12,0.25)', color: G.bone }}>
                          {STAT_LABEL_INV[k] ?? k} {fmtStat(k, v as number)}
                        </span>
                      ))}
                      {statsEntries.length > 5 && (
                        <span className="text-[8px] px-1 py-0.5 rounded" style={{ color: G.ashBright }}>
                          +{statsEntries.length - 5}
                        </span>
                      )}
                    </div>
                  </div>
                  {/* Equip + Lock */}
                  <div className="flex-shrink-0 flex flex-col gap-0.5 items-end">
                    {isEquipped ? (
                      <button onClick={() => dispatch({ type: 'UNEQUIP_CRAFTED_ITEM', payload: { slot } })}
                        className="text-[9px] font-black px-2 py-1 rounded transition-all active:scale-95"
                        style={{ background: 'rgba(100,14,14,0.25)', color: G.redBright, border: `1px solid ${G.red}`, cursor: 'pointer' }}>
                        Unequip
                      </button>
                    ) : (
                      <button onClick={() => dispatch({ type: 'EQUIP_CRAFTED_ITEM', payload: { slot, typeId, tier } })}
                        className="text-[9px] font-black px-2 py-1 rounded transition-all active:scale-95"
                        style={{ background: 'rgba(140,20,20,0.6)', color: '#f0d0b0', border: `1px solid ${G.red}`, cursor: 'pointer' }}>
                        Equip
                      </button>
                    )}
                    <button onClick={() => { disarm(itemKey); dispatch({ type: 'TOGGLE_GEAR_LOCK', payload: { slot, typeId, tier } }); }}
                      className="text-[9px] px-1.5 py-0.5 rounded transition-all active:scale-95"
                      style={locked
                        ? { background: 'rgba(60,40,0,0.35)', color: '#a07030', border: '1px solid rgba(100,60,0,0.4)', cursor: 'pointer' }
                        : { background: 'rgba(14,4,4,0.5)', color: G.ash, border: `1px solid ${G.ash}`, cursor: 'pointer' }}>
                      {locked ? '🔒' : '🔓'}
                    </button>
                  </div>
                </div>

                {/* Dismantle / Sell */}
                {canAct && (
                  <div className="flex gap-1 mt-1 pt-1 border-t" style={{ borderColor: G.ash }}>
                    {pendingAction === 'dismantle' ? (
                      <div className="flex gap-0.5 flex-1">
                        <button onClick={() => { disarm(itemKey); dispatch({ type: 'DISMANTLE_GEAR', payload: { slot, typeId, tier } }); }}
                          className="flex-1 text-[9px] font-black px-1.5 py-1 rounded transition-all active:scale-95"
                          style={{ background: 'rgba(120,14,14,0.35)', color: '#f87171', border: '1px solid rgba(180,30,30,0.5)', cursor: 'pointer' }}>
                          ✓ Dismantle?
                        </button>
                        <button onClick={() => disarm(itemKey)}
                          className="text-[9px] px-1.5 py-1 rounded"
                          style={{ background: G.cardBg, color: G.ashBright, border: G.cardBdr, cursor: 'pointer' }}>✕</button>
                      </div>
                    ) : (
                      <button onClick={() => arm(itemKey, 'dismantle')}
                        className="flex-1 text-[9px] font-bold px-1.5 py-1 rounded transition-all active:scale-95"
                        style={{ background: 'rgba(14,4,4,0.7)', color: G.ashBright, border: G.cardBdr, cursor: 'pointer' }}>
                        🔨 Dismantle
                      </button>
                    )}
                    {pendingAction === 'npc_sell' ? (
                      <div className="flex gap-0.5 flex-1">
                        <button onClick={() => { disarm(itemKey); dispatch({ type: 'NPC_SELL_GEAR', payload: { slot, typeId, tier } }); }}
                          className="flex-1 text-[9px] font-black px-1.5 py-1 rounded transition-all active:scale-95"
                          style={{ background: 'rgba(80,50,0,0.35)', color: '#d4a020', border: '1px solid rgba(120,80,0,0.4)', cursor: 'pointer' }}>
                          ✓ Sell?
                        </button>
                        <button onClick={() => disarm(itemKey)}
                          className="text-[9px] px-1.5 py-1 rounded"
                          style={{ background: G.cardBg, color: G.ashBright, border: G.cardBdr, cursor: 'pointer' }}>✕</button>
                      </div>
                    ) : (
                      <button onClick={() => arm(itemKey, 'npc_sell')}
                        className="flex-1 text-[9px] font-bold px-1.5 py-1 rounded transition-all active:scale-95"
                        style={{ background: 'rgba(14,4,4,0.7)', color: G.ashBright, border: G.cardBdr, cursor: 'pointer' }}>
                        💰 NPC <span style={{ color: G.textMuted }}>{npcGold.toLocaleString()} ◈</span>
                      </button>
                    )}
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

// ── Rarity ordering ───────────────────────────────────────────────────────────
const RARITY_ORDER: Record<string, number> = {
  common: 0, uncommon: 1, rare: 2, epic: 3, very_rare: 4,
  scarce: 5, ultra_rare: 6, mythic: 7, ancient: 8, legendary: 9,
};

// ── Main tab ──────────────────────────────────────────────────────────────────
export function InventoriumTab() {
  const { state, dispatch } = useGame();
  const fieldMaterials   = state.fieldMaterials ?? {};
  const craftedBag       = state.craftedBag ?? [];
  const craftedEquipment = (state.craftedEquipment ?? {}) as Record<string, { typeId: string; tier: number } | undefined>;
  const meadowResources  = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };

  const dropLookup: Record<string, { item: FieldDropItem; nodeType: GatherNodeKey }> = {};
  for (const nodeType of NODE_KEYS)
    for (const item of FIELD_NODE_DROPS[nodeType])
      dropLookup[item.key] = { item, nodeType };

  const grouped: Record<GatherNodeKey, Array<{ item: FieldDropItem; qty: number }>> = {
    forest: [], mountain: [], quarry: [], fishing: [],
  };
  for (const [key, qty] of Object.entries(fieldMaterials)) {
    if (qty > 0 && dropLookup[key]) {
      const { item, nodeType } = dropLookup[key];
      grouped[nodeType].push({ item, qty });
    }
  }
  for (const nk of NODE_KEYS)
    grouped[nk].sort((a, b) => RARITY_ORDER[a.item.rarity] - RARITY_ORDER[b.item.rarity]);

  const totalDiscovered = Object.values(fieldMaterials).filter(q => q > 0).length;
  const totalQty = Object.values(fieldMaterials).reduce((s, q) => s + q, 0)
    + Object.values(meadowResources).reduce((s, q) => s + q, 0);

  const combatPotions = [
    { key: 'potion_t1', def: POTION_TIERS[0], qty: state.player.potions ?? 0 },
    { key: 'potion_t2', def: POTION_TIERS[1], qty: state.player.midPotions ?? 0 },
    { key: 'potion_t3', def: POTION_TIERS[2], qty: state.player.largePotions ?? 0 },
    { key: 'potion_t4', def: POTION_TIERS[3], qty: state.player.superPotions ?? 0 },
  ].filter(p => p.qty > 0);

  return (
    <div className="flex flex-col gap-2 pb-4">

      {/* ── Header ───────────────────────────────────────────── */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <div>
          <h2 className="text-sm font-black uppercase tracking-widest leading-tight" style={{ color: G.bone }}>
            🎒 Inventorium
          </h2>
          <p className="text-[9px] mt-0.5" style={{ color: G.textMuted }}>
            {totalDiscovered}/40 discovered · {fmtN(totalQty)} total items
          </p>
        </div>
      </div>

      {/* ── Crafted Gear ─────────────────────────────────────── */}
      <CraftedGearSection bag={craftedBag} equipped={craftedEquipment} dispatch={dispatch} />

      {/* ── Combat Potions ────────────────────────────────────── */}
      {combatPotions.length > 0 && (
        <div className="rounded p-2" style={{ background: G.sectionBg, border: G.sectionBdr }}>
          <SectionHeader icon="🧪" label="Combat Potions" badge={`${combatPotions.length}`} />
          <div className="grid grid-cols-2 gap-1">
            {combatPotions.map(({ key, def, qty }) => (
              <div key={key} className="flex items-center gap-1.5 px-1.5 py-1 rounded"
                style={{ background: G.cardBg, border: G.cardBdr }}>
                <span className="text-base leading-none flex-shrink-0">{def.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-[10px] font-bold truncate" style={{ color: G.bone }}>{def.label}</div>
                  <div className="text-[8px]" style={{ color: G.boneDim }}>❤️ {fmtN(def.restore)} HP</div>
                </div>
                <div className="text-sm font-black tabular-nums flex-shrink-0" style={{ color: G.redBright }}>
                  {fmtN(qty)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Base Resources ───────────────────────────────────── */}
      <div className="rounded p-2" style={{ background: G.sectionBg, border: G.sectionBdr }}>
        <SectionHeader icon="🌾" label="Base Resources" />
        <div className="grid grid-cols-4 gap-1">
          {NODE_KEYS.map(nk => {
            const nInfo = GATHER_NODE_INFO[nk];
            const qty = meadowResources[nk];
            return (
              <GCard key={nk} emoji={nInfo.emoji} label={nInfo.resource} qty={qty} />
            );
          })}
        </div>
      </div>

      {/* ── Field Materials by node ───────────────────────────── */}
      {NODE_KEYS.map(nk => {
        const nInfo = GATHER_NODE_INFO[nk];
        const items = grouped[nk];
        const nodeFound = items.length;
        const nodeTotal = FIELD_NODE_DROPS[nk].length;
        return (
          <div key={nk} className="rounded p-2" style={{ background: G.sectionBg, border: G.sectionBdr }}>
            <SectionHeader
              icon={nInfo.emoji}
              label={`${nInfo.label} Materials`}
              badge={`${nodeFound}/${nodeTotal}`}
            />
            {items.length === 0 ? (
              <div className="text-[9px] italic px-1" style={{ color: G.textMuted }}>
                Nothing found — gather at {nInfo.label} nodes
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-1">
                {items.map(({ item, qty }) => (
                  <GCard
                    key={item.key}
                    emoji={item.emoji}
                    label={item.label}
                    qty={qty}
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
        <div className="rounded p-2" style={{ background: G.sectionBg, border: G.sectionBdr }}>
          <SectionHeader icon="🏰" label="Sky Fortress" badge="Zone 13+" />
          <div className="grid grid-cols-3 gap-1">
            <GCard emoji="🪨" label="Skystone Fragment" qty={state.skyFortressMaterials ?? 0} sub="uncommon" />
          </div>
        </div>
      )}

      {/* ── Zone Drops ───────────────────────────────────────── */}
      {(() => {
        const LOOKUP = { ...GOBLIN_BLOOD_BY_KEY, ...DEMON_BLOOD_BY_KEY, ...OCULUS_BY_KEY };
        const items = Object.entries(fieldMaterials)
          .filter(([k, qty]) => qty > 0 && LOOKUP[k])
          .map(([k, qty]) => ({ item: LOOKUP[k], qty }));
        if (items.length === 0) return null;
        return (
          <div className="rounded p-2" style={{ background: G.sectionBg, border: G.sectionBdr }}>
            <SectionHeader icon="🩸" label="Zone Drops" badge={`${items.length}`} />
            <div className="grid grid-cols-3 gap-1">
              {items.map(({ item, qty }) => (
                <GCard key={item.key} emoji={item.emoji} label={item.label} qty={qty} sub={item.rarity.replace(/_/g, ' ')} />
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
          <div className="rounded p-2" style={{ background: G.sectionBg, border: G.sectionBdr }}>
            <SectionHeader icon="🧪" label="Crafted Potions" badge={`${craftedPotions.length}`} />
            <div className="grid grid-cols-2 gap-1">
              {craftedPotions.map(({ key, def, qty }) => (
                <div key={key} className="flex items-center gap-1.5 px-1.5 py-1 rounded"
                  style={{ background: G.cardBg, border: G.cardBdr }}>
                  <span className="text-base leading-none flex-shrink-0">{def.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[9px] font-bold truncate" style={{ color: G.bone }}>{def.label}</div>
                    <div className="text-[8px]" style={{ color: G.boneDim }}>🌿 {def.durationLabel}</div>
                  </div>
                  <div className="flex flex-col items-end gap-0.5 flex-shrink-0">
                    <div className="text-[11px] font-black tabular-nums" style={{ color: G.redBright }}>{fmtN(qty)}</div>
                    <button
                      onClick={() => dispatch({ type: 'USE_MEADOW_POTION', payload: { key } })}
                      disabled={potionActive}
                      className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wide transition-all active:scale-95"
                      style={potionActive
                        ? { background: 'rgba(14,4,4,0.5)', color: G.textMuted, cursor: 'not-allowed', border: G.cardBdr }
                        : { background: 'rgba(120,14,14,0.5)', color: G.bone, cursor: 'pointer', border: `1px solid ${G.red}` }}>
                      {potionActive ? 'Active' : 'Use'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* ── Combat Materials ─────────────────────────────────── */}
      {(() => {
        const RARITY_ORDER_LOCAL = ['common','uncommon','rare','epic','legendary'];
        const combatMats = CRAFTING_MATERIALS
          .map(mat => ({ mat, qty: fieldMaterials[mat.id] ?? 0 }))
          .filter(({ qty }) => qty > 0)
          .sort((a, b) => RARITY_ORDER_LOCAL.indexOf(b.mat.rarity) - RARITY_ORDER_LOCAL.indexOf(a.mat.rarity));
        if (combatMats.length === 0) return null;

        const byZone: Record<number, typeof combatMats> = {};
        for (const entry of combatMats) {
          if (!byZone[entry.mat.zone]) byZone[entry.mat.zone] = [];
          byZone[entry.mat.zone].push(entry);
        }

        return (
          <div className="rounded p-2" style={{ background: G.sectionBg, border: G.sectionBdr }}>
            <SectionHeader icon="⚔️" label="Combat Materials" badge={`${combatMats.length}`} />
            <div className="flex flex-col gap-1.5">
              {Object.entries(byZone).sort(([a], [b]) => Number(a) - Number(b)).map(([zone, mats]) => (
                <div key={zone}>
                  <div className="text-[8px] font-bold uppercase tracking-widest mb-1" style={{ color: G.redDim }}>
                    ─ Zone {Number(zone) + 1}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {mats.map(({ mat, qty }) => (
                      <GCard key={mat.id} emoji={mat.emoji} label={mat.name} qty={qty} sub={mat.rarity} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

    </div>
  );
}
