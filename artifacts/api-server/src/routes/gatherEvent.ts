import { Router } from "express";

const router = Router();

// Scheduled window — 2026-07-30 1:15pm EDT (17:15 UTC) for 6 hours
const EVENT_START_MS  = new Date('2026-07-30T17:15:00.000Z').getTime();
const EVENT_EXPIRE_MS = EVENT_START_MS + 6 * 60 * 60 * 1000;

export interface GatherEventState {
  active: boolean;
  name: string;
  description: string;
  critChance: number;   // absolute crit probability, e.g. 0.50 = 50%
  omegaChance: number;  // absolute omega probability, e.g. 0.25 = 25%
  remainingMs: number;
  expiresAt: number;
}

// GET /api/gather-event/active
router.get("/active", (_req, res) => {
  const now = Date.now();
  const active = now >= EVENT_START_MS && now < EVENT_EXPIRE_MS;
  const remainingMs = active ? Math.max(0, EVENT_EXPIRE_MS - now) : 0;
  res.json({
    active,
    name: "Testing Event",
    description: "+50% Crit & Omega chance while gathering",
    critChance: 0.50,
    omegaChance: 0.25,
    remainingMs,
    expiresAt: EVENT_EXPIRE_MS,
  } satisfies GatherEventState);
});

export default router;
