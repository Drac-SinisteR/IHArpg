import { useEffect, useState } from 'react';

export interface OnlinePlayer {
  username: string;
  total_kills: number;
  furthest_zone_id: number;
}

export interface TodayPlayer {
  username: string;
  total_kills: number;
  furthest_zone_id: number;
  player_level: number;
  current_zone_id: number;
  last_seen: string;
  top_gather_skill: string;
  top_gather_level: number;
}

export interface GlobalStats {
  topPlayer: { username: string; total_kills: number; furthest_zone_id: number } | null;
  totalDeaths: number;
  onlinePlayers: OnlinePlayer[];
  todayPlayers: TodayPlayer[];
}

const EMPTY_STATS: GlobalStats = { topPlayer: null, totalDeaths: 0, onlinePlayers: [], todayPlayers: [] };

async function fetchGlobalStats(): Promise<GlobalStats> {
  const res = await fetch('/api/stats/global');
  if (!res.ok) throw new Error('stats fetch failed');
  return res.json();
}

export function useGlobalStats() {
  const [stats, setStats] = useState<GlobalStats>(EMPTY_STATS);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await fetchGlobalStats();
        if (!cancelled) setStats(data);
      } catch { /* non-critical */ }
    }
    load();
    const interval = setInterval(load, 30_000);
    return () => { cancelled = true; clearInterval(interval); };
  }, []);

  return stats;
}
