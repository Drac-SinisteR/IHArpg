import { useState, useRef, useEffect, useCallback } from 'react';
import { useGame } from '@/game/useGame';
import { FIELD_NODE_DROPS, GATHER_NODE_INFO, GOBLIN_BLOOD_BY_KEY, DEMON_BLOOD_BY_KEY, OCULUS_BY_KEY, MEADOW_POTION_ITEM_BY_KEY, POTION_TIERS, type GatherNodeKey, type FieldDropItem } from '@/game/data';
import { CRAFTING_MATERIALS, getGearDef, gearGoldValue, WEAPON_TYPES, ARMOR_TYPES, RING_TYPES, NECKLACE_TYPES, TALISMAN_TYPES, type CraftedGearSlot, XP_POTION_DEFS, GATHER_POTION_DEFS, COMBAT_RAGE_POTION_DEFS, COMBAT_BLITZ_POTION_DEFS, GATHER_RAGE_POTION_DEFS, GATHER_BLITZ_POTION_DEFS } from '@/game/craftingData';
import { GATHERING_GEAR, GATHERING_GEAR_BY_ID, GATHER_GEAR_RARITY_COLOR, gatherGearBonusLabel, type GatheringGearDef, type GatheringGearSlot } from '@/game/gatheringGearData';
import type { CraftedBagItem, GatheringBagItem, GatheringEquipment, GearSet } from '@/game/types';
import { fmtN } from '@/lib/utils';
import type { CraftingNavTarget } from '@/lib/craftingNavStore';

// ── Gothic iron palette (NO gray — cold steel tones) ─────────────────────────
const G = {
  sectionBg:  'rgba(4,5,8,0.98)',
  sectionBdr: '1px solid rgba(55,70,90,0.65)',
  rowBg:      'rgba(9,11,16,0.97)',
  rowBdr:     '1px solid rgba(50,65,85,0.45)',
  rowBdrHot:  '1px solid rgba(100,130,165,0.7)',
  red:        '#4a6278',       // iron-blue — used for headers/accents
  redBright:  '#8aaac8',       // polished steel — quantities & highlights
  bone:       '#b8c8d8',       // cool silver-white — primary text
  boneDim:    '#a8c0d0',       // secondary labels
  ashRed:     '#2a3a4a',       // dark iron shadow — button bg
  ashRedDim:  '#161e28',       // near-black iron — deep bg
};

const NODE_KEYS: GatherNodeKey[] = ['forest', 'mountain', 'quarry', 'fishing'];
const SLOT_ORDER: CraftedGearSlot[] = ['weapon', 'armor', 'ring', 'necklace', 'talisman'];
const GATHER_SLOT_ORDER = ['tool', 'armor', 'ring', 'necklace', 'talisman'] as const;
const GATHER_SLOT_EMOJI: Record<string, string> = { tool: '🪓', armor: '🥋', ring: '💍', necklace: '📿', talisman: '🔮' };
const SLOT_META: Record<CraftedGearSlot, { label: string; emoji: string }> = {
  weapon:   { label: 'Weapon',   emoji: '⚔️' },
  armor:    { label: 'Armor',    emoji: '🛡️' },
  ring:     { label: 'Ring',     emoji: '💍' },
  necklace: { label: 'Necklace', emoji: '📿' },
  talisman: { label: 'Talisman', emoji: '🔮' },
};
const STAT_LABEL: Record<string, string> = {
  atk: 'ATK', def: 'DEF', hp: 'HP',
  critChance: 'Crit%', critDamage: 'CDmg',
  xpBonus: 'XP%', goldBonus: 'Gold%',
  dodge: 'Dodge', healOnKill: 'LS',
};
const TIER_ROM = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'];

// ── Type-def lookup: slot → typeId → { name, emoji } ─────────────────────────
const TYPE_DEFS_BY_SLOT: Record<CraftedGearSlot, ReadonlyArray<{ id: string; name: string; emoji: string }>> = {
  weapon:   WEAPON_TYPES,
  armor:    ARMOR_TYPES,
  ring:     RING_TYPES,
  necklace: NECKLACE_TYPES,
  talisman: TALISMAN_TYPES,
};
const TYPE_META: Record<string, { name: string; emoji: string }> = {};
for (const slot of ['weapon','armor','ring','necklace','talisman'] as CraftedGearSlot[]) {
  for (const t of TYPE_DEFS_BY_SLOT[slot]) TYPE_META[`${slot}:${t.id}`] = { name: t.name, emoji: t.emoji };
}

const TIER_GATE_THRESHOLD = 10;

function fmtStat(key: string, val: number): string {
  if (['critChance','critDamage','xpBonus','goldBonus','dodge','healOnKill'].includes(key)) {
    const p = val * 100; return `+${Math.round(p) || p.toFixed(3).replace(/\.?0+$/, '')}%`;
  }
  return `+${fmtN(Math.round(val))}`;
}
function getPower(def: ReturnType<typeof getGearDef>): number {
  if (!def) return 0;
  if (def.stats.atk) return def.stats.atk;
  if (def.stats.def) return def.stats.def;
  if (def.stats.hp) return def.stats.hp;
  return (Object.values(def.stats).filter((v): v is number => typeof v === 'number')[0]) ?? 0;
}

// ── Section header ────────────────────────────────────────────────────────────
function Hdr({ icon, label, badge }: { icon: string; label: string; badge?: string }) {
  return (
    <div className="flex items-center gap-1.5 mb-1">
      <span className="text-sm leading-none">{icon}</span>
      <span className="text-sm font-black uppercase tracking-wider" style={{ color: G.red }}>{label}</span>
      {badge && (
        <span className="ml-auto text-xs font-bold px-1.5 py-0.5 rounded"
          style={{ background: G.ashRedDim, color: G.redBright, border: `1px solid ${G.ashRed}` }}>
          {badge}
        </span>
      )}
    </div>
  );
}

// ── Single-line item row ──────────────────────────────────────────────────────
function ItemRow({ emoji, label, qty, sub }: { emoji: string; label: string; qty: number; sub?: string }) {
  return (
    <div className="flex items-center gap-1.5 px-2 py-1 rounded" style={{ background: G.rowBg, border: G.rowBdr }}>
      <span className="text-base leading-none flex-shrink-0">{emoji}</span>
      <span className="flex-1 text-sm font-bold truncate" style={{ color: G.bone }}>{label}</span>
      {sub && <span className="text-xs font-semibold flex-shrink-0" style={{ color: G.boneDim }}>{sub.replace(/_/g,' ')}</span>}
      <span className="text-base font-black tabular-nums flex-shrink-0" style={{ color: G.redBright }}>×{fmtN(qty)}</span>
    </div>
  );
}

// ── Collapsible section wrapper ───────────────────────────────────────────────
function CollapsibleSection({ icon, label, badge, children, defaultOpen = true }: {
  icon: string; label: string; badge?: string; children: React.ReactNode; defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded p-2" style={{ background: G.sectionBg, border: G.sectionBdr }}>
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-1.5 text-left"
        style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', marginBottom: open ? '6px' : 0 }}>
        <span className="text-sm leading-none">{icon}</span>
        <span className="text-sm font-black uppercase tracking-wider" style={{ color: G.red }}>{label}</span>
        {badge != null && (
          <span className="ml-1 text-xs font-bold px-1.5 py-0.5 rounded"
            style={{ background: G.ashRedDim, color: G.redBright, border: `1px solid ${G.ashRed}` }}>
            {badge}
          </span>
        )}
        <span className="ml-auto text-xs font-bold" style={{ color: G.boneDim }}>{open ? '▼' : '▶'}</span>
      </button>
      {open && children}
    </div>
  );
}

// ── Rarity order ──────────────────────────────────────────────────────────────
const RARITY_ORDER: Record<string, number> = {
  common: 0, uncommon: 1, rare: 2, epic: 3, very_rare: 4,
  scarce: 5, ultra_rare: 6, mythic: 7, ancient: 8, legendary: 9,
};

// ── Crafted Gear ──────────────────────────────────────────────────────────────
const SORT_OPTIONS = [
  { id: 'slot', label: 'Slot' }, { id: 'tier-desc', label: 'T↓' },
  { id: 'tier-asc', label: 'T↑' }, { id: 'name', label: 'A–Z' }, { id: 'power', label: 'Pwr' },
];
type PendingKey = string;
type PendingAction = 'dismantle' | 'npc_sell';

