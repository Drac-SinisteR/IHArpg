import { useEffect, useRef, useState, useCallback } from 'react';
import { useClerk } from '@clerk/react';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');
const HEARTBEAT_INTERVAL_MS = 30_000;

function generateToken(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export type SessionStatus = 'pending' | 'active' | 'displaced';

export function useSessionLock(enabled: boolean) {
  const { signOut } = useClerk();
  const tokenRef = useRef<string>(generateToken());
  const [status, setStatus] = useState<SessionStatus>('pending');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const heartbeat = useCallback(async () => {
    try {
      const res = await fetch(`${BASE}/api/session/heartbeat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionToken: tokenRef.current }),
        credentials: 'include',
      });
      if (res.status === 409) {
        setStatus('displaced');
        if (intervalRef.current) clearInterval(intervalRef.current);
      }
    } catch {
      // Network hiccup — don't kick the user, just skip this beat
    }
  }, []);

  const clearSession = useCallback(() => {
    // Best-effort cleanup on sign-out
    navigator.sendBeacon(
      `${BASE}/api/session`,
      JSON.stringify({ sessionToken: tokenRef.current }),
    );
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    async function register() {
      try {
        const res = await fetch(`${BASE}/api/session/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sessionToken: tokenRef.current }),
          credentials: 'include',
        });
        if (cancelled) return;
        if (res.ok) {
          setStatus('active');
          intervalRef.current = setInterval(heartbeat, HEARTBEAT_INTERVAL_MS);
        }
      } catch {
        // Can't reach server — fail open so offline play still works
        if (!cancelled) setStatus('active');
      }
    }

    register();

    return () => {
      cancelled = true;
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [enabled, heartbeat]);

  const handleSignOut = useCallback(async () => {
    clearSession();
    await signOut();
  }, [signOut, clearSession]);

  return { status, tokenRef, handleSignOut };
}
