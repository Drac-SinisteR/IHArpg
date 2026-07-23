import { useState, useEffect, useCallback, useRef } from 'react';

export interface PlayerBoostState {
  active: boolean;
  xpMultiplier: number;
  goldMultiplier: number;
  remainingMs: number;
  grantedBy: string | null;
}

const EMPTY: PlayerBoostState = {
  active: false, xpMultiplier: 1, goldMultiplier: 1, remainingMs: 0, grantedBy: null,
};

const POLL_INTERVAL_MS = 60_000;

/**
 * Fetches the current user's per-player boost from the server.
 * onBoostChange is called whenever the server data is refreshed —
 * use it to update a ref that hot-path code (handleAttack) reads synchronously.
 * The callback is stored in a ref so changing it never restarts the poll interval.
 */
export function usePlayerBoost(onBoostChange?: (b: PlayerBoostState) => void): PlayerBoostState {
  const [expiresAt, setExpiresAt] = useState(0);
  const [boost, setBoost] = useState<PlayerBoostState>(EMPTY);
  // Store callback in a ref so it can be updated without restarting effects
  const cbRef = useRef(onBoostChange);
  useEffect(() => { cbRef.current = onBoostChange; }, [onBoostChange]);

  // Tick remainingMs down every second from the stored expiry
  useEffect(() => {
    const tick = () => {
      const ms = Math.max(0, expiresAt - Date.now());
      setBoost(s => ({ ...s, active: ms > 0, remainingMs: ms }));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  // Stable poll function — never changes identity, never restarts the interval
  const poll = useCallback(async () => {
    try {
      const r = await fetch('/api/boost/player', { credentials: 'include' });
      if (!r.ok) return;
      const data = await r.json() as {
        active: boolean; xpMultiplier: number; goldMultiplier: number;
        remainingMs: number; grantedBy?: string | null;
      };
      const next: PlayerBoostState = {
        active:         data.active,
        xpMultiplier:   data.xpMultiplier   ?? 1,
        goldMultiplier: data.goldMultiplier  ?? 1,
        remainingMs:    data.remainingMs     ?? 0,
        grantedBy:      data.grantedBy       ?? null,
      };
      setExpiresAt(data.active ? Date.now() + data.remainingMs : 0);
      setBoost(next);
      cbRef.current?.(next);
    } catch { /* non-critical */ }
  }, []); // stable — no deps

  useEffect(() => {
    poll();
    const id = setInterval(poll, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [poll]); // poll is stable, so this runs once

  return boost;
}
