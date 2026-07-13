import { Router } from "express";
import { pool } from "../lib/db";

const router = Router();
const MAX_MESSAGES = 50;
const MAX_LEN = 200;

let tableReady = false;
async function ensureTable() {
  if (tableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS chat_messages (
      id         SERIAL PRIMARY KEY,
      username   VARCHAR(30) NOT NULL,
      message    VARCHAR(200) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  tableReady = true;
}

router.get("/", async (_req, res): Promise<void> => {
  await ensureTable();
  const result = await pool.query(
    `SELECT id, username, message, created_at
     FROM chat_messages
     ORDER BY id ASC`
  );
  res.json({ messages: result.rows });
});

router.post("/", async (req, res): Promise<void> => {
  const { username, message } = req.body as { username?: string; message?: string };
  if (!username || typeof username !== "string" || !username.trim()) {
    res.status(400).json({ error: "username required" }); return;
  }
  if (!message || typeof message !== "string" || !message.trim()) {
    res.status(400).json({ error: "message required" }); return;
  }
  const text = message.trim().slice(0, MAX_LEN);
  const user = username.trim().slice(0, 30);

  await ensureTable();
  await pool.query(
    `INSERT INTO chat_messages (username, message) VALUES ($1, $2)`,
    [user, text],
  );
  // Keep only the newest MAX_MESSAGES rows
  await pool.query(
    `DELETE FROM chat_messages
     WHERE id NOT IN (
       SELECT id FROM chat_messages ORDER BY id DESC LIMIT $1
     )`,
    [MAX_MESSAGES],
  );
  res.json({ ok: true });
});

export default router;
