import { Router } from "express";
import { getAuth } from "@clerk/express";
import { pool } from "../lib/db";

const router = Router();

// ── Daily-snapshot throttle ───────────────────────────────────────────────
// We check at most once per hour per user whether a daily snapshot is due.
// Kept in-memory; resets on server restart (harmless — will just re-check sooner).
const lastDailyCheckMs = new Map<string, number>();
const DAILY_CHECK_INTERVAL_MS  = 60 * 60 * 1000;       // re-check every 1 h
const DAILY_SNAPSHOT_GAP_MS    = 23 * 60 * 60 * 1000;  // snapshot if gap > 23 h
const MAX_SNAPSHOTS_PER_USER   = 50;

async function maybeDailySnapshot(userId: string): Promise<void> {
  const now = Date.now();
  const last = lastDailyCheckMs.get(userId) ?? 0;
  if (now - last < DAILY_CHECK_INTERVAL_MS) return;
  lastDailyCheckMs.set(userId, now);

  // Check when this player last had a snapshot
  const snapResult = await pool.query(
    `SELECT MAX(created_at) AS last_snap FROM save_snapshots WHERE user_id = $1`,
    [userId],
  );
  const lastSnap: Date | null = snapResult.rows[0]?.last_snap ?? null;
  if (lastSnap && now - lastSnap.getTime() < DAILY_SNAPSHOT_GAP_MS) return;

  // Fetch their current save
  const saveRow = await pool.query(
    `SELECT username, player_level,
            COALESCE((save_data->'zone'->>'zoneId')::int, 0) AS zone_id,
            save_data
     FROM game_saves WHERE user_id = $1`,
    [userId],
  );
  if (saveRow.rows.length === 0) return;

  const { username, player_level, zone_id, save_data } = saveRow.rows[0] as {
    username: string; player_level: number; zone_id: number; save_data: unknown;
  };

  await pool.query(
    `INSERT INTO save_snapshots (user_id, username, player_level, zone_id, save_data)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, username, player_level, zone_id, JSON.stringify(save_data)],
  );

  // Prune oldest beyond cap
  await pool.query(
    `DELETE FROM save_snapshots WHERE id IN (
       SELECT id FROM save_snapshots WHERE user_id = $1
       ORDER BY created_at DESC OFFSET $2
     )`,
    [userId, MAX_SNAPSHOTS_PER_USER],
  );
}

// Ensure table exists on first use
async function ensureTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS active_sessions (
      user_id       TEXT PRIMARY KEY,
      session_token TEXT NOT NULL,
      last_heartbeat TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

let tableReady = false;
async function withTable<T>(fn: () => Promise<T>): Promise<T> {
  if (!tableReady) {
    await ensureTable();
    tableReady = true;
  }
  return fn();
}

// POST /api/session/register
// Called when the game loads. Always wins — overwrites any existing session.
// Returns the session token so the client can confirm it registered.
router.post("/register", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { sessionToken } = req.body as { sessionToken?: string };
  if (!sessionToken) { res.status(400).json({ error: "sessionToken required" }); return; }

  await withTable(() =>
    pool.query(
      `INSERT INTO active_sessions (user_id, session_token, last_heartbeat)
       VALUES ($1, $2, NOW())
       ON CONFLICT (user_id) DO UPDATE
         SET session_token  = EXCLUDED.session_token,
             last_heartbeat = NOW()`,
      [auth.userId, sessionToken],
    )
  );

  res.json({ ok: true, sessionToken });
});

// POST /api/session/heartbeat
// Called every 30 s. If the stored token doesn't match, the session was
// displaced by another login — client should sign out.
router.post("/heartbeat", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { sessionToken } = req.body as { sessionToken?: string };
  if (!sessionToken) { res.status(400).json({ error: "sessionToken required" }); return; }

  const result = await withTable(() =>
    pool.query(
      `UPDATE active_sessions
          SET last_heartbeat = NOW()
        WHERE user_id = $1 AND session_token = $2
        RETURNING user_id`,
      [auth.userId, sessionToken],
    )
  );

  if (result.rowCount === 0) {
    // Token mismatch — this session was displaced
    res.status(409).json({ displaced: true });
    return;
  }

  // Fire-and-forget daily snapshot check (throttled to once per hour)
  maybeDailySnapshot(auth.userId).catch(() => {});

  res.json({ ok: true });
});

// DELETE /api/session  — called on clean sign-out so others can log in instantly
router.delete("/", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { sessionToken } = req.body as { sessionToken?: string };

  await withTable(() =>
    pool.query(
      `DELETE FROM active_sessions WHERE user_id = $1 AND session_token = $2`,
      [auth.userId, sessionToken ?? ""],
    )
  );

  res.json({ ok: true });
});

export default router;
