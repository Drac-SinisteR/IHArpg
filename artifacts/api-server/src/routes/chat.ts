import { Router } from "express";
import { pool } from "../lib/db";

const router = Router();
const MAX_PUBLIC = 50;
const MAX_WHISPERS = 100;
const MAX_LEN = 200;

let tableReady = false;
async function ensureTable() {
  if (tableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS chat_messages (
      id         SERIAL PRIMARY KEY,
      username   VARCHAR(30) NOT NULL,
      message    VARCHAR(200) NOT NULL,
      recipient  VARCHAR(30),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  // Migration: add recipient column if this is an existing table
  await pool.query(`
    ALTER TABLE chat_messages ADD COLUMN IF NOT EXISTS recipient VARCHAR(30)
  `);
  tableReady = true;
}

// GET /api/chat?username=X — public messages + whispers for X
router.get("/", async (req, res): Promise<void> => {
  await ensureTable();
  const username = ((req.query.username as string) ?? "").trim();

  const result = username
    ? await pool.query(
        `SELECT id, username, message, recipient, created_at
         FROM chat_messages
         WHERE recipient IS NULL
            OR LOWER(username)  = LOWER($1)
            OR LOWER(recipient) = LOWER($1)
         ORDER BY id ASC`,
        [username],
      )
    : await pool.query(
        `SELECT id, username, message, recipient, created_at
         FROM chat_messages
         WHERE recipient IS NULL
         ORDER BY id ASC`,
      );

  res.json({ messages: result.rows });
});

// GET /api/chat/whispers?username=X — all whispers involving X (for Chat Log tab)
router.get("/whispers", async (req, res): Promise<void> => {
  await ensureTable();
  const username = ((req.query.username as string) ?? "").trim();
  if (!username) { res.status(400).json({ error: "username required" }); return; }

  const result = await pool.query(
    `SELECT id, username, message, recipient, created_at
     FROM chat_messages
     WHERE recipient IS NOT NULL
       AND (LOWER(username) = LOWER($1) OR LOWER(recipient) = LOWER($1))
     ORDER BY id DESC
     LIMIT $2`,
    [username, MAX_WHISPERS],
  );
  res.json({ whispers: result.rows.reverse() });
});

// POST /api/chat — send public message or whisper
router.post("/", async (req, res): Promise<void> => {
  const { username, message, recipient } = req.body as {
    username?: string; message?: string; recipient?: string;
  };
  if (!username || typeof username !== "string" || !username.trim()) {
    res.status(400).json({ error: "username required" }); return;
  }
  if (!message || typeof message !== "string" || !message.trim()) {
    res.status(400).json({ error: "message required" }); return;
  }
  const text = message.trim().slice(0, MAX_LEN);
  const user = username.trim().slice(0, 30);
  const rcpt = recipient ? recipient.trim().slice(0, 30) : null;

  await ensureTable();
  await pool.query(
    `INSERT INTO chat_messages (username, message, recipient) VALUES ($1, $2, $3)`,
    [user, text, rcpt],
  );

  // Prune public messages only (keep whispers forever up to MAX_WHISPERS per user)
  if (!rcpt) {
    await pool.query(
      `DELETE FROM chat_messages
       WHERE recipient IS NULL
         AND id NOT IN (
           SELECT id FROM chat_messages
           WHERE recipient IS NULL
           ORDER BY id DESC LIMIT $1
         )`,
      [MAX_PUBLIC],
    );
  }

  res.json({ ok: true });
});

export default router;
