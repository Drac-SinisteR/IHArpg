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

const G = {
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

const ROW = "flex items-center gap-2 px-3 py-1.5 rounded text-[12px]";
const BTN = "px-3 py-1.5 rounded text-[13px] font-bold uppercase tracking-wide transition-all disabled:opacity-40";

function ItemPill({ item, onRemove }: { item: TItem; onRemove?: () => void }) {
  return (
    <div className="flex items-center gap-1.5 px-2 py-0.5 rounded text-[13px] font-medium"
      style={{ background: G.rowBg, border: G.rowBdr, color: item.color }}>
      <span>{item.emoji}</span>
      <span style={{ color: G.bone }}>{item.label}</span>
      <span style={{ color: item.color }}>×{fmtN(item.qty)}</span>
      {onRemove && (
        <button onClick={onRemove} className="ml-0.5 leading-none transition-colors"
          style={{ color: G.boneDim }}
          onMouseEnter={e => (e.currentTarget.style.color = G.neg)}
          onMouseLeave={e => (e.currentTarget.style.color = G.boneDim)}>✕</button>
      )}
    </div>
  );
}

function ItemsList({ items }: { items: TItem[] }) {
  if (!items.length) return <span style={{ color: G.boneDim, fontSize: '12px', fontStyle: 'italic' }}>Nothing</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {items.map(it => <ItemPill key={it.key} item={it} />)}
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[12px] font-black uppercase tracking-widest mt-3 mb-1" style={{ color: G.boneDim }}>{children}</div>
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
    <div className="rounded-lg p-3 mb-2" style={{ background: G.rowBg, border: G.rowBdr }}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-[13px] font-black" style={{ color: G.bright }}>From {offer.sender_name}</span>
        <span className="text-[12px]" style={{ color: G.boneDim }}>{expiresIn}d left</span>
      </div>
      <div className="text-[13px] mb-0.5" style={{ color: G.boneDim }}>They offer:</div>
      <ItemsList items={offer.offer_items} />
      {offer.request_items.length > 0 && (
        <>
          <div className="text-[13px] mt-2 mb-0.5" style={{ color: G.boneDim }}>They want:</div>
          <ItemsList items={offer.request_items} />
        </>
      )}
      {missingItems.length > 0 && (
        <div className="mt-2 text-[13px]" style={{ color: G.neg }}>Missing: {missingItems.join(', ')}</div>
      )}
      {msg && <div className="mt-1 text-[13px]" style={{ color: G.pos }}>{msg}</div>}
      <div className="flex gap-2 mt-3">
        <button
          disabled={busy || !canAccept}
          onClick={handleAccept}
          className={`${BTN} flex-1`}
          style={{
            background: canAccept ? `rgba(122,184,160,0.18)` : G.ash,
            color: canAccept ? G.pos : G.boneDim,
            border: canAccept ? `1px solid rgba(122,184,160,0.4)` : G.rowBdr,
          }}
        >
          {busy ? '…' : '✓ Accept'}
        </button>
        <button
          disabled={busy}
          onClick={handleDecline}
          className={`${BTN} flex-1`}
          style={{
            background: confirmDecline ? `rgba(184,122,122,0.18)` : G.ash,
            color: confirmDecline ? G.neg : G.bone,
            border: confirmDecline ? `1px solid rgba(184,122,122,0.4)` : G.rowBdr,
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
    <div className="rounded-lg p-3 mb-2" style={{ background: G.rowBg, border: G.rowBdr }}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-[13px] font-black" style={{ color: G.bone }}>To {offer.recipient_name}</span>
        <span className="text-[12px]" style={{ color: G.boneDim }}>{expiresIn}d left</span>
      </div>
      <div className="text-[13px] mb-0.5" style={{ color: G.boneDim }}>You offer:</div>
      <ItemsList items={offer.offer_items} />
      {offer.request_items.length > 0 && (
        <>
          <div className="text-[13px] mt-2 mb-0.5" style={{ color: G.boneDim }}>You want:</div>
          <ItemsList items={offer.request_items} />
        </>
      )}
      <div className="flex gap-2 mt-3">
        <button
          disabled={busy}
          onClick={handleCancel}
          className={`${BTN} flex-1`}
          style={{
            background: confirmCancel ? `rgba(184,122,122,0.18)` : G.ash,
            color: confirmCancel ? G.neg : G.bone,
            border: confirmCancel ? `1px solid rgba(184,122,122,0.4)` : G.rowBdr,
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
    <div className="rounded-lg p-3 mb-2" style={{ background: G.rowBg, border: G.rowBdr }}>
      <div className="text-[13px] font-bold mb-2" style={{ color: isCancelled ? G.boneDim : G.bone }}>{from}</div>
      <ItemsList items={receipt.items} />
      <button
        disabled={busy}
        onClick={() => { setBusy(true); onClaim(receipt).finally(() => setBusy(false)); }}
        className={`${BTN} mt-3 w-full`}
        style={{ background: G.ash, color: G.bright, border: G.rowBdrHot }}
      >
        {busy ? '…' : '🎁 Claim Items'}
      </button>
    </div>
  );
}

/* ─────────────────────────── Main Component ─────────────────────────── */

export function TradeTab() {
  const { state, dispatch, saveGame } = useGame();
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
    const eq = (state.craftedEquipment ?? {}) as Record<string, { typeId: string; tier: number; plusLevel?: number } | undefined>;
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
      const bagPl = bagItem.plusLevel ?? 0;
      const equippedSlot = eq[bagItem.slot];
      if (equippedSlot?.typeId === bagItem.typeId && equippedSlot?.tier === bagItem.tier && (equippedSlot?.plusLevel ?? 0) === bagPl) continue;
      const def = getGearDef(bagItem.slot, bagItem.typeId, bagItem.tier);
      if (!def) continue;
      const plusSuffix = bagPl > 0 ? ` +${bagPl}` : '';
      out.push({
        key: gearItemKey(bagItem.slot, bagItem.typeId, bagItem.tier, bagPl),
        label: `${def.name}${plusSuffix} T${bagItem.tier}`,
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
      setTimeout(saveGame, 0);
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
    setTimeout(saveGame, 0);
    flash(`✓ Trade accepted! Your items are ready in the Claim tab.`);
    refresh();
  }, [acceptOffer, dispatch, playerName, refresh, saveGame]);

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
    setTimeout(saveGame, 0);
    flash('✓ Items claimed!');
    refresh();
  }, [claimReceipt, dispatch, playerName, refresh, saveGame]);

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
    <div className="flex flex-col min-h-full" style={{ background: G.sectionBg }}>
      {/* Header */}
      <div className="flex-shrink-0 px-5 pt-5 pb-3 border-b" style={{ borderColor: 'rgba(55,70,90,0.65)' }}>
        <h2 className="text-2xl font-black tracking-tight" style={{ color: G.bone }}>
          🤝 Trading
        </h2>
        <p className="text-[13px] mt-0.5" style={{ color: G.boneDim }}>Send items to other players · Offers expire in 7 days</p>
      </div>

      {/* Sub-tab bar */}
      <div className="flex-shrink-0 flex border-b" style={{ borderColor: 'rgba(55,70,90,0.65)' }}>
        {SUB_TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setSub(t.id)}
            className="flex items-center gap-1 px-4 py-2 text-[12px] font-medium transition-all whitespace-nowrap"
            style={{
              color: sub === t.id ? G.bright : G.boneDim,
              borderBottom: sub === t.id ? `2px solid ${G.bright}` : '2px solid transparent',
              background: sub === t.id ? 'rgba(138,170,200,0.07)' : 'transparent',
            }}
          >
            {t.label}
            {t.badge ? (
              <span className="ml-0.5 px-1.5 py-0.5 rounded-full text-[12px] font-black" style={{ background: G.ash, color: G.bright }}>{t.badge}</span>
            ) : null}
          </button>
        ))}
      </div>

      {/* Notification banner */}
      {notify && (
        <div className="flex-shrink-0 px-4 py-2 text-[12px] font-medium text-center"
          style={{ background: G.rowBg, color: G.bone, borderBottom: G.rowBdr }}>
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
                style={{
                  background: sendMsg.startsWith('✓') ? 'rgba(122,184,160,0.12)' : 'rgba(184,122,122,0.12)',
                  color: sendMsg.startsWith('✓') ? G.pos : G.neg,
                  border: sendMsg.startsWith('✓') ? '1px solid rgba(122,184,160,0.3)' : '1px solid rgba(184,122,122,0.3)',
                }}>
                {sendMsg}
              </div>
            )}

            <SectionLabel>Recipient Player</SectionLabel>
            {recipient ? (
              <div className="flex items-center justify-between px-3 py-2 rounded-lg mb-2"
                style={{ background: 'rgba(74,98,120,0.18)', border: G.rowBdrHot }}>
                <span className="text-[13px] font-bold" style={{ color: G.bright }}>⚔️ {recipient}</span>
                <button onClick={() => { setRecipient(''); setPlayerSearch(''); }}
                  className="text-[13px] transition-colors"
                  style={{ color: G.boneDim }}
                  onMouseEnter={e => (e.currentTarget.style.color = G.bone)}
                  onMouseLeave={e => (e.currentTarget.style.color = G.boneDim)}>✕ Change</button>
              </div>
            ) : (
              <>
                <input
                  type="text"
                  placeholder="Search players…"
                  value={playerSearch}
                  onChange={e => setPlayerSearch(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-[12px] mb-2 outline-none"
                  style={{ background: G.ashDim, border: G.rowBdr, color: G.bone }}
                />
                {loading && <div className="text-[13px] mb-2" style={{ color: G.boneDim }}>Loading players…</div>}
                <div className="max-h-40 overflow-y-auto rounded-lg mb-2" style={{ scrollbarWidth: 'none' }}>
                  {filteredPlayers.slice(0, 50).map(p => (
                    <button key={p.username} onClick={() => setRecipient(p.username)}
                      className="w-full flex items-center justify-between px-3 py-2 text-[12px] transition-colors text-left"
                      style={{ background: G.rowBg, borderBottom: G.rowBdr, color: G.bone }}
                      onMouseEnter={e => (e.currentTarget.style.background = G.ash)}
                      onMouseLeave={e => (e.currentTarget.style.background = G.rowBg)}>
                      <span style={{ color: G.bone }}>{p.username}</span>
                      <span style={{ color: G.boneDim }}>Lv {p.player_level}</span>
                    </button>
                  ))}
                  {filteredPlayers.length === 0 && !loading && (
                    <div className="px-3 py-2 text-[13px]" style={{ color: G.boneDim }}>No players found</div>
                  )}
                </div>
              </>
            )}

            {/* Offering basket */}
            <SectionLabel>Items You're Offering</SectionLabel>
            <div className="flex flex-wrap gap-1 mb-2">
              {offerBag.map(it => <ItemPill key={it.key} item={it} onRemove={() => removeFromBasket('offer', it.key)} />)}
              {offerBag.length === 0 && <span className="text-[13px] italic" style={{ color: G.boneDim }}>None added yet</span>}
            </div>
            <button
              onClick={() => { setPickerFor('offer'); setPickerQ(''); setPicked(null); setPickedQty(1); }}
              className={`${BTN} mb-3`}
              style={{ background: G.ash, color: G.bright, border: G.rowBdrHot }}>
              ＋ Add Item
            </button>

            {/* Requesting basket */}
            <SectionLabel>Items You're Requesting (Optional)</SectionLabel>
            <div className="flex flex-wrap gap-1 mb-2">
              {reqBag.map(it => <ItemPill key={it.key} item={it} onRemove={() => removeFromBasket('request', it.key)} />)}
              {reqBag.length === 0 && <span className="text-[13px] italic" style={{ color: G.boneDim }}>None — send as a gift</span>}
            </div>
            <button
              onClick={() => { setPickerFor('request'); setPickerQ(''); setPicked(null); setPickedQty(1); }}
              className={`${BTN} mb-4`}
              style={{ background: G.ash, color: G.bright, border: G.rowBdrHot }}>
              ＋ Add Request
            </button>

            <button
              disabled={!recipient || offerBag.length === 0 || sending}
              onClick={handleSend}
              className={`${BTN} w-full py-2.5`}
              style={{ background: 'rgba(74,100,128,0.35)', color: G.bright, border: G.rowBdrHot, fontSize: '13px' }}>
              {sending ? 'Sending…' : `🤝 Send Trade Offer${recipient ? ` to ${recipient}` : ''}`}
            </button>

            {/* ── Item Picker Overlay ── */}
            {pickerFor && (
              <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ background: 'rgba(0,0,0,0.6)' }}
                onClick={(e) => { if (e.target === e.currentTarget) { setPickerFor(null); setPicked(null); } }}>
                <div className="w-full max-w-sm rounded-t-2xl p-4 pb-6"
                  style={{ background: G.sectionBg, border: G.sectionBdr, maxHeight: '70vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[13px] font-bold" style={{ color: G.bone }}>
                      {pickerFor === 'offer' ? 'Add Item to Offer' : 'Add Item to Request'}
                    </span>
                    <button onClick={() => { setPickerFor(null); setPicked(null); }}
                      style={{ color: G.boneDim }}
                      onMouseEnter={e => (e.currentTarget.style.color = G.bone)}
                      onMouseLeave={e => (e.currentTarget.style.color = G.boneDim)}>✕</button>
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
                        style={{ background: G.ashDim, border: G.rowBdr, color: G.bone }}
                      />
                      <div className="overflow-y-auto flex-1" style={{ scrollbarWidth: 'none' }}>
                        {filteredPicker.map(item => (
                          <button key={item.key} onClick={() => { setPicked(item); setPickedQty(1); }}
                            className={`${ROW} w-full transition-colors`}
                            style={{ background: 'transparent' }}
                            onMouseEnter={e => (e.currentTarget.style.background = G.ash)}
                            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                            <span className="text-base">{item.emoji}</span>
                            <span className="flex-1 text-left" style={{ color: item.color }}>{item.label}</span>
                            <span style={{ color: G.boneDim }}>×{fmtN(item.qty)}</span>
                          </button>
                        ))}
                        {filteredPicker.length === 0 && <div className="text-[13px] px-3 py-2" style={{ color: G.boneDim }}>No items found</div>}
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col gap-3">
                      <div className={`${ROW} rounded-lg`} style={{ background: G.rowBg }}>
                        <span className="text-xl">{picked.emoji}</span>
                        <div className="flex-1">
                          <div className="text-[13px] font-bold" style={{ color: picked.color }}>{picked.label}</div>
                          <div className="text-[12px]" style={{ color: G.boneDim }}>You own: {fmtN(picked.qty)}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <button onClick={() => setPickedQty(q => Math.max(1, q - 1))}
                          className="w-8 h-8 rounded-lg text-lg font-bold transition-colors"
                          style={{ color: G.boneDim, background: G.ash }}
                          onMouseEnter={e => (e.currentTarget.style.color = G.bone)}
                          onMouseLeave={e => (e.currentTarget.style.color = G.boneDim)}>−</button>
                        <input
                          type="number"
                          min={1}
                          max={picked.qty}
                          value={pickedQty}
                          onChange={e => setPickedQty(Math.min(picked.qty, Math.max(1, parseInt(e.target.value) || 1)))}
                          className="flex-1 text-center px-2 py-1.5 rounded-lg text-[14px] font-bold outline-none"
                          style={{ background: G.ashDim, border: G.rowBdr, color: G.bone }}
                        />
                        <button onClick={() => setPickedQty(q => Math.min(picked.qty, q + 1))}
                          className="w-8 h-8 rounded-lg text-lg font-bold transition-colors"
                          style={{ color: G.boneDim, background: G.ash }}
                          onMouseEnter={e => (e.currentTarget.style.color = G.bone)}
                          onMouseLeave={e => (e.currentTarget.style.color = G.boneDim)}>＋</button>
                      </div>
                      <button onClick={() => setPickedQty(picked.qty)}
                        className="text-[13px] text-center transition-colors"
                        style={{ color: G.boneDim }}
                        onMouseEnter={e => (e.currentTarget.style.color = G.bone)}
                        onMouseLeave={e => (e.currentTarget.style.color = G.boneDim)}>Max ({fmtN(picked.qty)})</button>
                      <div className="flex gap-2">
                        <button onClick={() => setPicked(null)} className={`${BTN} flex-1`}
                          style={{ background: G.ash, color: G.bone, border: G.rowBdr }}>
                          ← Back
                        </button>
                        <button onClick={() => addToBasket(pickerFor!)} className={`${BTN} flex-1`}
                          style={{ background: 'rgba(74,100,128,0.35)', color: G.bright, border: G.rowBdrHot }}>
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
            {loading && <div className="text-[13px] mb-3" style={{ color: G.boneDim }}>Refreshing…</div>}
            {offers.inbox.length === 0 && !loading && (
              <div className="text-center py-10 text-[12px]" style={{ color: G.boneDim }}>No incoming trade offers</div>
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
            {loading && <div className="text-[13px] mb-3" style={{ color: G.boneDim }}>Refreshing…</div>}
            {offers.outbox.length === 0 && !loading && (
              <div className="text-center py-10 text-[12px]" style={{ color: G.boneDim }}>No pending outgoing offers</div>
            )}
            {offers.outbox.map(offer => (
              <SentCard key={offer.id} offer={offer} onCancel={handleCancel} />
            ))}
          </div>
        )}

        {/* ═══════ CLAIM TAB ═══════ */}
        {sub === 'claim' && (
          <div>
            {loading && <div className="text-[13px] mb-3" style={{ color: G.boneDim }}>Refreshing…</div>}
            {receipts.length === 0 && !loading && (
              <div className="text-center py-10 text-[12px]" style={{ color: G.boneDim }}>No items waiting to be claimed</div>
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
