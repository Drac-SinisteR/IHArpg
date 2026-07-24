import { useState, useMemo, useCallback, useRef } from 'react';
import { useGame } from '@/game/useGame';
import { useTrade } from '@/hooks/useTrade';
import type { TItem, TradeOffer, TradeReceipt } from '@/hooks/useTrade';
import {
  FIELD_DROP_BY_KEY, POTION_TIERS, MEADOW_POTION_ITEM_BY_KEY,
  GOBLIN_BLOOD_BY_KEY, DEMON_BLOOD_BY_KEY, OCULUS_BY_KEY,
} from '@/game/data';
import { getGearDef, gearItemKey } from '@/game/craftingData';
import { fmtN } from '@/lib/utils';

type SubTab = 'offer' | 'inbox' | 'sent' | 'claim';

const ROW = "flex items-center gap-2 px-3 py-1.5 rounded text-[12px]";
const BTN = "px-3 py-1.5 rounded text-[11px] font-bold uppercase tracking-wide transition-all disabled:opacity-40";

function ItemPill({ item, onRemove }: { item: TItem; onRemove?: () => void }) {
  return (
    <div className="flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium"
      style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.10)', color: item.color }}>
      <span>{item.emoji}</span>
      <span className="text-white/80">{item.label}</span>
      <span style={{ color: item.color }}>×{fmtN(item.qty)}</span>
      {onRemove && (
        <button onClick={onRemove} className="ml-0.5 text-white/40 hover:text-red-400 transition-colors leading-none">✕</button>
      )}
    </div>
  );
}

function ItemsList({ items }: { items: TItem[] }) {
  if (!items.length) return <span className="text-white/30 text-[11px] italic">Nothing</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {items.map(it => <ItemPill key={it.key} item={it} />)}
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[10px] font-black uppercase tracking-widest text-white/30 mt-3 mb-1">{children}</div>
  );
}

/* ───────────── Offer card (inbox) ─────────────── */
function InboxCard({
  offer, myName, sellable, onAccept, onDecline,
}: {
  offer: TradeOffer;
  myName: string;
  sellable: TItem[];
  onAccept: (o: TradeOffer) => Promise<void>;
  onDecline: (o: TradeOffer) => Promise<void>;
}) {
  const [confirmDecline, setConfirmDecline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const canAccept = useMemo(() => {
    for (const req of offer.request_items) {
      const owned = sellable.find(i => i.key === req.key);
      if ((owned?.qty ?? 0) < req.qty) return false;
    }
    return true;
  }, [offer.request_items, sellable]);

  const missingItems = useMemo(() => {
    return offer.request_items
      .filter(req => (sellable.find(i => i.key === req.key)?.qty ?? 0) < req.qty)
      .map(req => req.label);
  }, [offer.request_items, sellable]);

  async function handleAccept() {
    setBusy(true);
    await onAccept(offer);
    setBusy(false);
  }

  function handleDecline() {
    if (!confirmDecline) {
      setConfirmDecline(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setConfirmDecline(false), 3000);
    } else {
      setBusy(true);
      onDecline(offer).finally(() => { setBusy(false); setConfirmDecline(false); });
    }
  }

  const expiresIn = Math.max(0, Math.round((new Date(offer.expires_at).getTime() - Date.now()) / 86400000));

  return (
    <div className="rounded-lg p-3 mb-2" style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.25)' }}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-black" style={{ color: '#818cf8' }}>From {offer.sender_name}</span>
        <span className="text-[10px] text-white/30">{expiresIn}d left</span>
      </div>
      <div className="text-[11px] text-white/50 mb-0.5">They offer:</div>
      <ItemsList items={offer.offer_items} />
      {offer.request_items.length > 0 && (
        <>
          <div className="text-[11px] text-white/50 mt-2 mb-0.5">They want:</div>
          <ItemsList items={offer.request_items} />
        </>
      )}
      {missingItems.length > 0 && (
        <div className="mt-2 text-[11px] text-red-400">Missing: {missingItems.join(', ')}</div>
      )}
      {msg && <div className="mt-1 text-[11px] text-green-400">{msg}</div>}
      <div className="flex gap-2 mt-3">
        <button
          disabled={busy || !canAccept}
          onClick={handleAccept}
          className={`${BTN} flex-1`}
          style={{ background: canAccept ? 'rgba(34,197,94,0.18)' : 'rgba(255,255,255,0.04)', color: canAccept ? '#4ade80' : '#64748b', border: `1px solid ${canAccept ? 'rgba(34,197,94,0.35)' : 'rgba(255,255,255,0.08)'}` }}
        >
          {busy ? '…' : '✓ Accept'}
        </button>
        <button
          disabled={busy}
          onClick={handleDecline}
          className={`${BTN} flex-1`}
          style={{
            background: confirmDecline ? 'rgba(239,68,68,0.18)' : 'rgba(255,255,255,0.04)',
            color: confirmDecline ? '#f87171' : '#94a3b8',
            border: `1px solid ${confirmDecline ? 'rgba(239,68,68,0.35)' : 'rgba(255,255,255,0.08)'}`,
          }}
        >
          {confirmDecline ? '✕ Confirm Decline' : 'Decline'}
        </button>
      </div>
    </div>
  );
}

