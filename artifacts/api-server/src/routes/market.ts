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
  await pool.query(`
    CREATE TABLE IF NOT EXISTS market_transactions (
      id           SERIAL PRIMARY KEY,
      listing_id   INT          NOT NULL,
      buyer_id     VARCHAR(255) NOT NULL,
      buyer_name   VARCHAR(50)  NOT NULL,
      seller_id    VARCHAR(255) NOT NULL,
      seller_name  VARCHAR(50)  NOT NULL,
      item_key     VARCHAR(100) NOT NULL,
      item_label   VARCHAR(100) NOT NULL,
      item_emoji   VARCHAR(20)  NOT NULL,
      item_rarity  VARCHAR(30)  NOT NULL,
      item_color   VARCHAR(20)  NOT NULL,
      qty          BIGINT       NOT NULL,
      price_gold   BIGINT       NOT NULL,
      total_gold   BIGINT       NOT NULL,
      created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS market_buy_orders (
      id             SERIAL PRIMARY KEY,
      buyer_id       VARCHAR(255) NOT NULL,
      buyer_name     VARCHAR(50)  NOT NULL,
      item_key       VARCHAR(100) NOT NULL,
      item_label     VARCHAR(100) NOT NULL,
      item_emoji     VARCHAR(20)  NOT NULL,
      item_rarity    VARCHAR(30)  NOT NULL DEFAULT 'common',
      item_color     VARCHAR(20)  NOT NULL DEFAULT '#94a3b8',
      category       VARCHAR(20)  NOT NULL DEFAULT 'common',
      qty_wanted     BIGINT       NOT NULL,
      price_per_unit BIGINT       NOT NULL,
      created_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
      expires_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW() + INTERVAL '30 days',
      cancelled_at   TIMESTAMPTZ,
      escrowed_gold  BIGINT       NOT NULL DEFAULT 0,
      qty_filled     BIGINT       NOT NULL DEFAULT 0
    )
  `);
  await pool.query(`ALTER TABLE market_buy_orders ADD COLUMN IF NOT EXISTS escrowed_gold BIGINT NOT NULL DEFAULT 0`);
  await pool.query(`ALTER TABLE market_buy_orders ADD COLUMN IF NOT EXISTS qty_filled     BIGINT NOT NULL DEFAULT 0`);
  await pool.query(`ALTER TABLE market_listings   ADD COLUMN IF NOT EXISTS min_level      INTEGER NOT NULL DEFAULT 0`);
  await pool.query(`ALTER TABLE market_buy_orders ADD COLUMN IF NOT EXISTS min_level      INTEGER NOT NULL DEFAULT 0`);
  tableReady = true;
}

/* ── listings ─────────────────────────────────────────────────────────────── */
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
            item_rarity, item_color, category, qty, price_gold, created_at, expires_at,
            COALESCE(min_level, 0) AS min_level
     FROM market_listings
     ${where}
     ORDER BY created_at DESC LIMIT 200`,
    params,
  );
  res.json({ listings: result.rows });
});

/* ── list (sell) ──────────────────────────────────────────────────────────── */
router.post("/list", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await ensureTable();

  const { sellerName, itemKey, itemLabel, itemEmoji, itemRarity, itemColor, category, qty, priceGold, minLevel } = req.body as {
    sellerName: string; itemKey: string; itemLabel: string; itemEmoji: string;
    itemRarity: string; itemColor: string; category: string;
    qty: number; priceGold: number; minLevel?: number;
  };
  const minLevelN = Math.max(0, Math.floor(Number(minLevel) || 0));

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
       (seller_id, seller_name, item_key, item_label, item_emoji, item_rarity, item_color, category, qty, price_gold, min_level, expires_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, NOW() + INTERVAL '90 days')
     RETURNING id`,
    [
      auth.userId, sellerName.slice(0, 30), itemKey.slice(0, 100),
      itemLabel.slice(0, 100), itemEmoji.slice(0, 20), (itemRarity || "common").slice(0, 30),
      (itemColor || "#94a3b8").slice(0, 20), (category || "common").slice(0, 20),
      qtyN, priceN, minLevelN,
    ],
  );
  res.json({ ok: true, id: result.rows[0].id });
});

