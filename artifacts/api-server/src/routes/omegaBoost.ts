import { Router } from "express";
import { pool } from "../lib/db";

const router = Router();

const OMEGA_BOOST_DURATION_MS = 5 * 60 * 1000; // 5 min per stack

let tableReady = false;
async function ensureTable() {
  if (tableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS omega_boost (
      id               INT PRIMARY KEY DEFAULT 1,
      stacks           INT NOT NULL DEFAULT 0,
      expires_at       TIMESTAMPTZ NOT NULL DEFAULT TO_TIMESTAMP(0),
      last_triggered_by TEXT NOT NULL DEFAULT '',
      last_node        TEXT NOT NULL DEFAULT '',
      CHECK (id = 1)
    )
  `);
  // Ensure exactly one row exists
  await pool.query(`
    INSERT INTO omega_boost (id, stacks, expires_at, last_triggered_by, last_node)
    VALUES (1, 0, TO_TIMESTAMP(0), '', '')
    ON CONFLICT (id) DO NOTHING
  `);
  tableReady = true;
}

// POST /api/omega-boost/trigger
// Called by any client that rolls an omega gather. No auth required —
// the omega roll itself is client-side and the payload is non-sensitive.
router.post("/trigger", async (req, res): Promise<void> => {
  const { triggeredBy = "A player", node = "a node" } = req.body as {
    triggeredBy?: string;
    node?: string;
  };
  await ensureTable();
  const now = Date.now();
  const newExpiresAt = new Date(now + OMEGA_BOOST_DURATION_MS);

  // Atomically: if already active, stack on top; otherwise start fresh.
  const result = await pool.query<{ stacks: number; expires_at: Date }>(
    `UPDATE omega_boost
     SET
       stacks           = CASE
                            WHEN expires_at > NOW() THEN stacks + 1
                            ELSE 1
                          END,
       expires_at       = CASE
                            WHEN expires_at > NOW()
                              THEN expires_at + INTERVAL '5 minutes'
                            ELSE $1
                          END,
       last_triggered_by = $2,
       last_node         = $3
     WHERE id = 1
     RETURNING stacks, expires_at`,
    [newExpiresAt, triggeredBy, node],
  );

  const row = result.rows[0];
  res.json({ ok: true, stacks: row.stacks, expiresAt: row.expires_at.getTime() });
});

// GET /api/omega-boost/active
router.get("/active", async (_req, res): Promise<void> => {
  await ensureTable();
  const result = await pool.query<{
    stacks: number;
    expires_at: Date;
    last_triggered_by: string;
    last_node: string;
  }>(`SELECT stacks, expires_at, last_triggered_by, last_node FROM omega_boost WHERE id = 1`);

  if (result.rows.length === 0) {
    res.json({ active: false, stacks: 0, remainingMs: 0, lastTriggeredBy: "", lastNode: "" });
    return;
  }

  const row = result.rows[0];
  const remainingMs = Math.max(0, row.expires_at.getTime() - Date.now());
  res.json({
    active: remainingMs > 0,
    stacks: remainingMs > 0 ? row.stacks : 0,
    remainingMs,
    lastTriggeredBy: row.last_triggered_by,
    lastNode: row.last_node,
  });
});

export default router;
