import { useState, useMemo } from 'react';
import { useGame } from '@/game/useGame';
import { FIELD_DROP_BY_KEY, POTION_TIERS, GATHER_NODE_INFO } from '@/game/data';
import { fmtN } from '@/lib/utils';
import { useMarket } from '@/hooks/useMarket';
import type { MarketListing } from '@/hooks/useMarket';

type MarketCat = 'common' | 'rare' | 'potion' | 'mine';
type SellCat   = 'common' | 'rare' | 'potion';

interface SellableItem {
  key: string; label: string; emoji: string;
  rarity: string; color: string; category: SellCat; ownedQty: number;
}

const RARITY_ORDER: Record<string, number> = {
  common: 0, uncommon: 1, rare: 2, epic: 3, very_rare: 4,
  scarce: 5, ultra_rare: 6, mythic: 7, ancient: 8, legendary: 9,
};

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
  textPrimary: '#ffffff',
  textSub:     '#fda4a4',
  textMuted:   '#9ca3af',
};

/* ── small reusable pieces ────────────────────────────────────────────────── */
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
      className="flex-1 py-1 text-[13px] font-black uppercase tracking-wider transition-all"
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

/* ── main component ───────────────────────────────────────────────────────── */
export function MarketTab() {
  const { state, dispatch } = useGame();

  const [cat, setCat]               = useState<MarketCat>('common');
  const [search, setSearch]         = useState('');
  const [showSell, setShowSell]     = useState(false);
  const [sellCat, setSellCat]       = useState<SellCat>('common');
  const [selected, setSelected]     = useState<SellableItem | null>(null);
  const [sellQty, setSellQty]       = useState('');
  const [sellPrice, setSellPrice]   = useState('');
  const [feedback, setFeedback]     = useState<{ msg: string; ok: boolean } | null>(null);
  const [busy, setBusy]             = useState(false);

  const { listings, loading, listItem, buyItem, cancelListing } = useMarket(
    cat === 'mine' ? 'all' : cat, search, cat === 'mine',
  );

  const sellable = useMemo((): SellableItem[] => {
    const out: SellableItem[] = [];

    // Base meadow resources (Wood / Ore / Stone / Fish)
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

    // Rare field material drops
    for (const [key, qty] of Object.entries(state.fieldMaterials ?? {})) {
      if (qty <= 0) continue;
      const def = FIELD_DROP_BY_KEY[key];
      if (!def) continue;
      out.push({ key, label: def.label, emoji: def.emoji, rarity: def.rarity,
        color: def.color, category: def.rarity === 'common' ? 'common' : 'rare', ownedQty: qty });
    }

    // Potions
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
    return out.sort((a, b) => (RARITY_ORDER[a.rarity] ?? 0) - (RARITY_ORDER[b.rarity] ?? 0));
  }, [state.fieldMaterials, state.meadowResources, state.player]);

  const sellFiltered = useMemo(() => sellable.filter(i => i.category === sellCat), [sellable, sellCat]);

  const sellQtyN   = Math.floor(Number(sellQty))   || 0;
  const sellPriceN = Math.floor(Number(sellPrice)) || 0;
  const totalGold  = sellQtyN * sellPriceN;
  const maxQty     = selected?.ownedQty ?? 0;
  const canList    = !!(selected && sellQtyN >= 1 && sellQtyN <= maxQty && sellPriceN >= 1 && !busy);

  const flash = (msg: string, ok: boolean) => {
    setFeedback({ msg, ok });
    setTimeout(() => setFeedback(null), 4000);
  };

  const handleList = async () => {
    if (!canList || !selected) return;
    setBusy(true);
    const r = await listItem(
      state.player.name, selected.key, selected.label, selected.emoji,
      selected.rarity, selected.color, selected.category, sellQtyN, sellPriceN,
    );
    setBusy(false);
    if (r.ok) {
      dispatch({ type: 'MARKET_LIST_ITEM', payload: { itemKey: selected.key, qty: sellQtyN } });
      flash(`ORDER PLACED — ${fmtN(sellQtyN)}× ${selected.label} @ ${fmtN(sellPriceN)} ◈ each`, true);
      setShowSell(false); setSelected(null); setSellQty(''); setSellPrice('');
      setCat('mine');
    } else {
      flash(r.error ?? 'ORDER FAILED', false);
    }
  };

  const handleBuy = async (l: MarketListing) => {
    const total = Number(l.qty) * Number(l.price_gold);
    if (state.player.gold < total) { flash('INSUFFICIENT FUNDS', false); return; }
    setBusy(true);
    const r = await buyItem(l.id, state.player.name);
    setBusy(false);
    if (r.ok && r.listing) {
      const li = r.listing;
      dispatch({ type: 'MARKET_BUY_ITEM', payload: {
        itemKey: li.item_key, qty: Number(li.qty),
        costGold: Number(li.qty) * Number(li.price_gold),
      }});
      flash(`ACQUIRED — ${fmtN(li.qty)}× ${li.item_label}`, true);
    } else {
      flash(r.error ?? 'TRANSACTION FAILED', false);
    }
  };

  const handleCancel = async (l: MarketListing) => {
    setBusy(true);
    const r = await cancelListing(l.id);
    setBusy(false);
    if (r.ok) {
      dispatch({ type: 'MARKET_BUY_ITEM', payload: { itemKey: l.item_key, qty: Number(l.qty), costGold: 0 } });
      flash(`ORDER CANCELLED — ${l.item_label} returned`, true);
    } else {
      flash(r.error ?? 'CANCEL FAILED', false);
    }
  };

  const closeSell = () => { setShowSell(false); setSelected(null); setSellQty(''); setSellPrice(''); };

  const shellStyle: React.CSSProperties = {
    background: C.bg0,
    backgroundImage: `
      linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)
    `,
    backgroundSize: '32px 32px',
  };

  /* ─── sell panel ────────────────────────────────────────────────────────── */
  if (showSell) {
    return (
      <div className="flex flex-col h-full" style={shellStyle}>
        {/* header */}
        <div className="flex-shrink-0 px-4 py-3" style={{ background: C.bg1, borderBottom: `1px solid ${C.borderHi}`, boxShadow: `0 1px 0 ${C.cyanGlow}` }}>
          <div className="flex items-center gap-3">
            <button onClick={closeSell}
              className="text-[13px] font-black uppercase tracking-widest px-2.5 py-1 transition-all active:scale-95"
              style={{ background: 'transparent', color: C.textSub, border: `1px solid ${C.border}` }}>
              ← BACK
            </button>
            <span className="text-sm font-black uppercase tracking-[0.2em]" style={{ color: C.cyan }}>
              // NEW ORDER
            </span>
            <span className="ml-auto text-[12px] font-black uppercase tracking-widest" style={{ color: C.textMuted }}>
              MAX 10 · 90D EXPIRY
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
          {/* category selector */}
          <div>
            <TechLabel>// Select Category</TechLabel>
            <div className="flex gap-1 mt-1.5">
              {(['common','rare','potion'] as SellCat[]).map(c => (
                <CatBtn key={c} active={sellCat === c} onClick={() => { setSellCat(c); setSelected(null); }}>
                  {c === 'common' ? '◈ Common' : c === 'rare' ? '◆ Rare' : '⬡ Potions'}
                </CatBtn>
              ))}
            </div>
          </div>

          <Divider />

          {/* item list */}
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
                        boxShadow: isActive ? `0 0 12px ${item.color}22, inset 0 0 0 1px ${item.color}30` : 'none',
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

          {/* listing form */}
          {selected && (
            <>
              <Divider />
              <div className="flex flex-col gap-3 p-3" style={{ background: C.bg2, border: `1px solid ${C.borderHi}`, boxShadow: `0 0 20px ${C.cyanGlow}` }}>
                <div className="flex items-center gap-2">
                  <div className="w-1 self-stretch" style={{ background: selected.color, boxShadow: `0 0 6px ${selected.color}` }} />
                  <span className="text-2xl">{selected.emoji}</span>
                  <div>
                    <div className="text-base font-black" style={{ color: selected.color }}>{selected.label}</div>
                    <div className="text-[12px] uppercase tracking-widest" style={{ color: C.textSub }}>
                      STOCK: {fmtN(maxQty)}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <TechLabel>QTY (1–{fmtN(maxQty)})</TechLabel>
                    <input type="number" min="1" max={maxQty} value={sellQty}
                      onChange={e => setSellQty(e.target.value)}
                      placeholder="0"
                      className="w-full mt-1 px-2.5 py-1.5 text-base font-black outline-none tabular-nums font-mono"
                      style={{ background: '#020812', border: `1px solid ${C.borderHi}`, color: C.cyan, caretColor: C.cyan }} />
                  </div>
                  <div>
                    <TechLabel>PRICE PER UNIT ◈</TechLabel>
                    <input type="number" min="1" value={sellPrice}
                      onChange={e => setSellPrice(e.target.value)}
                      placeholder="0"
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
                  <div className="text-[13px] font-black uppercase tracking-widest" style={{ color: C.red }}>
                    ⚠ QTY EXCEEDS STOCK
                  </div>
                )}
                <button disabled={!canList} onClick={handleList}
                  className="w-full py-2.5 text-sm font-black uppercase tracking-[0.2em] transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{
                    background: canList ? `linear-gradient(135deg, ${C.cyanDim}, rgba(0,200,255,0.06))` : 'transparent',
                    color: canList ? C.cyan : C.textMuted,
                    border: `1px solid ${canList ? C.borderHi : C.border}`,
                    boxShadow: canList ? `0 0 16px ${C.cyanGlow}` : 'none',
                  }}>
                  {busy ? '// PROCESSING…' : '▶ POST ORDER'}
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

  /* ─── browse panel ──────────────────────────────────────────────────────── */
  return (
    <div className="flex flex-col h-full" style={shellStyle}>
      {/* header */}
      <div className="flex-shrink-0" style={{ background: C.bg1, borderBottom: `1px solid ${C.borderHi}`, boxShadow: `0 1px 0 ${C.cyanGlow}` }}>
        <div className="px-4 pt-3 pb-2">
          {/* title row */}
          <div className="flex items-center gap-3 mb-2">
            <div>
              <div className="text-[12px] font-black uppercase tracking-[0.25em] leading-none mb-0.5" style={{ color: C.textMuted }}>
                // EXCHANGE
              </div>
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
              <button onClick={() => setShowSell(true)}
                className="px-3 py-1 text-sm font-black uppercase tracking-widest transition-all active:scale-95"
                style={{ background: C.cyanDim, color: C.cyan, border: `1px solid ${C.borderHi}`, boxShadow: `0 0 10px ${C.cyanGlow}` }}>
                + ORDER
              </button>
            </div>
          </div>

          {/* search */}
          <div className="relative mb-2">
            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[13px] font-black pointer-events-none" style={{ color: C.cyan }}>▶</span>
            <input type="text" placeholder="SEARCH ITEMS…" value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-7 pr-3 py-1.5 text-sm font-black uppercase tracking-wider outline-none placeholder:opacity-30"
              style={{ background: C.bg0, border: `1px solid ${C.border}`, color: C.textPrimary, caretColor: C.cyan }} />
          </div>

          {/* category tabs */}
          <div className="flex gap-1">
            <CatBtn active={cat === 'common'}  onClick={() => setCat('common')}>◈ Common</CatBtn>
            <CatBtn active={cat === 'rare'}    onClick={() => setCat('rare')}>◆ Rare</CatBtn>
            <CatBtn active={cat === 'potion'}  onClick={() => setCat('potion')}>⬡ Potions</CatBtn>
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

      {/* column headers */}
      {listings.length > 0 && (
        <div className="flex-shrink-0 flex items-center gap-2 px-3 py-1"
          style={{ borderBottom: `1px solid ${C.border}` }}>
          <div className="w-7 flex-shrink-0" />
          <div className="flex-1"><TechLabel>Item · Rarity · Seller</TechLabel></div>
          <div className="flex-shrink-0 pl-1"><TechLabel>Qty</TechLabel></div>
          <div className="flex-shrink-0 pl-2"><TechLabel>Price ea.</TechLabel></div>
          <div className="w-20 flex-shrink-0" />
        </div>
      )}

      {/* listings */}
      <div className="flex-1 overflow-y-auto px-2 py-2">
        {loading && listings.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <span className="text-sm font-black uppercase tracking-[0.3em] animate-pulse" style={{ color: C.textSub }}>
              // LOADING…
            </span>
          </div>
        ) : listings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 gap-3 text-center">
            <div className="text-[12px] font-black uppercase tracking-[0.3em]" style={{ color: C.textMuted }}>
              {cat === 'mine' ? '> NO ACTIVE ORDERS FOUND_' : `> NO ${cat.toUpperCase()} LISTINGS FOUND_`}
            </div>
            <div className="text-[13px] font-black uppercase tracking-widest" style={{ color: C.textMuted }}>
              {cat === 'mine' ? 'Use "+ ORDER" to list items' : 'Be the first to list'}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {listings.map((listing, i) => {
              const isMine    = cat === 'mine';
              const totalCost = Number(listing.qty) * Number(listing.price_gold);
              const canAfford = state.player.gold >= totalCost;
              const col       = listing.item_color || C.cyan;

              return (
                <div key={listing.id}
                  className="flex items-center gap-2 px-2 py-2 transition-all"
                  style={{
                    background: i % 2 === 0 ? C.bg2 : 'transparent',
                    borderLeft: `2px solid ${col}55`,
                    borderBottom: `1px solid ${C.border}`,
                  }}>
                  {/* emoji */}
                  <span className="text-xl leading-none w-7 text-center flex-shrink-0">{listing.item_emoji}</span>

                  {/* name · rarity · seller · qty · price — all one line */}
                  <div className="flex-1 min-w-0 flex items-center gap-1.5">
                    <span className="text-sm font-black truncate shrink" style={{ color: C.textPrimary }}>
                      {listing.item_label}
                    </span>
                    <span className="text-[11px] font-black uppercase tracking-wider px-1 py-px flex-shrink-0"
                      style={{ background: `${col}18`, color: col, border: `1px solid ${col}35` }}>
                      {listing.item_rarity.replace(/_/g,' ')}
                    </span>
                    <span className="text-[12px] uppercase tracking-widest font-bold flex-shrink-0" style={{ color: C.textMuted }}>
                      {listing.seller_name}
                    </span>
                  </div>

                  {/* qty */}
                  <div className="flex-shrink-0 text-right pl-1">
                    <span className="text-sm font-black tabular-nums font-mono" style={{ color: C.textSub }}>
                      ×{fmtN(listing.qty)}
                    </span>
                  </div>

                  {/* price */}
                  <div className="flex-shrink-0 text-right pl-2">
                    <span className="text-sm font-black tabular-nums font-mono" style={{ color: C.gold }}>
                      {fmtN(Number(listing.price_gold))} ◈
                    </span>
                  </div>

                  {/* action */}
                  <div className="w-20 flex-shrink-0 text-right">
                    {isMine ? (
                      <button disabled={busy} onClick={() => handleCancel(listing)}
                        className="text-[13px] font-black uppercase tracking-wider px-2 py-1 transition-all active:scale-95 disabled:opacity-30"
                        style={{ background: C.redDim, color: C.red, border: `1px solid rgba(239,68,68,0.3)` }}>
                        ✗ CANCEL
                      </button>
                    ) : (
                      <button disabled={busy || !canAfford} onClick={() => handleBuy(listing)}
                        className="text-[13px] font-black uppercase tracking-wider px-2 py-1 transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                        style={{
                          background: canAfford ? C.cyanDim : 'transparent',
                          color: canAfford ? C.cyan : C.textMuted,
                          border: `1px solid ${canAfford ? C.borderHi : C.border}`,
                          boxShadow: canAfford ? `0 0 8px ${C.cyanGlow}` : 'none',
                        }}>
                        {canAfford ? '▶ BUY' : 'NO GOLD'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* status bar */}
      <div className="flex-shrink-0 flex items-center gap-4 px-4 py-1.5"
        style={{ background: C.bg1, borderTop: `1px solid ${C.border}` }}>
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: C.green, boxShadow: `0 0 5px ${C.green}` }} />
          <TechLabel>LIVE</TechLabel>
        </div>
        <TechLabel>Listings persist until sold · 90d max</TechLabel>
        <div className="ml-auto">
          <span className="text-[12px] font-black uppercase tracking-widest px-2 py-0.5"
            style={{ background: 'rgba(129,140,248,0.08)', color: C.indigo, border: `1px solid rgba(129,140,248,0.2)` }}>
            ⚡ Perks &amp; Buffs — soon
          </span>
        </div>
      </div>
    </div>
  );
}
