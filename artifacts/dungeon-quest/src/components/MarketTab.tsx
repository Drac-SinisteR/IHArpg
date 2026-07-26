import { useState, useMemo, useEffect, useCallback } from 'react';
import { useGame } from '@/game/useGame';
import { FIELD_DROP_BY_KEY, POTION_TIERS, GATHER_NODE_INFO, MEADOW_POTION_ITEM_BY_KEY, GOBLIN_BLOOD_BY_KEY, DEMON_BLOOD_BY_KEY, OCULUS_BY_KEY } from '@/game/data';
import { XP_POTION_DEFS, GATHER_POTION_DEFS, ALL_WEAPON_DEFS, ALL_ARMOR_DEFS, ALL_RING_DEFS, ALL_NECKLACE_DEFS, ALL_TALISMAN_DEFS, craftMinLevel, gearItemKey, getGearDef } from '@/game/craftingData';
import { GATHERING_GEAR, GATHERING_GEAR_BY_ID, GATHER_GEAR_RARITY_COLOR, gatherGearItemKey } from '@/game/gatheringGearData';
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

/* ── iron palette ─────────────────────────────────────────────────────────── */
const G = {
  sectionBg:  'rgba(4,5,8,0.98)',
  sectionBdr: '1px solid rgba(55,70,90,0.65)',
  rowBg:      'rgba(9,11,16,0.97)',
  rowBdr:     '1px solid rgba(50,65,85,0.45)',
  rowBdrHot:  '1px solid rgba(100,130,165,0.7)',
  accent:     '#4a6278',
  bright:     '#8aaac8',
  bone:       '#b8c8d8',
  boneDim:    '#5a7080',
  ash:        '#2a3a4a',
  ashDim:     '#161e28',
  pos:        '#7ab8a0',
  neg:        '#b87a7a',
};

function TechLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[12px] font-black uppercase tracking-[0.18em]"
      style={{ color: G.accent, letterSpacing: '0.18em' }}>
      {children}
    </span>
  );
}

function CatBtn({ active, onClick, children }: { active: boolean; onClick(): void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className="flex-1 py-1 text-[12px] font-black uppercase tracking-wider transition-all"
      style={{
        background: active ? 'rgba(74,100,128,0.35)' : G.ash,
        color: active ? G.bright : G.boneDim,
        border: active ? G.rowBdrHot : G.rowBdr,
      }}>
      {children}
    </button>
  );
}

