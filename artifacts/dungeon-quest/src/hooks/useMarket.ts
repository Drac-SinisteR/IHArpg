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
  ): Promise<{ ok: boolean; error?: string; id?: number }> => {
    try {
      const res = await fetch('/api/market/list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ sellerName, itemKey, itemLabel, itemEmoji, itemRarity, itemColor, category: cat, qty, priceGold }),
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
    listingId: number, buyerName: string,
  ): Promise<{ ok: boolean; error?: string; listing?: MarketListing }> => {
    try {
      const res = await fetch(`/api/market/buy/${listingId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ buyerName }),
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error };
      fetchListings();
      return { ok: true, listing: data.listing };
    } catch {
      return { ok: false, error: 'Network error' };
    }
  }, [fetchListings]);

  const cancelListing = useCallback(async (listingId: number): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await fetch(`/api/market/listing/${listingId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = await res.json();
      if (!res.ok) return { ok: false, error: data.error };
      fetchListings();
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error' };
    }
  }, [fetchListings]);

  return { listings, loading, listItem, buyItem, cancelListing, refetch: fetchListings };
}
