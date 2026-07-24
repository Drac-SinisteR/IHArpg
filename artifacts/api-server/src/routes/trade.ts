import { Router } from "express";
import { getAuth } from "@clerk/express";
import { pool } from "../lib/db";

const router = Router();
let tableReady = false;

async function ensureTable() {
  if (tableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trade_offers (
      id              SERIAL PRIMARY KEY,
      sender_id       VARCHAR(255) NOT NULL,
      sender_name     VARCHAR(50)  NOT NULL,
      recipient_name  VARCHAR(50)  NOT NULL,
      offer_items     JSONB        NOT NULL DEFAULT '[]',
      request_items   JSONB        NOT NULL DEFAULT '[]',
      status          VARCHAR(20)  NOT NULL DEFAULT 'pending',
      created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
      expires_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW() + INTERVAL '7 days',
      resolved_at     TIMESTAMPTZ
    )
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS trade_receipts (
      id              SERIAL PRIMARY KEY,
      trade_offer_id  INT          NOT NULL,
      recipient_name  VARCHAR(50)  NOT NULL,
      items           JSONB        NOT NULL DEFAULT '[]',
      claimed         BOOLEAN      NOT NULL DEFAULT FALSE,
      created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
    )
  `);
  tableReady = true;
}

// GET /api/trade/players — tradeable player list (seen in last 30 days)
router.get("/players", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const meRow = await pool.query(`SELECT username FROM player_stats WHERE user_id = $1`, [auth.userId]);
  const myName: string = meRow.rows[0]?.username ?? "";
  const result = await pool.query(
    `SELECT username, player_level, last_seen
     FROM player_stats
     WHERE last_seen > NOW() - INTERVAL '30 days'
       AND LOWER(username) <> LOWER($1)
     ORDER BY last_seen DESC
     LIMIT 300`,
    [myName],
  );
  res.json({ players: result.rows });
});

// POST /api/trade/offer — create a trade offer
router.post("/offer", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await ensureTable();
  const { senderName, recipientName, offerItems, requestItems } = req.body as {
    senderName: string; recipientName: string;
    offerItems: Array<{ key: string; label: string; emoji: string; qty: number; rarity: string; color: string; category: string }>;
    requestItems?: Array<{ key: string; label: string; emoji: string; qty: number; rarity: string; color: string; category: string }>;
  };
  if (!senderName?.trim() || !recipientName?.trim()) {
    res.status(400).json({ error: "senderName and recipientName are required" }); return;
  }
  if (senderName.toLowerCase() === recipientName.toLowerCase()) {
    res.status(400).json({ error: "You cannot trade with yourself" }); return;
  }
  if (!offerItems?.length) {
    res.status(400).json({ error: "You must offer at least one item" }); return;
  }
  const recipientRow = await pool.query(
    `SELECT user_id FROM player_stats WHERE LOWER(username) = LOWER($1)`,
    [recipientName.trim()],
  );
  if (recipientRow.rows.length === 0) {
    res.status(404).json({ error: `Player '${recipientName}' not found` }); return;
  }
  const pendingCount = await pool.query(
    `SELECT COUNT(*) FROM trade_offers WHERE sender_id = $1 AND status = 'pending' AND expires_at > NOW()`,
    [auth.userId],
  );
  if (parseInt(pendingCount.rows[0].count, 10) >= 5) {
    res.status(400).json({ error: "You can have at most 5 pending outgoing trade offers" }); return;
  }
  const result = await pool.query(
    `INSERT INTO trade_offers (sender_id, sender_name, recipient_name, offer_items, request_items)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [auth.userId, senderName.trim(), recipientName.trim(),
     JSON.stringify(offerItems), JSON.stringify(requestItems ?? [])],
  );
  res.json({ ok: true, id: result.rows[0].id });
});

// GET /api/trade/offers — inbox + outbox for current player
router.get("/offers", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await ensureTable();
  const meRow = await pool.query(`SELECT username FROM player_stats WHERE user_id = $1`, [auth.userId]);
  const myName: string = meRow.rows[0]?.username ?? "";
  if (!myName) { res.json({ inbox: [], outbox: [] }); return; }
  const [inbox, outbox] = await Promise.all([
    pool.query(
      `SELECT id, sender_id, sender_name, recipient_name, offer_items, request_items, status, created_at, expires_at
       FROM trade_offers
       WHERE LOWER(recipient_name) = LOWER($1) AND status = 'pending' AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 20`,
      [myName],
    ),
    pool.query(
      `SELECT id, sender_id, sender_name, recipient_name, offer_items, request_items, status, created_at, expires_at
       FROM trade_offers
       WHERE sender_id = $1 AND status = 'pending' AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 20`,
      [auth.userId],
    ),
  ]);
  res.json({ inbox: inbox.rows, outbox: outbox.rows });
});

