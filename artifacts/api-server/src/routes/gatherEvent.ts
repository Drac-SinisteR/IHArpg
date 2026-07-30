import { Router } from "express";

const router = Router();

const GATHER_EVENT_DURATION_MS = 6 * 60 * 60 * 1000; // 6 hours

export interface GatherEventState {
  active: boolean;
  name: string;
  description: string;
  critBonus: number;   // additive multiplier on crit chance, e.g. 0.5 = +50%
  omegaBonus: number;  // additive multiplier on omega chance, e.g. 0.5 = +50%
  remainingMs: number;
  expiresAt: number;
}

// Start the event immediately on server boot for 6 hours
let event: { expiresAt: number } = {
  expiresAt: Date.now() + GATHER_EVENT_DURATION_MS,
};

// GET /api/gather-event/active
router.get("/active", (_req, res) => {
  const now = Date.now();
  const remainingMs = Math.max(0, event.expiresAt - now);
  const active = remainingMs > 0;
  res.json({
    active,
    name: "Testing Event",
    description: "+50% Crit & Omega chance while gathering",
    critBonus: 0.5,
    omegaBonus: 0.5,
    remainingMs,
    expiresAt: event.expiresAt,
  } satisfies GatherEventState);
});

// POST /api/gather-event/reset  (admin convenience — restarts the 6-hour window)
router.post("/reset", (_req, res) => {
  event = { expiresAt: Date.now() + GATHER_EVENT_DURATION_MS };
  res.json({ ok: true, expiresAt: event.expiresAt });
});

export default router;
