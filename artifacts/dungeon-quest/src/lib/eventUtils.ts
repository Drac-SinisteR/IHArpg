function getETComponents(): { day: number; hour: number; minute: number; second: number } {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const get = (type: string) => parts.find(p => p.type === type)?.value ?? '0';
  const weekdayMap: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

  let hour = parseInt(get('hour'), 10);
  if (hour === 24) hour = 0;

  return {
    day: weekdayMap[get('weekday')] ?? 0,
    hour,
    minute: parseInt(get('minute'), 10),
    second: parseInt(get('second'), 10),
  };
}

const FRI_START_SEC = 17 * 3600;
const SUN_END_SEC   = 23 * 3600;

export function isEventActive(): boolean {
  const { day, hour, minute, second } = getETComponents();
  const sec = hour * 3600 + minute * 60 + second;
  if (day === 5 && sec >= FRI_START_SEC) return true;
  if (day === 6) return true;
  if (day === 0 && sec < SUN_END_SEC) return true;
  return false;
}

function fmtCountdown(totalSec: number): string {
  const s = Math.max(0, Math.round(totalSec));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (d > 0) return `${d}d ${h}h ${String(m).padStart(2, '0')}m`;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  if (m > 0) return `${m}m ${String(sec).padStart(2, '0')}s`;
  return `${sec}s`;
}

export function getEventCountdown(): { active: boolean; endsIn: string; startsIn: string } {
  const { day, hour, minute, second } = getETComponents();
  const totalSec = hour * 3600 + minute * 60 + second;
  const active = isEventActive();

  let endsIn = '';
  let startsIn = '';

  if (active) {
    let secToEnd: number;
    if (day === 5) {
      secToEnd = (86400 - totalSec) + 86400 + SUN_END_SEC;
    } else if (day === 6) {
      secToEnd = (86400 - totalSec) + SUN_END_SEC;
    } else {
      secToEnd = SUN_END_SEC - totalSec;
    }
    endsIn = fmtCountdown(secToEnd);
  } else {
    let secToStart: number;
    if (day === 5 && totalSec < FRI_START_SEC) {
      secToStart = FRI_START_SEC - totalSec;
    } else {
      let daysToFri = (5 - day + 7) % 7;
      if (daysToFri === 0) daysToFri = 7;
      secToStart = (86400 - totalSec) + (daysToFri - 1) * 86400 + FRI_START_SEC;
    }
    startsIn = fmtCountdown(secToStart);
  }

  return { active, endsIn, startsIn };
}

/** XP multiplier during the weekend event (1.75 = +75% XP). */
export const EVENT_XP_MULTIPLIER   = 1.75;
/** Gold multiplier during the weekend event (2.0 = +100% Gold). */
export const EVENT_GOLD_MULTIPLIER = 2.0;
