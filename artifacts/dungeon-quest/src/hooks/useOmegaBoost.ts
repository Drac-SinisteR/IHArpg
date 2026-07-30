import { useState, useEffect, useCallback, useRef } from 'react';

export interface OmegaBoostState {
  active: boolean;
  stacks: number;
  remainingMs: number;
  lastTriggeredBy: string;
  lastNode: string;
}

export const EMPTY_OMEGA_BOOST: OmegaBoostState = {
  active: false, stacks: 0, remainingMs: 0, lastTriggeredBy: '', lastNode: '',
};

const POLL_INTERVAL_MS = 15_000; // poll every 15 s

/**
 * Polls /api/omega-boost/active and counts down remainingMs locally between polls.
 * onBoostChange is stored in a ref so changing it never restarts the interval.
 */
export function useOmegaBoost(onBoostChange?: (b: OmegaBoostState) => void): OmegaBoostState {
  const [expiresAt, setExpiresAt] = useState(0);
  const [boost, setBoost] = useState<OmegaBoostState>(EMPTY_OMEGA_BOOST);
  const cbRef = useRef(onBoostChange);
  useEffect(() => { cbRef.current = onBoostChange; }, [onBoostChange]);

  // Count down remainingMs every second from the stored expiry
  useEffect(() => {
    const tick = () => {
      const ms = Math.max(0, expiresAt - Date.now());
      setBoost(s => ({ ...s, active: ms > 0, remainingMs: ms }));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  const poll = useCallback(async () => {
    try {
      const r = await fetch('/api/omega-boost/active');
      if (!r.ok) return;
      const data = await r.json() as OmegaBoostState;
      const next: OmegaBoostState = {
        active:           data.active,
        stacks:           data.stacks           ?? 0,
        remainingMs:      data.remainingMs      ?? 0,
        lastTriggeredBy:  data.lastTriggeredBy  ?? '',
        lastNode:         data.lastNode         ?? '',
      };
      setExpiresAt(data.active ? Date.now() + data.remainingMs : 0);
      setBoost(next);
      cbRef.current?.(next);
    } catch { /* non-critical */ }
  }, []);

  useEffect(() => {
    poll();
    const id = setInterval(poll, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [poll]);

  return boost;
}
