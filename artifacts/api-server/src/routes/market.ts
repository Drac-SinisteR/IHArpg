import { Router } from "express";
import { getAuth } from "@clerk/express";
import { pool } from "../lib/db";

const router = Router();

let tableReady = false;
async function ensureTable() {
  if (tableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS market_listings (
      id           SERIAL PRIMARY KEY,
      seller_id    VARCHAR(255) NOT NULL,
      seller_name  VARCHAR(50)  NOT NULL,
      item_key     VARCHAR(100) NOT NULL,
      item_label   VARCHAR(100) NOT NULL,
      item_emoji   VARCHAR(20)  NOT NULL,
      item_rarity  VARCHAR(30)  NOT NULL DEFAULT 'common',
      item_color   VARCHAR(20)  NOT NULL DEFAULT '#94a3b8',
      category     VARCHAR(20)  NOT NULL DEFAULT 'common',
      qty          BIGINT       NOT NULL,
      price_gold   BIGINT       NOT NULL,
      created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
      expires_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW() + INTERVAL '90 days',
      sold_at      TIMESTAMPTZ,
      buyer_id     VARCHAR(255),
      buyer_name   VARCHAR(50)
    )
  `);
  tableReady = true;
}

router.get("/listings", async (req, res): Promise<void> => {
  await ensureTable();
  const auth = getAuth(req);
  const { category, search, mine } = req.query as {
    category?: string; search?: string; mine?: string;
  };

  const params: (string | number)[] = [];
  let where = `WHERE sold_at IS NULL AND expires_at > NOW()`;

  if (mine === "true" && auth?.userId) {
    params.push(auth.userId);
    where += ` AND seller_id = $${params.length}`;
  } else if (category && category !== "all") {
    params.push(category);
    where += ` AND category = $${params.length}`;
  }

  if (search && search.trim()) {
    params.push(`%${search.trim().toLowerCase()}%`);
    where += ` AND LOWER(item_label) LIKE $${params.length}`;
  }

  const result = await pool.query(
    `SELECT id, seller_id, seller_name, item_key, item_label, item_emoji,
            item_rarity, item_color, category, qty, price_gold, created_at, expires_at
     FROM market_listings
     ${where}
     ORDER BY created_at DESC LIMIT 200`,
    params,
  );
  res.json({ listings: result.rows });
});

router.post("/list", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await ensureTable();

  const { sellerName, itemKey, itemLabel, itemEmoji, itemRarity, itemColor, category, qty, priceGold } = req.body as {
    sellerName: string; itemKey: string; itemLabel: string; itemEmoji: string;
    itemRarity: string; itemColor: string; category: string;
    qty: number; priceGold: number;
  };

  if (!sellerName || !itemKey || !itemLabel || !qty || priceGold == null) {
    res.status(400).json({ error: "Missing required fields" }); return;
  }
  const qtyN = Number(qty);
  const priceN = Number(priceGold);
  if (!Number.isFinite(qtyN) || qtyN < 1 || qtyN > 100_000_000_000) {
    res.status(400).json({ error: "Invalid qty" }); return;
  }
  if (!Number.isFinite(priceN) || priceN < 1 || priceN > 999_999_999_999) {
    res.status(400).json({ error: "Invalid price" }); return;
  }

  const existing = await pool.query(
    `SELECT COUNT(*) FROM market_listings WHERE seller_id = $1 AND sold_at IS NULL AND expires_at > NOW()`,
    [auth.userId],
  );
  if (parseInt(existing.rows[0].count) >= 10) {
    res.status(400).json({ error: "Max 10 active listings" }); return;
  }

  const result = await pool.query(
    `INSERT INTO market_listings
       (seller_id, seller_name, item_key, item_label, item_emoji, item_rarity, item_color, category, qty, price_gold, expires_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10, NOW() + INTERVAL '90 days')
     RETURNING id`,
    [
      auth.userId, sellerName.slice(0, 30), itemKey.slice(0, 100),
      itemLabel.slice(0, 100), itemEmoji.slice(0, 20), (itemRarity || "common").slice(0, 30),
      (itemColor || "#94a3b8").slice(0, 20), (category || "common").slice(0, 20),
      qtyN, priceN,
    ],
  );
  res.json({ ok: true, id: result.rows[0].id });
});

router.post("/buy/:id", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await ensureTable();

  const listingId = parseInt(req.params.id);
  if (isNaN(listingId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { buyerName } = req.body as { buyerName?: string };

  const result = await pool.query(
    `UPDATE market_listings
     SET sold_at = NOW(), buyer_id = $1, buyer_name = $2
     WHERE id = $3 AND sold_at IS NULL AND expires_at > NOW() AND seller_id != $1
     RETURNING *`,
    [auth.userId, (buyerName ?? "").slice(0, 30), listingId],
  );

  if (result.rows.length === 0) {
    res.status(404).json({ error: "Listing not available" }); return;
  }
  res.json({ ok: true, listing: result.rows[0] });
});

router.delete("/listing/:id", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await ensureTable();

  const listingId = parseInt(req.params.id);
  if (isNaN(listingId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const result = await pool.query(
    `UPDATE market_listings SET sold_at = NOW()
     WHERE id = $1 AND seller_id = $2 AND sold_at IS NULL
     RETURNING id`,
    [listingId, auth.userId],
  );
  if (result.rows.length === 0) {
    res.status(404).json({ error: "Not found" }); return;
  }
  res.json({ ok: true });
});

export default router;
