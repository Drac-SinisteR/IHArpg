import { useState, useEffect, useCallback } from 'react';

export interface TItem {
  key: string;
  label: string;
  emoji: string;
  qty: number;
  rarity: string;
  color: string;
  category: string;
}

export interface TradeOffer {
  id: number;
  sender_id: string;
  sender_name: string;
  recipient_name: string;
  offer_items: TItem[];
  request_items: TItem[];
  status: string;
  created_at: string;
  expires_at: string;
}

export interface TradeReceipt {
  id: number;
  trade_offer_id: number;
  items: TItem[];
  sender_name: string;
  recipient_name: string;
  trade_status: string;
  created_at: string;
}

export interface TradePlayer {
  username: string;
  player_level: number;
  last_seen: string;
}

export function useTrade(playerName: string) {
  const [players, setPlayers] = useState<TradePlayer[]>([]);
  const [offers, setOffers] = useState<{ inbox: TradeOffer[]; outbox: TradeOffer[] }>({ inbox: [], outbox: [] });
  const [receipts, setReceipts] = useState<TradeReceipt[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchAll = useCallback(async () => {
    if (!playerName || playerName === 'Hero') return;
    try {
      const [pRes, oRes, rRes] = await Promise.all([
        fetch('/api/trade/players', { credentials: 'include' }),
        fetch('/api/trade/offers', { credentials: 'include' }),
        fetch('/api/trade/receipts', { credentials: 'include' }),
      ]);
      if (pRes.ok) setPlayers((await pRes.json()).players ?? []);
      if (oRes.ok) { const d = await oRes.json(); setOffers({ inbox: d.inbox ?? [], outbox: d.outbox ?? [] }); }
      if (rRes.ok) setReceipts((await rRes.json()).receipts ?? []);
    } catch { /* network */ }
  }, [playerName]);

  useEffect(() => {
    setLoading(true);
    fetchAll().finally(() => setLoading(false));
    const id = setInterval(fetchAll, 20_000);
    return () => clearInterval(id);
  }, [fetchAll]);

  const createOffer = useCallback(async (
    senderName: string, recipientName: string,
    offerItems: TItem[], requestItems: TItem[],
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/trade/offer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ senderName, recipientName, offerItems, requestItems }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error };
      return { ok: true };
    } catch { return { ok: false, error: 'Network error' }; }
  }, []);

  const acceptOffer = useCallback(async (
    offerId: number, recipientName: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/trade/accept/${offerId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ recipientName }),
      });
      const data = await res.json();
      return res.ok ? { ok: true } : { ok: false, error: data.error };
    } catch { return { ok: false, error: 'Network error' }; }
  }, []);

  const declineOffer = useCallback(async (
    offerId: number, recipientName: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/trade/decline/${offerId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ recipientName }),
      });
      const data = await res.json();
      return res.ok ? { ok: true } : { ok: false, error: data.error };
    } catch { return { ok: false, error: 'Network error' }; }
  }, []);

  const cancelOffer = useCallback(async (
    offerId: number,
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/trade/cancel/${offerId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      return res.ok ? { ok: true } : { ok: false, error: data.error };
    } catch { return { ok: false, error: 'Network error' }; }
  }, []);

  const claimReceipt = useCallback(async (
    receiptId: number, playerName: string,
  ): Promise<{ ok: boolean; error?: string; items?: TItem[] }> => {
    try {
      const res = await fetch('/api/trade/receipts/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ receiptId, playerName }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error };
      return { ok: true, items: data.items };
    } catch { return { ok: false, error: 'Network error' }; }
  }, []);

  return {
    players, offers, receipts, loading,
    createOffer, acceptOffer, declineOffer, cancelOffer, claimReceipt,
    refresh: fetchAll,
  };
}
