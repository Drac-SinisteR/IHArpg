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

// EVENT OVERRIDE — set true to open Meadow all day for all players
const MEADOW_EVENT_OVERRIDE = false;

export function isMeadowWindowActive(): boolean {
  if (MEADOW_EVENT_OVERRIDE) return true;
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
