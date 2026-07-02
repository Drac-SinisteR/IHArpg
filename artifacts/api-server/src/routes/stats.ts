import { Router } from "express";
import { getAuth } from "@clerk/express";
import { pool } from "../lib/db";

const router = Router();

router.post("/sync", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { username, totalKills, totalDeaths, furthestZoneId } = req.body as {
    username: string;
    totalKills: number;
    totalDeaths: number;
    furthestZoneId: number;
  };

  if (typeof username !== "string" || !username.trim()) {
    res.status(400).json({ error: "username required" }); return;
  }

  await pool.query(
    `INSERT INTO player_stats (user_id, username, total_kills, total_deaths, furthest_zone_id, last_seen)
     VALUES ($1, $2, $3, $4, $5, NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       username       = EXCLUDED.username,
       total_kills    = EXCLUDED.total_kills,
       total_deaths   = EXCLUDED.total_deaths,
       furthest_zone_id = GREATEST(player_stats.furthest_zone_id, EXCLUDED.furthest_zone_id),
       last_seen      = NOW()`,
    [auth.userId, username.trim().slice(0, 30), totalKills, totalDeaths, furthestZoneId],
  );

  res.json({ ok: true });
});

router.get("/global", async (_req, res) => {
  const [topRow, deathRow, onlineRows] = await Promise.all([
    pool.query(
      `SELECT username, total_kills, furthest_zone_id
       FROM player_stats
       WHERE last_seen > NOW() - INTERVAL '24 hours'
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
  ]);

  res.json({
    topPlayer: topRow.rows[0] ?? null,
    totalDeaths: deathRow.rows[0]?.total ?? 0,
    onlinePlayers: onlineRows.rows,
  });
});

export default router;
