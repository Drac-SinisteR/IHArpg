import { Router } from "express";
import { getAuth } from "@clerk/express";
import { pool } from "../lib/db";

const DEV_ACCOUNTS = ["1ManMonsteR", "DracSinisteR", "SilverDragoN"];

const router = Router();

async function applyPendingGifts(username: string, saveData: Record<string, unknown>): Promise<{ saveData: Record<string, unknown>; giftsApplied: Array<{ item_key: string; qty: number }> }> {
  const giftsResult = await pool.query(
    `SELECT id, item_key, qty FROM player_gifts WHERE LOWER(username) = LOWER($1) AND applied = FALSE`,
    [username],
  );
  if (giftsResult.rows.length === 0) return { saveData, giftsApplied: [] };

  const fm: Record<string, number> = ((saveData.fieldMaterials as Record<string, number>) ?? {});
  const giftsApplied: Array<{ item_key: string; qty: number }> = [];
  const ids: number[] = [];

  for (const row of giftsResult.rows) {
    fm[row.item_key] = (fm[row.item_key] ?? 0) + Number(row.qty);
    giftsApplied.push({ item_key: row.item_key, qty: Number(row.qty) });
    ids.push(row.id);
  }

  await pool.query(
    `UPDATE player_gifts SET applied = TRUE WHERE id = ANY($1)`,
    [ids],
  );

  return { saveData: { ...saveData, fieldMaterials: fm }, giftsApplied };
}

router.get("/", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const result = await pool.query(
    `SELECT save_data, updated_at, username FROM game_saves WHERE user_id = $1`,
    [auth.userId],
  );

  if (result.rows.length === 0) { res.status(404).json({ notFound: true }); return; }

  let saveData = result.rows[0].save_data as Record<string, unknown>;
  const username: string = result.rows[0].username ?? "";
  const { saveData: mergedSave, giftsApplied } = await applyPendingGifts(username, saveData);

  if (giftsApplied.length > 0) {
    await pool.query(
      `UPDATE game_saves SET save_data = $1, updated_at = NOW() WHERE user_id = $2`,
      [JSON.stringify(mergedSave), auth.userId],
    );
    saveData = mergedSave;
  }

  res.json({ saveData, updatedAt: result.rows[0].updated_at, giftsApplied });
});

router.post("/", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { username, saveData } = req.body as { username: string; saveData: Record<string, unknown> };
  if (!username || !saveData) { res.status(400).json({ error: "username and saveData required" }); return; }

  const { saveData: mergedSave, giftsApplied } = await applyPendingGifts(username, saveData);

  await pool.query(
    `INSERT INTO game_saves (user_id, username, save_data, updated_at)
     VALUES ($1, $2, $3, NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       username   = EXCLUDED.username,
       save_data  = EXCLUDED.save_data,
       updated_at = NOW()`,
    [auth.userId, username.trim().slice(0, 30), JSON.stringify(mergedSave)],
  );

  res.json({ ok: true, giftsApplied });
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

router.post("/admin/give-item", async (req, res): Promise<void> => {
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

  const { username, itemKey, qty } = req.body as { username: string; itemKey: string; qty: number };
  if (!username || !itemKey || !qty) { res.status(400).json({ error: "username, itemKey and qty required" }); return; }

  await pool.query(
    `INSERT INTO player_gifts (username, item_key, qty) VALUES ($1, $2, $3)`,
    [username.trim(), itemKey, Math.max(1, Math.floor(qty))],
  );

  const existingSave = await pool.query(
    `SELECT save_data FROM game_saves WHERE username ILIKE $1`,
    [username.trim()],
  );
  if (existingSave.rows.length > 0) {
    const sd = existingSave.rows[0].save_data as Record<string, unknown>;
    const fm: Record<string, number> = ((sd.fieldMaterials as Record<string, number>) ?? {});
    fm[itemKey] = (fm[itemKey] ?? 0) + Math.max(1, Math.floor(qty));
    await pool.query(
      `UPDATE player_gifts SET applied = TRUE WHERE LOWER(username) = LOWER($1) AND item_key = $2 AND applied = FALSE`,
      [username.trim(), itemKey],
    );
    await pool.query(
      `UPDATE game_saves SET save_data = $1, updated_at = NOW() WHERE username ILIKE $2`,
      [JSON.stringify({ ...sd, fieldMaterials: fm }), username.trim()],
    );
    res.json({ ok: true, appliedImmediately: true });
  } else {
    res.json({ ok: true, appliedImmediately: false, note: "Gift queued — will apply on next login" });
  }
});

export default router;
