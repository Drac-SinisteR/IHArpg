import { useEffect, useRef } from "react";
import { useUser } from "@clerk/react";
import { useGame } from "@/game/useGame";

async function syncStats(
  _userId: string,
  username: string,
  totalKills: number,
  totalDeaths: number,
  furthestZoneId: number,
) {
  try {
    await fetch(`/api/stats/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username, totalKills, totalDeaths, furthestZoneId }),
    });
  } catch {
    // silent — non-critical
  }
}

export function useStatsSync() {
  const { user, isLoaded } = useUser();
  const { state } = useGame();
  const lastKillsRef = useRef(state.player.totalKills);
  const lastDeathsRef = useRef(state.deathLog?.length ?? 0);

  const doSync = () => {
    if (!isLoaded || !user) return;
    syncStats(
      user.id,
      user.username ?? user.firstName ?? user.emailAddresses?.[0]?.emailAddress?.split("@")[0] ?? "Hero",
      state.player.totalKills,
      state.deathLog?.length ?? 0,
      state.maxZoneReached,
    );
  };

  // Heartbeat every 30s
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
    const deaths = state.deathLog?.length ?? 0;
    if (deaths !== lastDeathsRef.current) {
      lastDeathsRef.current = deaths;
      doSync();
    }
  }, [state.deathLog?.length]);
}
