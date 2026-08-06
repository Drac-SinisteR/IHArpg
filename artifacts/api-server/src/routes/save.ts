import { Router } from "express";
import { getAuth } from "@clerk/express";
import { pool } from "../lib/db";

const DEV_ACCOUNTS = ["1ManMonsteR", "DracSinisteR", "SilverDragoN"];

/**
 * Admin authorization via claimed_names (server-enforced, one-time name→user_id
 * binding). NEVER authorize via player_stats.username — that field is
 * client-supplied on /stats/sync and can be spoofed by any authenticated user.
 * Returns the dev character name if the caller owns one, else null.
 */
async function getDevCallerName(userId: string): Promise<string | null> {
  const r = await pool.query(`SELECT name_lower FROM claimed_names WHERE user_id = $1`, [userId]);
  const lowers = new Set(r.rows.map((x: { name_lower: string }) => x.name_lower));
  return DEV_ACCOUNTS.find(n => lowers.has(n.toLowerCase())) ?? null;
}
const MAX_SNAPSHOTS_PER_USER = 50;

const router = Router();

// ── Claimed names: permanent registry — names are never released ───────────
pool.query(`
  CREATE TABLE IF NOT EXISTS claimed_names (
    name_lower  TEXT PRIMARY KEY,
    user_id     TEXT NOT NULL,
    claimed_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )
`).then(() =>
  // Seed with all names already in game_saves so existing players are protected
  pool.query(`
    INSERT INTO claimed_names (name_lower, user_id)
    SELECT LOWER(username), user_id FROM game_saves
    WHERE username IS NOT NULL AND username <> '' AND username <> 'Hero'
    ON CONFLICT (name_lower) DO NOTHING
  `)
).catch(() => {});

// Mirrors engine.ts — must stay in sync
function xpToNextLevel(level: number): number {
  return Math.round(50 * Math.pow(level, 1.4));
}

type PlayerSave = {
  level: number; xp: number; xpToNext: number;
  hp: number; maxHp: number; baseAttack: number; baseDefense: number;
  agility: number; critChance: number; gold: number;
  [key: string]: unknown;
};

function applyLevelGrant(saveData: Record<string, unknown>, targetLevel: number): Record<string, unknown> {
  const player = { ...(saveData.player as PlayerSave) };
  if (!player || player.level >= targetLevel) return saveData;

  const from = player.level;
  for (let l = from; l < targetLevel; l++) {
    const newLevel = l + 1;
    const hpGain = Math.round((10 + Math.floor(newLevel / 3) * 2) * 0.60);
    player.maxHp += hpGain;
    player.hp = Math.min(player.maxHp, player.hp + Math.floor(hpGain / 2));
    player.baseAttack  += Math.max(1, Math.round((1 + Math.floor(newLevel / 30)) * 0.60));
    player.baseDefense += Math.floor(newLevel / 150);
    player.agility     += (newLevel % 14 === 0 ? 1 : 0);
    player.critChance   = Math.min(0.60, player.critChance + 0.00015);
    player.level = newLevel;
  }
  player.xp = 0;
  player.xpToNext = xpToNextLevel(player.level);

  const newMaxZone = Math.max(
    (saveData.maxZoneReached as number) ?? 0,
    Math.min(49, Math.floor(player.level / 20)),
  );

  return { ...saveData, player, maxZoneReached: newMaxZone };
}

// forceLevelSet — sets a player to EXACTLY targetLevel regardless of direction.
// Going up: uses applyLevelGrant so stat gains are applied properly.
// Going down: sets the level number directly and resets xp/xpToNext.
//   Stats (hp, attack, etc.) are left as-is intentionally — the admin chose
//   to change the level; wiping stats would be a separate action.
function forceLevelSet(saveData: Record<string, unknown>, targetLevel: number): Record<string, unknown> {
  const level = Math.max(1, Math.floor(targetLevel));
  const player = { ...(saveData.player as PlayerSave) };
  if (!player) return saveData;

  if (player.level < level) {
    return applyLevelGrant(saveData, level);
  }

  if (player.level > level) {
    player.level    = level;
    player.xp       = 0;
    player.xpToNext = xpToNextLevel(level);
    return { ...saveData, player };
  }

  // Already at target — still reset xp so partial-bar is cleared
  player.xp       = 0;
  player.xpToNext = xpToNextLevel(level);
  return { ...saveData, player };
}

