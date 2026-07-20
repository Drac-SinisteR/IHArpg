import { Router } from "express";
import { getAuth } from "@clerk/express";
import { pool } from "../lib/db";

const DEV_ACCOUNTS = ["1ManMonsteR", "DracSinisteR", "SilverDragoN"];

const router = Router();

router.get("/", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const result = await pool.query(
    `SELECT save_data, updated_at FROM game_saves WHERE user_id = $1`,
    [auth.userId],
  );

  if (result.rows.length === 0) { res.status(404).json({ notFound: true }); return; }

  res.json({ saveData: result.rows[0].save_data, updatedAt: result.rows[0].updated_at });
});

router.post("/", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { username, saveData } = req.body as { username: string; saveData: unknown };
  if (!username || !saveData) { res.status(400).json({ error: "username and saveData required" }); return; }

  await pool.query(
    `INSERT INTO game_saves (user_id, username, save_data, updated_at)
     VALUES ($1, $2, $3, NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       username   = EXCLUDED.username,
       save_data  = EXCLUDED.save_data,
       updated_at = NOW()`,
    [auth.userId, username.trim().slice(0, 30), JSON.stringify(saveData)],
  );

  res.json({ ok: true });
});

router.delete("/", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  await pool.query(`DELETE FROM game_saves WHERE user_id = $1`, [auth.userId]);
  res.json({ ok: true });
});

router.delete("/admin/player", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const callerRow = await pool.query(
    `SELECT username FROM player_stats WHERE user_id = $1`,
    [auth.userId],
  );
  const callerName = callerRow.rows[0]?.username ?? "";
  if (!DEV_ACCOUNTS.includes(callerName)) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const { username } = req.body as { username: string };
  if (!username) { res.status(400).json({ error: "username required" }); return; }

  const del = await pool.query(
    `DELETE FROM game_saves WHERE username ILIKE $1 RETURNING user_id, username`,
    [username.trim()],
  );
  const stats = await pool.query(
    `DELETE FROM player_stats WHERE username ILIKE $1 RETURNING user_id, username`,
    [username.trim()],
  );
  const market = await pool.query(
    `DELETE FROM market_listings WHERE seller_name ILIKE $1 RETURNING id`,
    [username.trim()],
  );

  res.json({
    ok: true,
    deleted: {
      saves: del.rows,
      stats: stats.rows,
      marketListings: market.rows.length,
    },
  });
});

export default router;