/* ───────────── Sent card ─────────────── */
function SentCard({ offer, onCancel }: { offer: TradeOffer; onCancel: (o: TradeOffer) => Promise<void> }) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const expiresIn = Math.max(0, Math.round((new Date(offer.expires_at).getTime() - Date.now()) / 86400000));

  function handleCancel() {
    if (!confirmCancel) {
      setConfirmCancel(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setConfirmCancel(false), 3000);
    } else {
      setBusy(true);
      onCancel(offer).finally(() => { setBusy(false); setConfirmCancel(false); });
    }
  }

  return (
    <div className="rounded-lg p-3 mb-2" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)' }}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-black text-white/70">To {offer.recipient_name}</span>
        <span className="text-[10px] text-white/30">{expiresIn}d left</span>
      </div>
      <div className="text-[11px] text-white/50 mb-0.5">You offer:</div>
      <ItemsList items={offer.offer_items} />
      {offer.request_items.length > 0 && (
        <>
          <div className="text-[11px] text-white/50 mt-2 mb-0.5">You want:</div>
          <ItemsList items={offer.request_items} />
        </>
      )}
      <div className="flex gap-2 mt-3">
        <button
          disabled={busy}
          onClick={handleCancel}
          className={`${BTN} flex-1`}
          style={{
            background: confirmCancel ? 'rgba(239,68,68,0.18)' : 'rgba(255,255,255,0.04)',
            color: confirmCancel ? '#f87171' : '#94a3b8',
            border: `1px solid ${confirmCancel ? 'rgba(239,68,68,0.35)' : 'rgba(255,255,255,0.08)'}`,
          }}
        >
          {confirmCancel ? '✕ Confirm Cancel' : 'Cancel Offer'}
        </button>
      </div>
    </div>
  );
}