// POST /api/trade/accept/:id — recipient accepts the offer
router.post("/accept/:id", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await ensureTable();
  const tradeId = parseInt(req.params.id ?? "", 10);
  if (!Number.isFinite(tradeId)) { res.status(400).json({ error: "Invalid trade id" }); return; }
  const { recipientName } = req.body as { recipientName: string };
  const offerRow = await pool.query(
    `SELECT * FROM trade_offers WHERE id = $1 AND status = 'pending' AND expires_at > NOW()`,
    [tradeId],
  );
  if (offerRow.rows.length === 0) { res.status(404).json({ error: "Trade offer not found or expired" }); return; }
  const offer = offerRow.rows[0];
  if (offer.recipient_name.toLowerCase() !== (recipientName ?? "").toLowerCase()) {
    res.status(403).json({ error: "This offer is not for you" }); return;
  }
  await pool.query(`UPDATE trade_offers SET status = 'accepted', resolved_at = NOW() WHERE id = $1`, [tradeId]);
  // Receipt: recipient gets the offered items
  if (offer.offer_items?.length) {
    await pool.query(
      `INSERT INTO trade_receipts (trade_offer_id, recipient_name, items) VALUES ($1, $2, $3)`,
      [tradeId, offer.recipient_name, JSON.stringify(offer.offer_items)],
    );
  }
  // Receipt: sender gets the requested items (what recipient is paying)
  if (offer.request_items?.length) {
    await pool.query(
      `INSERT INTO trade_receipts (trade_offer_id, recipient_name, items) VALUES ($1, $2, $3)`,
      [tradeId, offer.sender_name, JSON.stringify(offer.request_items)],
    );
  }
  res.json({ ok: true });
});

// POST /api/trade/decline/:id — recipient declines
router.post("/decline/:id", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await ensureTable();
  const tradeId = parseInt(req.params.id ?? "", 10);
  const { recipientName } = req.body as { recipientName: string };
  const offerRow = await pool.query(`SELECT * FROM trade_offers WHERE id = $1 AND status = 'pending'`, [tradeId]);
  if (offerRow.rows.length === 0) { res.status(404).json({ error: "Trade offer not found" }); return; }
  const offer = offerRow.rows[0];
  if (offer.recipient_name.toLowerCase() !== (recipientName ?? "").toLowerCase()) {
    res.status(403).json({ error: "This offer is not for you" }); return;
  }
  await pool.query(`UPDATE trade_offers SET status = 'declined', resolved_at = NOW() WHERE id = $1`, [tradeId]);
  // Return offered items to sender
  if (offer.offer_items?.length) {
    await pool.query(
      `INSERT INTO trade_receipts (trade_offer_id, recipient_name, items) VALUES ($1, $2, $3)`,
      [tradeId, offer.sender_name, JSON.stringify(offer.offer_items)],
    );
  }
  res.json({ ok: true });
});

// DELETE /api/trade/cancel/:id — sender cancels their own offer
router.delete("/cancel/:id", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await ensureTable();
  const tradeId = parseInt(req.params.id ?? "", 10);
  const offerRow = await pool.query(
    `SELECT * FROM trade_offers WHERE id = $1 AND sender_id = $2 AND status = 'pending'`,
    [tradeId, auth.userId],
  );
  if (offerRow.rows.length === 0) { res.status(404).json({ error: "Trade offer not found or already resolved" }); return; }
  const offer = offerRow.rows[0];
  await pool.query(`UPDATE trade_offers SET status = 'cancelled', resolved_at = NOW() WHERE id = $1`, [tradeId]);
  // Return offered items to sender
  if (offer.offer_items?.length) {
    await pool.query(
      `INSERT INTO trade_receipts (trade_offer_id, recipient_name, items) VALUES ($1, $2, $3)`,
      [tradeId, offer.sender_name, JSON.stringify(offer.offer_items)],
    );
  }
  res.json({ ok: true });
});

// GET /api/trade/receipts — unclaimed receipts for current player
router.get("/receipts", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await ensureTable();
  const meRow = await pool.query(`SELECT username FROM player_stats WHERE user_id = $1`, [auth.userId]);
  const myName: string = meRow.rows[0]?.username ?? "";
  if (!myName) { res.json({ receipts: [] }); return; }
  const result = await pool.query(
    `SELECT r.id, r.trade_offer_id, r.items, r.created_at,
            t.sender_name, t.recipient_name, t.status AS trade_status
     FROM trade_receipts r
     JOIN trade_offers t ON t.id = r.trade_offer_id
     WHERE LOWER(r.recipient_name) = LOWER($1) AND r.claimed = FALSE
     ORDER BY r.created_at DESC`,
    [myName],
  );
  res.json({ receipts: result.rows });
});

// POST /api/trade/receipts/claim — claim a receipt (add items to player's state)
router.post("/receipts/claim", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await ensureTable();
  const { receiptId, playerName } = req.body as { receiptId: number; playerName: string };
  if (!receiptId || !playerName) { res.status(400).json({ error: "receiptId and playerName required" }); return; }
  const row = await pool.query(
    `SELECT * FROM trade_receipts WHERE id = $1 AND LOWER(recipient_name) = LOWER($2) AND claimed = FALSE`,
    [receiptId, playerName],
  );
  if (row.rows.length === 0) { res.status(404).json({ error: "Receipt not found or already claimed" }); return; }
  await pool.query(`UPDATE trade_receipts SET claimed = TRUE WHERE id = $1`, [receiptId]);
  res.json({ ok: true, items: row.rows[0].items });
});

export default router;
