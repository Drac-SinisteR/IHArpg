import { useState, useMemo, useEffect, useCallback } from 'react';
import { useGame } from '@/game/useGame';
import { FIELD_DROP_BY_KEY, POTION_TIERS, GATHER_NODE_INFO, MEADOW_POTION_ITEM_BY_KEY, GOBLIN_BLOOD_BY_KEY, DEMON_BLOOD_BY_KEY, OCULUS_BY_KEY } from '@/game/data';
import { XP_POTION_DEFS, GATHER_POTION_DEFS, ALL_WEAPON_DEFS, ALL_ARMOR_DEFS, ALL_RING_DEFS, ALL_NECKLACE_DEFS, ALL_TALISMAN_DEFS, craftMinLevel, gearItemKey, getGearDef } from '@/game/craftingData';
import { fmtN } from '@/lib/utils';
import { useMarket } from '@/hooks/useMarket';
import type { MarketListing, MarketTransaction, MarketBuyOrder } from '@/hooks/useMarket';

type MarketCat = 'common' | 'rare' | 'potion' | 'crafted' | 'orders' | 'log' | 'mine';
type SellCat   = 'common' | 'rare' | 'potion' | 'crafted';
type AppView   = 'browse' | 'sell' | 'new-buy-order';

interface SellableItem {
  key: string; label: string; emoji: string;
  rarity: string; color: string; category: SellCat; ownedQty: number;
  minLevel?: number;
}

const RARITY_ORDER: Record<string, number> = {
  common: 0, uncommon: 1, rare: 2, epic: 3, very_rare: 4,
  scarce: 5, ultra_rare: 6, mythic: 7, ancient: 8, legendary: 9,
};

const SLOT_COLORS: Record<string, string> = {
  weapon: '#f87171', armor: '#60a5fa', ring: '#a78bfa',
  necklace: '#34d399', talisman: '#fbbf24',
};
function gearRarity(tier: number): string {
  if (tier <= 4) return 'uncommon';
  if (tier <= 8) return 'rare';
  if (tier <= 12) return 'epic';
  if (tier <= 16) return 'very_rare';
  return 'legendary';
}

/* ── palette ──────────────────────────────────────────────────────────────── */
const C = {
  bg0:    '#0d0d0f',
  bg1:    '#161618',
  bg2:    '#1e1e21',
  panel:  '#111113',
  border: 'rgba(180,20,20,0.15)',
  borderHi: 'rgba(220,38,38,0.50)',
  cyan:   '#ef4444',
  cyanDim:'rgba(220,38,38,0.14)',
  cyanGlow:'rgba(220,38,38,0.30)',
  blue:   '#f87171',
  indigo: '#818cf8',
  gold:   '#f59e0b',
  goldDim:'rgba(245,158,11,0.12)',
  red:    '#b91c1c',
  redDim: 'rgba(185,28,28,0.18)',
  green:  '#10b981',
  greenDim:'rgba(16,185,129,0.10)',
  violet: '#a78bfa',
  violetDim: 'rgba(167,139,250,0.12)',
  textPrimary: '#ffffff',
  textSub:     '#fda4a4',
  textMuted:   '#9ca3af',
};

function TechLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[12px] font-black uppercase tracking-[0.18em]"
      style={{ color: C.textSub, letterSpacing: '0.18em' }}>
      {children}
    </span>
  );
}

function CatBtn({ active, onClick, children }: { active: boolean; onClick(): void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className="flex-1 py-1 text-[12px] font-black uppercase tracking-wider transition-all"
      style={{
        background: active ? C.cyanDim : 'transparent',
        color: active ? C.cyan : C.textSub,
        border: `1px solid ${active ? C.borderHi : C.border}`,
        boxShadow: active ? `0 0 10px ${C.cyanGlow}` : 'none',
      }}>
      {children}
    </button>
  );
}

function Divider() {
  return <div style={{ height: 1, background: `linear-gradient(90deg, transparent, ${C.borderHi}, transparent)` }} />;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  if (diff < 60_000) return 'just now';
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  return `${Math.floor(diff / 86_400_000)}d ago`;
}

