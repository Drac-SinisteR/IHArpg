import { Router } from "express";
import { getAuth } from "@clerk/express";
import { pool } from "../lib/db";

const router = Router();

/** Tier goal: tier 1 = 100,000 · tier 10 = 10,000 */
function tierGoal(tier: number): number {
  return (11 - tier) * 10_000;
}

/**
 * Roll the next random tier.
 * Geometric weights: tier 1 = 512, tier 2 = 256 … tier 10 = 1 (total 1023).
 * Tier 1 spawns ~50% of the time; tier 10 ~0.1%.
 */
function rollNextTier(): number {
  const weights = [512, 256, 128, 64, 32, 16, 8, 4, 2, 1];
  const total = weights.reduce((a, b) => a + b, 0); // 1023
  let r = Math.floor(Math.random() * total);
  for (let i = 0; i < weights.length; i++) {
    if (r < weights[i]) return i + 1;
    r -= weights[i];
  }
  return 1;
}

let tableReady = false;
async function ensureTable() {
  if (tableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS meadow_gather_pool (
      id           INT PRIMARY KEY DEFAULT 1,
      total_ticks  BIGINT      NOT NULL DEFAULT 0,
      current_tier INT         NOT NULL DEFAULT 1,
      started_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CHECK (id = 1)
    )
  `);
  // Migrate: add current_tier if it doesn't exist yet
  await pool.query(`
    ALTER TABLE meadow_gather_pool
    ADD COLUMN IF NOT EXISTS current_tier INT NOT NULL DEFAULT 1
  `);
  // Seed the single row if missing
  await pool.query(`
    INSERT INTO meadow_gather_pool (id, total_ticks, current_tier, started_at)
    VALUES (1, 0, 1, NOW())
    ON CONFLICT (id) DO NOTHING
  `);
  tableReady = true;
}

function buildResponse(ticks: number, tier: number, justRolledTier?: number) {
  const goal   = tierGoal(tier);
  const filled = ticks >= goal;
  const pct    = Math.min(100, (ticks / goal) * 100);
  return { ticks, goal, tier, filled, pct, ...(justRolledTier !== undefined ? { nextTier: justRolledTier } : {}) };
}

/** Contribute one gather tick to the global community pool. Requires auth. */
router.post("/tick", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  await ensureTable();

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Atomic increment + lock the row for the tier-completion check
    const { rows } = await client.query<{ total_ticks: string; current_tier: number }>(
      `UPDATE meadow_gather_pool
         SET total_ticks = total_ticks + 1
       WHERE id = 1
       RETURNING total_ticks, current_tier`,
    );
    const ticks = Number(rows[0].total_ticks);
    const tier  = rows[0].current_tier;
    const goal  = tierGoal(tier);

    if (ticks >= goal) {
      // Tier complete — roll next tier and reset inside the same transaction
      const nextTier = rollNextTier();
      await client.query(
        `UPDATE meadow_gather_pool
           SET total_ticks = 0, current_tier = $1, started_at = NOW()
         WHERE id = 1`,
        [nextTier],
      );
      await client.query("COMMIT");
      res.json({ ...buildResponse(goal, tier), filled: true, nextTier, tierComplete: true });
      return;
    }

    await client.query("COMMIT");
    res.json(buildResponse(ticks, tier));
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
});

/** Read current pool status (no auth required). */
router.get("/status", async (_req, res): Promise<void> => {
  res.set("Cache-Control", "no-store");
  await ensureTable();
  const { rows } = await pool.query<{ total_ticks: string; current_tier: number; started_at: string }>(
    `SELECT total_ticks, current_tier, started_at FROM meadow_gather_pool WHERE id = 1`,
  );
  if (rows.length === 0) {
    res.json(buildResponse(0, 1));
    return;
  }
  const { total_ticks, current_tier, started_at } = rows[0];
  const ticks = Number(total_ticks);
  res.json({ ...buildResponse(ticks, current_tier), startedAt: started_at });
});

/** Admin: manually reset the pool (set a specific tier or roll one). */
router.post("/reset", async (req, res): Promise<void> => {
  const { secret, tier } = req.body as { secret?: string; tier?: number };
  if (secret !== process.env.ADMIN_SECRET) {
    res.status(403).json({ error: "Forbidden" }); return;
  }
  await ensureTable();
  const nextTier = (typeof tier === "number" && tier >= 1 && tier <= 10) ? tier : rollNextTier();
  await pool.query(
    `UPDATE meadow_gather_pool SET total_ticks = 0, current_tier = $1, started_at = NOW() WHERE id = 1`,
    [nextTier],
  );
  res.json({ ok: true, tier: nextTier, goal: tierGoal(nextTier) });
});

export default router;