async function applyPendingGifts(
  username: string,
  saveData: Record<string, unknown>,
): Promise<{ saveData: Record<string, unknown>; giftsApplied: Array<{ item_key: string; qty: number }> }> {
  const giftsResult = await pool.query(
    `SELECT id, item_key, qty FROM player_gifts WHERE LOWER(username) = LOWER($1) AND applied = FALSE`,
    [username],
  );
  if (giftsResult.rows.length === 0) return { saveData, giftsApplied: [] };

  let merged = { ...saveData };
  const fm: Record<string, number> = ((merged.fieldMaterials as Record<string, number>) ?? {});
  const giftsApplied: Array<{ item_key: string; qty: number }> = [];
  const ids: number[] = [];

  for (const row of giftsResult.rows) {
    const qty = Number(row.qty);
    if (row.item_key === '_gold') {
      const player = { ...(merged.player as PlayerSave) };
      player.gold = (player.gold ?? 0) + qty;
      merged = { ...merged, player };
    } else if (row.item_key === '_playerLevel') {
      merged = applyLevelGrant(merged, qty);
    } else if (row.item_key === '_setPlayerLevel') {
      // Admin force-set — works in both directions, bypasses auto-save race
      merged = forceLevelSet(merged, qty);
    } else {
      fm[row.item_key] = (fm[row.item_key] ?? 0) + qty;
      merged = { ...merged, fieldMaterials: fm };
    }
    giftsApplied.push({ item_key: row.item_key, qty });
    ids.push(row.id);
  }

  await pool.query(
    `UPDATE player_gifts SET applied = TRUE WHERE id = ANY($1)`,
    [ids],
  );

  // Stamp savedAt with the current server time so the merged save is always
  // treated as "newest" by the client's LOAD_SERVER_SAVE timestamp comparison.
  // Without this, a local save written after the last player-initiated sync
  // would win the comparison and silently discard the applied gifts.
  merged = { ...merged, savedAt: Date.now() };

  return { saveData: merged, giftsApplied };
}

// GET /api/save/check-name?name=X — public availability check
router.get("/check-name", async (req, res): Promise<void> => {
  const name = ((req.query.name as string) ?? '').trim();
  if (!name || name.length < 2 || name === 'Hero') {
    res.json({ available: false, reason: 'invalid' }); return;
  }
  const row = await pool.query(
    `SELECT user_id FROM claimed_names WHERE name_lower = LOWER($1)`,
    [name],
  );
  if (row.rows.length === 0) {
    res.json({ available: true }); return;
  }
  // Also allow the current authenticated user to re-check their own name
  const auth = getAuth(req);
  res.json({ available: auth?.userId === row.rows[0].user_id, reason: 'taken' });
});

router.get("/", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const result = await pool.query(
    `SELECT save_data, updated_at, username FROM game_saves WHERE user_id = $1`,
    [auth.userId],
  );

  if (result.rows.length === 0) { res.status(404).json({ notFound: true }); return; }

  const saveData = result.rows[0].save_data as Record<string, unknown>;

  // Do NOT apply pending gifts here. GET only returns what's already in the DB.
  // Gifts are applied exclusively in POST /api/save, where the client sends its
  // current full state — guaranteeing gifts land on top of the player's latest
  // towers/gathering/inventory instead of an older DB snapshot.
  res.json({ saveData, updatedAt: result.rows[0].updated_at, giftsApplied: [] });
});

