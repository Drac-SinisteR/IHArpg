import { Router } from "express";
import { getAuth } from "@clerk/express";
import { pool } from "../lib/db";
import { getWhopClient } from "../lib/whopClient";

const router = Router();

const PLANS: Record<string, { gems: number; label: string }> = {
  [process.env.WHOP_PLAN_10_GEMS  ?? "plan_KoYlIAgIS4SFo"]: { gems: 10,  label: "10 Gems"  },
  [process.env.WHOP_PLAN_120_GEMS ?? "plan_MohilPSHCXWmP"]: { gems: 120, label: "120 Gems" },
};

// POST /api/whop/checkout — create a Whop checkout session and return the URL
router.post("/checkout", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { planId, redirectUrl } = req.body as { planId?: string; redirectUrl?: string };
  if (!planId || !PLANS[planId]) { res.status(400).json({ error: "Invalid planId" }); return; }

  const whop = await getWhopClient();
  const config = await (whop as any).checkoutConfigurations.create({
    plan_id: planId,
    redirect_url: redirectUrl ?? `${req.headers.origin ?? ""}/dungeon-quest/`,
  });

  res.json({ checkoutUrl: config.purchase_url, gems: PLANS[planId].gems });
});

// POST /api/whop/verify — verify a completed Whop payment and credit gems
router.post("/verify", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { checkoutId, playerName } = req.body as { checkoutId?: string; playerName?: string };
  if (!checkoutId) { res.status(400).json({ error: "checkoutId required" }); return; }

  // Idempotency: skip if already processed
  const existing = await pool.query(
    `SELECT id FROM gem_purchases WHERE checkout_id = $1`,
    [checkoutId],
  );
  if (existing.rows.length > 0) {
    const userGems = await pool.query(
      `SELECT gems FROM gem_balances WHERE user_id = $1`,
      [auth.userId],
    );
    res.json({ ok: true, alreadyApplied: true, gems: userGems.rows[0]?.gems ?? 0 });
    return;
  }

  // Look up the checkout config to find which plan was purchased
  const whop = await getWhopClient();
  let checkoutConfig: any;
  try {
    checkoutConfig = await (whop as any).checkoutConfigurations.retrieve({ id: checkoutId });
  } catch {
    res.status(400).json({ error: "Checkout not found" }); return;
  }

  const planId = checkoutConfig?.plan?.id ?? checkoutConfig?.plan_id;
  const planInfo = planId ? PLANS[planId] : null;
  if (!planInfo) { res.status(400).json({ error: "No matching plan" }); return; }

  // Verify a payment actually succeeded for this checkout
  const paymentsRes = await (whop as any).payments.list({
    company_id: process.env.WHOP_COMPANY_ID,
  });
  const payments: any[] = paymentsRes?.data ?? [];
  const paid = payments.find(
    (p: any) => p.checkout_id === checkoutId && p.status === "paid",
  );
  if (!paid) { res.status(402).json({ error: "Payment not confirmed yet" }); return; }

  const gems = planInfo.gems;

  await pool.query(
    `INSERT INTO gem_purchases (user_id, checkout_id, plan_id, gems_granted, player_name)
     VALUES ($1, $2, $3, $4, $5)`,
    [auth.userId, checkoutId, planId, gems, playerName ?? null],
  );

  await pool.query(
    `INSERT INTO gem_balances (user_id, gems)
     VALUES ($1, $2)
     ON CONFLICT (user_id) DO UPDATE SET gems = gem_balances.gems + EXCLUDED.gems`,
    [auth.userId, gems],
  );

  const newBalance = await pool.query(
    `SELECT gems FROM gem_balances WHERE user_id = $1`,
    [auth.userId],
  );

  res.json({ ok: true, gemsGranted: gems, gems: newBalance.rows[0]?.gems ?? gems });
});

// GET /api/whop/purchase-log — dev-only: recent gem purchases across all players
const DEV_PLAYER_NAMES = new Set(["1ManMonsteR", "DracSinisteR", "SilverDragoN"]);
router.get("/purchase-log", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const playerName = (req.query.playerName as string) ?? "";
  if (!DEV_PLAYER_NAMES.has(playerName)) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const rows = await pool.query(
    `SELECT player_name, gems_granted, plan_id, created_at
     FROM gem_purchases
     ORDER BY created_at DESC
     LIMIT 100`,
  );

  res.json({ purchases: rows.rows });
});

