import { Router } from "express";
import { getAuth } from "@clerk/express";
import { pool } from "../lib/db";

const DEV_ACCOUNTS = ["DracSinisteR", "SilverDragoN"];

/**
 * Admin authorization via claimed_names (server-enforced name→user_id binding).
 * NEVER authorize via player_stats.username — it is client-supplied on
 * /stats/sync and spoofable by any authenticated user.
 */
async function getDevCallerName(userId: string): Promise<string | null> {
  const r = await pool.query(`SELECT name_lower FROM claimed_names WHERE user_id = $1`, [userId]);
  const lowers = new Set(r.rows.map((x: { name_lower: string }) => x.name_lower));
  return DEV_ACCOUNTS.find(n => lowers.has(n.toLowerCase())) ?? null;
}

const router = Router();

let tableReady = false;
async function ensureTable() {
  if (tableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS player_boosts (
      id              SERIAL PRIMARY KEY,
      username        TEXT NOT NULL,
      xp_multiplier   REAL NOT NULL DEFAULT 1,
      gold_multiplier REAL NOT NULL DEFAULT 1,
      expires_at      TIMESTAMPTZ NOT NULL,
      granted_by      TEXT NOT NULL,
      created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  tableReady = true;
}

// GET /api/boost/player
// Returns the caller's active per-player XP/gold multiplier boost.
router.get("/player", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  await ensureTable();

  // Resolve the caller's in-game character name from their save
  const nameRow = await pool.query(
    `SELECT username FROM game_saves WHERE user_id = $1`,
    [auth.userId],
  );
  if (nameRow.rows.length === 0) {
    res.json({ active: false, xpMultiplier: 1, goldMultiplier: 1, remainingMs: 0, grantedBy: null });
    return;
  }
  const username: string = nameRow.rows[0].username;

  const result = await pool.query(
    `SELECT xp_multiplier, gold_multiplier, expires_at, granted_by
       FROM player_boosts
      WHERE LOWER(username) = LOWER($1) AND expires_at > NOW()
      ORDER BY expires_at DESC
      LIMIT 1`,
    [username],
  );

  if (result.rows.length === 0) {
    res.json({ active: false, xpMultiplier: 1, goldMultiplier: 1, remainingMs: 0, grantedBy: null });
    return;
  }

  const row = result.rows[0];
  const remainingMs = Math.max(0, new Date(row.expires_at).getTime() - Date.now());
  res.json({
    active: remainingMs > 0,
    xpMultiplier: Number(row.xp_multiplier),
    goldMultiplier: Number(row.gold_multiplier),
    remainingMs,
    grantedBy: row.granted_by,
  });
});

// POST /api/boost/player/grant
// Dev-only. Grants a timed XP/gold multiplier boost to any player by character name.
// Body: { username, xpMultiplier?, goldMultiplier?, durationHours? }
router.post("/player/grant", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const callerName = await getDevCallerName(auth.userId);
  if (!callerName) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  await ensureTable();

  const {
    username,
    xpMultiplier   = 1,
    goldMultiplier = 1,
    durationHours  = 24,
  } = req.body as {
    username: string;
    xpMultiplier?: number;
    goldMultiplier?: number;
    durationHours?: number;
  };

  if (!username) { res.status(400).json({ error: "username required" }); return; }

  await pool.query(
    `INSERT INTO player_boosts (username, xp_multiplier, gold_multiplier, expires_at, granted_by)
     VALUES ($1, $2, $3, NOW() + ($4 || ' hours')::INTERVAL, $5)`,
    [username.trim(), Number(xpMultiplier), Number(goldMultiplier), String(durationHours), callerName],
  );

  res.json({ ok: true, username: username.trim(), xpMultiplier, goldMultiplier, durationHours, grantedBy: callerName });
});

// DELETE /api/boost/player/revoke
// Dev-only. Immediately expires all active boosts for a character name.
router.delete("/player/revoke", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const callerName = await getDevCallerName(auth.userId);
  if (!callerName) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  await ensureTable();

  const { username } = req.body as { username: string };
  if (!username) { res.status(400).json({ error: "username required" }); return; }

  const result = await pool.query(
    `UPDATE player_boosts SET expires_at = NOW()
      WHERE LOWER(username) = LOWER($1) AND expires_at > NOW()`,
    [username.trim()],
  );

  res.json({ ok: true, revoked: result.rowCount });
});

export default router;