router.post("/", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { username, saveData } = req.body as { username: string; saveData: Record<string, unknown> };
  if (!username || !saveData) { res.status(400).json({ error: "username and saveData required" }); return; }

  const cleanName = username.trim().slice(0, 30);

  // Enforce permanent name uniqueness (skip for default 'Hero' placeholder)
  if (cleanName && cleanName !== 'Hero') {
    // Try to claim the name for this user (no-op if already theirs)
    await pool.query(
      `INSERT INTO claimed_names (name_lower, user_id) VALUES (LOWER($1), $2)
       ON CONFLICT (name_lower) DO NOTHING`,
      [cleanName, auth.userId],
    );
    // Verify the claim belongs to this user
    const claim = await pool.query(
      `SELECT user_id FROM claimed_names WHERE name_lower = LOWER($1)`,
      [cleanName],
    );
    if (claim.rows.length > 0 && claim.rows[0].user_id !== auth.userId) {
      res.status(409).json({ error: 'name_taken', message: 'That name is already taken.' });
      return;
    }
  }

  // ── Overwrite guard ──────────────────────────────────────────────────────
  // Refuse to overwrite an existing save when the incoming player level is
  // dramatically lower than what the server already holds. This prevents a
  // fresh-device login from racing the cloud-load fetch and wiping a
  // high-level save with the initial level-1 state.
  // Threshold: incoming level < server_level × 0.5, only enforced when the
  // server save is above level 10 (avoids false-positives for new players).
  {
    const existingRow = await pool.query(
      `SELECT (save_data->'player'->>'level')::int AS player_level FROM game_saves WHERE user_id = $1`,
      [auth.userId],
    );
    if (existingRow.rows.length > 0) {
      const serverLevel: number = existingRow.rows[0].player_level ?? 1;
      const incomingLevel: number = ((saveData.player as Record<string, unknown>)?.level as number) ?? 1;
      if (serverLevel > 10 && incomingLevel < serverLevel * 0.5) {
        console.warn(
          `[SAVE GUARD] Blocked overwrite for user=${auth.userId} username="${cleanName}": ` +
          `incoming_level=${incomingLevel} server_level=${serverLevel}`,
        );
        res.status(409).json({
          error: 'overwrite_blocked',
          serverLevel,
          message: 'Incoming save level is dramatically lower than the server save. Refusing to overwrite.',
        });
        return;
      }
    }
  }

  const { saveData: mergedSave, giftsApplied } = await applyPendingGifts(cleanName, saveData);

  await pool.query(
    `INSERT INTO game_saves (user_id, username, save_data, updated_at)
     VALUES ($1, $2, $3, NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       username   = EXCLUDED.username,
       save_data  = EXCLUDED.save_data,
       updated_at = NOW()`,
    [auth.userId, cleanName, JSON.stringify(mergedSave)],
  );

  // Return the merged save when gifts were applied so the client can update live state
  if (giftsApplied.length > 0) {
    res.json({ ok: true, giftsApplied, updatedSave: mergedSave });
  } else {
    res.json({ ok: true, giftsApplied });
  }
});

router.delete("/", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  await pool.query(`DELETE FROM game_saves WHERE user_id = $1`, [auth.userId]);
  res.json({ ok: true });
});

// ── Snapshot: push a point-in-time backup ─────────────────────────────────
router.post("/snapshot", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { username, playerLevel, zoneId, saveData } = req.body as {
    username: string; playerLevel: number; zoneId: number; saveData: Record<string, unknown>;
  };
  if (!username || !saveData || playerLevel == null) {
    res.status(400).json({ error: "username, playerLevel, and saveData required" });
    return;
  }

  await pool.query(
    `INSERT INTO save_snapshots (user_id, username, player_level, zone_id, save_data)
     VALUES ($1, $2, $3, $4, $5)`,
    [auth.userId, username.trim().slice(0, 30), Math.floor(playerLevel), Math.floor(zoneId ?? 0), JSON.stringify(saveData)],
  );

  // Prune oldest snapshots beyond the cap
  await pool.query(
    `DELETE FROM save_snapshots WHERE id IN (
       SELECT id FROM save_snapshots WHERE user_id = $1
       ORDER BY created_at DESC OFFSET $2
     )`,
    [auth.userId, MAX_SNAPSHOTS_PER_USER],
  );

  res.json({ ok: true });
});

// ── List own snapshots ─────────────────────────────────────────────────────
router.get("/snapshots", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const result = await pool.query(
    `SELECT id, username, player_level, zone_id, created_at
     FROM save_snapshots WHERE user_id = $1
     ORDER BY created_at DESC LIMIT $2`,
    [auth.userId, MAX_SNAPSHOTS_PER_USER],
  );

  res.json({ snapshots: result.rows });
});