function Divider() {
  return <div style={{ height: 1, background: `linear-gradient(90deg, transparent, rgba(55,70,90,0.65), transparent)` }} />;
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
    const eq = (state.craftedEquipment ?? {}) as Record<string, { typeId: string; tier: number; plusLevel?: number } | undefined>;
    for (const bagItem of (state.craftedBag ?? [])) {
      if (bagItem.qty <= 0) continue;
      if (bagItem.locked) continue;
      const bagPl = bagItem.plusLevel ?? 0;
      const equippedSlot = eq[bagItem.slot];
      // Only skip if the exact same plus-level copy is equipped
      if (equippedSlot?.typeId === bagItem.typeId && equippedSlot?.tier === bagItem.tier && (equippedSlot?.plusLevel ?? 0) === bagPl) continue;
      const def = getGearDef(bagItem.slot, bagItem.typeId, bagItem.tier);
      if (!def) continue;
      const minLevel = craftMinLevel(def.recipe.map(r => r.materialId));
      const plusSuffix = bagPl > 0 ? ` +${bagPl}` : '';
      out.push({
        key: gearItemKey(bagItem.slot, bagItem.typeId, bagItem.tier, bagPl),
        label: `${def.name}${plusSuffix}`, emoji: def.emoji,
        rarity: gearRarity(bagItem.tier), color: SLOT_COLORS[bagItem.slot] ?? '#94a3b8',
        category: 'crafted', ownedQty: bagItem.qty, minLevel,
      });
    }
    // Gathering gear from bag — skip equipped items
    const ggEq = (state.gatheringEquipment ?? {}) as Record<string, { id: string; plusLevel: number } | undefined>;
    for (const bagItem of (state.gatheringBag ?? [])) {
      if (bagItem.qty <= 0) continue;
      const ggPl = bagItem.plusLevel ?? 0;
      const def = GATHERING_GEAR_BY_ID[bagItem.id];
      if (!def) continue;
      // Skip if this exact (id, plusLevel) variant is equipped
      const ggEqSlot = ggEq[def.slot];
      if (ggEqSlot?.id === bagItem.id && (ggEqSlot?.plusLevel ?? 0) === ggPl) continue;
      const plusSuffix = ggPl > 0 ? ` +${ggPl}` : '';
      out.push({
        key: gatherGearItemKey(bagItem.id, ggPl),
        label: `${def.name}${plusSuffix}`, emoji: def.emoji,
        rarity: def.rarity, color: GATHER_GEAR_RARITY_COLOR[def.rarity] ?? '#94a3b8',
        category: 'crafted', ownedQty: bagItem.qty,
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
  }, [state.fieldMaterials, state.meadowResources, state.player, state.skyFortressMaterials, state.craftedBag, state.gatheringBag, state.gatheringEquipment]);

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
    // All Gathering Gear (base tier only — +N variants appear in sellable when owned)
    for (const def of GATHERING_GEAR) {
      items.push({
        key: gatherGearItemKey(def.id, 0),
        label: def.name, emoji: def.emoji,
        rarity: def.rarity, color: GATHER_GEAR_RARITY_COLOR[def.rarity] ?? '#94a3b8',
        category: 'crafted', ownedQty: 0,
      });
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
      setTimeout(saveGame, 0);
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
      setTimeout(saveGame, 0);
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
      setTimeout(saveGame, 0);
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
      setTimeout(saveGame, 0);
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
        setTimeout(saveGame, 0);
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
      setTimeout(saveGame, 0);
      flash(`SOLD — ${fmtN(qty)}× ${order.item_label} · +${fmtN(r.paidGold)} ◈`, true);
      setFillingOrderId(null);
      setFillQtyStr('');
      loadOrders(ordersMine, ordersMine ? 'all' : ordersCat);
    } else {
      flash(r.error ?? 'FILL FAILED', false);
    }
  };

  const shellStyle: React.CSSProperties = {
    background: G.sectionBg,
    backgroundImage: `
      linear-gradient(rgba(255,255,255,0.015) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.015) 1px, transparent 1px)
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
        <div className="flex-shrink-0 px-4 py-3" style={{ background: G.ashDim, borderBottom: G.rowBdrHot }}>
          <div className="flex items-center gap-3">
            <button onClick={closeView}
              className="text-[13px] font-black uppercase tracking-widest px-2.5 py-1 transition-all active:scale-95"
              style={{ background: G.ash, color: G.bone, border: G.rowBdr }}>
              ← BACK
            </button>
            <span className="text-sm font-black uppercase tracking-[0.2em]" style={{ color: G.bright }}>
              // NEW SELL ORDER
            </span>
            <span className="ml-auto text-[12px] font-black uppercase tracking-widest" style={{ color: G.boneDim }}>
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
              <div className="mt-3 py-6 text-center text-sm font-black uppercase tracking-widest" style={{ color: G.boneDim }}>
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
                        background: isActive ? `${item.color}14` : G.rowBg,
                        border: isActive ? `1px solid ${item.color}60` : G.rowBdr,
                      }}>
                      <span className="text-xl leading-none flex-shrink-0">{item.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-black truncate" style={{ color: isActive ? item.color : G.bone }}>
                          {item.label}
                        </div>
                        <div className="text-[12px] uppercase tracking-widest" style={{ color: item.color + 'aa' }}>
                          {item.rarity.replace(/_/g,' ')}
                        </div>
                      </div>
                      <div className="text-sm font-black tabular-nums font-mono" style={{ color: G.boneDim }}>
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
              <div className="flex flex-col gap-3 p-3" style={{ background: G.rowBg, border: G.rowBdrHot }}>
                <div className="flex items-center gap-2">
                  <div className="w-1 self-stretch" style={{ background: selected.color }} />
                  <span className="text-2xl">{selected.emoji}</span>
                  <div>
                    <div className="text-base font-black" style={{ color: selected.color }}>{selected.label}</div>
                    <div className="text-[12px] uppercase tracking-widest" style={{ color: G.boneDim }}>STOCK: {fmtN(maxQty)}</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <TechLabel>QTY (1–{fmtN(maxQty)})</TechLabel>
                    <input type="number" min="1" max={maxQty} value={sellQty}
                      onChange={e => setSellQty(e.target.value)} placeholder="0"
                      className="w-full mt-1 px-2.5 py-1.5 text-base font-black outline-none tabular-nums font-mono"
                      style={{ background: G.ashDim, border: G.rowBdrHot, color: G.bright, caretColor: G.bright }} />
                  </div>
                  <div>
                    <TechLabel>PRICE PER UNIT ◈</TechLabel>
                    <input type="number" min="1" value={sellPrice}
                      onChange={e => setSellPrice(e.target.value)} placeholder="0"
                      className="w-full mt-1 px-2.5 py-1.5 text-base font-black outline-none tabular-nums font-mono"
                      style={{ background: G.ashDim, border: G.rowBdrHot, color: G.bright, caretColor: G.bright }} />
                  </div>
                </div>
                {sellQtyN > 0 && sellPriceN > 0 && sellQtyN <= maxQty && (
                  <div className="flex items-center gap-2 px-2 py-1.5" style={{ background: 'rgba(138,170,200,0.08)', border: G.rowBdrHot }}>
                    <span className="text-[12px] font-black uppercase tracking-widest" style={{ color: G.accent }}>TOTAL VALUE</span>
                    <span className="ml-auto text-base font-black tabular-nums font-mono" style={{ color: G.bright }}>{fmtN(totalGold)} ◈</span>
                  </div>
                )}
                {sellQtyN > maxQty && (
                  <div className="text-[13px] font-black uppercase tracking-widest" style={{ color: G.neg }}>⚠ QTY EXCEEDS STOCK</div>
                )}
                <button disabled={!canList} onClick={handleList}
                  className="w-full py-2.5 text-sm font-black uppercase tracking-[0.2em] transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{
                    background: canList ? 'rgba(74,100,128,0.35)' : G.ash,
                    color: canList ? G.bright : G.boneDim,
                    border: canList ? G.rowBdrHot : G.rowBdr,
                  }}>
                  {busy ? '// PROCESSING…' : '▶ POST SELL ORDER'}
                </button>
              </div>
            </>
          )}

          {feedback && (
            <div className="px-3 py-2 text-[13px] font-black uppercase tracking-widest"
              style={{
                background: feedback.ok ? 'rgba(122,184,160,0.1)' : 'rgba(184,122,122,0.1)',
                color: feedback.ok ? G.pos : G.neg,
                border: `1px solid ${feedback.ok ? 'rgba(122,184,160,0.3)' : 'rgba(184,122,122,0.3)'}`,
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
        <div className="flex-shrink-0 px-4 py-3" style={{ background: G.ashDim, borderBottom: G.rowBdrHot }}>
          <div className="flex items-center gap-3">
            <button onClick={closeView}
              className="text-[13px] font-black uppercase tracking-widest px-2.5 py-1 transition-all active:scale-95"
              style={{ background: G.ash, color: G.bone, border: G.rowBdr }}>
              ← BACK
            </button>
            <span className="text-sm font-black uppercase tracking-[0.2em]" style={{ color: G.bright }}>
              // POST BUY ORDER
            </span>
            <span className="ml-auto text-[12px] font-black uppercase tracking-widest" style={{ color: G.boneDim }}>
              MAX 5 · 30D EXPIRY
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
          <div className="px-3 py-2 text-[12px] font-black uppercase tracking-widest"
            style={{ background: 'rgba(74,98,120,0.12)', color: G.accent, border: G.sectionBdr }}>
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
              <div className="mt-3 py-6 text-center text-sm font-black uppercase tracking-widest" style={{ color: G.boneDim }}>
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
                        background: isActive ? `${item.color}14` : G.rowBg,
                        border: isActive ? `1px solid ${item.color}60` : G.rowBdr,
                      }}>
                      <span className="text-xl leading-none flex-shrink-0">{item.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-black truncate" style={{ color: isActive ? item.color : G.bone }}>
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
              <div className="flex flex-col gap-3 p-3" style={{ background: G.rowBg, border: G.rowBdrHot }}>
                <div className="flex items-center gap-2">
                  <div className="w-1 self-stretch" style={{ background: orderItem.color }} />
                  <span className="text-2xl">{orderItem.emoji}</span>
                  <div>
                    <div className="text-base font-black" style={{ color: orderItem.color }}>{orderItem.label}</div>
                    <div className="text-[12px] uppercase tracking-widest" style={{ color: G.boneDim }}>{orderItem.rarity.replace(/_/g,' ')}</div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <TechLabel>QTY WANTED</TechLabel>
                    <input type="number" min="1" value={orderQty}
                      onChange={e => setOrderQty(e.target.value)} placeholder="0"
                      className="w-full mt-1 px-2.5 py-1.5 text-base font-black outline-none tabular-nums font-mono"
                      style={{ background: G.ashDim, border: G.rowBdrHot, color: G.bright, caretColor: G.bright }} />
                  </div>
                  <div>
                    <TechLabel>MAX PRICE PER UNIT ◈</TechLabel>
                    <input type="number" min="1" value={orderPrice}
                      onChange={e => setOrderPrice(e.target.value)} placeholder="0"
                      className="w-full mt-1 px-2.5 py-1.5 text-base font-black outline-none tabular-nums font-mono"
                      style={{ background: G.ashDim, border: G.rowBdrHot, color: G.bright, caretColor: G.bright }} />
                  </div>
                </div>
                {orderQtyN > 0 && orderPriceN > 0 && (
                  <div className="flex items-center gap-2 px-2 py-1.5"
                    style={{ background: 'rgba(74,98,120,0.12)', border: G.rowBdrHot }}>
                    <span className="text-[12px] font-black uppercase tracking-widest" style={{ color: G.accent }}>GOLD IN ESCROW</span>
                    <span className="ml-auto text-base font-black tabular-nums font-mono" style={{ color: G.bright }}>{fmtN(orderTotalCost)} ◈</span>
                  </div>
                )}
                {orderQtyN > 0 && orderPriceN > 0 && state.player.gold < orderTotalCost && (
                  <div className="text-[12px] font-black uppercase tracking-widest px-2 py-1" style={{ color: G.neg }}>
                    ⚠ INSUFFICIENT GOLD — need {fmtN(orderTotalCost - state.player.gold)} ◈ more
                  </div>
                )}
                <button disabled={!canOrder} onClick={handlePlaceOrder}
                  className="w-full py-2.5 text-sm font-black uppercase tracking-[0.2em] transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{
                    background: canOrder ? 'rgba(74,100,128,0.35)' : G.ash,
                    color: canOrder ? G.bright : G.boneDim,
                    border: canOrder ? G.rowBdrHot : G.rowBdr,
                  }}>
                  {busy ? '// PROCESSING…' : '▶ POST BUY ORDER'}
                </button>
              </div>
            </>
          )}

          {feedback && (
            <div className="px-3 py-2 text-[13px] font-black uppercase tracking-widest"
              style={{
                background: feedback.ok ? 'rgba(122,184,160,0.1)' : 'rgba(184,122,122,0.1)',
                color: feedback.ok ? G.pos : G.neg,
                border: `1px solid ${feedback.ok ? 'rgba(122,184,160,0.3)' : 'rgba(184,122,122,0.3)'}`,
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
      <div className="flex-shrink-0" style={{ background: G.ashDim, borderBottom: G.rowBdrHot }}>
        <div className="px-4 pt-3 pb-2">
          {/* title row */}
          <div className="flex items-center gap-3 mb-2">
            <div>
              <div className="text-[12px] font-black uppercase tracking-[0.25em] leading-none mb-0.5" style={{ color: G.boneDim }}>// EXCHANGE</div>
              <h2 className="text-base font-black uppercase tracking-widest leading-none"
                style={{ color: G.bright }}>
                Market Terminal
              </h2>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <div className="px-2.5 py-1 text-sm font-black tabular-nums font-mono"
                style={{ background: 'rgba(138,170,200,0.08)', color: G.bright, border: G.rowBdr }}>
                {fmtN(state.player.gold)} ◈
              </div>
              <button onClick={() => setView('sell')}
                className="px-3 py-1 text-sm font-black uppercase tracking-widest transition-all active:scale-95"
                style={{ background: 'rgba(74,100,128,0.35)', color: G.bright, border: G.rowBdrHot }}>
                + SELL
              </button>
              <button onClick={() => { setView('new-buy-order'); setOrdersCat('common'); setOrderItem(null); setOrderQty(''); setOrderPrice(''); }}
                className="px-3 py-1 text-sm font-black uppercase tracking-widest transition-all active:scale-95"
                style={{ background: G.ash, color: G.bone, border: G.rowBdr }}>
                + WANT
              </button>
            </div>
          </div>

          {/* search — only shown on browse tabs */}
          {isBrowseCatActive && (
            <div className="relative mb-2">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[13px] font-black pointer-events-none" style={{ color: G.accent }}>▶</span>
              <input type="text" placeholder="SEARCH ITEMS…" value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-7 pr-3 py-1.5 text-sm font-black uppercase tracking-wider outline-none placeholder:opacity-30"
                style={{ background: G.ashDim, border: G.rowBdr, color: G.bone, caretColor: G.bright }} />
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
            background: feedback.ok ? 'rgba(122,184,160,0.1)' : 'rgba(184,122,122,0.1)',
            color: feedback.ok ? G.pos : G.neg,
            borderBottom: `1px solid ${feedback.ok ? 'rgba(122,184,160,0.25)' : 'rgba(184,122,122,0.25)'}`,
          }}>
          {feedback.ok ? '✓' : '✗'} {feedback.msg}
        </div>
      )}

      {/* ── ORDERS TAB ─────────────────────────────────────────────────── */}
      {cat === 'orders' && (
        <div className="flex-1 overflow-y-auto">
          {/* sub-tabs */}
          <div className="flex items-center gap-2 px-3 py-2" style={{ borderBottom: G.rowBdr, background: G.ashDim }}>
            <button onClick={() => setOrdersMine(false)}
              className="text-[12px] font-black uppercase tracking-widest px-2 py-0.5 transition-all"
              style={{
                color: ordersMine ? G.boneDim : G.bright,
                background: ordersMine ? 'transparent' : 'rgba(74,100,128,0.35)',
                border: ordersMine ? G.rowBdr : G.rowBdrHot,
              }}>
              All Orders
            </button>
            <button onClick={() => setOrdersMine(true)}
              className="text-[12px] font-black uppercase tracking-widest px-2 py-0.5 transition-all"
              style={{
                color: ordersMine ? G.bright : G.boneDim,
                background: ordersMine ? 'rgba(74,100,128,0.35)' : 'transparent',
                border: ordersMine ? G.rowBdrHot : G.rowBdr,
              }}>
              Mine
            </button>
            {!ordersMine && (
              <>
                <div className="w-px h-4 mx-1" style={{ background: 'rgba(55,70,90,0.65)' }} />
                {(['common','rare','potion','crafted'] as SellCat[]).map(c => (
                  <button key={c} onClick={() => setOrdersCat(c)}
                    className="text-[12px] font-black uppercase tracking-widest px-2 py-0.5 transition-all"
                    style={{
                      color: ordersCat === c ? G.bright : G.boneDim,
                      background: ordersCat === c ? 'rgba(74,100,128,0.35)' : 'transparent',
                      border: ordersCat === c ? G.rowBdrHot : G.rowBdr,
                    }}>
                    {c === 'common' ? '◈' : c === 'rare' ? '◆' : c === 'potion' ? '⬡' : '⚗️'}
                  </button>
                ))}
              </>
            )}
          </div>

          {ordersLoading ? (
            <div className="flex items-center justify-center py-12">
              <span className="text-sm font-black uppercase tracking-[0.3em] animate-pulse" style={{ color: G.boneDim }}>// LOADING…</span>
            </div>
          ) : buyOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 gap-3 text-center">
              <div className="text-[12px] font-black uppercase tracking-[0.3em]" style={{ color: G.boneDim }}>
                {ordersMine ? '> NO ACTIVE BUY ORDERS_' : '> NO BUY ORDERS FOUND_'}
              </div>
              <div className="text-[13px] font-black uppercase tracking-widest" style={{ color: G.boneDim }}>
                Post a buy order with "+ WANT"
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-0.5 px-2 py-2">
              {buyOrders.map((order, i) => {
                const col = order.item_color || G.accent;
                const isMine = state.player.name === order.buyer_name;
                const isFilling = fillingOrderId === order.id;
                const ownedQty = ownedQtyByKey[order.item_key] ?? 0;
                const remaining = Math.max(0, Number(order.qty_wanted) - Number(order.qty_filled));
                const fillQtyN = Math.floor(Number(fillQtyStr)) || 0;
                const maxFill = Math.min(ownedQty, remaining);
                const canFill = fillQtyN >= 1 && fillQtyN <= maxFill && !busy;
                return (
                  <div key={order.id} style={{ borderBottom: G.rowBdr }}>
                    <div
                      className="flex items-center gap-2 px-2 py-2 transition-all"
                      style={{
                        background: i % 2 === 0 ? G.rowBg : 'transparent',
                        borderLeft: `2px solid ${col}55`,
                      }}>
                      <span className="text-xl leading-none w-7 text-center flex-shrink-0">{order.item_emoji}</span>
                      <div className="flex-1 min-w-0 flex items-center gap-1.5">
                        <span className="text-sm font-black truncate shrink" style={{ color: G.bone }}>{order.item_label}</span>
                        <span className="text-[11px] font-black uppercase tracking-wider px-1 py-px flex-shrink-0"
                          style={{ background: `${col}18`, color: col, border: `1px solid ${col}35` }}>
                          {order.item_rarity.replace(/_/g,' ')}
                        </span>
                        <span className="text-[12px] uppercase tracking-widest font-bold flex-shrink-0" style={{ color: G.boneDim }}>
                          {order.buyer_name}
                        </span>
                      </div>
                      <div className="flex-shrink-0 text-right pl-1">
                        <span className="text-sm font-black tabular-nums font-mono" style={{ color: G.boneDim }}>
                          ×{fmtN(remaining)}
                          {Number(order.qty_filled) > 0 && (
                            <span className="text-[10px] ml-1" style={{ color: G.boneDim }}>/{fmtN(order.qty_wanted)}</span>
                          )}
                        </span>
                      </div>
                      <div className="flex-shrink-0 text-right pl-2">
                        <span className="text-sm font-black tabular-nums font-mono" style={{ color: G.bright }}>
                          {fmtN(Number(order.price_per_unit))} ◈
                        </span>
                        <div className="text-[11px] font-black uppercase" style={{ color: G.boneDim }}>ea.</div>
                      </div>
                      <div className="w-20 flex-shrink-0 text-right">
                        {isMine ? (
                          <button disabled={busy} onClick={() => handleCancelOrder(order.id)}
                            className="text-[12px] font-black uppercase tracking-wider px-2 py-1 transition-all active:scale-95 disabled:opacity-30"
                            style={{ background: 'rgba(184,122,122,0.1)', color: G.neg, border: '1px solid rgba(184,122,122,0.3)' }}>
                            ✗ CANCEL
                          </button>
                        ) : ownedQty > 0 ? (
                          <button disabled={busy} onClick={() => {
                            setFillingOrderId(isFilling ? null : order.id);
                            setFillQtyStr(String(Math.min(ownedQty, remaining)));
                          }}
                            className="text-[12px] font-black uppercase tracking-wider px-2 py-1 transition-all active:scale-95 disabled:opacity-30"
                            style={{
                              background: isFilling ? 'rgba(74,100,128,0.35)' : G.ash,
                              color: isFilling ? G.bright : G.bone,
                              border: isFilling ? G.rowBdrHot : G.rowBdr,
                            }}>
                            {isFilling ? '▲ CLOSE' : '▶ SELL'}
                          </button>
                        ) : (
                          <span className="text-[11px] font-black uppercase tracking-widest" style={{ color: G.boneDim }}>WANTED</span>
                        )}
                      </div>
                    </div>
                    {isFilling && !isMine && (
                      <div className="px-3 py-2.5 flex items-center gap-2"
                        style={{ background: G.ashDim, borderLeft: `2px solid ${G.bright}55` }}>
                        <span className="text-[12px] font-black uppercase tracking-widest flex-shrink-0" style={{ color: G.boneDim }}>
                          SELL QTY <span style={{ color: G.bright }}>(have {fmtN(ownedQty)})</span>
                        </span>
                        <input type="number" min="1" max={maxFill} value={fillQtyStr}
                          onChange={e => setFillQtyStr(e.target.value)}
                          className="w-20 px-2 py-1 text-sm font-black outline-none tabular-nums font-mono flex-shrink-0"
                          style={{ background: G.ashDim, border: G.rowBdrHot, color: G.bright }} />
                        {fillQtyN > 0 && fillQtyN <= maxFill && (
                          <span className="text-[12px] font-black tabular-nums font-mono" style={{ color: G.bright }}>
                            +{fmtN(fillQtyN * Number(order.price_per_unit))} ◈
                          </span>
                        )}
                        <button disabled={!canFill} onClick={() => handleFillOrder(order, fillQtyN)}
                          className="ml-auto text-[12px] font-black uppercase tracking-wider px-2.5 py-1 transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                          style={{
                            background: canFill ? 'rgba(74,100,128,0.35)' : G.ash,
                            color: canFill ? G.bright : G.boneDim,
                            border: canFill ? G.rowBdrHot : G.rowBdr,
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
              <span className="text-sm font-black uppercase tracking-[0.3em] animate-pulse" style={{ color: G.boneDim }}>// LOADING…</span>
            </div>
          ) : transactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 gap-3 text-center">
              <div className="text-[12px] font-black uppercase tracking-[0.3em]" style={{ color: G.boneDim }}>
                &gt; NO TRANSACTIONS YET_
              </div>
              <div className="text-[13px] font-black uppercase tracking-widest" style={{ color: G.boneDim }}>
                Buy or sell items to see history here
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-0.5">
              {transactions.map((tx, i) => {
                const isBought = tx.side === 'bought';
                const col = tx.item_color || G.accent;
                return (
                  <div key={tx.id}
                    className="flex items-center gap-2 px-2 py-2"
                    style={{
                      background: i % 2 === 0 ? G.rowBg : 'transparent',
                      borderLeft: `2px solid ${isBought ? G.pos : G.bright}55`,
                      borderBottom: G.rowBdr,
                    }}>
                    {/* side badge */}
                    <div className="flex-shrink-0 w-12 text-center">
                      <span className="text-[11px] font-black uppercase tracking-widest px-1 py-0.5"
                        style={{
                          background: isBought ? 'rgba(122,184,160,0.1)' : 'rgba(138,170,200,0.1)',
                          color: isBought ? G.pos : G.bright,
                          border: `1px solid ${isBought ? 'rgba(122,184,160,0.3)' : 'rgba(100,130,165,0.7)'}`,
                        }}>
                        {isBought ? 'BOUGHT' : 'SOLD'}
                      </span>
                    </div>
                    {/* emoji */}
                    <span className="text-lg leading-none flex-shrink-0">{tx.item_emoji}</span>
                    {/* name */}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-black truncate" style={{ color: G.bone }}>{tx.item_label}</div>
                      <div className="text-[11px] uppercase tracking-widest" style={{ color: G.boneDim }}>
                        {isBought ? `from ${tx.seller_name}` : `to ${tx.buyer_name}`}
                      </div>
                    </div>
                    {/* qty */}
                    <div className="flex-shrink-0 text-right">
                      <span className="text-sm font-black tabular-nums font-mono" style={{ color: col }}>×{fmtN(tx.qty)}</span>
                      <div className="text-[11px] tabular-nums font-mono" style={{ color: G.boneDim }}>@ {fmtN(Number(tx.price_gold))} ea.</div>
                    </div>
                    {/* total */}
                    <div className="flex-shrink-0 text-right pl-2 w-20">
                      <span className="text-sm font-black tabular-nums font-mono" style={{ color: G.bright }}>
                        {isBought ? '−' : '+'}{fmtN(Number(tx.total_gold))} ◈
                      </span>
                      <div className="text-[11px] uppercase tracking-widest" style={{ color: G.boneDim }}>{timeAgo(tx.created_at)}</div>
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
              style={{ borderBottom: G.rowBdr }}>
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
                <span className="text-sm font-black uppercase tracking-[0.3em] animate-pulse" style={{ color: G.boneDim }}>// LOADING…</span>
              </div>
            ) : listings.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-14 gap-3 text-center">
                <div className="text-[12px] font-black uppercase tracking-[0.3em]" style={{ color: G.boneDim }}>
                  {cat === 'mine' ? '> NO ACTIVE ORDERS FOUND_' : `> NO ${cat.toUpperCase()} LISTINGS FOUND_`}
                </div>
                <div className="text-[13px] font-black uppercase tracking-widest" style={{ color: G.boneDim }}>
                  {cat === 'mine' ? 'Use "+ SELL" to list items' : 'Be the first to list'}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-0">
                {listings.map((listing, i) => {
                  const isMine   = cat === 'mine';
                  const col      = listing.item_color || G.accent;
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
                          background: isBuyExpanded ? `${col}0a` : i % 2 === 0 ? G.rowBg : 'transparent',
                          borderLeft: `2px solid ${isBuyExpanded ? col : col + '55'}`,
                          borderBottom: isBuyExpanded ? 'none' : G.rowBdr,
                        }}>
                        <span className="text-xl leading-none w-7 text-center flex-shrink-0">{listing.item_emoji}</span>
                        <div className="flex-1 min-w-0 flex items-center gap-1.5">
                          <span className="text-sm font-black truncate shrink" style={{ color: G.bone }}>{listing.item_label}</span>
                          <span className="text-[11px] font-black uppercase tracking-wider px-1 py-px flex-shrink-0"
                            style={{ background: `${col}18`, color: col, border: `1px solid ${col}35` }}>
                            {listing.item_rarity.replace(/_/g,' ')}
                          </span>
                          <span className="text-[12px] uppercase tracking-widest font-bold flex-shrink-0" style={{ color: G.boneDim }}>
                            {listing.seller_name}
                          </span>
                        </div>
                        <div className="flex-shrink-0 text-right pl-1">
                          <span className="text-sm font-black tabular-nums font-mono" style={{ color: G.boneDim }}>×{fmtN(listingQty)}</span>
                        </div>
                        <div className="flex-shrink-0 text-right pl-2">
                          <span className="text-sm font-black tabular-nums font-mono" style={{ color: G.bright }}>{fmtN(Number(listing.price_gold))} ◈</span>
                        </div>
                        <div className="w-28 flex-shrink-0 text-right">
                          {isMine ? (
                            <button disabled={busy} onClick={() => handleCancel(listing)}
                              className="text-[13px] font-black uppercase tracking-wider px-2 py-1 transition-all active:scale-95 disabled:opacity-30"
                              style={{ background: 'rgba(184,122,122,0.1)', color: G.neg, border: '1px solid rgba(184,122,122,0.3)' }}>
                              ✗ CANCEL
                            </button>
                          ) : isBuyExpanded ? (
                            <button onClick={() => setBuyingId(null)}
                              className="text-[13px] font-black uppercase tracking-wider px-2 py-1 transition-all active:scale-95"
                              style={{ background: G.ash, color: G.bone, border: G.rowBdr }}>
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
                                background: (!canAffordPartial || !meetsLevel) ? G.ash : 'rgba(74,100,128,0.35)',
                                color: (!canAffordPartial || !meetsLevel) ? G.boneDim : G.bright,
                                border: (!canAffordPartial || !meetsLevel) ? G.rowBdr : G.rowBdrHot,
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
                              borderBottom: G.rowBdr,
                            }}>
                            <span className="text-[12px] font-black uppercase tracking-widest flex-shrink-0" style={{ color: G.boneDim }}>HOW MANY?</span>
                            {presets.map(n => (
                              <button key={n} onClick={() => setBuyQtyStr(String(n))}
                                className="text-[12px] font-black px-2 py-0.5 transition-all active:scale-95"
                                style={{
                                  background: parsedBuyQty === n ? `${col}22` : 'transparent',
                                  color: parsedBuyQty === n ? col : G.boneDim,
                                  border: parsedBuyQty === n ? `1px solid ${col}60` : G.rowBdr,
                                }}>
                                ×{fmtN(n)}
                              </button>
                            ))}
                            <button onClick={() => setBuyQtyStr(String(listingQty))}
                              className="text-[12px] font-black px-2 py-0.5 transition-all active:scale-95"
                              style={{
                                background: parsedBuyQty === listingQty ? `${col}22` : 'transparent',
                                color: parsedBuyQty === listingQty ? col : G.boneDim,
                                border: parsedBuyQty === listingQty ? `1px solid ${col}60` : G.rowBdr,
                              }}>
                              ×ALL ({fmtN(listingQty)})
                            </button>
                            {maxAffordable < listingQty && maxAffordable > 0 && maxAffordable !== parsedBuyQty && (
                              <button onClick={() => setBuyQtyStr(String(maxAffordable))}
                                className="text-[12px] font-black px-2 py-0.5 transition-all active:scale-95"
                                style={{
                                  background: parsedBuyQty === maxAffordable ? `${col}22` : 'transparent',
                                  color: parsedBuyQty === maxAffordable ? col : G.bright,
                                  border: parsedBuyQty === maxAffordable ? `1px solid ${col}60` : G.rowBdrHot,
                                }}>
                                ×CAN AFFORD ({fmtN(maxAffordable)})
                              </button>
                            )}
                            <input type="number" min="1" max={listingQty}
                              value={buyQtyStr}
                              onChange={e => setBuyQtyStr(e.target.value)}
                              autoFocus
                              className="w-24 px-2 py-0.5 text-sm font-black outline-none tabular-nums font-mono"
                              style={{ background: G.ashDim, border: `2px solid ${col}88`, color: col, caretColor: col, borderRadius: 4 }} />
                            <span className="text-sm font-black tabular-nums font-mono flex-shrink-0" style={{ color: G.bright }}>
                              = {fmtN(buyTotal)} ◈
                            </span>
                            <button
                              disabled={busy || state.player.gold < buyTotal || parsedBuyQty < 1 || !meetsLevel}
                              onClick={() => handleBuy(listing, parsedBuyQty)}
                              className="ml-auto text-[13px] font-black uppercase tracking-wider px-3 py-1 transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                              style={{
                                background: (state.player.gold >= buyTotal && meetsLevel) ? 'rgba(74,100,128,0.35)' : G.ash,
                                color: (state.player.gold >= buyTotal && meetsLevel) ? G.bright : G.boneDim,
                                border: (state.player.gold >= buyTotal && meetsLevel) ? G.rowBdrHot : G.rowBdr,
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
        style={{ background: G.ashDim, borderTop: G.rowBdr }}>
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: G.pos }} />
          <TechLabel>LIVE</TechLabel>
        </div>
        <TechLabel>Listings 90d · Buy orders 30d</TechLabel>
        <div className="ml-auto">
          <span className="text-[12px] font-black uppercase tracking-widest px-2 py-0.5"
            style={{ background: 'rgba(74,98,120,0.12)', color: G.accent, border: G.sectionBdr }}>
            Max 10 sell · 5 buy orders
          </span>
        </div>
      </div>
    </div>
  );
}