function CraftedGearSection({ bag, equipped, dispatch, saveGame }: {
  bag: CraftedBagItem[];
  equipped: Record<string, { typeId: string; tier: number; plusLevel?: number } | undefined>;
  dispatch: (a: any) => void;
  saveGame: () => void;
}) {
  const [open, setOpen]           = useState(true);
  const [sort, setSort]           = useState('slot');
  const [slotFilter, setSlotFilter] = useState('all');
  const [pending, setPending]     = useState<Record<PendingKey, PendingAction | undefined>>({});
  const timers = useRef<Record<PendingKey, ReturnType<typeof setTimeout>>>({});

  const arm = (key: PendingKey, action: PendingAction) => {
    clearTimeout(timers.current[key]);
    setPending(p => ({ ...p, [key]: action }));
    timers.current[key] = setTimeout(() => setPending(p => { const n={...p}; delete n[key]; return n; }), 3000);
  };
  const disarm = (key: PendingKey) => {
    clearTimeout(timers.current[key]);
    setPending(p => { const n={...p}; delete n[key]; return n; });
  };
  useEffect(() => () => { Object.values(timers.current).forEach(clearTimeout); }, []);

  const filtered = (slotFilter === 'all' ? bag : bag.filter(b => b.slot === slotFilter))
    .map(b => {
      const def = getGearDef(b.slot, b.typeId, b.tier);
      const pl = b.plusLevel ?? 0;
      const eqSlot = equipped[b.slot];
      const isEquipped = eqSlot?.typeId === b.typeId && eqSlot?.tier === b.tier && (eqSlot?.plusLevel ?? 0) === pl;
      return { ...b, def, isEquipped, locked: b.locked ?? false, plusLevel: pl };
    }).filter(e => e.def != null);

  const sorted = [...filtered].sort((a, b) => {
    switch (sort) {
      case 'slot': { const s = SLOT_ORDER.indexOf(a.slot)-SLOT_ORDER.indexOf(b.slot); return s||b.tier-a.tier; }
      case 'tier-desc': return b.tier-a.tier;
      case 'tier-asc':  return a.tier-b.tier;
      case 'name':      return (a.def?.name??'').localeCompare(b.def?.name??'');
      case 'power':     return getPower(b.def)-getPower(a.def);
      default: return 0;
    }
  });

  const totalItems    = bag.reduce((s, b) => s+b.qty, 0);
  const equippedCount = Object.values(equipped).filter(Boolean).length;

  return (
    <div className="rounded p-2" style={{ background: G.sectionBg, border: G.sectionBdr }}>
      {/* Header + sort */}
      <div className="flex items-center gap-1 mb-1 flex-wrap">
        <button onClick={() => setOpen(o => !o)} className="flex items-center gap-1"
          style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
          <span className="text-sm">⚒️</span>
          <span className="text-sm font-black uppercase tracking-wider" style={{ color: G.red }}>Crafted Gear</span>
        </button>
        <span className="text-xs font-bold px-1 rounded" style={{ background: G.ashRedDim, color: G.redBright }}>
          {totalItems}{equippedCount > 0 ? ` · ${equippedCount}eq` : ''}
        </span>
        {open && (
          <div className="ml-auto flex gap-0.5">
            {SORT_OPTIONS.map(({ id, label }) => (
              <button key={id} onClick={() => setSort(id)}
                className="px-1.5 py-0.5 rounded text-[12px] font-bold transition-all active:scale-95"
                style={sort===id
                  ? { background: G.ashRed, color: G.bone, border: `1px solid ${G.red}`, cursor: 'pointer' }
                  : { background: G.ashRedDim, color: G.boneDim, border: `1px solid ${G.ashRed}`, cursor: 'pointer' }}>
                {label}
              </button>
            ))}
          </div>
        )}
        <span className="text-xs font-bold" style={{ color: G.boneDim, marginLeft: open ? undefined : 'auto' }}>{open ? '▼' : '▶'}</span>
      </div>

      {open && <>
      {/* Slot filter */}
      <div className="flex gap-0.5 flex-wrap mb-1.5">
        {(['all', ...SLOT_ORDER] as const).map(s => {
          const active = slotFilter === s;
          const meta = s==='all' ? { emoji:'⚡', label:'All' } : SLOT_META[s];
          return (
            <button key={s} onClick={() => setSlotFilter(s)}
              className="px-1.5 py-0.5 rounded text-[12px] font-bold transition-all active:scale-95"
              style={active
                ? { background: G.ashRed, color: G.bone, border: `1px solid ${G.red}`, cursor: 'pointer' }
                : { background: G.ashRedDim, color: G.boneDim, border: `1px solid ${G.ashRed}`, cursor: 'pointer' }}>
              {meta.emoji} {meta.label}
            </button>
          );
        })}
      </div>

      {sorted.length === 0 ? (
        <div className="text-xs italic py-1" style={{ color: G.ashRed }}>
          {bag.length === 0 ? 'No gear crafted yet' : 'No items in this slot'}
        </div>
      ) : (
        <div className="flex flex-col gap-0.5">
          {sorted.map(({ slot, typeId, tier, qty, def, isEquipped, locked, plusLevel: pl }) => {
            if (!def) return null;
            const sm = SLOT_META[slot];
            const plMult = 1 + pl * 0.05;
            const stats = Object.entries(def.stats).filter(([,v]) => v && (v as number) !== 0);
            // Unique key includes plusLevel so +1 and +2 of the same item are separate rows
            const key: PendingKey = `${slot}:${typeId}:${tier}:${pl}`;
            const pa = pending[key];
            const npcGold = Math.round(gearGoldValue(tier) * 0.30 * plMult);
            const canAct = !isEquipped && !locked;

            return (
              <div key={`${slot}-${typeId}-${tier}-${pl}`} className="rounded px-2 py-1"
                style={{
                  background: isEquipped ? 'rgba(80,16,16,0.35)' : locked ? 'rgba(50,30,0,0.35)' : G.rowBg,
                  border: isEquipped ? G.rowBdrHot : locked ? '1px solid rgba(110,70,0,0.45)' : G.rowBdr,
                }}>
                {/* Row 1: emoji · name · plusLevel · tier · slot · eq/lock badge → equip btn + lock */}
                <div className="flex items-center gap-1.5">
                  <span className="text-base leading-none flex-shrink-0">{def.emoji}</span>
                  <div className="flex-1 min-w-0 flex items-center gap-1 flex-wrap">
                    <span className="text-sm font-black" style={{ color: isEquipped ? G.bone : '#d4b896' }}>
                      {def.name}
                    </span>
                    {pl > 0 && (
                      <span className="text-xs font-black px-1 rounded" style={{ background: 'rgba(60,20,120,0.35)', color: '#c084fc', border: '1px solid rgba(120,60,200,0.4)' }}>
                        +{pl}
                      </span>
                    )}
                    <span className="text-xs font-bold px-1 rounded" style={{ background: G.ashRedDim, color: G.redBright }}>
                      T{tier} {TIER_ROM[tier-1]}
                    </span>
                    <span className="text-xs font-bold" style={{ color: G.boneDim }}>
                      {sm.emoji} {sm.label}
                    </span>
                    {qty > 1 && <span className="text-xs font-bold" style={{ color: G.boneDim }}>×{qty}</span>}
                    {isEquipped && <span className="text-xs font-black" style={{ color: G.redBright }}>✓EQ</span>}
                    {locked && <span className="text-xs" style={{ color: G.boneDim }}>🔒</span>}
                  </div>
                  {/* Equip + Lock */}
                  <div className="flex-shrink-0 flex items-center gap-1">
                    {isEquipped ? (
                      <button onClick={() => { dispatch({ type: 'UNEQUIP_CRAFTED_ITEM', payload: { slot } }); setTimeout(saveGame, 0); }}
                        className="text-xs font-black px-2 py-0.5 rounded transition-all active:scale-95"
                        style={{ background: G.ashRed, color: G.bone, border: `1px solid ${G.red}`, cursor: 'pointer' }}>
                        Unequip
                      </button>
                    ) : (
                      <button onClick={() => { dispatch({ type: 'EQUIP_CRAFTED_ITEM', payload: { slot, typeId, tier, plusLevel: pl } }); setTimeout(saveGame, 0); }}
                        className="text-xs font-black px-2 py-0.5 rounded transition-all active:scale-95"
                        style={{ background: 'rgba(140,20,20,0.55)', color: '#f0d0b0', border: `1px solid ${G.red}`, cursor: 'pointer' }}>
                        Equip
                      </button>
                    )}
                    <button onClick={() => { disarm(key); dispatch({ type: 'TOGGLE_GEAR_LOCK', payload: { slot, typeId, tier, plusLevel: pl } }); }}
                      className="text-[12px] px-1 py-0.5 rounded transition-all active:scale-95"
                      style={locked
                        ? { background: 'rgba(60,40,0,0.4)', color: '#a07030', border: '1px solid rgba(110,70,0,0.5)', cursor: 'pointer' }
                        : { background: G.ashRedDim, color: G.ashRed, border: `1px solid ${G.ashRed}`, cursor: 'pointer' }}>
                      {locked ? '🔒' : '🔓'}
                    </button>
                  </div>
                </div>

                {/* Row 2: stats inline (scaled by plusLevel if > 0) */}
                {stats.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-0.5 ml-7">
                    {stats.slice(0, 6).map(([k, v]) => {
                      const scaled = pl > 0 ? Math.round((v as number) * plMult) : (v as number);
                      return (
                        <span key={k} className="text-xs font-semibold" style={{ color: G.boneDim }}>
                          {STAT_LABEL[k]??k} <span style={{ color: pl > 0 ? '#c084fc' : G.bone }}>{fmtStat(k, scaled)}</span>
                        </span>
                      );
                    })}
                    {stats.length > 6 && <span className="text-xs" style={{ color: G.ashRed }}>+{stats.length-6}</span>}
                  </div>
                )}

                {/* Row 3: dismantle / sell — only when actionable */}
                {canAct && (
                  <div className="flex gap-1 mt-1 pt-0.5 border-t" style={{ borderColor: G.ashRedDim }}>
                    {pa === 'dismantle' ? (
                      <>
                        <button onClick={() => { disarm(key); dispatch({ type:'DISMANTLE_GEAR', payload:{ slot, typeId, tier, plusLevel: pl } }); setTimeout(saveGame, 0); }}
                          className="flex-1 text-xs font-black px-2 py-0.5 rounded active:scale-95"
                          style={{ background:'rgba(120,14,14,0.4)', color:'#f87171', border:'1px solid rgba(180,30,30,0.6)', cursor:'pointer' }}>
                          ✓ Confirm Dismantle
                        </button>
                        <button onClick={() => disarm(key)} className="text-[12px] px-2 py-0.5 rounded"
                          style={{ background:G.ashRedDim, color:G.boneDim, border:`1px solid ${G.ashRed}`, cursor:'pointer' }}>✕</button>
                      </>
                    ) : (
                      <button onClick={() => arm(key,'dismantle')}
                        className="flex-1 text-[12px] font-bold px-2 py-0.5 rounded active:scale-95"
                        style={{ background:G.ashRedDim, color:G.boneDim, border:`1px solid ${G.ashRed}`, cursor:'pointer' }}>
                        🔨 Dismantle <span style={{ color:G.ashRed }}>(38% mats)</span>
                      </button>
                    )}
                    {pa === 'npc_sell' ? (
                      <>
                        <button onClick={() => { disarm(key); dispatch({ type:'NPC_SELL_GEAR', payload:{ slot, typeId, tier, plusLevel: pl } }); setTimeout(saveGame, 0); }}
                          className="flex-1 text-xs font-black px-2 py-0.5 rounded active:scale-95"
                          style={{ background:'rgba(80,50,0,0.4)', color:'#d4a020', border:'1px solid rgba(120,80,0,0.5)', cursor:'pointer' }}>
                          ✓ Confirm Sell
                        </button>
                        <button onClick={() => disarm(key)} className="text-[12px] px-2 py-0.5 rounded"
                          style={{ background:G.ashRedDim, color:G.boneDim, border:`1px solid ${G.ashRed}`, cursor:'pointer' }}>✕</button>
                      </>
                    ) : (
                      <button onClick={() => arm(key,'npc_sell')}
                        className="flex-1 text-[12px] font-bold px-2 py-0.5 rounded active:scale-95"
                        style={{ background:G.ashRedDim, color:G.boneDim, border:`1px solid ${G.ashRed}`, cursor:'pointer' }}>
                        💰 NPC Sell <span style={{ color:G.ashRed }}>{npcGold.toLocaleString()} ◈</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      </>}
    </div>
  );
}

// ── Tier Gate Progress Section ────────────────────────────────────────────────
function TierGateProgressSection({
  tierCounts,
  onNavigate,
}: {
  tierCounts: Record<string, number>;
  onNavigate?: (slot: CraftedGearSlot, typeId: string) => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [slotFilter, setSlotFilter] = useState<'all' | CraftedGearSlot>('all');

  // Build active-gate entries from craftedTierCounts
  // Key format: "${slot}:${typeId}:${tier}"
  // Active gate for a slot×type = lowest tier T where count[T] < TIER_GATE_THRESHOLD
  // (that tier's count is progress toward unlocking tier T+1)
  const pairMap: Record<string, { maxCounted: number; tiers: Record<number, number> }> = {};
  for (const [key, count] of Object.entries(tierCounts)) {
    const parts = key.split(':');
    if (parts.length < 3) continue;
    const tier = parseInt(parts[parts.length - 1], 10);
    const slotTypeId = parts.slice(0, -1).join(':');
    if (!pairMap[slotTypeId]) pairMap[slotTypeId] = { maxCounted: 0, tiers: {} };
    pairMap[slotTypeId].tiers[tier] = count;
    if (tier > pairMap[slotTypeId].maxCounted) pairMap[slotTypeId].maxCounted = tier;
  }

  type GateEntry = {
    slotTypeId: string;
    slot: CraftedGearSlot;
    typeId: string;
    gateAtTier: number;   // tier whose count gates the next tier
    count: number;
    meta: { name: string; emoji: string };
  };

  const entries: GateEntry[] = [];
  for (const [slotTypeId, { tiers }] of Object.entries(pairMap)) {
    const meta = TYPE_META[slotTypeId];
    if (!meta) continue;
    const colonIdx = slotTypeId.indexOf(':');
    const slot = slotTypeId.slice(0, colonIdx) as CraftedGearSlot;
    const typeId = slotTypeId.slice(colonIdx + 1);

    // Find lowest tier with count < threshold — that's the active gate
    const allTiers = Object.keys(tiers).map(Number).sort((a, b) => a - b);
    let activeGateTier: number | null = null;
    for (const t of allTiers) {
      if ((tiers[t] ?? 0) < TIER_GATE_THRESHOLD) { activeGateTier = t; break; }
    }
    // Also check if they've never reached count ≥ threshold even at tier 1
    if (activeGateTier === null) {
      // All known tiers are fully gated — check if maxTier < 20 (still gates above)
      const maxT = Math.max(...allTiers);
      if (maxT < 20) activeGateTier = maxT; // gate toward maxT+1 if not at 20 yet
    }
    if (activeGateTier === null || activeGateTier >= 20) continue;

    entries.push({
      slotTypeId,
      slot,
      typeId,
      gateAtTier: activeGateTier,
      count: Math.min(tiers[activeGateTier] ?? 0, TIER_GATE_THRESHOLD),
      meta,
    });
  }

  if (entries.length === 0) return null;

  // Sort: slot order first, then by progress descending (closest to unlock first)
  entries.sort((a, b) => {
    const sd = SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot);
    if (sd !== 0) return sd;
    return b.count - a.count;
  });

  const filteredEntries = slotFilter === 'all' ? entries : entries.filter(e => e.slot === slotFilter);

  return (
    <div className="rounded p-2" style={{ background: G.sectionBg, border: G.sectionBdr }}>
      {/* Header */}
      <button
        onClick={() => setCollapsed(c => !c)}
        className="w-full flex items-center gap-1.5 mb-0 text-left"
        style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
        <span className="text-sm leading-none">🔐</span>
        <span className="text-sm font-black uppercase tracking-wider" style={{ color: G.red }}>Tier Gate Progress</span>
        <span className="ml-1 text-xs font-bold px-1.5 py-0.5 rounded"
          style={{ background: G.ashRedDim, color: G.redBright, border: `1px solid ${G.ashRed}` }}>
          {filteredEntries.length}{slotFilter !== 'all' ? `/${entries.length}` : ''}
        </span>
        <span className="ml-auto text-xs font-bold" style={{ color: G.boneDim }}>
          {collapsed ? '▶' : '▼'}
        </span>
      </button>

      {/* Slot filter buttons — always visible (independent of collapse) */}
      <div className="flex gap-0.5 flex-wrap mt-1.5">
        {(['all', ...SLOT_ORDER] as const).map(s => {
          const active = slotFilter === s;
          const meta = s === 'all' ? { emoji: '⚡', label: 'All' } : SLOT_META[s];
          return (
            <button key={s} onClick={() => setSlotFilter(s)}
              className="px-1.5 py-0.5 rounded text-[12px] font-bold transition-all active:scale-95"
              style={active
                ? { background: G.ashRed, color: G.bone, border: `1px solid ${G.red}`, cursor: 'pointer' }
                : { background: G.ashRedDim, color: G.boneDim, border: `1px solid ${G.ashRed}`, cursor: 'pointer' }}>
              {meta.emoji} {meta.label}
            </button>
          );
        })}
      </div>

      {!collapsed && (
        <div className="flex flex-col gap-0.5 mt-1.5">
          {filteredEntries.length === 0 ? (
            <div className="text-xs italic py-1" style={{ color: G.ashRed }}>
              No active gates for this slot
            </div>
          ) : filteredEntries.map(({ slotTypeId, slot, typeId, gateAtTier, count, meta }) => {
            const pct = (count / TIER_GATE_THRESHOLD) * 100;
            const sm = SLOT_META[slot];
            const remaining = TIER_GATE_THRESHOLD - count;
            const canNav = !!onNavigate;
            return (
              <div
                key={slotTypeId}
                role={canNav ? 'button' : undefined}
                tabIndex={canNav ? 0 : undefined}
                onClick={canNav ? () => onNavigate(slot, typeId) : undefined}
                onKeyDown={canNav ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onNavigate(slot, typeId); } } : undefined}
                className="rounded px-2 py-1.5"
                style={{
                  background: G.rowBg,
                  border: G.rowBdr,
                  cursor: canNav ? 'pointer' : 'default',
                  transition: 'border-color 0.15s',
                }}
                onMouseEnter={canNav ? (e) => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(100,130,165,0.55)'; } : undefined}
                onMouseLeave={canNav ? (e) => { (e.currentTarget as HTMLElement).style.borderColor = ''; } : undefined}
              >
                {/* Row: emoji · name · slot · gate info · craft link */}
                <div className="flex items-center gap-1.5">
                  <span className="text-base leading-none flex-shrink-0">{meta.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-xs font-black truncate" style={{ color: G.bone }}>{meta.name}</span>
                      <span className="text-xs font-bold" style={{ color: G.boneDim }}>{sm.emoji}</span>
                      <span className="text-xs font-bold px-1 rounded"
                        style={{ background: G.ashRedDim, color: G.redBright }}>
                        T{gateAtTier}→T{gateAtTier + 1}
                      </span>
                    </div>
                    {/* Progress bar */}
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <div className="flex-1 h-1.5 rounded-full overflow-hidden"
                        style={{ background: 'rgba(60,40,10,0.5)' }}>
                        <div className="h-full rounded-full transition-all"
                          style={{
                            width: `${pct}%`,
                            background: pct >= 80
                              ? 'linear-gradient(90deg,#c8a060,#f0c870)'
                              : 'linear-gradient(90deg,#5a6a7a,#8aaac8)',
                          }} />
                      </div>
                      <span className="text-xs font-black tabular-nums flex-shrink-0"
                        style={{ color: pct >= 80 ? '#e0a040' : G.redBright }}>
                        {count}/{TIER_GATE_THRESHOLD}
                      </span>
                      {remaining > 0 && (
                        <span className="text-xs font-semibold flex-shrink-0"
                          style={{ color: G.boneDim }}>
                          ({remaining} left)
                        </span>
                      )}
                    </div>
                  </div>
                  {canNav && (
                    <span className="flex-shrink-0 text-xs font-bold pl-1"
                      style={{ color: G.redBright, opacity: 0.7 }}>
                      ⚒→
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Gathering Gear Section ────────────────────────────────────────────────────
const GATHER_SLOTS: GatheringGearSlot[] = ['tool', 'armor', 'ring', 'necklace', 'talisman'];
const GATHER_SLOT_META: Record<GatheringGearSlot, { label: string; emoji: string }> = {
  tool:     { label: 'Tool',     emoji: '⛏️' },
  armor:    { label: 'Armor',    emoji: '🛡️' },
  ring:     { label: 'Ring',     emoji: '💍' },
  necklace: { label: 'Necklace', emoji: '📿' },
  talisman: { label: 'Talisman', emoji: '🔮' },
};
const GATHER_RARITY_ORDER = ['uncommon', 'rare', 'epic', 'legendary'];

function GatheringGearSection({ gatherBag, gearEquipped, dispatch, saveGame }: {
  gatherBag: GatheringBagItem[];
  gearEquipped: GatheringEquipment;
  dispatch: (a: any) => void;
  saveGame: () => void;
}) {
  const [ggOpen, setGgOpen] = useState(true);
  const totalInBag = gatherBag.reduce((s, b) => s + b.qty, 0);
  const eq = gearEquipped as Record<string, { id: string; plusLevel: number } | undefined>;
  const totalEquipped = GATHER_SLOTS.filter(sl => !!eq[sl]).length;
  const totalOwned = totalInBag + totalEquipped;

  const sortedBag = [...gatherBag].sort((a, b) => {
    const da = GATHERING_GEAR_BY_ID[a.id];
    const db = GATHERING_GEAR_BY_ID[b.id];
    const ra = GATHER_RARITY_ORDER.indexOf(da?.rarity ?? '');
    const rb = GATHER_RARITY_ORDER.indexOf(db?.rarity ?? '');
    if (rb !== ra) return rb - ra;
    return (b.plusLevel ?? 0) - (a.plusLevel ?? 0);
  });

  return (
    <div className="rounded p-2" style={{ background: G.sectionBg, border: G.sectionBdr }}>
      <button onClick={() => setGgOpen(o => !o)} className="w-full flex items-center gap-1.5 text-left mb-1"
        style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
        <span className="text-sm leading-none">⛏️</span>
        <span className="text-sm font-black uppercase tracking-wider" style={{ color: G.red }}>Gathering Gear</span>
        {totalOwned > 0 && (
          <span className="ml-1 text-xs font-bold px-1.5 py-0.5 rounded"
            style={{ background: G.ashRedDim, color: G.redBright, border: `1px solid ${G.ashRed}` }}>
            {totalOwned}
          </span>
        )}
        <span className="ml-auto text-xs font-bold" style={{ color: G.boneDim }}>{ggOpen ? '▼' : '▶'}</span>
      </button>

      {ggOpen && <>
      {/* ── Equipped slots ── */}
      <div className="flex flex-col gap-0.5 mb-2">
        {GATHER_SLOTS.map(slot => {
          const meta = GATHER_SLOT_META[slot];
          const eqItem = eq[slot];
          const def = eqItem ? GATHERING_GEAR_BY_ID[eqItem.id] : null;
          const rc = def ? (GATHER_GEAR_RARITY_COLOR[def.rarity] ?? '#94a3b8') : undefined;
          const pl = eqItem?.plusLevel ?? 0;
          return (
            <div key={slot} className="flex items-center gap-1.5 px-2 py-1 rounded"
              style={{ background: G.rowBg, border: def ? `1px solid ${rc}40` : G.rowBdr }}>
              <span className="text-sm leading-none w-5 text-center flex-shrink-0">{meta.emoji}</span>
              {def ? (
                <>
                  <span className="text-base leading-none flex-shrink-0">{def.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1 flex-wrap">
                      <span className="text-sm font-bold truncate" style={{ color: rc }}>{def.name}</span>
                      {pl > 0 && (
                        <span className="text-xs font-black px-1 rounded" style={{ background: 'rgba(60,20,120,0.45)', color: '#c084fc', border: '1px solid rgba(120,60,200,0.5)' }}>
                          +{pl}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px]" style={{ color: G.boneDim }}>{gatherGearBonusLabel(def, pl)}</div>
                  </div>
                  <button
                    onClick={() => { dispatch({ type: 'UNEQUIP_GATHER_GEAR', payload: { slot } }); saveGame(); }}
                    className="text-xs font-black px-1.5 py-0.5 rounded uppercase tracking-wide active:scale-95 flex-shrink-0"
                    style={{ background: 'rgba(80,20,20,0.5)', color: '#f87171', cursor: 'pointer', border: '1px solid #7f1d1d' }}>
                    Off
                  </button>
                </>
              ) : (
                <span className="flex-1 text-xs italic" style={{ color: G.ashRed }}>{meta.label} — empty</span>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Bag ── */}
      {sortedBag.length === 0 ? (
        <div className="text-xs italic px-1" style={{ color: G.ashRed }}>
          No gathering gear yet — 5% drop per tick from any field node!
        </div>
      ) : (
        <div className="flex flex-col gap-0.5">
          {sortedBag.map(bagItem => {
            const def = GATHERING_GEAR_BY_ID[bagItem.id];
            if (!def) return null;
            const rc = GATHER_GEAR_RARITY_COLOR[def.rarity] ?? '#94a3b8';
            const pl = bagItem.plusLevel ?? 0;
            const eqItem = eq[def.slot];
            const isEquipped = eqItem?.id === def.id && (eqItem?.plusLevel ?? 0) === pl;
            return (
              <div key={`${bagItem.id}:${pl}`} className="flex items-center gap-1.5 px-2 py-1 rounded"
                style={{ background: G.rowBg, border: `1px solid ${rc}28` }}>
                <span className="text-base leading-none flex-shrink-0">{def.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1 flex-wrap">
                    <span className="text-sm font-bold truncate" style={{ color: rc }}>{def.name}</span>
                    {pl > 0 && (
                      <span className="text-xs font-black px-1 rounded" style={{ background: 'rgba(60,20,120,0.45)', color: '#c084fc', border: '1px solid rgba(120,60,200,0.5)' }}>
                        +{pl}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px]" style={{ color: G.boneDim }}>{gatherGearBonusLabel(def, pl)}</div>
                </div>
                <span className="text-xs font-black tabular-nums mr-1" style={{ color: G.redBright }}>×{bagItem.qty}</span>
                {!isEquipped ? (
                  <button
                    onClick={() => { dispatch({ type: 'EQUIP_GATHER_GEAR', payload: { id: def.id, plusLevel: pl } }); saveGame(); }}
                    className="text-xs font-black px-1.5 py-0.5 rounded uppercase tracking-wide active:scale-95 flex-shrink-0"
                    style={{ background: 'rgba(20,60,20,0.5)', color: '#4ade80', cursor: 'pointer', border: '1px solid #166534' }}>
                    Equip
                  </button>
                ) : (
                  <span className="text-xs font-bold px-1.5 py-0.5 rounded flex-shrink-0"
                    style={{ color: G.ashRed, background: G.ashRedDim, border: `1px solid ${G.ashRed}` }}>
                    On
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
      </>}
    </div>
  );
}

// ── Main tab ──────────────────────────────────────────────────────────────────
const INVENTORIUM_SAVE_ACTIONS = new Set([
  'DISMANTLE_GEAR', 'NPC_SELL_GEAR', 'EQUIP_CRAFTED_ITEM', 'UNEQUIP_CRAFTED_ITEM', 'TOGGLE_GEAR_LOCK',
  'EQUIP_GATHER_GEAR', 'UNEQUIP_GATHER_GEAR', 'ENCHANT_GATHER_GEAR',
  'SAVE_GEAR_SET', 'LOAD_GEAR_SET', 'DELETE_GEAR_SET',
]);

// ── Gear Sets Section ─────────────────────────────────────────────────────────
const CRAFT_SLOT_EMOJI: Record<string, string> = { weapon: '⚔️', armor: '🛡️', ring: '💍', necklace: '📿', talisman: '🔮' };
const CRAFT_SLOT_LABEL: Record<string, string> = { weapon: 'Weapon', armor: 'Armour', ring: 'Ring', necklace: 'Necklace', talisman: 'Talisman' };
const GATHER_SLOT_LABEL: Record<string, string> = { tool: 'Tool', armor: 'Armour', ring: 'Ring', necklace: 'Necklace', talisman: 'Talisman' };

/** Single slot row used in the gear-set detail panel */
function GearSetSlotRow({
  emoji, label, name, plusLevel, rarityColor, isGathering,
}: {
  emoji: string; label: string; name: string | null;
  plusLevel?: number; rarityColor?: string; isGathering?: boolean;
}) {
  const filled = name !== null;
  return (
    <div className="flex items-center gap-1.5 rounded px-1.5 py-[3px]"
      style={{
        background: filled ? (isGathering && rarityColor ? `${rarityColor}12` : 'rgba(60,80,110,0.22)') : G.ashRedDim,
        border: filled ? (isGathering && rarityColor ? `1px solid ${rarityColor}28` : '1px solid rgba(90,120,160,0.25)') : G.sectionBdr,
      }}>
      <span className="text-sm leading-none w-5 text-center flex-shrink-0">{emoji}</span>
      <span className="text-[10px] w-14 flex-shrink-0" style={{ color: G.boneDim }}>{label}</span>
      {filled ? (
        <span className="text-[11px] font-semibold truncate flex-1 leading-tight"
          style={{ color: isGathering && rarityColor ? rarityColor : G.bone }}>
          {name}
        </span>
      ) : (
        <span className="text-[11px] flex-1 italic" style={{ color: G.boneDim, opacity: 0.4 }}>—</span>
      )}
      {filled && (plusLevel ?? 0) > 0 && (
        <span className="text-[10px] font-black flex-shrink-0"
          style={{ color: isGathering ? '#4ade80' : '#a78bfa' }}>
          +{plusLevel}
        </span>
      )}
    </div>
  );
}

function GearSetsSection({
  sets, dispatch, saveGame,
}: {
  sets: (GearSet | null)[];
  dispatch: (a: { type: string; payload?: unknown }) => void;
  saveGame: () => void;
}) {
  const [gsOpen, setGsOpen] = useState(true);
  const [activeTab, setActiveTab] = useState(0);
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');

  const gearSet = sets[activeTab];

  function doSave(name: string) {
    dispatch({ type: 'SAVE_GEAR_SET', payload: { index: activeTab, name: name.trim() || `Set ${activeTab + 1}` } });
    setTimeout(saveGame, 0);
    setIsEditing(false);
  }
  function doLoad() {
    dispatch({ type: 'LOAD_GEAR_SET', payload: { index: activeTab } });
    setTimeout(saveGame, 0);
  }
  function doDelete() {
    dispatch({ type: 'DELETE_GEAR_SET', payload: { index: activeTab } });
    setTimeout(saveGame, 0);
  }

  return (
    <div className="rounded p-2" style={{ background: G.sectionBg, border: G.sectionBdr }}>
      <button onClick={() => setGsOpen(o => !o)} className="w-full flex items-center gap-1.5 text-left"
        style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', marginBottom: gsOpen ? '8px' : 0 }}>
        <span className="text-sm leading-none">🎽</span>
        <span className="text-sm font-black uppercase tracking-wider" style={{ color: G.red }}>Gear Sets</span>
        <span className="ml-auto text-xs font-bold" style={{ color: G.boneDim }}>{gsOpen ? '▼' : '▶'}</span>
      </button>

      {gsOpen && <div className="flex flex-col gap-2">
      {/* ── Tab row ── */}
      <div className="grid grid-cols-4 gap-0.5">
        {[0, 1, 2, 3].map(i => {
          const s = sets[i];
          const isActive = i === activeTab;
          return (
            <button key={i}
              onClick={() => { setActiveTab(i); setIsEditing(false); }}
              className="py-1 px-1 rounded text-[11px] font-bold truncate transition-colors"
              style={{
                background: isActive ? 'rgba(100,130,165,0.25)' : G.ashRedDim,
                color: isActive ? G.bone : G.boneDim,
                border: isActive ? '1px solid rgba(100,130,165,0.5)' : G.sectionBdr,
                cursor: 'pointer',
              }}>
              {s ? s.name : `Set ${i + 1}`}
            </button>
          );
        })}
      </div>

      {/* ── Active set panel ── */}
      {gearSet ? (
        <div className="rounded p-2 flex flex-col gap-2" style={{ background: G.rowBg, border: G.rowBdr }}>
          {/* Name (click to rename) */}
          {isEditing ? (
            <input
              autoFocus
              className="w-full text-xs rounded px-1.5 py-1"
              style={{ background: G.ashRedDim, border: G.sectionBdr, color: G.bone, outline: 'none' }}
              value={editName}
              onChange={e => setEditName(e.target.value)}
              onBlur={() => doSave(editName)}
              onKeyDown={e => { if (e.key === 'Enter') doSave(editName); if (e.key === 'Escape') setIsEditing(false); }}
              maxLength={20}
            />
          ) : (
            <button
              onClick={() => { setEditName(gearSet.name); setIsEditing(true); }}
              className="text-left text-xs font-bold truncate"
              style={{ color: G.bone, background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}>
              ✏️ {gearSet.name}
            </button>
          )}

          {/* ── Combat slots ── */}
          <div className="flex flex-col gap-0.5">
            <div className="text-[10px] font-bold uppercase tracking-wider mb-0.5" style={{ color: G.boneDim }}>⚔️ Combat gear</div>
            {SLOT_ORDER.map(slot => {
              const item = (gearSet.craftedEquipment as Record<string, { typeId: string; tier: number; plusLevel?: number } | undefined>)[slot];
              const def = item ? getGearDef(slot, item.typeId, item.tier) : null;
              return (
                <GearSetSlotRow
                  key={slot}
                  emoji={def ? def.emoji : CRAFT_SLOT_EMOJI[slot]}
                  label={CRAFT_SLOT_LABEL[slot]}
                  name={def ? def.name : null}
                  plusLevel={item?.plusLevel ?? 0}
                />
              );
            })}
          </div>

          {/* ── Gathering slots ── */}
          <div className="flex flex-col gap-0.5">
            <div className="text-[10px] font-bold uppercase tracking-wider mb-0.5" style={{ color: G.boneDim }}>🌿 Gathering gear</div>
            {GATHER_SLOT_ORDER.map(slot => {
              const item = (gearSet.gatheringEquipment as Record<string, { id: string; plusLevel: number } | undefined>)[slot];
              const def = item ? GATHERING_GEAR_BY_ID[item.id] : null;
              const rc = def ? (GATHER_GEAR_RARITY_COLOR[def.rarity] ?? '#94a3b8') : undefined;
              return (
                <GearSetSlotRow
                  key={slot}
                  emoji={def ? def.emoji : GATHER_SLOT_EMOJI[slot]}
                  label={GATHER_SLOT_LABEL[slot]}
                  name={def ? def.name : null}
                  plusLevel={item?.plusLevel ?? 0}
                  rarityColor={rc}
                  isGathering
                />
              );
            })}
          </div>

          {/* Actions */}
          <div className="flex gap-1.5 pt-0.5">
            <button onClick={doLoad}
              className="flex-1 py-1 rounded text-xs font-bold transition-colors"
              style={{ background: 'rgba(20,80,40,0.5)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.35)', cursor: 'pointer' }}>
              ▶ Load set
            </button>
            <button onClick={() => doSave(gearSet.name)}
              className="flex-1 py-1 rounded text-xs font-bold transition-colors"
              style={{ background: 'rgba(40,60,90,0.45)', color: '#93c5fd', border: '1px solid rgba(100,160,210,0.35)', cursor: 'pointer' }}>
              💾 Overwrite
            </button>
            <button onClick={doDelete}
              className="py-1 px-2.5 rounded text-xs font-bold transition-colors"
              style={{ background: 'rgba(80,20,20,0.4)', color: '#f87171', border: '1px solid rgba(248,113,113,0.3)', cursor: 'pointer' }}>
              ✕
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded p-2 flex items-center justify-between gap-2" style={{ background: G.rowBg, border: G.rowBdr }}>
          <span className="text-xs italic" style={{ color: G.boneDim }}>Empty — equip gear then save</span>
          <button
            onClick={() => { dispatch({ type: 'SAVE_GEAR_SET', payload: { index: activeTab, name: `Set ${activeTab + 1}` } }); setTimeout(saveGame, 0); }}
            className="flex-shrink-0 px-2.5 py-1 rounded text-xs font-bold"
            style={{ background: 'rgba(40,60,90,0.45)', color: '#93c5fd', border: '1px solid rgba(100,160,210,0.35)', cursor: 'pointer' }}>
            💾 Save current
          </button>
        </div>
      )}
      </div>}
    </div>
  );
}

export function InventoriumTab({
  onNavigateToCrafting,
}: {
  onNavigateToCrafting?: (target: CraftingNavTarget) => void;
}) {
  const { state, dispatch: _dispatch, saveGame } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (INVENTORIUM_SAVE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);
  const fm   = state.fieldMaterials ?? {};
  const bag  = state.craftedBag ?? [];
  const eq   = (state.craftedEquipment ?? {}) as Record<string, { typeId: string; tier: number } | undefined>;
  const mres = { forest:0, mountain:0, quarry:0, fishing:0, ...(state.meadowResources ?? {}) };

  const dropLookup: Record<string, { item: FieldDropItem; nodeType: GatherNodeKey }> = {};
  const tierLookup: Record<string, number> = {};
  for (const nk of NODE_KEYS)
    FIELD_NODE_DROPS[nk].forEach((item, i) => {
      dropLookup[item.key] = { item, nodeType: nk };
      tierLookup[item.key] = i + 1;
    });

  const grouped: Record<GatherNodeKey, Array<{ item: FieldDropItem; qty: number }>> = {
    forest:[], mountain:[], quarry:[], fishing:[],
  };
  for (const [key, qty] of Object.entries(fm))
    if (qty > 0 && dropLookup[key])
      grouped[dropLookup[key].nodeType].push({ item: dropLookup[key].item, qty });
  for (const nk of NODE_KEYS)
    grouped[nk].sort((a,b) => RARITY_ORDER[a.item.rarity]-RARITY_ORDER[b.item.rarity]);

  const totalDiscovered = Object.values(fm).filter(q => q>0).length;

  const combatPotions = [
    { key:'potion_t1', def:POTION_TIERS[0], qty:state.player.potions??0 },
    { key:'potion_t2', def:POTION_TIERS[1], qty:state.player.midPotions??0 },
    { key:'potion_t3', def:POTION_TIERS[2], qty:state.player.largePotions??0 },
    { key:'potion_t4', def:POTION_TIERS[3], qty:state.player.superPotions??0 },
  ].filter(p => p.qty > 0);

  return (
    <div className="flex flex-col gap-1.5 pb-3">

      {/* ── Header ───────────────────────────────────────────── */}
      <div className="flex items-center justify-between pt-0.5 pb-0.5">
        <span className="text-sm font-black uppercase tracking-wider" style={{ color: G.bone }}>🎒 Inventorium</span>
        <span className="text-xs font-bold" style={{ color: G.boneDim }}>{totalDiscovered}/40 found</span>
      </div>

      {/* ── Gear Sets ────────────────────────────────────────── */}
      <GearSetsSection
        sets={state.gearSets ?? [null, null, null, null]}
        dispatch={dispatch}
        saveGame={saveGame}
      />

      {/* ── Crafted Gear ─────────────────────────────────────── */}
      <CraftedGearSection bag={bag} equipped={eq} dispatch={dispatch} saveGame={saveGame} />

      {/* ── Gathering Gear ───────────────────────────────────── */}
      <GatheringGearSection
        gatherBag={state.gatheringBag ?? []}
        gearEquipped={(state.gatheringEquipment ?? {}) as GatheringEquipment}
        dispatch={dispatch}
        saveGame={saveGame}
      />

      {/* ── Tier Gate Progress ───────────────────────────────── */}
      <TierGateProgressSection
        tierCounts={state.craftedTierCounts ?? {}}
        onNavigate={onNavigateToCrafting
          ? (slot, typeId) => onNavigateToCrafting({ slot, typeId })
          : undefined}
      />

      {/* ── HP Potions ───────────────────────────────────────── */}
      {combatPotions.length > 0 && (
        <CollapsibleSection icon="❤️" label="Health Potions" badge={`${combatPotions.length}`}>
          <div className="grid grid-cols-2 gap-0.5">
            {combatPotions.map(({ key, def, qty }) => (
              <div key={key} className="flex items-center gap-1.5 px-2 py-1 rounded"
                style={{ background: G.rowBg, border: G.rowBdr }}>
                <span className="text-base leading-none">{def.emoji}</span>
                <span className="flex-1 text-sm font-bold truncate" style={{ color: G.bone }}>{def.label}</span>
                <span className="text-xs font-semibold" style={{ color: G.boneDim }}>❤️{fmtN(def.restore)}</span>
                <span className="text-base font-black tabular-nums" style={{ color: G.redBright }}>×{fmtN(qty)}</span>
              </div>
            ))}
          </div>
        </CollapsibleSection>
      )}

      {/* ── Base Resources ───────────────────────────────────── */}
      <CollapsibleSection icon="🌾" label="Base Resources">
        <div className="grid grid-cols-2 gap-0.5">
          {NODE_KEYS.map(nk => {
            const n = GATHER_NODE_INFO[nk];
            return (
              <div key={nk} className="flex items-center gap-1.5 px-2 py-1 rounded"
                style={{ background: G.rowBg, border: G.rowBdr }}>
                <span className="text-base leading-none">{n.emoji}</span>
                <span className="flex-1 text-sm font-bold" style={{ color: G.bone }}>{n.resource}</span>
                <span className="text-base font-black tabular-nums" style={{ color: G.redBright }}>×{fmtN(mres[nk])}</span>
              </div>
            );
          })}
        </div>
      </CollapsibleSection>

      {/* ── Field Materials by node ───────────────────────────── */}
      {NODE_KEYS.map(nk => {
        const n = GATHER_NODE_INFO[nk];
        const items = grouped[nk];
        const total = FIELD_NODE_DROPS[nk].length;
        return (
          <CollapsibleSection key={nk} icon={n.emoji} label={`${n.label} Materials`} badge={`${items.length}/${total}`}>
            {items.length === 0 ? (
              <div className="text-xs italic" style={{ color: G.ashRed }}>Nothing found — gather at {n.label} nodes</div>
            ) : (
              <div className="grid grid-cols-2 gap-0.5">
                {items.map(({ item, qty }) => {
                  const t = tierLookup[item.key] ?? 0;
                  const sub = t <= 5
                    ? `T${t} · ${item.rarity.replace(/_/g,' ')}`
                    : `T${t} rare · ${item.rarity.replace(/_/g,' ')}`;
                  return <ItemRow key={item.key} emoji={item.emoji} label={item.label} qty={qty} sub={sub} />;
                })}
              </div>
            )}
          </CollapsibleSection>
        );
      })}

      {/* ── Sky Fortress Materials ───────────────────────────── */}
      {(state.skyFortressMaterials ?? 0) > 0 && (
        <CollapsibleSection icon="🏰" label="Sky Fortress" badge="Zone 13+">
          <ItemRow emoji="🪨" label="Skystone Fragment" qty={state.skyFortressMaterials ?? 0} sub="uncommon" />
        </CollapsibleSection>
      )}

      {/* ── Zone Drops ───────────────────────────────────────── */}
      {(() => {
        const LOOKUP = { ...GOBLIN_BLOOD_BY_KEY, ...DEMON_BLOOD_BY_KEY, ...OCULUS_BY_KEY };
        const items = Object.entries(fm)
          .filter(([k, qty]) => qty > 0 && LOOKUP[k])
          .map(([k, qty]) => ({ item: LOOKUP[k], qty }));
        if (!items.length) return null;
        return (
          <CollapsibleSection icon="🩸" label="Zone Drops" badge={`${items.length}`}>
            <div className="grid grid-cols-2 gap-0.5">
              {items.map(({ item, qty }) => (
                <ItemRow key={item.key} emoji={item.emoji} label={item.label} qty={qty} sub={item.rarity.replace(/_/g,' ')} />
              ))}
            </div>
          </CollapsibleSection>
        );
      })()}

      {/* ── All Crafted Potions ──────────────────────────────── */}
      {(() => {
        const now = Date.now();

        // Build per-category potion lists (only owned quantities)
        const meadowPotions = Object.entries(MEADOW_POTION_ITEM_BY_KEY)
          .map(([key, def]) => ({ key, def, qty: fm[key] ?? 0 }))
          .filter(p => p.qty > 0);
        const meadowActive   = (state.meadowPotionExpiry ?? 0) > now;

        const gatherXpPotions = GATHER_POTION_DEFS
          .map(p => ({ key: p.key, def: p, qty: fm[p.key] ?? 0 }))
          .filter(p => p.qty > 0);
        const gatherXpActive  = (state.gatherPotionTicksLeft ?? 0) > 0;

        const gatherRagePotions = GATHER_RAGE_POTION_DEFS
          .map(p => ({ key: p.key, def: p, qty: fm[p.key] ?? 0 }))
          .filter(p => p.qty > 0);
        const gatherRageActive  = (state.gatherRagePotionTicksLeft ?? 0) > 0;

        const gatherBlitzPotions = GATHER_BLITZ_POTION_DEFS
          .map(p => ({ key: p.key, def: p, qty: fm[p.key] ?? 0 }))
          .filter(p => p.qty > 0);
        const gatherBlitzActive  = (state.gatherBlitzPotionTicksLeft ?? 0) > 0;

        const combatXpPotions = XP_POTION_DEFS
          .map(p => ({ key: p.key, def: p, qty: fm[p.key] ?? 0 }))
          .filter(p => p.qty > 0);
        const combatXpActive  = (state.combatXpPotionExpiry ?? 0) > now;

        const combatRagePotions = COMBAT_RAGE_POTION_DEFS
          .map(p => ({ key: p.key, def: p, qty: fm[p.key] ?? 0 }))
          .filter(p => p.qty > 0);
        const combatRageActive  = (state.combatRagePotionExpiry ?? 0) > now;

        const combatBlitzPotions = COMBAT_BLITZ_POTION_DEFS
          .map(p => ({ key: p.key, def: p, qty: fm[p.key] ?? 0 }))
          .filter(p => p.qty > 0);
        const combatBlitzActive  = (state.combatBlitzPotionExpiry ?? 0) > now;

        const totalPotionStacks = meadowPotions.length + gatherXpPotions.length + gatherRagePotions.length +
          gatherBlitzPotions.length + combatXpPotions.length + combatRagePotions.length + combatBlitzPotions.length;

        if (totalPotionStacks === 0) return null;

        // Shared row renderer for potion rows
        function PotRow({ emoji, name, qty, subLabel, onUse, active, activeLabel }: {
          emoji: string; name: string; qty: number; subLabel?: string;
          onUse: () => void; active: boolean; activeLabel?: string;
        }) {
          return (
            <div className="flex items-center gap-1.5 px-2 py-1 rounded" style={{ background: G.rowBg, border: G.rowBdr }}>
              <span className="text-base leading-none flex-shrink-0">{emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-bold truncate" style={{ color: G.bone }}>{name}</div>
                {subLabel && <div className="text-[10px]" style={{ color: G.boneDim }}>{subLabel}</div>}
              </div>
              <span className="text-sm font-black tabular-nums mr-1 flex-shrink-0" style={{ color: G.redBright }}>×{fmtN(qty)}</span>
              <button onClick={onUse} disabled={active}
                className="text-xs font-black px-1.5 py-0.5 rounded uppercase tracking-wide active:scale-95 flex-shrink-0"
                style={active
                  ? { background: G.ashRedDim, color: G.ashRed, cursor: 'not-allowed', border: `1px solid ${G.ashRed}` }
                  : { background: 'rgba(130,20,20,0.5)', color: G.bone, cursor: 'pointer', border: `1px solid ${G.red}` }}>
                {active ? (activeLabel ?? '●') : 'Use'}
              </button>
            </div>
          );
        }

        function ActiveBadge({ label }: { label: string }) {
          return (
            <span className="text-[10px] font-black px-1.5 py-0.5 rounded"
              style={{ background: 'rgba(30,90,30,0.4)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.3)' }}>
              ● {label}
            </span>
          );
        }

        function SubHdr({ label, badge }: { label: string; badge?: React.ReactNode }) {
          return (
            <div className="flex items-center gap-1.5 mb-0.5 mt-1.5 first:mt-0">
              <span className="text-[10px] font-black uppercase tracking-wider" style={{ color: G.boneDim }}>{label}</span>
              {badge}
            </div>
          );
        }

        return (
          <CollapsibleSection icon="🧪" label="Crafted Potions" badge={`${totalPotionStacks}`}>
            {/* Meadow event potions */}
            {meadowPotions.length > 0 && (
              <>
                <SubHdr label="⚔️ Combat Tonics" badge={meadowActive ? <ActiveBadge label={`${Math.ceil(((state.meadowPotionExpiry??0) - now)/1000)}s left`} /> : undefined} />
                <div className="flex flex-col gap-0.5">
                  {meadowPotions.map(({ key, def, qty }) => (
                    <PotRow key={key} emoji={def.emoji} name={def.label} qty={qty}
                      onUse={() => dispatch({ type: 'USE_MEADOW_POTION', payload: { key } })}
                      active={meadowActive} activeLabel="Active" />
                  ))}
                </div>
              </>
            )}

            {/* Combat XP Elixirs */}
            {combatXpPotions.length > 0 && (
              <>
                <SubHdr label="⭐ Combat XP Elixirs" badge={combatXpActive ? <ActiveBadge label={`${Math.ceil(((state.combatXpPotionExpiry??0) - now)/1000)}s left`} /> : undefined} />
                <div className="flex flex-col gap-0.5">
                  {combatXpPotions.map(({ key, def, qty }) => (
                    <PotRow key={key} emoji={def.emoji} name={def.name} qty={qty}
                      subLabel={`×${def.xpMult} XP · ${Math.round(def.durationMs/1000)}s`}
                      onUse={() => dispatch({ type: 'USE_XP_POTION', payload: { key } })}
                      active={combatXpActive} activeLabel="Active" />
                  ))}
                </div>
              </>
            )}

            {/* Combat Rage Potions */}
            {combatRagePotions.length > 0 && (
              <>
                <SubHdr label="🔥 Combat Rage" badge={combatRageActive ? <ActiveBadge label={`${Math.ceil(((state.combatRagePotionExpiry??0) - now)/1000)}s left`} /> : undefined} />
                <div className="flex flex-col gap-0.5">
                  {combatRagePotions.map(({ key, def, qty }) => (
                    <PotRow key={key} emoji={def.emoji} name={def.name} qty={qty}
                      subLabel={`×${def.atkMult} ATK · ${Math.round(def.durationMs/1000)}s`}
                      onUse={() => dispatch({ type: 'USE_COMBAT_RAGE', payload: { key } })}
                      active={combatRageActive} activeLabel="Active" />
                  ))}
                </div>
              </>
            )}

            {/* Combat Blitz Potions */}
            {combatBlitzPotions.length > 0 && (
              <>
                <SubHdr label="⚡ Combat Blitz" badge={combatBlitzActive ? <ActiveBadge label={`${Math.ceil(((state.combatBlitzPotionExpiry??0) - now)/1000)}s left`} /> : undefined} />
                <div className="flex flex-col gap-0.5">
                  {combatBlitzPotions.map(({ key, def, qty }) => (
                    <PotRow key={key} emoji={def.emoji} name={def.name} qty={qty}
                      subLabel={`+${def.extraHits} hits · ${Math.round(def.durationMs/1000)}s`}
                      onUse={() => dispatch({ type: 'USE_COMBAT_BLITZ', payload: { key } })}
                      active={combatBlitzActive} activeLabel="Active" />
                  ))}
                </div>
              </>
            )}

            {/* Gather XP Tonics */}
            {gatherXpPotions.length > 0 && (
              <>
                <SubHdr label="🌿 Gather XP Tonics" badge={gatherXpActive ? <ActiveBadge label={`${state.gatherPotionTicksLeft} ticks`} /> : undefined} />
                <div className="flex flex-col gap-0.5">
                  {gatherXpPotions.map(({ key, def, qty }) => (
                    <PotRow key={key} emoji={def.emoji} name={def.name} qty={qty}
                      subLabel={`×${def.xpMult} XP · ${def.ticks} ticks`}
                      onUse={() => dispatch({ type: 'USE_GATHER_POTION', payload: { key } })}
                      active={gatherXpActive} activeLabel="Active" />
                  ))}
                </div>
              </>
            )}

            {/* Gather Yield Tonics */}
            {gatherRagePotions.length > 0 && (
              <>
                <SubHdr label="🌾 Gather Yield Tonics" badge={gatherRageActive ? <ActiveBadge label={`${state.gatherRagePotionTicksLeft} ticks`} /> : undefined} />
                <div className="flex flex-col gap-0.5">
                  {gatherRagePotions.map(({ key, def, qty }) => (
                    <PotRow key={key} emoji={def.emoji} name={def.name} qty={qty}
                      subLabel={`×${def.yieldMult} yield · ${def.ticks} ticks`}
                      onUse={() => dispatch({ type: 'USE_GATHER_RAGE', payload: { key } })}
                      active={gatherRageActive} activeLabel="Active" />
                  ))}
                </div>
              </>
            )}

            {/* Gather Blitz Tonics */}
            {gatherBlitzPotions.length > 0 && (
              <>
                <SubHdr label="✨ Gather Blitz Tonics" badge={gatherBlitzActive ? <ActiveBadge label={`${state.gatherBlitzPotionTicksLeft} ticks`} /> : undefined} />
                <div className="flex flex-col gap-0.5">
                  {gatherBlitzPotions.map(({ key, def, qty }) => (
                    <PotRow key={key} emoji={def.emoji} name={def.name} qty={qty}
                      subLabel={`+${def.extraRolls} rolls · ${def.ticks} ticks`}
                      onUse={() => dispatch({ type: 'USE_GATHER_BLITZ', payload: { key } })}
                      active={gatherBlitzActive} activeLabel="Active" />
                  ))}
                </div>
              </>
            )}
          </CollapsibleSection>
        );
      })()}

      {/* ── Combat Materials ─────────────────────────────────── */}
      {(() => {
        const RARITY_LOCAL = ['common','uncommon','rare','epic','legendary'];
        const mats = CRAFTING_MATERIALS
          .map(mat => ({ mat, qty: fm[mat.id] ?? 0 }))
          .filter(({ qty }) => qty > 0)
          .sort((a,b) => RARITY_LOCAL.indexOf(b.mat.rarity)-RARITY_LOCAL.indexOf(a.mat.rarity));
        if (!mats.length) return null;

        const byZone: Record<number, typeof mats> = {};
        for (const e of mats) { if (!byZone[e.mat.zone]) byZone[e.mat.zone]=[]; byZone[e.mat.zone].push(e); }

        return (
          <CollapsibleSection icon="⚔️" label="Combat Materials" badge={`${mats.length}`}>
            <div className="flex flex-col gap-1">
              {Object.entries(byZone).sort(([a],[b])=>Number(a)-Number(b)).map(([zone, entries]) => (
                <div key={zone}>
                  <div className="text-xs font-black uppercase tracking-wider mb-0.5" style={{ color: G.ashRed }}>
                    Zone {Number(zone)+1}
                  </div>
                  <div className="grid grid-cols-2 gap-0.5">
                    {entries.map(({ mat, qty }) => (
                      <ItemRow key={mat.id} emoji={mat.emoji} label={mat.name} qty={qty} sub={mat.rarity} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CollapsibleSection>
        );
      })()}

    </div>
  );
}