// GET /api/whop/gems — get the current player's gem balance + bonus allocations
router.get("/gems", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const [balRow, bonusRows] = await Promise.all([
    pool.query(`SELECT gems FROM gem_balances WHERE user_id = $1`, [auth.userId]),
    pool.query(`SELECT bonus_key, gems_spent FROM gem_bonus_allocations WHERE user_id = $1`, [auth.userId]),
  ]);

  const gems = balRow.rows[0]?.gems ?? 0;
  const bonuses: Record<string, number> = {};
  for (const row of bonusRows.rows) bonuses[row.bonus_key] = Number(row.gems_spent);

  res.json({ gems, bonuses });
});

// POST /api/whop/spend — spend gems on a bonus (1% per 10 gems, max 200%)
router.post("/spend", async (req, res): Promise<void> => {
  const auth = getAuth(req);
  if (!auth?.userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { bonusKey, amount, boundAmount = 0 } = req.body as { bonusKey?: string; amount?: number; boundAmount?: number };
  if (!bonusKey || !amount || amount <= 0) { res.status(400).json({ error: "bonusKey and amount required" }); return; }
  if (amount % 10 !== 0) { res.status(400).json({ error: "amount must be a multiple of 10" }); return; }
  if (boundAmount < 0 || boundAmount > amount) { res.status(400).json({ error: "Invalid boundAmount" }); return; }
  const premiumAmount = amount - boundAmount;

  const VALID_KEYS = new Set([
    "atk","def","hp","gold","xp",
    "forest","mountain","quarry","fishing",
    "double_hit","crit_dmg","drop_chance","agility",
    "crafting_xp","gathering_xp","overflow_xp",
  ]);
  if (!VALID_KEYS.has(bonusKey)) { res.status(400).json({ error: "Invalid bonusKey" }); return; }

  await pool.query("BEGIN");
  try {
    const existingRow = await pool.query(
      `SELECT gems_spent FROM gem_bonus_allocations WHERE user_id = $1 AND bonus_key = $2 FOR UPDATE`,
      [auth.userId, bonusKey],
    );
    const currentSpent = existingRow.rows[0]?.gems_spent ?? 0;
    const MAX_GEMS_PER_BONUS = 2000; // 200 levels × 10 gems = 2000
    if (currentSpent + amount > MAX_GEMS_PER_BONUS) {
      await pool.query("ROLLBACK");
      res.status(400).json({ error: "Max bonus reached (200%)" }); return;
    }

    // Only deduct premium gems from the server balance; bound gems are client-tracked
    if (premiumAmount > 0) {
      const balRow = await pool.query(
        `SELECT gems FROM gem_balances WHERE user_id = $1 FOR UPDATE`,
        [auth.userId],
      );
      const currentGems = balRow.rows[0]?.gems ?? 0;
      if (currentGems < premiumAmount) {
        await pool.query("ROLLBACK");
        res.status(402).json({ error: "Insufficient premium gems" }); return;
      }
      await pool.query(
        `UPDATE gem_balances SET gems = gems - $1 WHERE user_id = $2`,
        [premiumAmount, auth.userId],
      );
    }

    await pool.query(
      `INSERT INTO gem_bonus_allocations (user_id, bonus_key, gems_spent)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, bonus_key) DO UPDATE SET gems_spent = gem_bonus_allocations.gems_spent + EXCLUDED.gems_spent`,
      [auth.userId, bonusKey, amount],
    );

    await pool.query("COMMIT");

    const [newBal, newBonus] = await Promise.all([
      pool.query(`SELECT gems FROM gem_balances WHERE user_id = $1`, [auth.userId]),
      pool.query(`SELECT bonus_key, gems_spent FROM gem_bonus_allocations WHERE user_id = $1`, [auth.userId]),
    ]);
    const bonuses: Record<string, number> = {};
    for (const row of newBonus.rows) bonuses[row.bonus_key] = Number(row.gems_spent);

    res.json({ ok: true, gems: newBal.rows[0]?.gems ?? 0, bonuses });
  } catch (e) {
    await pool.query("ROLLBACK");
    throw e;
  }
});

export default router;
