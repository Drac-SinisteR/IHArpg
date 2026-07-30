import { Router } from "express";

const router = Router();

const GATHER_EVENT_DURATION_MS = 6 * 60 * 60 * 1000; // 6 hours

export interface GatherEventState {
  active: boolean;
  name: string;
  description: string;
  critChance: number;   // absolute crit probability, e.g. 0.50 = 50%
  omegaChance: number;  // absolute omega probability, e.g. 0.25 = 25%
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
    critChance: 0.50,
    omegaChance: 0.25,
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
