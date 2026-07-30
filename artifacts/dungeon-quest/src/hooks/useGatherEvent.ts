import { useState, useEffect, useCallback, useRef } from 'react';

export interface GatherEventState {
  active: boolean;
  name: string;
  description: string;
  critBonus: number;
  omegaBonus: number;
  remainingMs: number;
  expiresAt: number;
}

export const EMPTY_GATHER_EVENT: GatherEventState = {
  active: false,
  name: '',
  description: '',
  critBonus: 0,
  omegaBonus: 0,
  remainingMs: 0,
  expiresAt: 0,
};

const POLL_INTERVAL_MS = 15_000;

/**
 * Polls /api/gather-event/active and counts down remainingMs locally between polls.
 */
export function useGatherEvent(): GatherEventState {
  const [expiresAt, setExpiresAt] = useState(0);
  const [event, setEvent] = useState<GatherEventState>(EMPTY_GATHER_EVENT);
  const latestRef = useRef<GatherEventState>(EMPTY_GATHER_EVENT);

  // Count down remainingMs every second
  useEffect(() => {
    const tick = () => {
      const ms = Math.max(0, expiresAt - Date.now());
      setEvent(s => ({ ...s, active: ms > 0, remainingMs: ms }));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  const poll = useCallback(async () => {
    try {
      const r = await fetch('/api/gather-event/active');
      if (!r.ok) return;
      const data = await r.json() as GatherEventState;
      const next: GatherEventState = {
        active:      data.active,
        name:        data.name        ?? '',
        description: data.description ?? '',
        critBonus:   data.critBonus   ?? 0,
        omegaBonus:  data.omegaBonus  ?? 0,
        remainingMs: data.remainingMs ?? 0,
        expiresAt:   data.expiresAt   ?? 0,
      };
      latestRef.current = next;
      setExpiresAt(data.active ? data.expiresAt : 0);
      setEvent(next);
    } catch { /* non-critical */ }
  }, []);

  useEffect(() => {
    poll();
    const id = setInterval(poll, POLL_INTERVAL_MS);
    return () => clearInterval(id);
  }, [poll]);

  return event;
}
