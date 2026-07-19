import { useState, useMemo } from 'react';
import { useGame } from '@/game/useGame';
import { FIELD_DROP_BY_KEY, POTION_TIERS } from '@/game/data';
import { fmtN } from '@/lib/utils';
import { useMarket } from '@/hooks/useMarket';
import type { MarketListing } from '@/hooks/useMarket';

type MarketCat = 'common' | 'rare' | 'potion' | 'mine';
type SellCat   = 'common' | 'rare' | 'potion';

interface SellableItem {
  key: string;
  label: string;
  emoji: string;
  rarity: string;
  color: string;
  category: SellCat;
  ownedQty: number;
}

const RARITY_ORDER: Record<string, number> = {
  common: 0, uncommon: 1, rare: 2, epic: 3, very_rare: 4,
  scarce: 5, ultra_rare: 6, mythic: 7, ancient: 8, legendary: 9,
};

export function MarketTab() {
  const { state, dispatch } = useGame();

  const [cat, setCat]           = useState<MarketCat>('common');
  const [search, setSearch]     = useState('');
  const [showSell, setShowSell] = useState(false);
  const [sellCat, setSellCat]   = useState<SellCat>('common');
  const [selected, setSelected] = useState<SellableItem | null>(null);
  const [sellQty, setSellQty]   = useState('');
  const [sellPrice, setSellPrice] = useState('');
  const [feedback, setFeedback] = useState<{ msg: string; ok: boolean } | null>(null);
  const [busy, setBusy]         = useState(false);

  const { listings, loading, listItem, buyItem, cancelListing } = useMarket(
    cat === 'mine' ? 'all' : cat,
    search,
    cat === 'mine',
  );

  const sellable = useMemo((): SellableItem[] => {
    const out: SellableItem[] = [];
    for (const [key, qty] of Object.entries(state.fieldMaterials ?? {})) {
      if (qty <= 0) continue;
      const def = FIELD_DROP_BY_KEY[key];
      if (!def) continue;
      out.push({ key, label: def.label, emoji: def.emoji, rarity: def.rarity, color: def.color,
        category: def.rarity === 'common' ? 'common' : 'rare', ownedQty: qty });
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
        rarity: 'potion', color: '#a78bfa', category: 'potion', ownedQty: qty });
    }
    return out.sort((a, b) => (RARITY_ORDER[a.rarity] ?? 0) - (RARITY_ORDER[b.rarity] ?? 0));
  }, [state.fieldMaterials, state.player]);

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
      flash(`Listed ${fmtN(sellQtyN)}× ${selected.label} @ ${fmtN(sellPriceN)} 💰 each`, true);
      setShowSell(false); setSelected(null); setSellQty(''); setSellPrice('');
      setCat('mine');
    } else {
      flash(r.error ?? 'Failed to list item', false);
    }
  };

  const handleBuy = async (l: MarketListing) => {
    const total = Number(l.qty) * Number(l.price_gold);
    if (state.player.gold < total) { flash('Not enough gold', false); return; }
    setBusy(true);
    const r = await buyItem(l.id, state.player.name);
    setBusy(false);
    if (r.ok && r.listing) {
      const li = r.listing;
      dispatch({ type: 'MARKET_BUY_ITEM', payload: {
        itemKey: li.item_key, qty: Number(li.qty),
        costGold: Number(li.qty) * Number(li.price_gold),
      }});
      flash(`Bought ${fmtN(li.qty)}× ${li.item_label}!`, true);
    } else {
      flash(r.error ?? 'Purchase failed', false);
    }
  };

  const handleCancel = async (l: MarketListing) => {
    setBusy(true);
    const r = await cancelListing(l.id);
    setBusy(false);
    if (r.ok) {
      dispatch({ type: 'MARKET_BUY_ITEM', payload: { itemKey: l.item_key, qty: Number(l.qty), costGold: 0 } });
      flash(`Cancelled — ${fmtN(l.qty)}× ${l.item_label} returned`, true);
    } else {
      flash(r.error ?? 'Cancel failed', false);
    }
  };

  const closeSell = () => { setShowSell(false); setSelected(null); setSellQty(''); setSellPrice(''); };

  /* ─── Sell panel ──────────────────────────────────────────────────────── */
  if (showSell) {
    return (
      <div className="flex flex-col h-full" style={{ background: 'rgba(6,9,18,0.9)' }}>
        <div className="flex-shrink-0 flex items-center gap-3 px-4 py-3 border-b" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
          <button onClick={closeSell}
            className="text-xs font-bold px-2.5 py-1 rounded-lg"
            style={{ background: 'rgba(255,255,255,0.07)', color: '#e2e8f0', border: '1px solid rgba(255,255,255,0.12)' }}>
            ← Back
          </button>
          <span className="text-sm font-black" style={{ color: '#34d399' }}>List an Item</span>
          <span className="ml-auto text-xs font-semibold" style={{ color: '#94a3b8' }}>Max 10 listings · 90 day expiry</span>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
          {/* Sell category tabs */}
          <div className="flex gap-1.5">
            {(['common','rare','potion'] as SellCat[]).map(c => (
              <button key={c} onClick={() => { setSellCat(c); setSelected(null); }}
                className="flex-1 py-1.5 text-[11px] font-black rounded-lg transition-all"
                style={{
                  background: sellCat === c ? 'rgba(52,211,153,0.16)' : 'rgba(255,255,255,0.05)',
                  color: sellCat === c ? '#34d399' : '#e2e8f0',
                  border: `1px solid ${sellCat === c ? 'rgba(52,211,153,0.4)' : 'rgba(255,255,255,0.09)'}`,
                }}>
                {c === 'common' ? '🟢 Common' : c === 'rare' ? '✨ Rare Finds' : '🧪 Potions'}
              </button>
            ))}
          </div>

          {/* Item list */}
          <div className="text-[10px] font-black uppercase tracking-widest" style={{ color: '#94a3b8' }}>
            Your items · click to select
          </div>
          {sellFiltered.length === 0 ? (
            <div className="text-sm text-center py-6" style={{ color: '#94a3b8' }}>
              No {sellCat} items in your inventory
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {sellFiltered.map(item => (
                <button key={item.key}
                  onClick={() => { setSelected(item); setSellQty(''); }}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-all active:scale-[0.99]"
                  style={{
                    background: selected?.key === item.key ? `${item.color}1a` : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${selected?.key === item.key ? item.color + '55' : 'rgba(255,255,255,0.08)'}`,
                  }}>
                  <span className="text-xl leading-none">{item.emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold truncate" style={{ color: '#e2e8f0' }}>{item.label}</div>
                    <div className="text-[10px] capitalize" style={{ color: item.color }}>{item.rarity.replace(/_/g,' ')}</div>
                  </div>
                  <div className="text-xs font-black tabular-nums" style={{ color: '#cbd5e1' }}>×{fmtN(item.ownedQty)}</div>
                </button>
              ))}
            </div>
          )}

          {/* Form */}
          {selected && (
            <div className="rounded-xl p-3 flex flex-col gap-3 mt-1" style={{ background: 'rgba(52,211,153,0.06)', border: '1px solid rgba(52,211,153,0.22)' }}>
              <div className="flex items-center gap-2">
                <span className="text-2xl">{selected.emoji}</span>
                <div>
                  <div className="text-sm font-black" style={{ color: '#e2e8f0' }}>{selected.label}</div>
                  <div className="text-xs" style={{ color: '#94a3b8' }}>You own {fmtN(maxQty)}</div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: '#94a3b8' }}>Quantity (1–{fmtN(maxQty)})</label>
                  <input type="number" min="1" max={maxQty} value={sellQty}
                    onChange={e => setSellQty(e.target.value)}
                    placeholder="qty"
                    className="w-full px-2.5 py-1.5 rounded-lg text-sm font-bold outline-none tabular-nums"
                    style={{ background: 'rgba(255,255,255,0.09)', border: '1px solid rgba(255,255,255,0.16)', color: '#e2e8f0' }} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase tracking-widest mb-1" style={{ color: '#94a3b8' }}>Price per unit 💰</label>
                  <input type="number" min="1" value={sellPrice}
                    onChange={e => setSellPrice(e.target.value)}
                    placeholder="gold"
                    className="w-full px-2.5 py-1.5 rounded-lg text-sm font-bold outline-none tabular-nums"
                    style={{ background: 'rgba(255,255,255,0.09)', border: '1px solid rgba(255,255,255,0.16)', color: '#e2e8f0' }} />
                </div>
              </div>
              {sellQtyN > 0 && sellPriceN > 0 && sellQtyN <= maxQty && (
                <div className="text-xs font-black" style={{ color: '#fbbf24' }}>
                  Total value: {fmtN(totalGold)} 💰
                </div>
              )}
              {sellQtyN > maxQty && <div className="text-xs font-bold" style={{ color: '#f87171' }}>Qty exceeds what you own</div>}
              <button disabled={!canList} onClick={handleList}
                className="w-full py-2.5 rounded-lg text-sm font-black uppercase tracking-wide transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: canList ? 'rgba(52,211,153,0.18)' : 'rgba(255,255,255,0.04)',
                  color: canList ? '#34d399' : '#64748b',
                  border: `1px solid ${canList ? 'rgba(52,211,153,0.4)' : 'rgba(255,255,255,0.08)'}`,
                }}>
                {busy ? '⏳ Listing…' : '🏬 Post Listing'}
              </button>
            </div>
          )}

          {feedback && (
            <div className="rounded-lg px-3 py-2 text-xs font-bold"
              style={{
                background: feedback.ok ? 'rgba(52,211,153,0.10)' : 'rgba(248,113,113,0.10)',
                color: feedback.ok ? '#34d399' : '#f87171',
                border: `1px solid ${feedback.ok ? 'rgba(52,211,153,0.28)' : 'rgba(248,113,113,0.28)'}`,
              }}>
              {feedback.msg}
            </div>
          )}
        </div>
      </div>
    );
  }

  /* ─── Browse panel ────────────────────────────────────────────────────── */
  return (
    <div className="flex flex-col h-full" style={{ background: 'rgba(6,9,18,0.9)' }}>
      {/* Header */}
      <div className="flex-shrink-0 px-4 pt-3 pb-2 border-b" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
        <div className="flex items-center gap-2 mb-2">
          <h2 className="text-base font-black tracking-tight flex-1" style={{ color: '#34d399', textShadow: '0 0 10px rgba(52,211,153,0.3)' }}>
            🏬 Player Market
          </h2>
          <span className="text-xs tabular-nums font-bold" style={{ color: '#fbbf24' }}>{fmtN(state.player.gold)} 💰</span>
          <button onClick={() => setShowSell(true)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black transition-all active:scale-95"
            style={{ background: 'rgba(52,211,153,0.15)', color: '#34d399', border: '1px solid rgba(52,211,153,0.35)' }}>
            + List
          </button>
        </div>
        <input type="text" placeholder="Search items…" value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full px-2.5 py-1.5 rounded-lg text-xs outline-none mb-2"
          style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', color: '#e2e8f0' }} />
        <div className="flex gap-1">
          {(['common','rare','potion','mine'] as const).map(c => (
            <button key={c} onClick={() => setCat(c)}
              className="flex-1 py-1 text-[10px] font-black rounded transition-all"
              style={{
                background: cat === c ? 'rgba(52,211,153,0.16)' : 'rgba(255,255,255,0.04)',
                color: cat === c ? '#34d399' : '#e2e8f0',
                border: `1px solid ${cat === c ? 'rgba(52,211,153,0.35)' : 'rgba(255,255,255,0.07)'}`,
              }}>
              {c === 'common' ? '🟢 Common' : c === 'rare' ? '✨ Rare' : c === 'potion' ? '🧪 Potions' : '📋 Mine'}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback */}
      {feedback && (
        <div className="flex-shrink-0 px-4 py-1.5 text-xs font-bold"
          style={{
            background: feedback.ok ? 'rgba(52,211,153,0.09)' : 'rgba(248,113,113,0.09)',
            color: feedback.ok ? '#34d399' : '#f87171',
            borderBottom: `1px solid ${feedback.ok ? 'rgba(52,211,153,0.2)' : 'rgba(248,113,113,0.2)'}`,
          }}>
          {feedback.msg}
        </div>
      )}

      {/* Listings */}
      <div className="flex-1 overflow-y-auto px-2 py-2">
        {loading && listings.length === 0 ? (
          <div className="flex items-center justify-center py-10 text-sm" style={{ color: '#94a3b8' }}>Loading…</div>
        ) : listings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 gap-2 text-center">
            <div className="text-4xl opacity-30">🏬</div>
            <div className="text-sm font-bold" style={{ color: '#cbd5e1' }}>
              {cat === 'mine' ? 'No active listings' : `No ${cat === 'common' ? 'common goods' : cat === 'rare' ? 'rare finds' : 'potions'} listed`}
            </div>
            <div className="text-xs" style={{ color: '#94a3b8' }}>
              {cat === 'mine' ? 'List items using "+ List" above' : 'Be the first to list!'}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            {listings.map(listing => {
              const isMine = cat === 'mine';
              const totalCost = Number(listing.qty) * Number(listing.price_gold);
              const canAfford = state.player.gold >= totalCost;
              return (
                <div key={listing.id} className="flex items-center gap-2 px-2.5 py-2 rounded-lg"
                  style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${listing.item_color}28` }}>
                  <span className="text-xl leading-none flex-shrink-0">{listing.item_emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold" style={{ color: '#e2e8f0' }}>{listing.item_label}</span>
                      <span className="text-[9px] font-bold px-1 py-0.5 rounded-sm flex-shrink-0"
                        style={{ background: `${listing.item_color}20`, color: listing.item_color }}>
                        {listing.item_rarity.replace(/_/g,' ')}
                      </span>
                    </div>
                    <div className="text-[10px]" style={{ color: '#94a3b8' }}>
                      ×{fmtN(listing.qty)} · {listing.seller_name}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <div className="text-[11px] font-black tabular-nums" style={{ color: '#fbbf24' }}>
                      {fmtN(Number(listing.price_gold))} 💰 ea
                    </div>
                    {isMine ? (
                      <button disabled={busy} onClick={() => handleCancel(listing)}
                        className="text-[10px] font-black px-2 py-0.5 rounded transition-all active:scale-95 disabled:opacity-40"
                        style={{ background: 'rgba(248,113,113,0.12)', color: '#f87171', border: '1px solid rgba(248,113,113,0.28)' }}>
                        Cancel
                      </button>
                    ) : (
                      <button disabled={busy || !canAfford} onClick={() => handleBuy(listing)}
                        className="text-[10px] font-black px-2 py-0.5 rounded transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                        style={{
                          background: canAfford ? 'rgba(52,211,153,0.14)' : 'rgba(255,255,255,0.05)',
                          color: canAfford ? '#34d399' : '#94a3b8',
                          border: `1px solid ${canAfford ? 'rgba(52,211,153,0.32)' : 'rgba(255,255,255,0.08)'}`,
                        }}>
                        {canAfford ? `${fmtN(totalCost)} 💰` : 'No gold'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer hint */}
      <div className="flex-shrink-0 px-4 py-2 border-t flex items-center justify-between" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
        <span className="text-[10px]" style={{ color: '#64748b' }}>Listings stay until sold · expire after 90 days</span>
        <span className="text-[10px] font-bold px-2 py-0.5 rounded" style={{ background: 'rgba(139,92,246,0.10)', color: '#a78bfa', border: '1px solid rgba(139,92,246,0.2)' }}>
          ⚡ Perks &amp; Buffs — soon
        </span>
      </div>
    </div>
  );
}
