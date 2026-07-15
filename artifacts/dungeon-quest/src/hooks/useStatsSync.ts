import { useEffect, useRef } from "react";
import { useUser } from "@clerk/react";
import { useGame } from "@/game/useGame";

async function syncStats(
  _userId: string,
  username: string,
  totalKills: number,
  totalDeaths: number,
  furthestZoneId: number,
  playerLevel: number,
  totalTimePlayed: number,
  currentZoneId: number,
) {
  try {
    await fetch(`/api/stats/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username, totalKills, totalDeaths, furthestZoneId, playerLevel, totalTimePlayed, currentZoneId }),
    });
  } catch {
    // silent — non-critical
  }
}

export function useStatsSync() {
  const { user, isLoaded } = useUser();
  const { state, liveTotalTimePlayed } = useGame();
  const lastKillsRef = useRef(state.player.totalKills);
  const lastDeathsRef = useRef(state.totalDeaths ?? 0);

  // Always-fresh snapshot of everything a sync needs, so the 30s heartbeat
  // interval (which is only set up once on mount) never re-sends stale
  // stats from whenever the effect first ran. Without this, the server's
  // direct (non-GREATEST) overwrite of total_kills would periodically
  // regress a player's leaderboard kills back down to their mount-time value.
  const stateRef = useRef(state);
  stateRef.current = state;
  const userRef = useRef(user);
  userRef.current = user;
  const liveTimeRef = useRef(liveTotalTimePlayed);
  liveTimeRef.current = liveTotalTimePlayed;

  const doSync = () => {
    const u = userRef.current;
    if (!isLoaded || !u) return;
    const s = stateRef.current;
    syncStats(
      u.id,
      s.player.name,
      s.player.totalKills,
      s.totalDeaths ?? 0,
      s.maxZoneReached,
      s.player.level,
      liveTimeRef.current,
      s.zone.zoneId,
    );
  };

  // Heartbeat every 30s — always reads the latest state via stateRef/userRef
  useEffect(() => {
    if (!isLoaded || !user) return;
    doSync();
    const interval = setInterval(doSync, 30_000);
    return () => clearInterval(interval);
  }, [isLoaded, user?.id]);

  // Sync immediately on kill
  useEffect(() => {
    if (!isLoaded || !user) return;
    if (state.player.totalKills !== lastKillsRef.current) {
      lastKillsRef.current = state.player.totalKills;
      doSync();
    }
  }, [state.player.totalKills]);

  // Sync immediately on death
  useEffect(() => {
    if (!isLoaded || !user) return;
    const deaths = state.totalDeaths ?? 0;
    if (deaths !== lastDeathsRef.current) {
      lastDeathsRef.current = deaths;
      doSync();
    }
  }, [state.totalDeaths]);
}
