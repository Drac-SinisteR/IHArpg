import { Router } from "express";
import { getAuth } from "@clerk/express";
import { pool } from "../lib/db";

const router = Router();

router.post("/sync", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { username, totalKills, totalDeaths, furthestZoneId, playerLevel, totalTimePlayed, currentZoneId, topGatherSkill, topGatherLevel } = req.body as {
    username: string;
    totalKills: number;
    totalDeaths: number;
    furthestZoneId: number;
    playerLevel?: number;
    totalTimePlayed?: number;
    currentZoneId?: number;
    topGatherSkill?: string;
    topGatherLevel?: number;
  };

  if (typeof username !== "string" || !username.trim()) {
    res.status(400).json({ error: "username required" }); return;
  }

  const safeSkill = ['forest','mountain','quarry','fishing'].includes(topGatherSkill ?? '') ? topGatherSkill! : 'forest';
  const safeLevel = Math.max(1, Math.min(9999, Math.floor(topGatherLevel ?? 1)));

  await pool.query(
    `INSERT INTO player_stats (user_id, username, total_kills, total_deaths, furthest_zone_id, player_level, total_time_played, current_zone_id, top_gather_skill, top_gather_level, last_seen)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       username          = EXCLUDED.username,
       total_kills       = GREATEST(player_stats.total_kills, EXCLUDED.total_kills),
       total_deaths      = GREATEST(player_stats.total_deaths, EXCLUDED.total_deaths),
       furthest_zone_id  = GREATEST(player_stats.furthest_zone_id, EXCLUDED.furthest_zone_id),
       player_level      = GREATEST(player_stats.player_level, EXCLUDED.player_level),
       total_time_played = GREATEST(player_stats.total_time_played, EXCLUDED.total_time_played),
       current_zone_id   = EXCLUDED.current_zone_id,
       top_gather_skill  = EXCLUDED.top_gather_skill,
       top_gather_level  = GREATEST(player_stats.top_gather_level, EXCLUDED.top_gather_level),
       last_seen         = NOW()`,
    [auth.userId, username.trim().slice(0, 30), totalKills, totalDeaths, furthestZoneId, playerLevel ?? 1, totalTimePlayed ?? 0, currentZoneId ?? 0, safeSkill, safeLevel],
  );

  res.json({ ok: true });
});

router.get("/global", async (_req, res) => {
  const [topRow, deathRow, onlineRows, todayRows] = await Promise.all([
    pool.query(
      `SELECT username, total_kills, furthest_zone_id
       FROM player_stats
       WHERE last_seen > NOW() - INTERVAL '24 hours'
         AND username NOT IN ('1ManMonsteR', 'DracSinisteR', 'SilverDragoN')
       ORDER BY total_kills DESC
       LIMIT 1`,
    ),
    pool.query(`SELECT COALESCE(SUM(total_deaths), 0)::int AS total FROM player_stats`),
    pool.query(
      `SELECT username, total_kills, furthest_zone_id
       FROM player_stats
       WHERE last_seen > NOW() - INTERVAL '2 minutes'
       ORDER BY total_kills DESC`,
    ),
    pool.query(
      `SELECT username, total_kills, furthest_zone_id, player_level, current_zone_id, last_seen,
              COALESCE(top_gather_skill, 'forest') AS top_gather_skill,
              COALESCE(top_gather_level, 1)        AS top_gather_level
       FROM player_stats
       WHERE last_seen > date_trunc('day', NOW())
       ORDER BY total_kills DESC
       LIMIT 100`,
    ),
  ]);

  res.json({
    topPlayer: topRow.rows[0] ?? null,
    totalDeaths: deathRow.rows[0]?.total ?? 0,
    onlinePlayers: onlineRows.rows,
    todayPlayers: todayRows.rows,
  });
});

export default router;
