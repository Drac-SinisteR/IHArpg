import { Router } from "express";

const router = Router();

export interface GatherEventState {
  active: boolean;
  name: string;
  description: string;
  critChance: number;   // absolute crit probability, e.g. 0.50 = 50%
  omegaChance: number;  // absolute omega probability, e.g. 0.25 = 25%
  remainingMs: number;
  expiresAt: number;
}

/**
 * Recurring weekly event: Thursday Night Crit-Fit
 * Window: Thursday 7:00 pm ET → Friday 4:00 pm ET  (America/New_York)
 * In UTC during EDT (UTC-4): Thursday 23:00 → Friday 20:00  (21 hours)
 * In UTC during EST (UTC-5): Friday 00:00  → Friday 21:00  (21 hours)
 *
 * We convert "now" to America/New_York, check if we are between
 * Thursday 19:00 and Friday 16:00 ET, then compute the exact UTC
 * boundaries for this occurrence.
 */
function getCritFitWindow(): { start: number; end: number } | null {
  const now = Date.now();

  // Get current ET date/time components
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    year:   "numeric",
    month:  "2-digit",
    day:    "2-digit",
    hour:   "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = fmt.formatToParts(new Date(now));
  const p = (type: string) =>
    parseInt(parts.find(p => p.type === type)?.value ?? "0", 10);
  let etHour = p("hour");
  if (etHour === 24) etHour = 0;
  const etDay  = p("day");
  const etMonth = p("month") - 1;        // 0-based
  const etYear = p("year");
  const etWeekday = new Date(now).toLocaleString("en-US", {
    timeZone: "America/New_York",
    weekday: "long",
  }); // "Thursday", "Friday", etc.

  const isThursday = etWeekday === "Thursday";
  const isFriday   = etWeekday === "Friday";

  const inWindow =
    (isThursday && etHour >= 19) ||
    (isFriday   && etHour < 16);

  if (!inWindow) return null;

  // Find the Thursday start boundary in UTC.
  // Build the Thursday 19:00 ET date. If today is Friday, step back one day.
  let thursDate: Date;
  if (isThursday) {
    thursDate = new Date(etYear, etMonth, etDay, 19, 0, 0, 0);
  } else {
    // Friday — Thursday was yesterday
    const d = new Date(now);
    d.setDate(d.getDate() - 1);
    const fp = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts(d);
    const fp2 = (t: string) =>
      parseInt(fp.find(x => x.type === t)?.value ?? "0", 10);
    thursDate = new Date(fp2("year"), fp2("month") - 1, fp2("day"), 19, 0, 0, 0);
  }

  // thursDate is in LOCAL time of the server, which may not be ET.
  // Instead, build the ET timestamp via a fixed UTC offset.
  // Use the fact that we already know the ET offset from the Date object.
  const etOffsetMs = new Date(now).getTime() -
    new Date(
      new Date(now).toLocaleString("en-US", { timeZone: "America/New_York" })
    ).getTime();

  // Reconstruct start as: ET-local Thursday 19:00 → UTC
  const startLocal = new Date(
    isThursday
      ? etYear + "/" + String(etMonth + 1).padStart(2,"0") + "/" + String(etDay).padStart(2,"0") + " 19:00:00"
      : (() => {
          const d = new Date(now);
          d.setDate(d.getDate() - 1);
          const fp = new Intl.DateTimeFormat("en-US", {
            timeZone: "America/New_York",
            year: "numeric", month: "2-digit", day: "2-digit",
          }).format(d); // "MM/DD/YYYY"
          const [m, dy, y] = fp.split("/");
          return `${y}/${m}/${dy} 19:00:00`;
        })()
  );
  // startLocal is in browser/server local TZ; we need to correct to ET.
  // Simpler: just compute seconds from now to start/end using ET offset arithmetic.

  // Cleanest approach: use the known ET offset to get UTC timestamp.
  const startUTC = startLocal.getTime() + etOffsetMs;
  const endUTC   = startUTC + 21 * 60 * 60 * 1000; // +21 hours = Friday 16:00 ET

  return { start: startUTC, end: endUTC };
}

// GET /api/gather-event/active
router.get("/active", (_req, res) => {
  const now = Date.now();
  const window = getCritFitWindow();
  const active = window !== null && now >= window.start && now < window.end;
  const remainingMs = active && window ? Math.max(0, window.end - now) : 0;
  const expiresAt   = window ? window.end : 0;

  res.json({
    active,
    name: "Thursday Night Crit-Fit",
    description: "+50% Crit & +25% Omega chance while gathering",
    critChance: 0.50,
    omegaChance: 0.25,
    remainingMs,
    expiresAt,
  } satisfies GatherEventState);
});

export default router;