/* ── main component ───────────────────────────────────────────────────────── */
export function MarketTab() {
  const { state, dispatch, saveGame } = useGame();

  /* browse / sell state */
  const [cat, setCat]             = useState<MarketCat>('common');
  const [search, setSearch]       = useState('');
  const [view, setView]           = useState<AppView>('browse');
  const [sellCat, setSellCat]     = useState<SellCat>('common');
  const [selected, setSelected]   = useState<SellableItem | null>(null);
  const [sellQty, setSellQty]     = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [feedback, setFeedback]   = useState<{ msg: string; ok: boolean } | null>(null);
  const [busy, setBusy]           = useState(false);

  /* partial-buy state */
  const [buyingId, setBuyingId]   = useState<number | null>(null);
  const [buyQtyStr, setBuyQtyStr] = useState('');

  /* buy-orders state */
  const [buyOrders, setBuyOrders]     = useState<MarketBuyOrder[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersMine, setOrdersMine]   = useState(false);
  const [ordersCat, setOrdersCat]     = useState<SellCat>('common');
  const [orderItem, setOrderItem]     = useState<SellableItem | null>(null);
  const [orderQty, setOrderQty]       = useState('');
  const [orderPrice, setOrderPrice]   = useState('');
  const [fillingOrderId, setFillingOrderId] = useState<number | null>(null);
  const [fillQtyStr, setFillQtyStr]   = useState('');

  /* log state */
  const [transactions, setTransactions] = useState<MarketTransaction[]>([]);
  const [logLoading, setLogLoading]     = useState(false);

  const showMine = cat === 'mine';
  const browseCat = (cat === 'orders' || cat === 'log') ? 'common' : cat;

  const {
    listings, loading,
    listItem, buyItem, cancelListing,
    fetchTransactions, fetchBuyOrders, placeBuyOrder, cancelBuyOrder, fillBuyOrder,
  } = useMarket(showMine ? 'all' : browseCat, search, showMine);

  /* ── lazy-load orders & log when tab activates ─────────────────────────── */
  const loadOrders = useCallback(async (mine: boolean, cat: string) => {
    setOrdersLoading(true);
    const orders = await fetchBuyOrders(mine, cat);
    setBuyOrders(orders);
    setOrdersLoading(false);
  }, [fetchBuyOrders]);

  useEffect(() => {
    if (cat !== 'orders') return;
    loadOrders(ordersMine, ordersMine ? 'all' : ordersCat);
  }, [cat, ordersMine, ordersCat, loadOrders]);

  useEffect(() => {
    if (cat !== 'log') return;
    setLogLoading(true);
    fetchTransactions().then(txns => {
      setTransactions(txns);
      setLogLoading(false);
    });
  }, [cat, fetchTransactions]);

  /* ── sellable inventory ─────────────────────────────────────────────────── */
  const sellable = useMemo((): SellableItem[] => {
    const out: SellableItem[] = [];
    const meadow = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
    const meadowMeta: Record<string, { label: string; emoji: string; color: string }> = {
      forest:   { label: 'Wood',  emoji: '🌲', color: GATHER_NODE_INFO.forest.color   },
      mountain: { label: 'Ore',   emoji: '⛰️', color: GATHER_NODE_INFO.mountain.color },
      quarry:   { label: 'Stone', emoji: '🪨', color: GATHER_NODE_INFO.quarry.color   },
      fishing:  { label: 'Fish',  emoji: '🐟', color: GATHER_NODE_INFO.fishing.color  },
    };
    for (const [nodeKey, qty] of Object.entries(meadow)) {
      if (qty <= 0) continue;
      const m = meadowMeta[nodeKey];
      out.push({ key: `meadow_${nodeKey}`, label: m.label, emoji: m.emoji,
        rarity: 'common', color: m.color, category: 'common', ownedQty: qty });
    }
    for (const [key, qty] of Object.entries(state.fieldMaterials ?? {})) {
      if (qty <= 0) continue;
      const def = FIELD_DROP_BY_KEY[key];
      if (def) {
        out.push({ key, label: def.label, emoji: def.emoji, rarity: def.rarity,
          color: def.color, category: def.rarity === 'common' ? 'common' : 'rare', ownedQty: qty });
        continue;
      }
      const blood = GOBLIN_BLOOD_BY_KEY[key] ?? DEMON_BLOOD_BY_KEY[key];
      if (blood) {
        out.push({ key, label: blood.label, emoji: blood.emoji, rarity: blood.rarity,
          color: blood.color, category: 'rare', ownedQty: qty });
        continue;
      }
      const oculus = OCULUS_BY_KEY[key];
      if (oculus) {
        out.push({ key, label: oculus.label, emoji: oculus.emoji, rarity: oculus.rarity,
          color: oculus.color, category: 'rare', ownedQty: qty });
      }
    }
    const sfMats = state.skyFortressMaterials ?? 0;
    if (sfMats > 0) {
      out.push({ key: 'skystone_fragment', label: 'Skystone Fragment', emoji: '🪨',
        rarity: 'uncommon', color: '#818cf8', category: 'rare', ownedQty: sfMats });
    }
    const potions = [
      { tier: 1, qty: state.player.potions },
      { tier: 2, qty: state.player.midPotions ?? 0 },
      { tier: 3, qty: state.player.largePotions ?? 0 },
      { tier: 4, qty: state.player.superPotions ?? 0 },
    ];
    for (const { tier, qty } of potions) {
      if (qty <= 0) continue;
      const def = POTION_TIERS[tier - 1];
      out.push({ key: `potion_t${tier}`, label: def.label, emoji: def.emoji,
        rarity: 'potion', color: '#818cf8', category: 'potion', ownedQty: qty });
    }
    for (const [key, def] of Object.entries(MEADOW_POTION_ITEM_BY_KEY)) {
      const qty = (state.fieldMaterials ?? {})[key] ?? 0;
      if (qty <= 0) continue;
      out.push({ key, label: def.label, emoji: def.emoji,
        rarity: 'potion', color: def.color, category: 'potion', ownedQty: qty });
    }
    // Crafted gear from bag — skip equipped and locked items
    const eq = (state.craftedEquipment ?? {}) as Record<string, { typeId: string; tier: number } | undefined>;
    for (const bagItem of (state.craftedBag ?? [])) {
      if (bagItem.qty <= 0) continue;
      if (bagItem.locked) continue;
      const equippedSlot = eq[bagItem.slot];
      if (equippedSlot?.typeId === bagItem.typeId && equippedSlot?.tier === bagItem.tier) continue;
      const def = getGearDef(bagItem.slot, bagItem.typeId, bagItem.tier);
      if (!def) continue;
      const minLevel = craftMinLevel(def.recipe.map(r => r.materialId));
      out.push({
        key: gearItemKey(bagItem.slot, bagItem.typeId, bagItem.tier),
        label: def.name, emoji: def.emoji,
        rarity: gearRarity(bagItem.tier), color: SLOT_COLORS[bagItem.slot] ?? '#94a3b8',
        category: 'crafted', ownedQty: bagItem.qty, minLevel,
      });
    }
    // XP Elixirs
    for (const pot of XP_POTION_DEFS) {
      const qty = (state.fieldMaterials ?? {})[pot.key] ?? 0;
      if (qty <= 0) continue;
      const minLevel = craftMinLevel(pot.recipe.map(r => r.materialId));
      out.push({ key: pot.key, label: pot.name, emoji: pot.emoji,
        rarity: 'rare', color: '#818cf8', category: 'crafted', ownedQty: qty, minLevel });
    }
    // Gathering Tonics
    for (const pot of GATHER_POTION_DEFS) {
      const qty = (state.fieldMaterials ?? {})[pot.key] ?? 0;
      if (qty <= 0) continue;
      const minLevel = craftMinLevel(pot.recipe.map(r => r.materialId));
      out.push({ key: pot.key, label: pot.name, emoji: pot.emoji,
        rarity: 'uncommon', color: '#34d399', category: 'crafted', ownedQty: qty, minLevel });
    }
    return out.sort((a, b) => (RARITY_ORDER[a.rarity] ?? 0) - (RARITY_ORDER[b.rarity] ?? 0));
  }, [state.fieldMaterials, state.meadowResources, state.player, state.skyFortressMaterials, state.craftedBag]);

  /* ── full catalog for buy-order item picker ─────────────────────────────── */
  const fullCatalog = useMemo((): SellableItem[] => {
    const items: SellableItem[] = [
      { key: 'meadow_forest',   label: 'Wood',  emoji: '🌲', rarity: 'common', color: GATHER_NODE_INFO.forest.color,   category: 'common', ownedQty: 0 },
      { key: 'meadow_mountain', label: 'Ore',   emoji: '⛰️', rarity: 'common', color: GATHER_NODE_INFO.mountain.color, category: 'common', ownedQty: 0 },
      { key: 'meadow_quarry',   label: 'Stone', emoji: '🪨', rarity: 'common', color: GATHER_NODE_INFO.quarry.color,   category: 'common', ownedQty: 0 },
      { key: 'meadow_fishing',  label: 'Fish',  emoji: '🐟', rarity: 'common', color: GATHER_NODE_INFO.fishing.color,  category: 'common', ownedQty: 0 },
    ];
    for (const [key, def] of Object.entries(FIELD_DROP_BY_KEY)) {
      items.push({ key, label: def.label, emoji: def.emoji, rarity: def.rarity,
        color: def.color, category: (def.rarity === 'common' ? 'common' : 'rare'), ownedQty: 0 });
    }
    items.push({ key: 'skystone_fragment', label: 'Skystone Fragment', emoji: '🪨',
      rarity: 'uncommon', color: '#818cf8', category: 'rare', ownedQty: 0 });
    for (const [key, def] of Object.entries(GOBLIN_BLOOD_BY_KEY)) {
      items.push({ key, label: def.label, emoji: def.emoji, rarity: def.rarity,
        color: def.color, category: 'rare', ownedQty: 0 });
    }
    for (const [key, def] of Object.entries(DEMON_BLOOD_BY_KEY)) {
      items.push({ key, label: def.label, emoji: def.emoji, rarity: def.rarity,
        color: def.color, category: 'rare', ownedQty: 0 });
    }
    for (const [key, def] of Object.entries(OCULUS_BY_KEY)) {
      items.push({ key, label: def.label, emoji: def.emoji, rarity: def.rarity,
        color: def.color, category: 'rare', ownedQty: 0 });
    }
    for (let tier = 1; tier <= 4; tier++) {
      const def = POTION_TIERS[tier - 1];
      if (def) items.push({ key: `potion_t${tier}`, label: def.label, emoji: def.emoji,
        rarity: 'potion', color: '#818cf8', category: 'potion', ownedQty: 0 });
    }
    for (const [key, def] of Object.entries(MEADOW_POTION_ITEM_BY_KEY)) {
      items.push({ key, label: def.label, emoji: def.emoji,
        rarity: 'potion', color: def.color, category: 'potion', ownedQty: 0 });
    }
    // All crafted gear
    const allGearDefs = [...ALL_WEAPON_DEFS, ...ALL_ARMOR_DEFS, ...ALL_RING_DEFS, ...ALL_NECKLACE_DEFS, ...ALL_TALISMAN_DEFS];
    for (const def of allGearDefs) {
      items.push({
        key: gearItemKey(def.slot, def.typeId, def.tier),
        label: def.name, emoji: def.emoji,
        rarity: gearRarity(def.tier), color: SLOT_COLORS[def.slot] ?? '#94a3b8',
        category: 'crafted', ownedQty: 0, minLevel: craftMinLevel(def.recipe.map(r => r.materialId)),
      });
    }
    // All XP Elixirs
    for (const pot of XP_POTION_DEFS) {
      items.push({ key: pot.key, label: pot.name, emoji: pot.emoji,
        rarity: 'rare', color: '#818cf8', category: 'crafted', ownedQty: 0,
        minLevel: craftMinLevel(pot.recipe.map(r => r.materialId)) });
    }
    // All Gathering Tonics
    for (const pot of GATHER_POTION_DEFS) {
      items.push({ key: pot.key, label: pot.name, emoji: pot.emoji,
        rarity: 'uncommon', color: '#34d399', category: 'crafted', ownedQty: 0,
        minLevel: craftMinLevel(pot.recipe.map(r => r.materialId)) });
    }
    return items.sort((a, b) => (RARITY_ORDER[a.rarity] ?? 0) - (RARITY_ORDER[b.rarity] ?? 0));
  }, []);

  const sellFiltered   = useMemo(() => sellable.filter(i => i.category === sellCat), [sellable, sellCat]);
  const catalogFiltered = useMemo(() => fullCatalog.filter(i => i.category === ordersCat), [fullCatalog, ordersCat]);

  const sellQtyN   = Math.floor(Number(sellQty))   || 0;
  const sellPriceN = Math.floor(Number(sellPrice)) || 0;
  const maxQty     = selected?.ownedQty ?? 0;
  const canList    = !!(selected && sellQtyN >= 1 && sellQtyN <= maxQty && sellPriceN >= 1 && !busy);

  const orderQtyN   = Math.floor(Number(orderQty))   || 0;
  const orderPriceN = Math.floor(Number(orderPrice)) || 0;
  const orderTotalCost = orderQtyN * orderPriceN;
  const canOrder    = !!(orderItem && orderQtyN >= 1 && orderPriceN >= 1 && !busy && state.player.gold >= orderTotalCost);

  const ownedQtyByKey = useMemo(() =>
    Object.fromEntries(sellable.map(i => [i.key, i.ownedQty])),
    [sellable],
  );

  const flash = (msg: string, ok: boolean) => {
    setFeedback({ msg, ok });
    setTimeout(() => setFeedback(null), 4000);
  };

  const closeView = () => {
    setView('browse');
    setSelected(null); setSellQty(''); setSellPrice('');
    setOrderItem(null); setOrderQty(''); setOrderPrice('');
  };

  /* ── sell listing ───────────────────────────────────────────────────────── */
  const handleList = async () => {
    if (!canList || !selected) return;
    setBusy(true);
    const r = await listItem(
      state.player.name, selected.key, selected.label, selected.emoji,
      selected.rarity, selected.color, selected.category, sellQtyN, sellPriceN,
      selected.minLevel ?? 0,
    );
    setBusy(false);
    if (r.ok) {
      dispatch({ type: 'MARKET_LIST_ITEM', payload: { itemKey: selected.key, qty: sellQtyN } });
      setTimeout(saveGame, 300);
      flash(`ORDER PLACED — ${fmtN(sellQtyN)}× ${selected.label} @ ${fmtN(sellPriceN)} ◈ each`, true);
      closeView();
      setCat('mine');
    } else {
      flash(r.error ?? 'ORDER FAILED', false);
    }
  };

  /* ── buy (with optional partial qty) ───────────────────────────────────── */
  const handleBuy = async (l: MarketListing, qty?: number) => {
    const actualQty = qty ?? Number(l.qty);
    const total = actualQty * Number(l.price_gold);
    if (state.player.gold < total) { flash('INSUFFICIENT FUNDS', false); return; }
    setBusy(true);
    const r = await buyItem(l.id, state.player.name, actualQty);
    setBusy(false);
    if (r.ok && r.actualQty != null) {
      dispatch({ type: 'MARKET_BUY_ITEM', payload: {
        itemKey: l.item_key, qty: r.actualQty,
        costGold: r.actualQty * Number(l.price_gold),
      }});
      setTimeout(saveGame, 300);
      flash(`ACQUIRED — ${fmtN(r.actualQty)}× ${l.item_label}`, true);
      setBuyingId(null);
    } else {
      flash(r.error ?? 'TRANSACTION FAILED', false);
    }
  };

  const handleCancel = async (l: MarketListing) => {
    setBusy(true);
    const r = await cancelListing(l.id);
    setBusy(false);
    if (r.ok) {
      const qty = r.listing ? Number(r.listing.qty) : Number(l.qty);
      dispatch({ type: 'MARKET_BUY_ITEM', payload: { itemKey: l.item_key, qty, costGold: 0 } });
      setTimeout(saveGame, 300);
      flash(`ORDER CANCELLED — ${l.item_label} returned`, true);
    } else {
      flash(r.error ?? 'CANCEL FAILED', false);
    }
  };

  /* ── place buy order ────────────────────────────────────────────────────── */
  const handlePlaceOrder = async () => {
    if (!canOrder || !orderItem) return;
    if (state.player.gold < orderTotalCost) { flash('INSUFFICIENT GOLD', false); return; }
    setBusy(true);
    const r = await placeBuyOrder(
      state.player.name, orderItem.key, orderItem.label, orderItem.emoji,
      orderItem.rarity, orderItem.color, orderItem.category,
      orderQtyN, orderPriceN,
    );
    setBusy(false);
    if (r.ok) {
      dispatch({ type: 'MARKET_PLACE_BUY_ORDER', payload: { costGold: orderTotalCost } });
      setTimeout(saveGame, 300);
      flash(`BUY ORDER POSTED — ${fmtN(orderTotalCost)} ◈ held in escrow`, true);
      closeView();
      setCat('orders');
      setOrdersMine(true);
      loadOrders(true, 'all');
    } else {
      flash(r.error ?? 'ORDER FAILED', false);
    }
  };

  /* ── cancel buy order ───────────────────────────────────────────────────── */
  const handleCancelOrder = async (id: number) => {
    setBusy(true);
    const r = await cancelBuyOrder(id);
    setBusy(false);
    if (r.ok) {
      const refund = r.refundGold ?? 0;
      if (refund > 0) {
        dispatch({ type: 'MARKET_CANCEL_BUY_ORDER', payload: { refundGold: refund } });
        setTimeout(saveGame, 300);
      }
      setBuyOrders(prev => prev.filter(o => o.id !== id));
      flash(refund > 0 ? `ORDER CANCELLED — ${fmtN(refund)} ◈ refunded` : 'BUY ORDER CANCELLED', true);
    } else {
      flash(r.error ?? 'CANCEL FAILED', false);
    }
  };

  /* ── fill buy order (seller) ────────────────────────────────────────────── */
  const handleFillOrder = async (order: MarketBuyOrder, qty: number) => {
    const owned = ownedQtyByKey[order.item_key] ?? 0;
    if (qty < 1 || qty > owned) { flash('NOT ENOUGH ITEMS', false); return; }
    setBusy(true);
    const r = await fillBuyOrder(order.id, state.player.name, qty);
    setBusy(false);
    if (r.ok && r.paidGold != null) {
      dispatch({ type: 'MARKET_FILL_BUY_ORDER', payload: { itemKey: order.item_key, qty, earnedGold: r.paidGold } });
      setTimeout(saveGame, 300);
      flash(`SOLD — ${fmtN(qty)}× ${order.item_label} · +${fmtN(r.paidGold)} ◈`, true);
      setFillingOrderId(null);
      setFillQtyStr('');
      loadOrders(ordersMine, ordersMine ? 'all' : ordersCat);
    } else {
      flash(r.error ?? 'FILL FAILED', false);
    }
  };

  const shellStyle: React.CSSProperties = {
    background: C.bg0,
    backgroundImage: `
      linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)
    `,
    backgroundSize: '32px 32px',
  };

  /* ═══════════════════════════════════════════════════════════════════════
     SELL PANEL
  ═══════════════════════════════════════════════════════════════════════ */
  if (view === 'sell') {
    const totalGold = sellQtyN * sellPriceN;
    return (
      <div className="flex flex-col h-full" style={shellStyle}>
        <div className="flex-shrink-0 px-4 py-3" style={{ background: C.bg1, borderBottom: `1px solid ${C.borderHi}`, boxShadow: `0 1px 0 ${C.cyanGlow}` }}>
          <div className="flex items-center gap-3">
            <button onClick={closeView}
              className="text-[13px] font-black uppercase tracking-widest px-2.5 py-1 transition-all active:scale-95"
              style={{ background: 'transparent', color: C.textSub, border: `1px solid ${C.border}` }}>
              ← BACK
            </button>
            <span className="text-sm font-black uppercase tracking-[0.2em]" style={{ color: C.cyan }}>
              // NEW SELL ORDER
            </span>
            <span className="ml-auto text-[12px] font-black uppercase tracking-widest" style={{ color: C.textMuted }}>
              MAX 10 · 90D EXPIRY
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
          <div>
            <TechLabel>// Select Category</TechLabel>
            <div className="flex gap-1 mt-1.5">
              {(['common','rare','potion','crafted'] as SellCat[]).map(c => (
                <CatBtn key={c} active={sellCat === c} onClick={() => { setSellCat(c); setSelected(null); }}>
                  {c === 'common' ? '◈ Common' : c === 'rare' ? '◆ Rare' : c === 'potion' ? '⬡ Potions' : '⚗️ Crafted'}
                </CatBtn>
              ))}
            </div>
          </div>
          <Divider />
          <div>
            <TechLabel>// Your Inventory — Click to Select</TechLabel>
            {sellFiltered.length === 0 ? (
              <div className="mt-3 py-6 text-center text-sm font-black uppercase tracking-widest" style={{ color: C.textMuted }}>
                &gt; NO ITEMS FOUND_
              </div>
            ) : (
              <div className="flex flex-col gap-1 mt-2">
                {sellFiltered.map(item => {
                  const isActive = selected?.key === item.key;
                  return (
                    <button key={item.key}
                      onClick={() => { setSelected(item); setSellQty(''); }}
                      className="flex items-center gap-2.5 px-3 py-2 text-left transition-all active:scale-[0.99]"
                      style={{
                        background: isActive ? `${item.color}14` : C.bg2,
                        border: `1px solid ${isActive ? item.color + '60' : C.border}`,
                        boxShadow: isActive ? `0 0 12px ${item.color}22` : 'none',
                      }}>
                      <span className="text-xl leading-none flex-shrink-0">{item.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-black truncate" style={{ color: isActive ? item.color : C.textPrimary }}>
                          {item.label}
                        </div>
                        <div className="text-[12px] uppercase tracking-widest" style={{ color: item.color + 'aa' }}>
                          {item.rarity.replace(/_/g,' ')}
                        </div>
                      </div>
                      <div className="text-sm font-black tabular-nums font-mono" style={{ color: C.textSub }}>
                        ×{fmtN(item.ownedQty)}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {selected && (
            <>
              <Divider />
              <div className="flex flex-col gap-3 p-3" style={{ background: C.bg2, border: `1px solid ${C.borderHi}`, boxShadow: `0 0 20px ${C.cyanGlow}` }}>
                <div className="flex items-center gap-2">
                  <div className="w-1 self-stretch" style={{ background: selected.color }} />
                  <span className="text-2xl">{selected.emoji}</span>
                  <div>
                    <div className="text-base font-black" style={{ color: selected.color }}>{selected.label}</div>
                    <div className="text-[12px] uppercase tracking-widest" style={{ color: C.textSub }}>STOCK: {fmtN(maxQty)}</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <TechLabel>QTY (1–{fmtN(maxQty)})</TechLabel>
                    <input type="number" min="1" max={maxQty} value={sellQty}
                      onChange={e => setSellQty(e.target.value)} placeholder="0"
                      className="w-full mt-1 px-2.5 py-1.5 text-base font-black outline-none tabular-nums font-mono"
                      style={{ background: '#020812', border: `1px solid ${C.borderHi}`, color: C.cyan, caretColor: C.cyan }} />
                  </div>
                  <div>
                    <TechLabel>PRICE PER UNIT ◈</TechLabel>
                    <input type="number" min="1" value={sellPrice}
                      onChange={e => setSellPrice(e.target.value)} placeholder="0"
                      className="w-full mt-1 px-2.5 py-1.5 text-base font-black outline-none tabular-nums font-mono"
                      style={{ background: '#020812', border: `1px solid ${C.borderHi}`, color: C.gold, caretColor: C.gold }} />
                  </div>
                </div>
                {sellQtyN > 0 && sellPriceN > 0 && sellQtyN <= maxQty && (
                  <div className="flex items-center gap-2 px-2 py-1.5" style={{ background: C.goldDim, border: `1px solid rgba(245,158,11,0.3)` }}>
                    <span className="text-[12px] font-black uppercase tracking-widest" style={{ color: C.gold }}>TOTAL VALUE</span>
                    <span className="ml-auto text-base font-black tabular-nums font-mono" style={{ color: C.gold }}>{fmtN(totalGold)} ◈</span>
                  </div>
                )}
                {sellQtyN > maxQty && (
                  <div className="text-[13px] font-black uppercase tracking-widest" style={{ color: C.red }}>⚠ QTY EXCEEDS STOCK</div>
                )}
                <button disabled={!canList} onClick={handleList}
                  className="w-full py-2.5 text-sm font-black uppercase tracking-[0.2em] transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{
                    background: canList ? `linear-gradient(135deg, ${C.cyanDim}, rgba(0,200,255,0.06))` : 'transparent',
                    color: canList ? C.cyan : C.textMuted,
                    border: `1px solid ${canList ? C.borderHi : C.border}`,
                    boxShadow: canList ? `0 0 16px ${C.cyanGlow}` : 'none',
                  }}>
                  {busy ? '// PROCESSING…' : '▶ POST SELL ORDER'}
                </button>
              </div>
            </>
          )}

          {feedback && (
            <div className="px-3 py-2 text-[13px] font-black uppercase tracking-widest"
              style={{
                background: feedback.ok ? C.greenDim : C.redDim,
                color: feedback.ok ? C.green : C.red,
                border: `1px solid ${feedback.ok ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
              }}>
              {feedback.ok ? '✓' : '✗'} {feedback.msg}
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════
     NEW BUY ORDER PANEL
  ═══════════════════════════════════════════════════════════════════════ */
  if (view === 'new-buy-order') {
    return (
      <div className="flex flex-col h-full" style={shellStyle}>
        <div className="flex-shrink-0 px-4 py-3" style={{ background: C.bg1, borderBottom: `1px solid rgba(167,139,250,0.5)`, boxShadow: `0 1px 0 rgba(167,139,250,0.2)` }}>
          <div className="flex items-center gap-3">
            <button onClick={closeView}
              className="text-[13px] font-black uppercase tracking-widest px-2.5 py-1 transition-all active:scale-95"
              style={{ background: 'transparent', color: C.textSub, border: `1px solid ${C.border}` }}>
              ← BACK
            </button>
            <span className="text-sm font-black uppercase tracking-[0.2em]" style={{ color: C.violet }}>
              // POST BUY ORDER
            </span>
            <span className="ml-auto text-[12px] font-black uppercase tracking-widest" style={{ color: C.textMuted }}>
              MAX 5 · 30D EXPIRY
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
          <div className="px-3 py-2 text-[12px] font-black uppercase tracking-widest" style={{ background: C.violetDim, color: C.violet, border: `1px solid rgba(167,139,250,0.3)` }}>
            ℹ BUY ORDERS let sellers know what you want — no gold reserved upfront. Complete the purchase when a seller lists matching items.
          </div>

          <div>
            <TechLabel>// Select Category</TechLabel>
            <div className="flex gap-1 mt-1.5">
              {(['common','rare','potion','crafted'] as SellCat[]).map(c => (
                <CatBtn key={c} active={ordersCat === c} onClick={() => { setOrdersCat(c); setOrderItem(null); }}>
                  {c === 'common' ? '◈ Common' : c === 'rare' ? '◆ Rare' : c === 'potion' ? '⬡ Potions' : '⚗️ Crafted'}
                </CatBtn>
              ))}
            </div>
          </div>

          <Divider />

          <div>
            <TechLabel>// Select Item</TechLabel>
            {catalogFiltered.length === 0 ? (
              <div className="mt-3 py-6 text-center text-sm font-black uppercase tracking-widest" style={{ color: C.textMuted }}>
                &gt; NO ITEMS_
              </div>
            ) : (
              <div className="flex flex-col gap-1 mt-2">
                {catalogFiltered.map(item => {
                  const isActive = orderItem?.key === item.key;
                  return (
                    <button key={item.key}
                      onClick={() => setOrderItem(item)}
                      className="flex items-center gap-2.5 px-3 py-2 text-left transition-all active:scale-[0.99]"
                      style={{
                        background: isActive ? `${item.color}14` : C.bg2,
                        border: `1px solid ${isActive ? item.color + '60' : C.border}`,
                      }}>
                      <span className="text-xl leading-none flex-shrink-0">{item.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-black truncate" style={{ color: isActive ? item.color : C.textPrimary }}>
                          {item.label}
                        </div>
                        <div className="text-[12px] uppercase tracking-widest" style={{ color: item.color + 'aa' }}>
                          {item.rarity.replace(/_/g,' ')}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {orderItem && (
            <>
              <Divider />
              <div className="flex flex-col gap-3 p-3" style={{ background: C.bg2, border: `1px solid rgba(167,139,250,0.5)`, boxShadow: `0 0 20px rgba(167,139,250,0.15)` }}>
                <div className="flex items-center gap-2">
                  <div className="w-1 self-stretch" style={{ background: orderItem.color }} />
                  <span className="text-2xl">{orderItem.emoji}</span>
                  <div>
                    <div className="text-base font-black" style={{ color: orderItem.color }}>{orderItem.label}</div>
                    <div className="text-[12px] uppercase tracking-widest" style={{ color: C.textSub }}>{orderItem.rarity.replace(/_/g,' ')}</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <TechLabel>QTY WANTED</TechLabel>
                    <input type="number" min="1" value={orderQty}
                      onChange={e => setOrderQty(e.target.value)} placeholder="0"
                      className="w-full mt-1 px-2.5 py-1.5 text-base font-black outline-none tabular-nums font-mono"
                      style={{ background: '#020812', border: `1px solid rgba(167,139,250,0.5)`, color: C.violet, caretColor: C.violet }} />
                  </div>
                  <div>
                    <TechLabel>MAX PRICE PER UNIT ◈</TechLabel>
                    <input type="number" min="1" value={orderPrice}
                      onChange={e => setOrderPrice(e.target.value)} placeholder="0"
                      className="w-full mt-1 px-2.5 py-1.5 text-base font-black outline-none tabular-nums font-mono"
                      style={{ background: '#020812', border: `1px solid rgba(167,139,250,0.5)`, color: C.gold, caretColor: C.gold }} />
                  </div>
                </div>
                {orderQtyN > 0 && orderPriceN > 0 && (
                  <div className="flex items-center gap-2 px-2 py-1.5" style={{ background: C.violetDim, border: `1px solid rgba(167,139,250,0.3)` }}>
                    <span className="text-[12px] font-black uppercase tracking-widest" style={{ color: C.violet }}>GOLD IN ESCROW</span>
                    <span className="ml-auto text-base font-black tabular-nums font-mono" style={{ color: C.gold }}>{fmtN(orderTotalCost)} ◈</span>
                  </div>
                )}
                {orderQtyN > 0 && orderPriceN > 0 && state.player.gold < orderTotalCost && (
                  <div className="text-[12px] font-black uppercase tracking-widest px-2 py-1" style={{ color: C.red }}>
                    ⚠ INSUFFICIENT GOLD — need {fmtN(orderTotalCost - state.player.gold)} ◈ more
                  </div>
                )}
                <button disabled={!canOrder} onClick={handlePlaceOrder}
                  className="w-full py-2.5 text-sm font-black uppercase tracking-[0.2em] transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{
                    background: canOrder ? C.violetDim : 'transparent',
                    color: canOrder ? C.violet : C.textMuted,
                    border: `1px solid ${canOrder ? 'rgba(167,139,250,0.5)' : C.border}`,
                    boxShadow: canOrder ? `0 0 16px rgba(167,139,250,0.2)` : 'none',
                  }}>
                  {busy ? '// PROCESSING…' : '▶ POST BUY ORDER'}
                </button>
              </div>
            </>
          )}

          {feedback && (
            <div className="px-3 py-2 text-[13px] font-black uppercase tracking-widest"
              style={{
                background: feedback.ok ? C.greenDim : C.redDim,
                color: feedback.ok ? C.green : C.red,
                border: `1px solid ${feedback.ok ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}`,
              }}>
              {feedback.ok ? '✓' : '✗'} {feedback.msg}
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ═══════════════════════════════════════════════════════════════════════
     BROWSE / ORDERS / LOG PANEL
  ═══════════════════════════════════════════════════════════════════════ */
  const isBrowseCatActive = cat === 'common' || cat === 'rare' || cat === 'potion' || cat === 'crafted' || cat === 'mine';

  return (
    <div className="flex flex-col h-full" style={shellStyle}>
      {/* header */}
      <div className="flex-shrink-0" style={{ background: C.bg1, borderBottom: `1px solid ${C.borderHi}`, boxShadow: `0 1px 0 ${C.cyanGlow}` }}>
        <div className="px-4 pt-3 pb-2">
          {/* title row */}
          <div className="flex items-center gap-3 mb-2">
            <div>
              <div className="text-[12px] font-black uppercase tracking-[0.25em] leading-none mb-0.5" style={{ color: C.textMuted }}>// EXCHANGE</div>
              <h2 className="text-base font-black uppercase tracking-widest leading-none"
                style={{ color: C.cyan, textShadow: `0 0 14px ${C.cyan}88` }}>
                Market Terminal
              </h2>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <div className="px-2.5 py-1 text-sm font-black tabular-nums font-mono"
                style={{ background: C.goldDim, color: C.gold, border: `1px solid rgba(245,158,11,0.25)` }}>
                {fmtN(state.player.gold)} ◈
              </div>
              <button onClick={() => setView('sell')}
                className="px-3 py-1 text-sm font-black uppercase tracking-widest transition-all active:scale-95"
                style={{ background: C.cyanDim, color: C.cyan, border: `1px solid ${C.borderHi}`, boxShadow: `0 0 10px ${C.cyanGlow}` }}>
                + SELL
              </button>
              <button onClick={() => { setView('new-buy-order'); setOrdersCat('common'); setOrderItem(null); setOrderQty(''); setOrderPrice(''); }}
                className="px-3 py-1 text-sm font-black uppercase tracking-widest transition-all active:scale-95"
                style={{ background: C.violetDim, color: C.violet, border: `1px solid rgba(167,139,250,0.4)` }}>
                + WANT
              </button>
            </div>
          </div>

          {/* search — only shown on browse tabs */}
          {isBrowseCatActive && (
            <div className="relative mb-2">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[13px] font-black pointer-events-none" style={{ color: C.cyan }}>▶</span>
              <input type="text" placeholder="SEARCH ITEMS…" value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-7 pr-3 py-1.5 text-sm font-black uppercase tracking-wider outline-none placeholder:opacity-30"
                style={{ background: C.bg0, border: `1px solid ${C.border}`, color: C.textPrimary, caretColor: C.cyan }} />
            </div>
          )}

          {/* category tabs */}
          <div className="flex gap-1 flex-wrap">
            <CatBtn active={cat === 'common'}  onClick={() => setCat('common')}>◈ Common</CatBtn>
            <CatBtn active={cat === 'rare'}    onClick={() => setCat('rare')}>◆ Rare</CatBtn>
            <CatBtn active={cat === 'potion'}  onClick={() => setCat('potion')}>⬡ Pots</CatBtn>
            <CatBtn active={cat === 'crafted'} onClick={() => setCat('crafted')}>⚗️ Crafted</CatBtn>
            <CatBtn active={cat === 'orders'}  onClick={() => setCat('orders')}>📋 Orders</CatBtn>
            <CatBtn active={cat === 'log'}     onClick={() => setCat('log')}>📜 Log</CatBtn>
            <CatBtn active={cat === 'mine'}    onClick={() => setCat('mine')}>⊞ Mine</CatBtn>
          </div>
        </div>
      </div>

      {/* feedback bar */}
      {feedback && (
        <div className="flex-shrink-0 px-4 py-1.5 text-[13px] font-black uppercase tracking-widest"
          style={{
            background: feedback.ok ? C.greenDim : C.redDim,
            color: feedback.ok ? C.green : C.red,
            borderBottom: `1px solid ${feedback.ok ? 'rgba(16,185,129,0.25)' : 'rgba(239,68,68,0.25)'}`,
          }}>
          {feedback.ok ? '✓' : '✗'} {feedback.msg}
        </div>
      )}

      {/* ── ORDERS TAB ─────────────────────────────────────────────────── */}
      {cat === 'orders' && (
        <div className="flex-1 overflow-y-auto">
          {/* sub-tabs */}
          <div className="flex items-center gap-2 px-3 py-2" style={{ borderBottom: `1px solid ${C.border}`, background: C.bg1 }}>
            <button onClick={() => setOrdersMine(false)}
              className="text-[12px] font-black uppercase tracking-widest px-2 py-0.5 transition-all"
              style={{ color: ordersMine ? C.textMuted : C.violet, background: ordersMine ? 'transparent' : C.violetDim, border: `1px solid ${ordersMine ? C.border : 'rgba(167,139,250,0.4)'}` }}>
              All Orders
            </button>
            <button onClick={() => setOrdersMine(true)}
              className="text-[12px] font-black uppercase tracking-widest px-2 py-0.5 transition-all"
              style={{ color: ordersMine ? C.violet : C.textMuted, background: ordersMine ? C.violetDim : 'transparent', border: `1px solid ${ordersMine ? 'rgba(167,139,250,0.4)' : C.border}` }}>
              Mine
            </button>
            {!ordersMine && (
              <>
                <div className="w-px h-4 mx-1" style={{ background: C.border }} />
                {(['common','rare','potion','crafted'] as SellCat[]).map(c => (
                  <button key={c} onClick={() => setOrdersCat(c)}
                    className="text-[12px] font-black uppercase tracking-widest px-2 py-0.5 transition-all"
                    style={{ color: ordersCat === c ? C.cyan : C.textMuted, background: ordersCat === c ? C.cyanDim : 'transparent', border: `1px solid ${ordersCat === c ? C.borderHi : C.border}` }}>
                    {c === 'common' ? '◈' : c === 'rare' ? '◆' : c === 'potion' ? '⬡' : '⚗️'}
                  </button>
                ))}
              </>
            )}
          </div>

          {ordersLoading ? (
            <div className="flex items-center justify-center py-12">
              <span className="text-sm font-black uppercase tracking-[0.3em] animate-pulse" style={{ color: C.textSub }}>// LOADING…</span>
            </div>
          ) : buyOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 gap-3 text-center">
              <div className="text-[12px] font-black uppercase tracking-[0.3em]" style={{ color: C.textMuted }}>
                {ordersMine ? '> NO ACTIVE BUY ORDERS_' : '> NO BUY ORDERS FOUND_'}
              </div>
              <div className="text-[13px] font-black uppercase tracking-widest" style={{ color: C.textMuted }}>
                Post a buy order with "+ WANT"
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-0.5 px-2 py-2">
              {buyOrders.map((order, i) => {
                const col = order.item_color || C.violet;
                const isMine = state.player.name === order.buyer_name;
                const isFilling = fillingOrderId === order.id;
                const ownedQty = ownedQtyByKey[order.item_key] ?? 0;
                const remaining = Math.max(0, Number(order.qty_wanted) - Number(order.qty_filled));
                const fillQtyN = Math.floor(Number(fillQtyStr)) || 0;
                const maxFill = Math.min(ownedQty, remaining);
                const canFill = fillQtyN >= 1 && fillQtyN <= maxFill && !busy;
                return (
                  <div key={order.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                    <div
                      className="flex items-center gap-2 px-2 py-2 transition-all"
                      style={{
                        background: i % 2 === 0 ? C.bg2 : 'transparent',
                        borderLeft: `2px solid ${col}55`,
                      }}>
                      <span className="text-xl leading-none w-7 text-center flex-shrink-0">{order.item_emoji}</span>
                      <div className="flex-1 min-w-0 flex items-center gap-1.5">
                        <span className="text-sm font-black truncate shrink" style={{ color: C.textPrimary }}>{order.item_label}</span>
                        <span className="text-[11px] font-black uppercase tracking-wider px-1 py-px flex-shrink-0"
                          style={{ background: `${col}18`, color: col, border: `1px solid ${col}35` }}>
                          {order.item_rarity.replace(/_/g,' ')}
                        </span>
                        <span className="text-[12px] uppercase tracking-widest font-bold flex-shrink-0" style={{ color: C.textMuted }}>
                          {order.buyer_name}
                        </span>
                      </div>
                      <div className="flex-shrink-0 text-right pl-1">
                        <span className="text-sm font-black tabular-nums font-mono" style={{ color: C.textSub }}>
                          ×{fmtN(remaining)}
                          {Number(order.qty_filled) > 0 && (
                            <span className="text-[10px] ml-1" style={{ color: C.textMuted }}>/{fmtN(order.qty_wanted)}</span>
                          )}
                        </span>
                      </div>
                      <div className="flex-shrink-0 text-right pl-2">
                        <span className="text-sm font-black tabular-nums font-mono" style={{ color: C.gold }}>
                          {fmtN(Number(order.price_per_unit))} ◈
                        </span>
                        <div className="text-[11px] font-black uppercase" style={{ color: C.textMuted }}>ea.</div>
                      </div>
                      <div className="w-20 flex-shrink-0 text-right">
                        {isMine ? (
                          <button disabled={busy} onClick={() => handleCancelOrder(order.id)}
                            className="text-[12px] font-black uppercase tracking-wider px-2 py-1 transition-all active:scale-95 disabled:opacity-30"
                            style={{ background: C.redDim, color: C.red, border: `1px solid rgba(239,68,68,0.3)` }}>
                            ✗ CANCEL
                          </button>
                        ) : ownedQty > 0 ? (
                          <button disabled={busy} onClick={() => {
                            setFillingOrderId(isFilling ? null : order.id);
                            setFillQtyStr(String(Math.min(ownedQty, remaining)));
                          }}
                            className="text-[12px] font-black uppercase tracking-wider px-2 py-1 transition-all active:scale-95 disabled:opacity-30"
                            style={{ background: isFilling ? C.cyanDim : C.violetDim, color: isFilling ? C.cyan : C.violet, border: `1px solid ${isFilling ? C.borderHi : 'rgba(167,139,250,0.4)'}` }}>
                            {isFilling ? '▲ CLOSE' : '▶ SELL'}
                          </button>
                        ) : (
                          <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: C.textMuted }}>WANTED</span>
                        )}
                      </div>
                    </div>
                    {isFilling && !isMine && (
                      <div className="px-3 py-2.5 flex items-center gap-2"
                        style={{ background: C.bg1, borderLeft: `2px solid ${C.cyan}55` }}>
                        <span className="text-[12px] font-black uppercase tracking-widest flex-shrink-0" style={{ color: C.textSub }}>
                          SELL QTY <span style={{ color: C.cyan }}>(have {fmtN(ownedQty)})</span>
                        </span>
                        <input type="number" min="1" max={maxFill} value={fillQtyStr}
                          onChange={e => setFillQtyStr(e.target.value)}
                          className="w-20 px-2 py-1 text-sm font-black outline-none tabular-nums font-mono flex-shrink-0"
                          style={{ background: '#020812', border: `1px solid ${C.borderHi}`, color: C.cyan }} />
                        {fillQtyN > 0 && fillQtyN <= maxFill && (
                          <span className="text-[12px] font-black tabular-nums font-mono" style={{ color: C.gold }}>
                            +{fmtN(fillQtyN * Number(order.price_per_unit))} ◈
                          </span>
                        )}
                        <button disabled={!canFill} onClick={() => handleFillOrder(order, fillQtyN)}
                          className="ml-auto text-[12px] font-black uppercase tracking-wider px-2.5 py-1 transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                          style={{
                            background: canFill ? C.cyanDim : 'transparent',
                            color: canFill ? C.cyan : C.textMuted,
                            border: `1px solid ${canFill ? C.borderHi : C.border}`,
                            boxShadow: canFill ? `0 0 8px ${C.cyanGlow}` : 'none',
                          }}>
                          {busy ? '…' : `▶ CONFIRM SELL ×${fmtN(fillQtyN)}`}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── LOG TAB ────────────────────────────────────────────────────── */}
      {cat === 'log' && (
        <div className="flex-1 overflow-y-auto px-2 py-2">
          {logLoading ? (
            <div className="flex items-center justify-center py-12">
              <span className="text-sm font-black uppercase tracking-[0.3em] animate-pulse" style={{ color: C.textSub }}>// LOADING…</span>
            </div>
          ) : transactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 gap-3 text-center">
              <div className="text-[12px] font-black uppercase tracking-[0.3em]" style={{ color: C.textMuted }}>
                &gt; NO TRANSACTIONS YET_
              </div>
              <div className="text-[13px] font-black uppercase tracking-widest" style={{ color: C.textMuted }}>
                Buy or sell items to see history here
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-0.5">
              {transactions.map((tx, i) => {
                const isBought = tx.side === 'bought';
                const col = tx.item_color || C.cyan;
                return (
                  <div key={tx.id}
                    className="flex items-center gap-2 px-2 py-2"
                    style={{
                      background: i % 2 === 0 ? C.bg2 : 'transparent',
                      borderLeft: `2px solid ${isBought ? C.green : C.cyan}55`,
                      borderBottom: `1px solid ${C.border}`,
                    }}>
                    {/* side badge */}
                    <div className="flex-shrink-0 w-12 text-center">
                      <span className="text-[11px] font-black uppercase tracking-widest px-1 py-0.5"
                        style={{
                          background: isBought ? C.greenDim : C.cyanDim,
                          color: isBought ? C.green : C.cyan,
                          border: `1px solid ${isBought ? 'rgba(16,185,129,0.3)' : C.borderHi}`,
                        }}>
                        {isBought ? 'BOUGHT' : 'SOLD'}
                      </span>
                    </div>
                    {/* emoji */}
                    <span className="text-lg leading-none flex-shrink-0">{tx.item_emoji}</span>
                    {/* name */}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-black truncate" style={{ color: C.textPrimary }}>{tx.item_label}</div>
                      <div className="text-[11px] uppercase tracking-widest" style={{ color: C.textMuted }}>
                        {isBought ? `from ${tx.seller_name}` : `to ${tx.buyer_name}`}
                      </div>
                    </div>
                    {/* qty */}
                    <div className="flex-shrink-0 text-right">
                      <span className="text-sm font-black tabular-nums font-mono" style={{ color: col }}>×{fmtN(tx.qty)}</span>
                      <div className="text-[11px] tabular-nums font-mono" style={{ color: C.textMuted }}>@ {fmtN(Number(tx.price_gold))} ea.</div>
                    </div>
                    {/* total */}
                    <div className="flex-shrink-0 text-right pl-2 w-20">
                      <span className="text-sm font-black tabular-nums font-mono" style={{ color: C.gold }}>
                        {isBought ? '−' : '+'}{fmtN(Number(tx.total_gold))} ◈
                      </span>
                      <div className="text-[11px] uppercase tracking-widest" style={{ color: C.textMuted }}>{timeAgo(tx.created_at)}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ── LISTINGS (browse / mine) ────────────────────────────────────── */}
      {isBrowseCatActive && (
        <>
          {listings.length > 0 && (
            <div className="flex-shrink-0 flex items-center gap-2 px-3 py-1"
              style={{ borderBottom: `1px solid ${C.border}` }}>
              <div className="w-7 flex-shrink-0" />
              <div className="flex-1"><TechLabel>Item · Rarity · Seller</TechLabel></div>
              <div className="flex-shrink-0 pl-1"><TechLabel>Qty</TechLabel></div>
              <div className="flex-shrink-0 pl-2"><TechLabel>Price ea.</TechLabel></div>
              <div className="w-28 flex-shrink-0" />
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-2 py-2">
            {loading && listings.length === 0 ? (
              <div className="flex items-center justify-center py-12">
                <span className="text-sm font-black uppercase tracking-[0.3em] animate-pulse" style={{ color: C.textSub }}>// LOADING…</span>
              </div>
            ) : listings.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 gap-3 text-center">
                <div className="text-[12px] font-black uppercase tracking-[0.3em]" style={{ color: C.textMuted }}>
                  {cat === 'mine' ? '> NO ACTIVE ORDERS FOUND_' : `> NO ${cat.toUpperCase()} LISTINGS FOUND_`}
                </div>
                <div className="text-[13px] font-black uppercase tracking-widest" style={{ color: C.textMuted }}>
                  {cat === 'mine' ? 'Use "+ SELL" to list items' : 'Be the first to list'}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-0">
                {listings.map((listing, i) => {
                  const isMine   = cat === 'mine';
                  const col      = listing.item_color || C.cyan;
                  const listingQty = Number(listing.qty);

                  // level requirement
                  const minLvl     = listing.min_level ?? 0;
                  const meetsLevel = minLvl === 0 || state.player.level >= minLvl;

                  // partial buy resolved qty
                  const isBuyExpanded = buyingId === listing.id;
                  const parsedBuyQty  = Math.max(1, Math.min(Math.floor(Number(buyQtyStr)) || 1, listingQty));
                  const buyTotal      = parsedBuyQty * Number(listing.price_gold);
                  const canAffordFull = state.player.gold >= listingQty * Number(listing.price_gold);
                  const canAffordPartial = state.player.gold >= Number(listing.price_gold); // at least 1

                  return (
                    <div key={listing.id}>
                      {/* main row */}
                      <div
                        className="flex items-center gap-2 px-2 py-2 transition-all"
                        style={{
                          background: isBuyExpanded ? `${col}0a` : i % 2 === 0 ? C.bg2 : 'transparent',
                          borderLeft: `2px solid ${isBuyExpanded ? col : col + '55'}`,
                          borderBottom: isBuyExpanded ? 'none' : `1px solid ${C.border}`,
                        }}>
                        <span className="text-xl leading-none w-7 text-center flex-shrink-0">{listing.item_emoji}</span>
                        <div className="flex-1 min-w-0 flex items-center gap-1.5">
                          <span className="text-sm font-black truncate shrink" style={{ color: C.textPrimary }}>{listing.item_label}</span>
                          <span className="text-[11px] font-black uppercase tracking-wider px-1 py-px flex-shrink-0"
                            style={{ background: `${col}18`, color: col, border: `1px solid ${col}35` }}>
                            {listing.item_rarity.replace(/_/g,' ')}
                          </span>
                          <span className="text-[12px] uppercase tracking-widest font-bold flex-shrink-0" style={{ color: C.textMuted }}>
                            {listing.seller_name}
                          </span>
                        </div>
                        <div className="flex-shrink-0 text-right pl-1">
                          <span className="text-sm font-black tabular-nums font-mono" style={{ color: C.textSub }}>×{fmtN(listingQty)}</span>
                        </div>
                        <div className="flex-shrink-0 text-right pl-2">
                          <span className="text-sm font-black tabular-nums font-mono" style={{ color: C.gold }}>{fmtN(Number(listing.price_gold))} ◈</span>
                        </div>
                        <div className="w-28 flex-shrink-0 text-right">
                          {isMine ? (
                            <button disabled={busy} onClick={() => handleCancel(listing)}
                              className="text-[13px] font-black uppercase tracking-wider px-2 py-1 transition-all active:scale-95 disabled:opacity-30"
                              style={{ background: C.redDim, color: C.red, border: `1px solid rgba(239,68,68,0.3)` }}>
                              ✗ CANCEL
                            </button>
                          ) : isBuyExpanded ? (
                            <button onClick={() => setBuyingId(null)}
                              className="text-[13px] font-black uppercase tracking-wider px-2 py-1 transition-all active:scale-95"
                              style={{ background: 'transparent', color: C.textMuted, border: `1px solid ${C.border}` }}>
                              ✕
                            </button>
                          ) : (
                            <button
                              disabled={busy || !canAffordPartial || !meetsLevel}
                              onClick={() => {
                                setBuyingId(listing.id);
                                setBuyQtyStr('1');
                              }}
                              className="text-[13px] font-black uppercase tracking-wider px-2 py-1 transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                              style={{
                                background: (!canAffordPartial || !meetsLevel) ? 'transparent' : C.cyanDim,
                                color: (!canAffordPartial || !meetsLevel) ? C.textMuted : C.cyan,
                                border: `1px solid ${(!canAffordPartial || !meetsLevel) ? C.border : C.borderHi}`,
                                boxShadow: (!canAffordPartial || !meetsLevel) ? 'none' : `0 0 8px ${C.cyanGlow}`,
                              }}>
                              {!meetsLevel ? `LV.${minLvl} REQ` : canAffordPartial ? '▶ BUY' : 'NO GOLD'}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* partial-buy expanded row */}
                      {isBuyExpanded && (() => {
                        const presets = [1, 5, 10, 25, 100, 250, 500, 1000]
                          .filter(n => n < listingQty);
                        const maxAffordable = Math.floor(state.player.gold / Number(listing.price_gold));
                        return (
                          <div className="flex flex-wrap items-center gap-2 px-3 py-2.5"
                            style={{
                              background: `${col}08`,
                              borderLeft: `2px solid ${col}`,
                              borderBottom: `1px solid ${C.border}`,
                            }}>
                            <span className="text-[12px] font-black uppercase tracking-widest flex-shrink-0" style={{ color: C.textMuted }}>HOW MANY?</span>
                            {presets.map(n => (
                              <button key={n} onClick={() => setBuyQtyStr(String(n))}
                                className="text-[12px] font-black px-2 py-0.5 transition-all active:scale-95"
                                style={{
                                  background: parsedBuyQty === n ? `${col}22` : 'transparent',
                                  color: parsedBuyQty === n ? col : C.textSub,
                                  border: `1px solid ${parsedBuyQty === n ? col + '60' : C.border}`,
                                }}>
                                ×{fmtN(n)}
                              </button>
                            ))}
                            <button onClick={() => setBuyQtyStr(String(listingQty))}
                              className="text-[12px] font-black px-2 py-0.5 transition-all active:scale-95"
                              style={{
                                background: parsedBuyQty === listingQty ? `${col}22` : 'transparent',
                                color: parsedBuyQty === listingQty ? col : C.textSub,
                                border: `1px solid ${parsedBuyQty === listingQty ? col + '60' : C.border}`,
                              }}>
                              ×ALL ({fmtN(listingQty)})
                            </button>
                            {maxAffordable < listingQty && maxAffordable > 0 && maxAffordable !== parsedBuyQty && (
                              <button onClick={() => setBuyQtyStr(String(maxAffordable))}
                                className="text-[12px] font-black px-2 py-0.5 transition-all active:scale-95"
                                style={{
                                  background: parsedBuyQty === maxAffordable ? `${col}22` : 'transparent',
                                  color: parsedBuyQty === maxAffordable ? col : C.gold,
                                  border: `1px solid ${parsedBuyQty === maxAffordable ? col + '60' : C.gold + '55'}`,
                                }}>
                                ×CAN AFFORD ({fmtN(maxAffordable)})
                              </button>
                            )}
                            <input type="number" min="1" max={listingQty}
                              value={buyQtyStr}
                              onChange={e => setBuyQtyStr(e.target.value)}
                              autoFocus
                              className="w-24 px-2 py-0.5 text-sm font-black outline-none tabular-nums font-mono"
                              style={{ background: '#020812', border: `2px solid ${col}88`, color: col, caretColor: col, borderRadius: 4 }} />
                            <span className="text-sm font-black tabular-nums font-mono flex-shrink-0" style={{ color: C.gold }}>
                              = {fmtN(buyTotal)} ◈
                            </span>
                            <button
                              disabled={busy || state.player.gold < buyTotal || parsedBuyQty < 1 || !meetsLevel}
                              onClick={() => handleBuy(listing, parsedBuyQty)}
                              className="ml-auto text-[13px] font-black uppercase tracking-wider px-3 py-1 transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                              style={{
                                background: (state.player.gold >= buyTotal && meetsLevel) ? C.cyanDim : 'transparent',
                                color: (state.player.gold >= buyTotal && meetsLevel) ? C.cyan : C.textMuted,
                                border: `1px solid ${(state.player.gold >= buyTotal && meetsLevel) ? C.borderHi : C.border}`,
                                boxShadow: (state.player.gold >= buyTotal && meetsLevel) ? `0 0 10px ${C.cyanGlow}` : 'none',
                              }}>
                              {busy ? '…' : !meetsLevel ? `NEED LV.${minLvl}` : `▶ BUY ×${fmtN(parsedBuyQty)}`}
                            </button>
                          </div>
                        );
                      })()}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* status bar */}
      <div className="flex-shrink-0 flex items-center gap-4 px-4 py-1.5"
        style={{ background: C.bg1, borderTop: `1px solid ${C.border}` }}>
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: C.green, boxShadow: `0 0 5px ${C.green}` }} />
          <TechLabel>LIVE</TechLabel>
        </div>
        <TechLabel>Listings 90d · Buy orders 30d</TechLabel>
        <div className="ml-auto">
          <span className="text-[12px] font-black uppercase tracking-widest px-2 py-0.5"
            style={{ background: 'rgba(129,140,248,0.08)', color: C.indigo, border: `1px solid rgba(129,140,248,0.2)` }}>
            Max 10 sell · 5 buy orders
          </span>
        </div>
      </div>
    </div>
  );
}
