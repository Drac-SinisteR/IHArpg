import { useState, useEffect, useCallback, useRef } from 'react';

export interface MarketListing {
  id: number;
  seller_id: string;
  seller_name: string;
  item_key: string;
  item_label: string;
  item_emoji: string;
  item_rarity: string;
  item_color: string;
  category: string;
  qty: number;
  price_gold: number;
  created_at: string;
  expires_at: string;
  min_level?: number;
}

export interface MarketTransaction {
  id: number;
  listing_id: number;
  buyer_id: string;
  buyer_name: string;
  seller_id: string;
  seller_name: string;
  item_key: string;
  item_label: string;
  item_emoji: string;
  item_rarity: string;
  item_color: string;
  qty: number;
  price_gold: number;
  total_gold: number;
  created_at: string;
  side: 'bought' | 'sold';
}

export interface MarketBuyOrder {
  id: number;
  buyer_id: string;
  buyer_name: string;
  item_key: string;
  item_label: string;
  item_emoji: string;
  item_rarity: string;
  item_color: string;
  category: string;
  qty_wanted: number;
  qty_filled: number;
  price_per_unit: number;
  escrowed_gold: number;
  created_at: string;
  expires_at: string;
}

export function useMarket(category: string, search: string, showMine: boolean) {
  const [listings, setListings] = useState<MarketListing[]>([]);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const fetchListings = useCallback(async () => {
    if (abortRef.current) abortRef.current.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    try {
      const params = new URLSearchParams();
      if (showMine) {
        params.set('mine', 'true');
      } else if (category !== 'all') {
        params.set('category', category);
      }
      if (search.trim()) params.set('search', search.trim());
      const res = await fetch(`/api/market/listings?${params}`, {
        credentials: 'include',
        signal: ctrl.signal,
      });
      if (!res.ok) return;
      const data = await res.json();
      setListings(data.listings ?? []);
    } catch {
      // aborted or network error
    }
  }, [category, search, showMine]);

  useEffect(() => {
    setLoading(true);
    fetchListings().finally(() => setLoading(false));
    const id = setInterval(fetchListings, 12_000);
    return () => { clearInterval(id); abortRef.current?.abort(); };
  }, [fetchListings]);

  const listItem = useCallback(async (
    sellerName: string,
    itemKey: string, itemLabel: string, itemEmoji: string,
    itemRarity: string, itemColor: string, cat: string,
    qty: number, priceGold: number,
    minLevel = 0,
  ): Promise<{ ok: boolean; error?: string; id?: number }> => {
    try {
      const res = await fetch('/api/market/list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ sellerName, itemKey, itemLabel, itemEmoji, itemRarity, itemColor, category: cat, qty, priceGold, minLevel }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error };
      fetchListings();
      return { ok: true, id: data.id };
    } catch {
      return { ok: false, error: 'Network error' };
    }
  }, [fetchListings]);

  const buyItem = useCallback(async (
    listingId: number, buyerName: string, buyQty?: number,
  ): Promise<{ ok: boolean; error?: string; actualQty?: number; listing?: MarketListing }> => {
    try {
      const res = await fetch(`/api/market/buy/${listingId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ buyerName, buyQty }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error };
      fetchListings();
      return { ok: true, actualQty: data.actualQty, listing: data.listing };
    } catch {
      return { ok: false, error: 'Network error' };
    }
  }, [fetchListings]);

  const cancelListing = useCallback(async (listingId: number): Promise<{ ok: boolean; error?: string; listing?: MarketListing }> => {
    try {
      const res = await fetch(`/api/market/listing/${listingId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error };
      fetchListings();
      return { ok: true, listing: data.listing };
    } catch {
      return { ok: false, error: 'Network error' };
    }
  }, [fetchListings]);

  const fetchTransactions = useCallback(async (): Promise<MarketTransaction[]> => {
    try {
      const res = await fetch('/api/market/transactions', { credentials: 'include' });
      if (!res.ok) return [];
      const data = await res.json();
      return data.transactions ?? [];
    } catch {
      return [];
    }
  }, []);

  const fetchBuyOrders = useCallback(async (mine = false, cat?: string): Promise<MarketBuyOrder[]> => {
    try {
      const params = new URLSearchParams();
      if (mine) params.set('mine', 'true');
      else if (cat && cat !== 'all') params.set('category', cat);
      const res = await fetch(`/api/market/buy-orders?${params}`, { credentials: 'include' });
      if (!res.ok) return [];
      const data = await res.json();
      return data.orders ?? [];
    } catch {
      return [];
    }
  }, []);

  const placeBuyOrder = useCallback(async (
    buyerName: string,
    itemKey: string, itemLabel: string, itemEmoji: string,
    itemRarity: string, itemColor: string, category: string,
    qtyWanted: number, pricePerUnit: number,
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/market/buy-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ buyerName, itemKey, itemLabel, itemEmoji, itemRarity, itemColor, category, qtyWanted, pricePerUnit }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error };
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error' };
    }
  }, []);

  const cancelBuyOrder = useCallback(async (orderId: number): Promise<{ ok: boolean; error?: string; refundGold?: number }> => {
    try {
      const res = await fetch(`/api/market/buy-order/${orderId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error };
      return { ok: true, refundGold: data.refundGold ?? 0 };
    } catch {
      return { ok: false, error: 'Network error' };
    }
  }, []);

  const fillBuyOrder = useCallback(async (
    orderId: number, sellerName: string, qty: number,
  ): Promise<{ ok: boolean; error?: string; paidGold?: number }> => {
    try {
      const res = await fetch(`/api/market/fill-buy-order/${orderId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ sellerName, qty }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error };
      return { ok: true, paidGold: data.paidGold };
    } catch {
      return { ok: false, error: 'Network error' };
    }
  }, []);

  return {
    listings, loading,
    listItem, buyItem, cancelListing,
    fetchTransactions, fetchBuyOrders,
    placeBuyOrder, cancelBuyOrder, fillBuyOrder,
    refetch: fetchListings,
  };
}
