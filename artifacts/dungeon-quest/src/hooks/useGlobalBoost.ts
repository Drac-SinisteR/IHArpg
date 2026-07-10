import { useState, useEffect, useCallback } from 'react';

export interface BoostState {
  active: boolean;
  activatedBy: string | null;
  remainingMs: number;
}

export function useGlobalBoost(): BoostState & { activate: (username: string) => Promise<void> } {
  const [expiresAt, setExpiresAt] = useState(0);
  const [activatedBy, setActivatedBy] = useState<string | null>(null);
  const [remainingMs, setRemainingMs] = useState(0);

  // Tick remainingMs every second based on expiresAt
  useEffect(() => {
    const tick = () => setRemainingMs(Math.max(0, expiresAt - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expiresAt]);

  const poll = useCallback(async () => {
    try {
      const r = await fetch('/api/boost/active');
      if (!r.ok) return;
      const data = await r.json() as { active: boolean; activatedBy: string | null; remainingMs: number };
      setActivatedBy(data.activatedBy);
      setExpiresAt(data.active ? Date.now() + data.remainingMs : 0);
    } catch { /* non-critical */ }
  }, []);

  // Poll every 15 seconds
  useEffect(() => {
    poll();
    const id = setInterval(poll, 15_000);
    return () => clearInterval(id);
  }, [poll]);

  const activate = useCallback(async (username: string) => {
    try {
      const r = await fetch('/api/boost/activate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });
      if (r.ok) {
        // Optimistic update then confirm
        setActivatedBy(username);
        setExpiresAt(Date.now() + 30 * 60 * 1000);
        await poll();
      }
    } catch { /* non-critical */ }
  }, [poll]);

  return { active: remainingMs > 0, activatedBy, remainingMs, activate };
}
