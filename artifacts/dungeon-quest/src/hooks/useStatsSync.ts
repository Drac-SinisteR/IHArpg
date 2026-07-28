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
  topGatherSkill: string,
  topGatherLevel: number,
) {
  try {
    await fetch(`/api/stats/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ username, totalKills, totalDeaths, furthestZoneId, playerLevel, totalTimePlayed, currentZoneId, topGatherSkill, topGatherLevel }),
    });
  } catch {
    // silent — non-critical
  }
}

function getTopGather(meadowNodeLevel?: Record<string, number>): { skill: string; level: number } {
  const nodes = { forest: 1, mountain: 1, quarry: 1, fishing: 1, ...(meadowNodeLevel ?? {}) };
  let topSkill = 'forest';
  let topLevel = 1;
  for (const [skill, level] of Object.entries(nodes)) {
    if (level > topLevel) { topSkill = skill; topLevel = level; }
  }
  return { skill: topSkill, level: topLevel };
}

export function useStatsSync() {
  const { user, isLoaded } = useUser();
  const { state, liveTotalTimePlayed } = useGame();
  const lastKillsRef = useRef(state.player.totalKills);
  const lastDeathsRef = useRef(state.totalDeaths ?? 0);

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
    const { skill, level } = getTopGather(s.meadowNodeLevel);
    syncStats(
      u.id,
      s.player.name,
      s.player.totalKills,
      s.totalDeaths ?? 0,
      s.maxZoneReached ?? s.zone.zoneId,  // furthest zone reached, not current
      s.player.level,
      liveTimeRef.current,
      s.zone.zoneId,
      skill,
      level,
    );
  };

  useEffect(() => {
    if (!isLoaded || !user) return;
    doSync();
    const interval = setInterval(doSync, 30_000);
    return () => clearInterval(interval);
  }, [isLoaded, user?.id]);

  useEffect(() => {
    if (!isLoaded || !user) return;
    if (state.player.totalKills !== lastKillsRef.current) {
      lastKillsRef.current = state.player.totalKills;
      doSync();
    }
  }, [state.player.totalKills]);

  useEffect(() => {
    if (!isLoaded || !user) return;
    const deaths = state.totalDeaths ?? 0;
    if (deaths !== lastDeathsRef.current) {
      lastDeathsRef.current = deaths;
      doSync();
    }
  }, [state.totalDeaths]);
}