/* ───────────── Receipt card ─────────────── */
function ReceiptCard({ receipt, onClaim }: { receipt: TradeReceipt; onClaim: (r: TradeReceipt) => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const isCancelled = receipt.trade_status === 'cancelled' || receipt.trade_status === 'declined';
  const from = receipt.trade_status === 'cancelled' || receipt.trade_status === 'declined'
    ? 'Returned (trade cancelled/declined)'
    : `From ${receipt.sender_name}`;

  return (
    <div className="rounded-lg p-3 mb-2" style={{ background: 'rgba(34,197,94,0.07)', border: '1px solid rgba(34,197,94,0.2)' }}>
      <div className="text-[11px] font-bold mb-2" style={{ color: isCancelled ? '#94a3b8' : '#4ade80' }}>{from}</div>
      <ItemsList items={receipt.items} />
      <button
        disabled={busy}
        onClick={() => { setBusy(true); onClaim(receipt).finally(() => setBusy(false)); }}
        className={`${BTN} mt-3 w-full`}
        style={{ background: 'rgba(34,197,94,0.18)', color: '#4ade80', border: '1px solid rgba(34,197,94,0.35)' }}
      >
        {busy ? '…' : '🎁 Claim Items'}
      </button>
    </div>
  );
}

/* ─────────────────────────── Main Component ─────────────────────────── */

export function TradeTab() {
  const { state, dispatch } = useGame();
  const playerName = state.player.name;
  const {
    players, offers, receipts, loading,
    createOffer, acceptOffer, declineOffer, cancelOffer, claimReceipt, refresh,
  } = useTrade(playerName);

  const [sub, setSub] = useState<SubTab>('offer');

  /* ── Offer-creation state ── */
  const [playerSearch, setPlayerSearch] = useState('');
  const [recipient, setRecipient] = useState('');
  const [offerBag, setOfferBag] = useState<TItem[]>([]);
  const [reqBag, setReqBag]   = useState<TItem[]>([]);
  const [pickerFor, setPickerFor] = useState<'offer' | 'request' | null>(null);
  const [pickerQ,   setPickerQ]   = useState('');
  const [picked,    setPicked]    = useState<TItem | null>(null);
  const [pickedQty, setPickedQty] = useState(1);
  const [sending,   setSending]   = useState(false);
  const [sendMsg,   setSendMsg]   = useState('');

  /* ── Global notification for inbox/sent/claim actions ── */
  const [notify, setNotify] = useState('');
  function flash(m: string) {
    setNotify(m);
    setTimeout(() => setNotify(''), 3500);
  }

  /* ── Compute owned tradeable items ── */
  const sellable = useMemo((): TItem[] => {
    const out: TItem[] = [];
    const eq = (state.craftedEquipment ?? {}) as Record<string, { typeId: string; tier: number } | undefined>;
    const meadow = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };

    // Gold
    if (state.player.gold > 0)
      out.push({ key: '_gold', label: 'Gold', emoji: '◈', qty: state.player.gold, rarity: 'common', color: '#fbbf24', category: 'gold' });

    // Meadow resources
    const meadowMeta: Record<string, { label: string; emoji: string; color: string }> = {
      forest:   { label: 'Wood',  emoji: '🌲', color: '#4ade80' },
      mountain: { label: 'Ore',   emoji: '⛰️',  color: '#94a3b8' },
      quarry:   { label: 'Stone', emoji: '🪨', color: '#78716c' },
      fishing:  { label: 'Fish',  emoji: '🐟', color: '#38bdf8' },
    };
    for (const [k, qty] of Object.entries(meadow)) {
      if ((qty as number) <= 0) continue;
      const m = meadowMeta[k];
      out.push({ key: `meadow_${k}`, label: m.label, emoji: m.emoji, qty: qty as number, rarity: 'common', color: m.color, category: 'meadow' });
    }

    // Field materials
    for (const [key, qty] of Object.entries(state.fieldMaterials ?? {})) {
      if (qty <= 0) continue;
      const def = FIELD_DROP_BY_KEY[key]
        ?? GOBLIN_BLOOD_BY_KEY[key]
        ?? DEMON_BLOOD_BY_KEY[key]
        ?? OCULUS_BY_KEY[key];
      if (def) { out.push({ key, label: def.label, emoji: def.emoji, qty, rarity: def.rarity ?? 'common', color: (def as {color?: string}).color ?? '#94a3b8', category: 'material' }); continue; }
      // Field potions (XP elixirs, gather tonics)
      const potion = MEADOW_POTION_ITEM_BY_KEY[key];
      if (potion) out.push({ key, label: potion.label, emoji: potion.emoji, qty, rarity: 'uncommon', color: (potion as {color?: string}).color ?? '#818cf8', category: 'potion' });
    }

    // Sky fortress materials
    const sf = state.skyFortressMaterials ?? 0;
    if (sf > 0) out.push({ key: 'skystone_fragment', label: 'Skystone Fragment', emoji: '🌌', qty: sf, rarity: 'uncommon', color: '#818cf8', category: 'material' });

    // Potions
    const potionQtys = [state.player.potions, state.player.midPotions ?? 0, state.player.largePotions ?? 0, state.player.superPotions ?? 0];
    for (let i = 0; i < potionQtys.length; i++) {
      const qty = potionQtys[i];
      if (qty <= 0) continue;
      const def = POTION_TIERS[i];
      out.push({ key: `potion_t${i + 1}`, label: def.label, emoji: def.emoji, qty, rarity: 'uncommon', color: '#818cf8', category: 'potion' });
    }

    // Crafted gear (not equipped, not locked)
    for (const bagItem of (state.craftedBag ?? [])) {
      if (bagItem.qty <= 0 || bagItem.locked) continue;
      const equippedSlot = eq[bagItem.slot];
      if (equippedSlot?.typeId === bagItem.typeId && equippedSlot?.tier === bagItem.tier) continue;
      const def = getGearDef(bagItem.slot, bagItem.typeId, bagItem.tier);
      if (!def) continue;
      out.push({
        key: gearItemKey(bagItem.slot, bagItem.typeId, bagItem.tier),
        label: `${def.name} T${bagItem.tier}`,
        emoji: def.emoji ?? '🗡️',
        qty: bagItem.qty,
        rarity: `T${bagItem.tier}`,
        color: '#fb923c',
        category: 'gear',
      });
    }

    return out;
  }, [
    state.player.gold, state.player.potions, state.player.midPotions,
    state.player.largePotions, state.player.superPotions,
    state.fieldMaterials, state.meadowResources, state.skyFortressMaterials,
    state.craftedBag, state.craftedEquipment,
  ]);

  /* ── Picker filtering ── */
  const filteredPicker = useMemo(() => {
    const q = pickerQ.trim().toLowerCase();
    return q ? sellable.filter(i => i.label.toLowerCase().includes(q) || i.category.includes(q)) : sellable;
  }, [sellable, pickerQ]);

  /* ── Basket helpers ── */
  function addToBasket(basket: 'offer' | 'request') {
    if (!picked || pickedQty < 1) return;
    const entry: TItem = { ...picked, qty: pickedQty };
    const setter = basket === 'offer' ? setOfferBag : setReqBag;
    setter(prev => {
      const ex = prev.findIndex(i => i.key === entry.key);
      if (ex >= 0) {
        const updated = [...prev];
        updated[ex] = { ...updated[ex], qty: Math.min(updated[ex].qty + entry.qty, picked.qty) };
        return updated;
      }
      return [...prev, entry];
    });
    setPicked(null);
    setPickedQty(1);
    setPickerFor(null);
    setPickerQ('');
  }

  function removeFromBasket(basket: 'offer' | 'request', key: string) {
    const setter = basket === 'offer' ? setOfferBag : setReqBag;
    setter(prev => prev.filter(i => i.key !== key));
  }

  /* ── Send offer ── */
  async function handleSend() {
    if (!recipient || offerBag.length === 0) return;
    setSending(true);
    setSendMsg('');
    const result = await createOffer(playerName, recipient, offerBag, reqBag);
    if (!result.ok) {
      setSendMsg(result.error ?? 'Failed to send offer');
    } else {
      dispatch({ type: 'TRADE_DEDUCT_ITEMS', payload: { items: offerBag.map(i => ({ key: i.key, qty: i.qty })) } });
      setSendMsg(`✓ Trade offer sent to ${recipient}!`);
      setOfferBag([]);
      setReqBag([]);
      setRecipient('');
      setPlayerSearch('');
      refresh();
    }
    setSending(false);
  }

  /* ── Inbox actions ── */
  const handleAccept = useCallback(async (offer: TradeOffer) => {
    const result = await acceptOffer(offer.id, playerName);
    if (!result.ok) { flash(result.error ?? 'Failed'); return; }
    if (offer.request_items.length > 0)
      dispatch({ type: 'TRADE_DEDUCT_ITEMS', payload: { items: offer.request_items.map(i => ({ key: i.key, qty: i.qty })) } });
    flash(`✓ Trade accepted! Your items are ready in the Claim tab.`);
    refresh();
  }, [acceptOffer, dispatch, playerName, refresh]);

  const handleDecline = useCallback(async (offer: TradeOffer) => {
    const result = await declineOffer(offer.id, playerName);
    if (!result.ok) flash(result.error ?? 'Failed');
    else { flash('Offer declined.'); refresh(); }
  }, [declineOffer, playerName, refresh]);

  const handleCancel = useCallback(async (offer: TradeOffer) => {
    const result = await cancelOffer(offer.id);
    if (!result.ok) flash(result.error ?? 'Failed');
    else { flash('✓ Offer cancelled — items returned to Claim tab.'); refresh(); }
  }, [cancelOffer, refresh]);

  const handleClaim = useCallback(async (receipt: TradeReceipt) => {
    const result = await claimReceipt(receipt.id, playerName);
    if (!result.ok) { flash(result.error ?? 'Failed'); return; }
    const items = result.items ?? receipt.items;
    dispatch({ type: 'TRADE_RECEIVE_ITEMS', payload: { items: items.map(i => ({ key: i.key, qty: i.qty })), source: receipt.trade_status === 'cancelled' ? 'cancelled trade refund' : `from ${receipt.sender_name}` } });
    flash('✓ Items claimed!');
    refresh();
  }, [claimReceipt, dispatch, playerName, refresh]);

  /* ── Sub-tab counts ── */
  const inboxCount = offers.inbox.length;
  const claimCount = receipts.length;

  const filteredPlayers = useMemo(() => {
    const q = playerSearch.trim().toLowerCase();
    return q ? players.filter(p => p.username.toLowerCase().includes(q)) : players;
  }, [players, playerSearch]);

  /* ──────────────── RENDER ──────────────── */

  const SUB_TABS: { id: SubTab; label: string; badge?: number }[] = [
    { id: 'offer', label: '📤 Offer' },
    { id: 'inbox', label: '📥 Inbox', badge: inboxCount },
    { id: 'sent',  label: '📬 Sent' },
    { id: 'claim', label: '🎁 Claim', badge: claimCount },
  ];

  return (
    <div className="flex flex-col min-h-full" style={{ background: 'rgba(6,9,18,0.7)' }}>
      {/* Header */}
      <div className="flex-shrink-0 px-5 pt-5 pb-3 border-b" style={{ borderColor: 'rgba(255,255,255,0.10)' }}>
        <h2 className="text-2xl font-black tracking-tight" style={{ color: '#818cf8', textShadow: '0 0 16px rgba(129,140,248,0.35)' }}>
          🤝 Trading
        </h2>
        <p className="text-[11px] text-white/40 mt-0.5">Send items to other players · Offers expire in 7 days</p>
      </div>

      {/* Sub-tab bar */}
      <div className="flex-shrink-0 flex border-b" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
        {SUB_TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setSub(t.id)}
            className="flex items-center gap-1 px-4 py-2 text-[12px] font-medium transition-all whitespace-nowrap"
            style={{
              color: sub === t.id ? '#818cf8' : '#64748b',
              borderBottom: sub === t.id ? '2px solid #818cf8' : '2px solid transparent',
              background: sub === t.id ? 'rgba(129,140,248,0.07)' : 'transparent',
            }}
          >
            {t.label}
            {t.badge ? (
              <span className="ml-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-black" style={{ background: '#818cf8', color: '#fff' }}>{t.badge}</span>
            ) : null}
          </button>
        ))}
      </div>

      {/* Notification banner */}
      {notify && (
        <div className="flex-shrink-0 px-4 py-2 text-[12px] font-medium text-center"
          style={{ background: 'rgba(129,140,248,0.12)', color: '#c4b5fd', borderBottom: '1px solid rgba(129,140,248,0.2)' }}>
          {notify}
        </div>
      )}

      {/* ─── Content ─── */}
      <div className="flex-1 overflow-y-auto px-4 py-4" style={{ scrollbarWidth: 'none' }}>

        {/* ═══════ CREATE OFFER TAB ═══════ */}
        {sub === 'offer' && (
          <div>
            {sendMsg && (
              <div className="mb-3 px-3 py-2 rounded text-[12px] font-medium"
                style={{ background: sendMsg.startsWith('✓') ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)', color: sendMsg.startsWith('✓') ? '#4ade80' : '#f87171', border: `1px solid ${sendMsg.startsWith('✓') ? 'rgba(34,197,94,0.3)' : 'rgba(239,68,68,0.3)'}` }}>
                {sendMsg}
              </div>
            )}

            <SectionLabel>Recipient Player</SectionLabel>
            {recipient ? (
              <div className="flex items-center justify-between px-3 py-2 rounded-lg mb-2"
                style={{ background: 'rgba(129,140,248,0.12)', border: '1px solid rgba(129,140,248,0.3)' }}>
                <span className="text-[13px] font-bold" style={{ color: '#c4b5fd' }}>⚔️ {recipient}</span>
                <button onClick={() => { setRecipient(''); setPlayerSearch(''); }} className="text-[11px] text-white/40 hover:text-white/70">✕ Change</button>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Search players…"
                  value={playerSearch}
                  onChange={e => setPlayerSearch(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-[12px] mb-2 outline-none"
                  style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.10)', color: '#e2e8f0' }}
                />
                {loading && <div className="text-[11px] text-white/30 mb-2">Loading players…</div>}
                <div className="max-h-40 overflow-y-auto rounded-lg mb-2" style={{ scrollbarWidth: 'none' }}>
                  {filteredPlayers.slice(0, 50).map(p => (
                    <button key={p.username} onClick={() => setRecipient(p.username)}
                      className="w-full flex items-center justify-between px-3 py-2 text-[12px] hover:bg-white/5 transition-colors text-left"
                      style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                      <span className="text-white/80">{p.username}</span>
                      <span className="text-white/30">Lv {p.player_level}</span>
                    </button>
                  ))}
                  {filteredPlayers.length === 0 && !loading && (
                    <div className="px-3 py-2 text-[11px] text-white/30">No players found</div>
                  )}
                </div>
              </>
            )}

            {/* Offering basket */}
            <SectionLabel>Items You're Offering</SectionLabel>
            <div className="flex flex-wrap gap-1 mb-2">
              {offerBag.map(it => <ItemPill key={it.key} item={it} onRemove={() => removeFromBasket('offer', it.key)} />)}
              {offerBag.length === 0 && <span className="text-[11px] text-white/30 italic">None added yet</span>}
            </div>
            <button
              onClick={() => { setPickerFor('offer'); setPickerQ(''); setPicked(null); setPickedQty(1); }}
              className={`${BTN} mb-3`}
              style={{ background: 'rgba(99,102,241,0.12)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.25)' }}>
              ＋ Add Item
            </button>

            {/* Requesting basket */}
            <SectionLabel>Items You're Requesting (Optional)</SectionLabel>
            <div className="flex flex-wrap gap-1 mb-2">
              {reqBag.map(it => <ItemPill key={it.key} item={it} onRemove={() => removeFromBasket('request', it.key)} />)}
              {reqBag.length === 0 && <span className="text-[11px] text-white/30 italic">None — send as a gift</span>}
            </div>
            <button
              onClick={() => { setPickerFor('request'); setPickerQ(''); setPicked(null); setPickedQty(1); }}
              className={`${BTN} mb-4`}
              style={{ background: 'rgba(99,102,241,0.12)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.25)' }}>
              ＋ Add Request
            </button>

            <button
              disabled={!recipient || offerBag.length === 0 || sending}
              onClick={handleSend}
              className={`${BTN} w-full py-2.5`}
              style={{ background: 'rgba(129,140,248,0.18)', color: '#c4b5fd', border: '1px solid rgba(129,140,248,0.35)', fontSize: '13px' }}>
              {sending ? 'Sending…' : `🤝 Send Trade Offer${recipient ? ` to ${recipient}` : ''}`}
            </button>

            {/* ── Item Picker Overlay ── */}
            {pickerFor && (
              <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ background: 'rgba(0,0,0,0.6)' }}
                onClick={(e) => { if (e.target === e.currentTarget) { setPickerFor(null); setPicked(null); } }}>
                <div className="w-full max-w-sm rounded-t-2xl p-4 pb-6"
                  style={{ background: '#0d1117', border: '1px solid rgba(129,140,248,0.25)', maxHeight: '70vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[13px] font-bold text-white/80">
                      {pickerFor === 'offer' ? 'Add Item to Offer' : 'Add Item to Request'}
                    </span>
                    <button onClick={() => { setPickerFor(null); setPicked(null); }} className="text-white/40 hover:text-white/70">✕</button>
                  </div>

                  {!picked ? (
                    <>
                      <input
                        type="text"
                        placeholder="Search items…"
                        value={pickerQ}
                        onChange={e => setPickerQ(e.target.value)}
                        autoFocus
                        className="w-full px-3 py-2 rounded-lg text-[12px] mb-2 outline-none"
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.10)', color: '#e2e8f0' }}
                      />
                      <div className="overflow-y-auto flex-1" style={{ scrollbarWidth: 'none' }}>
                        {filteredPicker.map(item => (
                          <button key={item.key} onClick={() => { setPicked(item); setPickedQty(1); }}
                            className={`${ROW} w-full hover:bg-white/5 transition-colors`}>
                            <span className="text-base">{item.emoji}</span>
                            <span className="flex-1 text-left" style={{ color: item.color }}>{item.label}</span>
                            <span className="text-white/40">×{fmtN(item.qty)}</span>
                          </button>
                        ))}
                        {filteredPicker.length === 0 && <div className="text-[11px] text-white/30 px-3 py-2">No items found</div>}
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <div className={`${ROW} rounded-lg`} style={{ background: 'rgba(255,255,255,0.05)' }}>
                        <span className="text-xl">{picked.emoji}</span>
                        <div className="flex-1">
                          <div className="text-[13px] font-bold" style={{ color: picked.color }}>{picked.label}</div>
                          <div className="text-[10px] text-white/40">You own: {fmtN(picked.qty)}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button onClick={() => setPickedQty(q => Math.max(1, q - 1))}
                          className="w-8 h-8 rounded-lg text-lg font-bold text-white/60 hover:text-white hover:bg-white/10 transition-colors">−</button>
                        <input
                          type="number"
                          min={1}
                          max={picked.qty}
                          value={pickedQty}
                          onChange={e => setPickedQty(Math.min(picked.qty, Math.max(1, parseInt(e.target.value) || 1)))}
                          className="flex-1 text-center px-2 py-1.5 rounded-lg text-[14px] font-bold outline-none"
                          style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)', color: '#e2e8f0' }}
                        />
                        <button onClick={() => setPickedQty(q => Math.min(picked.qty, q + 1))}
                          className="w-8 h-8 rounded-lg text-lg font-bold text-white/60 hover:text-white hover:bg-white/10 transition-colors">＋</button>
                      </div>
                      <button onClick={() => setPickedQty(picked.qty)}
                        className="text-[11px] text-white/40 hover:text-white/60 text-center">Max ({fmtN(picked.qty)})</button>
                      <div className="flex gap-2">
                        <button onClick={() => setPicked(null)} className={`${BTN} flex-1`}
                          style={{ background: 'rgba(255,255,255,0.04)', color: '#94a3b8', border: '1px solid rgba(255,255,255,0.10)' }}>
                          ← Back
                        </button>
                        <button onClick={() => addToBasket(pickerFor!)} className={`${BTN} flex-1`}
                          style={{ background: 'rgba(129,140,248,0.18)', color: '#c4b5fd', border: '1px solid rgba(129,140,248,0.35)' }}>
                          Add ×{fmtN(pickedQty)}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ═══════ INBOX TAB ═══════ */}
        {sub === 'inbox' && (
          <div>
            {loading && <div className="text-[11px] text-white/30 mb-3">Refreshing…</div>}
            {offers.inbox.length === 0 && !loading && (
              <div className="text-center py-10 text-white/25 text-[12px]">No incoming trade offers</div>
            )}
            {offers.inbox.map(offer => (
              <InboxCard
                key={offer.id}
                offer={offer}
                myName={playerName}
                sellable={sellable}
                onAccept={handleAccept}
                onDecline={handleDecline}
              />
            ))}
          </div>
        )}

        {/* ═══════ SENT TAB ═══════ */}
        {sub === 'sent' && (
          <div>
            {loading && <div className="text-[11px] text-white/30 mb-3">Refreshing…</div>}
            {offers.outbox.length === 0 && !loading && (
              <div className="text-center py-10 text-white/25 text-[12px]">No pending outgoing offers</div>
            )}
            {offers.outbox.map(offer => (
              <SentCard key={offer.id} offer={offer} onCancel={handleCancel} />
            ))}
          </div>
        )}

        {/* ═══════ CLAIM TAB ═══════ */}
        {sub === 'claim' && (
          <div>
            {loading && <div className="text-[11px] text-white/30 mb-3">Refreshing…</div>}
            {receipts.length === 0 && !loading && (
              <div className="text-center py-10 text-white/25 text-[12px]">No items waiting to be claimed</div>
            )}
            {receipts.map(receipt => (
              <ReceiptCard key={receipt.id} receipt={receipt} onClaim={handleClaim} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
