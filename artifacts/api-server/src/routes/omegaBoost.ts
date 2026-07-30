import { Router } from "express";

const router = Router();

const OMEGA_BOOST_DURATION_MS = 5 * 60 * 1000; // 5 min per stack

interface OmegaBoostState {
  stacks: number;
  expiresAt: number;
  lastTriggeredBy: string;
  lastNode: string;
}

let boost: OmegaBoostState = {
  stacks: 0,
  expiresAt: 0,
  lastTriggeredBy: "",
  lastNode: "",
};

// POST /api/omega-boost/trigger
// Called by any client that rolls an omega gather. No auth required —
// the omega roll itself is client-side and the payload is non-sensitive.
router.post("/trigger", (req, res) => {
  const { triggeredBy = "A player", node = "a node" } = req.body as {
    triggeredBy?: string;
    node?: string;
  };
  const now = Date.now();
  if (boost.expiresAt <= now) {
    // Fresh boost — first stack
    boost = {
      stacks: 1,
      expiresAt: now + OMEGA_BOOST_DURATION_MS,
      lastTriggeredBy: triggeredBy,
      lastNode: node,
    };
  } else {
    // Already active — add another 5 min and increment stack count
    boost = {
      stacks: boost.stacks + 1,
      expiresAt: boost.expiresAt + OMEGA_BOOST_DURATION_MS,
      lastTriggeredBy: triggeredBy,
      lastNode: node,
    };
  }
  res.json({ ok: true, stacks: boost.stacks, expiresAt: boost.expiresAt });
});

// GET /api/omega-boost/active
router.get("/active", (_req, res) => {
  const now = Date.now();
  const remainingMs = Math.max(0, boost.expiresAt - now);
  res.json({
    active: remainingMs > 0,
    stacks: remainingMs > 0 ? boost.stacks : 0,
    remainingMs,
    lastTriggeredBy: boost.lastTriggeredBy,
    lastNode: boost.lastNode,
  });
});

export default router;
