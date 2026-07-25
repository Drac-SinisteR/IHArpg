function getETHour(): { hour: number; minute: number; second: number } {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const get = (type: string) => parseInt(parts.find(p => p.type === type)?.value ?? '0', 10);
  let hour = get('hour');
  if (hour === 24) hour = 0;
  return { hour, minute: get('minute'), second: get('second') };
}

function fmtCountdown(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  if (m > 0) return `${m}m ${String(sec).padStart(2, '0')}s`;
  return `${sec}s`;
}

// ── 150-hour Meadow Testing Event ─────────────────────────────────────────────
// All players get Meadow access from Jul 25 2026 00:00 UTC for 150 hours.
// End time: Jul 31 2026 06:00 UTC. Change MEADOW_TEST_EVENT_END to extend/end.
const MEADOW_TEST_EVENT_START = new Date('2026-07-25T00:00:00Z').getTime();
const MEADOW_TEST_EVENT_END   = MEADOW_TEST_EVENT_START + 150 * 60 * 60 * 1000; // +150 h → 2026-07-31T06:00:00Z

function isMeadowTestEventActive(): boolean {
  const now = Date.now();
  return now >= MEADOW_TEST_EVENT_START && now < MEADOW_TEST_EVENT_END;
}

export function getMeadowTestEventInfo(): {
  active: boolean;
  endsIn: string;
  endsAtMs: number;
} {
  const active = isMeadowTestEventActive();
  const remainingMs = Math.max(0, MEADOW_TEST_EVENT_END - Date.now());
  return {
    active,
    endsIn: active ? fmtCountdown(remainingMs / 1000) : '',
    endsAtMs: MEADOW_TEST_EVENT_END,
  };
}
// ──────────────────────────────────────────────────────────────────────────────

// EVENT OVERRIDE — set true to open Meadow all day for all players (manual toggle)
const MEADOW_EVENT_OVERRIDE = false;

export function isMeadowWindowActive(): boolean {
  if (MEADOW_EVENT_OVERRIDE) return true;
  // 150-hour testing event takes precedence — Meadow open for everyone
  if (isMeadowTestEventActive()) return true;
  const { hour, minute, second } = getETHour();
  const totalSec = hour * 3600 + minute * 60 + second;
  const midnightStart = 0;
  const midnightEnd   = 2 * 3600;
  const noonStart     = 12 * 3600;
  const noonEnd       = 14 * 3600;
  return (totalSec >= midnightStart && totalSec < midnightEnd) ||
         (totalSec >= noonStart     && totalSec < noonEnd);
}

export function getMeadowWindowInfo(): {
  active: boolean;
  windowLabel: string;
  endsIn: string;
  startsIn: string;
  nextWindowLabel: string;
} {
  if (MEADOW_EVENT_OVERRIDE) {
    return {
      active: true,
      windowLabel: '🎉 All-Day Event',
      endsIn: '',
      startsIn: '',
      nextWindowLabel: '',
    };
  }

  // During the 150h test event the Meadow is always open
  if (isMeadowTestEventActive()) {
    const remainingSec = Math.max(0, (MEADOW_TEST_EVENT_END - Date.now()) / 1000);
    return {
      active: true,
      windowLabel: '🧪 Testing Event',
      endsIn: fmtCountdown(remainingSec),
      startsIn: '',
      nextWindowLabel: '',
    };
  }

  const { hour, minute, second } = getETHour();
  const totalSec = hour * 3600 + minute * 60 + second;

  const midnightStart = 0;
  const midnightEnd   = 2 * 3600;
  const noonStart     = 12 * 3600;
  const noonEnd       = 14 * 3600;

  const inMidnight = totalSec >= midnightStart && totalSec < midnightEnd;
  const inNoon     = totalSec >= noonStart     && totalSec < noonEnd;
  const active     = inMidnight || inNoon;

  if (active) {
    const secToEnd = inMidnight ? midnightEnd - totalSec : noonEnd - totalSec;
    return {
      active: true,
      windowLabel: inMidnight ? '12am – 2am ET' : '12pm – 2pm ET',
      endsIn: fmtCountdown(secToEnd),
      startsIn: '',
      nextWindowLabel: inMidnight ? '12pm – 2pm ET' : '12am – 2am ET (tomorrow)',
    };
  }

  let secToStart: number;
  let nextLabel: string;

  if (totalSec < noonStart) {
    secToStart = noonStart - totalSec;
    nextLabel  = '12pm – 2pm ET';
  } else if (totalSec < noonEnd) {
    secToStart = 0;
    nextLabel  = '12pm – 2pm ET';
  } else {
    secToStart = (86400 - totalSec) + midnightStart;
    nextLabel  = '12am – 2am ET (tomorrow)';
  }

  return {
    active: false,
    windowLabel: '',
    endsIn: '',
    startsIn: fmtCountdown(secToStart),
    nextWindowLabel: nextLabel,
  };
}
