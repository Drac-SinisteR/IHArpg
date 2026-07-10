import { Router } from "express";
import { pool } from "../lib/db";

const BOOST_ALLOWLIST = new Set(["DracSinisteR", "SilverDragoN"]);
const BOOST_DURATION_MS = 30 * 60 * 1000;

const router = Router();

let tableReady = false;
async function ensureTable() {
  if (tableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS global_boost (
      id   INT PRIMARY KEY DEFAULT 1,
      activated_by TEXT NOT NULL,
      activated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      CHECK (id = 1)
    )
  `);
  tableReady = true;
}

router.post("/activate", async (req, res): Promise<void> => {
  const { username } = req.body as { username?: string };
  if (!username || !BOOST_ALLOWLIST.has(username)) {
    res.status(403).json({ error: "Not authorized to activate boost" });
    return;
  }
  await ensureTable();
  await pool.query(
    `INSERT INTO global_boost (id, activated_by, activated_at)
     VALUES (1, $1, NOW())
     ON CONFLICT (id) DO UPDATE SET activated_by = $1, activated_at = NOW()`,
    [username],
  );
  res.json({ ok: true, activatedBy: username });
});

router.get("/active", async (_req, res): Promise<void> => {
  await ensureTable();
  const result = await pool.query(
    `SELECT activated_by, activated_at FROM global_boost WHERE id = 1`,
  );
  if (result.rows.length === 0) {
    res.json({ active: false, activatedBy: null, remainingMs: 0 });
    return;
  }
  const { activated_by, activated_at } = result.rows[0];
  const elapsed = Date.now() - new Date(activated_at).getTime();
  const remainingMs = Math.max(0, BOOST_DURATION_MS - elapsed);
  res.json({
    active: remainingMs > 0,
    activatedBy: activated_by,
    remainingMs,
  });
});

export default router;