// ── Admin: get current save info for any player ───────────────────────────
router.get("/admin/player", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  if (!(await getDevCallerName(auth.userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const { username } = req.query as { username: string };
  if (!username) { res.status(400).json({ error: "username required" }); return; }

  const result = await pool.query(
    `SELECT username, (save_data->'player'->>'level')::int AS player_level, updated_at
     FROM game_saves WHERE LOWER(username) = LOWER($1)`,
    [username.trim()],
  );

  if (result.rows.length === 0) { res.status(404).json({ error: "Player not found" }); return; }

  res.json({ player: result.rows[0] });
});

// ── Admin: list snapshots for any player ──────────────────────────────────
router.get("/admin/snapshots", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  if (!(await getDevCallerName(auth.userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const { username } = req.query as { username: string };
  if (!username) { res.status(400).json({ error: "username required" }); return; }

  const result = await pool.query(
    `SELECT id, username, player_level, zone_id, created_at
     FROM save_snapshots WHERE LOWER(username) = LOWER($1)
     ORDER BY created_at DESC LIMIT 50`,
    [username.trim()],
  );

  res.json({ snapshots: result.rows });
});

// ── Admin: restore player to a snapshot ───────────────────────────────────
router.post("/admin/restore", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  if (!(await getDevCallerName(auth.userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const { snapshotId, username } = req.body as { snapshotId: number; username: string };
  if (!snapshotId || !username) { res.status(400).json({ error: "snapshotId and username required" }); return; }

  const snap = await pool.query(
    `SELECT * FROM save_snapshots WHERE id = $1 AND LOWER(username) = LOWER($2)`,
    [snapshotId, username.trim()],
  );
  if (snap.rows.length === 0) { res.status(404).json({ error: "Snapshot not found" }); return; }

  const { save_data, user_id: snapUserId, username: snapUsername } = snap.rows[0];

  await pool.query(
    `INSERT INTO game_saves (user_id, username, save_data, updated_at)
     VALUES ($1, $2, $3, NOW())
     ON CONFLICT (user_id) DO UPDATE SET
       save_data  = EXCLUDED.save_data,
       updated_at = NOW()`,
    [snapUserId, snapUsername, JSON.stringify(save_data)],
  );

  res.json({ ok: true, restoredTo: snap.rows[0].created_at, playerLevel: snap.rows[0].player_level });
});

// ── Admin: delete player ───────────────────────────────────────────────────
router.delete("/admin/player", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  if (!(await getDevCallerName(auth.userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const { username, userId } = req.body as { username?: string; userId?: string };

  // Delete by userId (surgical — for duplicates sharing a username)
  if (userId) {
    const del   = await pool.query(`DELETE FROM game_saves     WHERE user_id = $1 RETURNING user_id, username`, [userId]);
    const stats = await pool.query(`DELETE FROM player_stats   WHERE user_id = $1 RETURNING user_id, username`, [userId]);
    const snaps = await pool.query(`DELETE FROM save_snapshots WHERE user_id = $1 RETURNING id`, [userId]);
    await pool.query(`DELETE FROM active_sessions WHERE user_id = $1`, [userId]);
    res.json({ ok: true, deleted: { saves: del.rows, stats: stats.rows, snapshots: snaps.rowCount } });
    return;
  }

  if (!username) { res.status(400).json({ error: "username or userId required" }); return; }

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
  await pool.query(`DELETE FROM save_snapshots WHERE LOWER(username) = LOWER($1)`, [username.trim()]);

  res.json({
    ok: true,
    deleted: {
      saves: del.rows,
      stats: stats.rows,
      marketListings: market.rows.length,
    },
  });
});

// ── Admin: list pending (unapplied) gifts for any player ──────────────────
router.get("/admin/pending-gifts", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  if (!(await getDevCallerName(auth.userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const { username } = req.query as { username: string };
  if (!username) { res.status(400).json({ error: "username required" }); return; }

  const result = await pool.query(
    `SELECT id, item_key, qty, created_at
     FROM player_gifts
     WHERE LOWER(username) = LOWER($1) AND applied = FALSE
     ORDER BY created_at ASC`,
    [username.trim()],
  );

  res.json({ pendingGifts: result.rows });
});

// ── Admin: apply pending gifts to an OFFLINE player's save immediately ─────
// Body: { username }. Refuses if the player saved within the last 5 minutes
// (online players receive gifts through their own auto-save flow — applying
// directly would race their in-flight state and could lose the gift).
router.post("/admin/apply-gifts-now", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  if (!(await getDevCallerName(auth.userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const { username } = req.body as { username: string };
  if (!username) { res.status(400).json({ error: "username required" }); return; }

  // Everything runs in ONE transaction with the save row locked (FOR UPDATE):
  // - The freshness check, gift claim, merge, and save update are atomic.
  // - A concurrent POST /api/save from the player either commits before we
  //   lock (we then see the fresh updated_at and bail with 409), or waits on
  //   our lock and lands after our committed merge (its own applyPendingGifts
  //   then finds the gifts already applied — no double-grant).
  // - If anything fails, ROLLBACK un-claims the gifts (no lost gifts).
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const saveRow = await client.query(
      `SELECT user_id, save_data,
              EXTRACT(EPOCH FROM (NOW() - updated_at)) AS seconds_since_save
       FROM game_saves WHERE LOWER(username) = LOWER($1)
       FOR UPDATE`,
      [username.trim()],
    );
    if (saveRow.rows.length === 0) {
      await client.query("ROLLBACK");
      res.status(404).json({ error: `No save found for '${username}'` }); return;
    }

    const secondsSinceSave = Number(saveRow.rows[0].seconds_since_save ?? 0);
    if (secondsSinceSave < 300) {
      await client.query("ROLLBACK");
      res.status(409).json({
        error: "player_online",
        message: "Player is online (saved within the last 5 min) — gifts will apply automatically within 60 s.",
      });
      return;
    }

    // Claim pending gifts atomically (locked rows, marked applied in-tx)
    const gifts = await client.query(
      `UPDATE player_gifts SET applied = TRUE
       WHERE id IN (
         SELECT id FROM player_gifts
         WHERE LOWER(username) = LOWER($1) AND applied = FALSE
         FOR UPDATE
       )
       RETURNING item_key, qty`,
      [username.trim()],
    );

    if (gifts.rows.length === 0) {
      await client.query("ROLLBACK");
      res.json({ ok: true, giftsApplied: [], note: "No pending gifts to apply." });
      return;
    }

    let merged = { ...(saveRow.rows[0].save_data as Record<string, unknown>) };
    const fm: Record<string, number> = ((merged.fieldMaterials as Record<string, number>) ?? {});
    const giftsApplied: Array<{ item_key: string; qty: number }> = [];
    for (const row of gifts.rows) {
      const qty = Number(row.qty);
      if (row.item_key === '_gold') {
        const player = { ...(merged.player as PlayerSave) };
        player.gold = (player.gold ?? 0) + qty;
        merged = { ...merged, player };
      } else if (row.item_key === '_playerLevel') {
        merged = applyLevelGrant(merged, qty);
      } else if (row.item_key === '_setPlayerLevel') {
        merged = forceLevelSet(merged, qty);
      } else {
        fm[row.item_key] = (fm[row.item_key] ?? 0) + qty;
        merged = { ...merged, fieldMaterials: fm };
      }
      giftsApplied.push({ item_key: row.item_key, qty });
    }

    // Stamp savedAt 2 minutes into the future so when the player next logs in,
    // the client's timestamp comparison always prefers this save over any stale
    // localStorage copy. Also stamp a giftToast so the player sees the
    // notification on next login (the online path shows it via save-response).
    const stamped = {
      ...merged,
      savedAt: Date.now() + 120_000,
      giftToast: { items: giftsApplied.map(g => ({ key: g.item_key, qty: g.qty })), ts: Date.now() },
    };

    await client.query(
      `UPDATE game_saves SET save_data = $1, updated_at = NOW() WHERE user_id = $2`,
      [JSON.stringify(stamped), saveRow.rows[0].user_id],
    );

    await client.query("COMMIT");
    res.json({ ok: true, giftsApplied, note: "Delivered to offline save — player will receive on next login." });
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
});

// ── Admin: cancel pending gifts for a player ───────────────────────────────
// Body: { username, giftId? }  — omit giftId to cancel ALL pending gifts
router.delete("/admin/pending-gifts", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  if (!(await getDevCallerName(auth.userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const { username, giftId } = req.body as { username: string; giftId?: number };
  if (!username) { res.status(400).json({ error: "username required" }); return; }

  let result;
  if (giftId != null) {
    result = await pool.query(
      `DELETE FROM player_gifts WHERE id = $1 AND LOWER(username) = LOWER($2) AND applied = FALSE RETURNING id`,
      [giftId, username.trim()],
    );
  } else {
    result = await pool.query(
      `DELETE FROM player_gifts WHERE LOWER(username) = LOWER($1) AND applied = FALSE RETURNING id`,
      [username.trim()],
    );
  }

  res.json({ ok: true, cancelled: result.rowCount });
});

router.post("/admin/give-item", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  if (!(await getDevCallerName(auth.userId))) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const { username, itemKey, qty } = req.body as { username: string; itemKey: string; qty: number };
  if (!username || !itemKey || !qty) { res.status(400).json({ error: "username, itemKey and qty required" }); return; }

  await pool.query(
    `INSERT INTO player_gifts (username, item_key, qty) VALUES ($1, $2, $3)`,
    [username.trim(), itemKey, Math.max(1, Math.floor(qty))],
  );

  // Apply the gift immediately into game_saves using applyPendingGifts, which
  // correctly handles _gold, _playerLevel, and all material keys.
  // We do NOT mark it applied here — applyPendingGifts will do that when the
  // client's next POST /api/save comes in, merging it into the client's live
  // state and returning updatedSave so the client updates its in-memory state.
  // (Previous approach of manually patching fieldMaterials + marking applied=TRUE
  //  was broken: it lost _gold/_playerLevel gifts and was overwritten by the
  //  client's next auto-save before the player ever saw the item.)
  const hasSave = await pool.query(
    `SELECT 1 FROM game_saves WHERE LOWER(username) = LOWER($1)`,
    [username.trim()],
  );

  res.json({
    ok: true,
    appliedImmediately: false,
    note: hasSave.rows.length > 0
      ? "Gift queued — will appear within 60 s on the player's next auto-save"
      : "Gift queued — will apply on the player's next login",
  });
});

// POST /api/save/admin/set-level
// Dev-only. Queues a _setPlayerLevel gift so the change survives even if the
// player is online and auto-saves simultaneously. forceLevelSet (called by
// applyPendingGifts) handles both increasing and decreasing the level.
// Body: { username, targetLevel }
router.post("/admin/set-level", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const callerName = await getDevCallerName(auth.userId);
  if (!callerName) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const { username, targetLevel } = req.body as { username: string; targetLevel: number };
  if (!username || !targetLevel || targetLevel < 1) {
    res.status(400).json({ error: "username and targetLevel (≥ 1) required" }); return;
  }

  const saveRow = await pool.query(
    `SELECT (save_data->'player'->>'level')::int AS current_level
     FROM game_saves WHERE LOWER(username) = LOWER($1)`,
    [username.trim()],
  );
  if (saveRow.rows.length === 0) {
    res.status(404).json({ error: `No save found for '${username}'` }); return;
  }

  const currentLevel: number = saveRow.rows[0].current_level ?? 0;
  const level = Math.max(1, Math.floor(targetLevel));

  // Queue the change through player_gifts so it cannot be overwritten by an
  // in-flight auto-save. applyPendingGifts merges it into the next POST /api/save
  // and returns updatedSave so the client immediately reflects the change.
  await pool.query(
    `INSERT INTO player_gifts (username, item_key, qty) VALUES ($1, '_setPlayerLevel', $2)`,
    [username.trim(), level],
  );

  res.json({
    ok: true,
    username: username.trim(),
    fromLevel: currentLevel,
    toLevel: level,
    grantedBy: callerName,
    note: "Level change queued — will apply on the player's next auto-save (within 60 s)",
  });
});

export default router;
