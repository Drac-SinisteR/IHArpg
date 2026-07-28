import { Router } from "express";
import { getAuth } from "@clerk/express";
import { pool } from "../lib/db";

const GLOBAL_GATHER_GOAL = 25_000;

const router = Router();

let tableReady = false;
async function ensureTable() {
  if (tableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS meadow_gather_pool (
      id          INT PRIMARY KEY DEFAULT 1,
      total_ticks BIGINT  NOT NULL DEFAULT 0,
      goal        INT     NOT NULL DEFAULT ${GLOBAL_GATHER_GOAL},
      started_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CHECK (id = 1)
    )
  `);
  await pool.query(`
    INSERT INTO meadow_gather_pool (id, total_ticks, goal, started_at)
    VALUES (1, 0, ${GLOBAL_GATHER_GOAL}, NOW())
    ON CONFLICT (id) DO NOTHING
  `);
  tableReady = true;
}

/** Increment global gather tick count. Requires auth. */
router.post("/tick", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  await ensureTable();

  const result = await pool.query(`
    UPDATE meadow_gather_pool
    SET total_ticks = total_ticks + 1
    WHERE id = 1
    RETURNING total_ticks, goal
  `);

  const row = result.rows[0];
  const ticks = Number(row.total_ticks);
  const goal  = Number(row.goal);
  const filled = ticks >= goal;

  res.json({ ticks, goal, filled, pct: Math.min(100, (ticks / goal) * 100) });
});

/** Read current pool status (no auth required — displayed to all). */
router.get("/status", async (_req, res): Promise<void> => {
  await ensureTable();

  const result = await pool.query(
    `SELECT total_ticks, goal, started_at FROM meadow_gather_pool WHERE id = 1`,
  );

  if (result.rows.length === 0) {
    res.json({ ticks: 0, goal: GLOBAL_GATHER_GOAL, filled: false, pct: 0, startedAt: null });
    return;
  }

  const { total_ticks, goal, started_at } = result.rows[0];
  const ticks = Number(total_ticks);
  const g     = Number(goal);
  res.json({ ticks, goal: g, filled: ticks >= g, pct: Math.min(100, (ticks / g) * 100), startedAt: started_at });
});

/** Reset the pool (admin only). */
router.post("/reset", async (req, res): Promise<void> => {
  const { secret } = req.body as { secret?: string };
  if (secret !== process.env.ADMIN_SECRET) {
    res.status(403).json({ error: "Forbidden" }); return;
  }
  await ensureTable();
  await pool.query(`
    UPDATE meadow_gather_pool
    SET total_ticks = 0, started_at = NOW()
    WHERE id = 1
  `);
  res.json({ ok: true });
});

export default router;
