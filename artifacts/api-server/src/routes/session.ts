import { Router } from "express";
import { getAuth } from "@clerk/express";
import { pool } from "../lib/db";

const router = Router();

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