/* ── buy (supports partial qty) ───────────────────────────────────────────── */
router.post("/buy/:id", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await ensureTable();

  const listingId = parseInt(req.params.id);
  if (isNaN(listingId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { buyerName, buyQty } = req.body as { buyerName?: string; buyQty?: number };

  // Fetch listing
  const listResult = await pool.query(
    `SELECT * FROM market_listings
     WHERE id = $1 AND sold_at IS NULL AND expires_at > NOW() AND seller_id != $2`,
    [listingId, auth.userId],
  );
  if (listResult.rows.length === 0) {
    res.status(404).json({ error: "Listing not available" }); return;
  }
  const listing = listResult.rows[0];
  const listingQty = Number(listing.qty);

  // Determine actual qty to buy
  const requestedQty = buyQty ? Math.floor(Number(buyQty)) : listingQty;
  if (!Number.isFinite(requestedQty) || requestedQty < 1) {
    res.status(400).json({ error: "Invalid qty" }); return;
  }
  const actualQty = Math.min(requestedQty, listingQty);

  // Update listing
  if (actualQty >= listingQty) {
    // full purchase — mark as sold
    await pool.query(
      `UPDATE market_listings SET sold_at = NOW(), buyer_id = $1, buyer_name = $2 WHERE id = $3`,
      [auth.userId, (buyerName ?? "").slice(0, 30), listingId],
    );
  } else {
    // partial purchase — reduce qty
    const partialResult = await pool.query(
      `UPDATE market_listings SET qty = qty - $1 WHERE id = $2 AND qty >= $1 RETURNING id`,
      [actualQty, listingId],
    );
    if (partialResult.rows.length === 0) {
      res.status(409).json({ error: "Insufficient stock" }); return;
    }
  }

  // Log transaction
  await pool.query(
    `INSERT INTO market_transactions
       (listing_id, buyer_id, buyer_name, seller_id, seller_name,
        item_key, item_label, item_emoji, item_rarity, item_color,
        qty, price_gold, total_gold)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [
      listingId, auth.userId, (buyerName ?? "").slice(0, 30),
      listing.seller_id, listing.seller_name,
      listing.item_key, listing.item_label, listing.item_emoji,
      listing.item_rarity, listing.item_color,
      actualQty, listing.price_gold,
      actualQty * Number(listing.price_gold),
    ],
  );

  res.json({
    ok: true,
    actualQty,
    listing: { ...listing, qty: actualQty },
  });
});

/* ── cancel listing ───────────────────────────────────────────────────────── */
router.delete("/listing/:id", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await ensureTable();

  const listingId = parseInt(req.params.id);
  if (isNaN(listingId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const result = await pool.query(
    `UPDATE market_listings SET sold_at = NOW()
     WHERE id = $1 AND seller_id = $2 AND sold_at IS NULL
     RETURNING id, item_key, item_label, item_emoji, item_rarity, item_color, qty, price_gold`,
    [listingId, auth.userId],
  );
  if (result.rows.length === 0) {
    res.status(404).json({ error: "Not found" }); return;
  }
  res.json({ ok: true, listing: result.rows[0] });
});

/* ── transaction log ──────────────────────────────────────────────────────── */
router.get("/transactions", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await ensureTable();

  const result = await pool.query(
    `SELECT *,
       CASE WHEN buyer_id = $1 THEN 'bought' ELSE 'sold' END AS side
     FROM market_transactions
     WHERE buyer_id = $1 OR seller_id = $1
     ORDER BY created_at DESC
     LIMIT 60`,
    [auth.userId],
  );
  res.json({ transactions: result.rows });
});

/* ── buy orders ───────────────────────────────────────────────────────────── */
router.get("/buy-orders", async (req, res): Promise<void> => {
  await ensureTable();
  const auth = getAuth(req);
  const { mine, category } = req.query as { mine?: string; category?: string };

  const params: (string | number)[] = [];
  let where = `WHERE cancelled_at IS NULL AND expires_at > NOW()`;

  if (mine === "true" && auth?.userId) {
    params.push(auth.userId);
    where += ` AND buyer_id = $${params.length}`;
  } else if (category && category !== "all") {
    params.push(category);
    where += ` AND category = $${params.length}`;
  }

  const result = await pool.query(
    `SELECT id, buyer_id, buyer_name, item_key, item_label, item_emoji,
            item_rarity, item_color, category, qty_wanted, qty_filled,
            price_per_unit, escrowed_gold, created_at, expires_at
     FROM market_buy_orders
     ${where} AND qty_filled < qty_wanted
     ORDER BY price_per_unit DESC, created_at DESC
     LIMIT 100`,
    params,
  );
  res.json({ orders: result.rows });
});

router.post("/buy-order", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await ensureTable();

  const {
    buyerName, itemKey, itemLabel, itemEmoji,
    itemRarity, itemColor, category, qtyWanted, pricePerUnit,
  } = req.body as {
    buyerName: string; itemKey: string; itemLabel: string; itemEmoji: string;
    itemRarity: string; itemColor: string; category: string;
    qtyWanted: number; pricePerUnit: number;
  };

  if (!itemKey || !itemLabel || !qtyWanted || !pricePerUnit) {
    res.status(400).json({ error: "Missing required fields" }); return;
  }
  const qtyN = Math.floor(Number(qtyWanted));
  const priceN = Math.floor(Number(pricePerUnit));
  if (!Number.isFinite(qtyN) || qtyN < 1) {
    res.status(400).json({ error: "Invalid qty" }); return;
  }
  if (!Number.isFinite(priceN) || priceN < 1) {
    res.status(400).json({ error: "Invalid price" }); return;
  }

  const escrowGold = qtyN * priceN;

  const existing = await pool.query(
    `SELECT COUNT(*) FROM market_buy_orders WHERE buyer_id = $1 AND cancelled_at IS NULL AND expires_at > NOW() AND qty_filled < qty_wanted`,
    [auth.userId],
  );
  if (parseInt(existing.rows[0].count) >= 5) {
    res.status(400).json({ error: "Max 5 active buy orders" }); return;
  }

  const result = await pool.query(
    `INSERT INTO market_buy_orders
       (buyer_id, buyer_name, item_key, item_label, item_emoji,
        item_rarity, item_color, category, qty_wanted, price_per_unit,
        escrowed_gold, qty_filled, expires_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,0, NOW() + INTERVAL '30 days')
     RETURNING id`,
    [
      auth.userId, (buyerName ?? "").slice(0, 30),
      itemKey.slice(0, 100), itemLabel.slice(0, 100), itemEmoji.slice(0, 20),
      (itemRarity || "common").slice(0, 30), (itemColor || "#94a3b8").slice(0, 20),
      (category || "common").slice(0, 20), qtyN, priceN, escrowGold,
    ],
  );
  res.json({ ok: true, id: result.rows[0].id, escrowGold });
});

router.delete("/buy-order/:id", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await ensureTable();

  const orderId = parseInt(req.params.id);
  if (isNaN(orderId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const result = await pool.query(
    `UPDATE market_buy_orders SET cancelled_at = NOW()
     WHERE id = $1 AND buyer_id = $2 AND cancelled_at IS NULL
     RETURNING escrowed_gold, qty_filled, price_per_unit`,
    [orderId, auth.userId],
  );
  if (result.rows.length === 0) {
    res.status(404).json({ error: "Not found" }); return;
  }
  const row = result.rows[0];
  const escrowedGold = Number(row.escrowed_gold);
  const qtyFilled = Number(row.qty_filled);
  const pricePerUnit = Number(row.price_per_unit);
  const goldAlreadyPaid = qtyFilled * pricePerUnit;
  const refundGold = Math.max(0, escrowedGold - goldAlreadyPaid);
  res.json({ ok: true, refundGold });
});

/* ── fill a buy order (seller fulfills) ──────────────────────────────────── */
router.post("/fill-buy-order/:id", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await ensureTable();

  const orderId = parseInt(req.params.id);
  if (isNaN(orderId)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { sellerName, qty } = req.body as { sellerName?: string; qty?: number };
  const qtyN = Math.floor(Number(qty));
  if (!Number.isFinite(qtyN) || qtyN < 1) {
    res.status(400).json({ error: "Invalid qty" }); return;
  }

  const orderResult = await pool.query(
    `SELECT * FROM market_buy_orders
     WHERE id = $1 AND cancelled_at IS NULL AND expires_at > NOW() AND buyer_id != $2
       AND qty_filled < qty_wanted`,
    [orderId, auth.userId],
  );
  if (orderResult.rows.length === 0) {
    res.status(404).json({ error: "Order not available" }); return;
  }
  const order = orderResult.rows[0];

  const remaining = Number(order.qty_wanted) - Number(order.qty_filled);
  const actualQty = Math.min(qtyN, remaining);
  const paidGold = actualQty * Number(order.price_per_unit);

  const updateResult = await pool.query(
    `UPDATE market_buy_orders
     SET qty_filled = qty_filled + $1
     WHERE id = $2 AND qty_filled + $1 <= qty_wanted AND escrowed_gold >= qty_filled * price_per_unit + $3
     RETURNING id, qty_filled, qty_wanted`,
    [actualQty, orderId, paidGold],
  );
  if (updateResult.rows.length === 0) {
    res.status(409).json({ error: "Order could not be fulfilled" }); return;
  }

  await pool.query(
    `INSERT INTO market_transactions
       (listing_id, buyer_id, buyer_name, seller_id, seller_name,
        item_key, item_label, item_emoji, item_rarity, item_color,
        qty, price_gold, total_gold)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
    [
      orderId, order.buyer_id, order.buyer_name,
      auth.userId, (sellerName ?? "").slice(0, 30),
      order.item_key, order.item_label, order.item_emoji,
      order.item_rarity, order.item_color,
      actualQty, order.price_per_unit, paidGold,
    ],
  );

  res.json({ ok: true, paidGold, qty: actualQty });
});

export default router;
