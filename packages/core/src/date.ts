/**
 * Asia/Baghdad date helpers. Iraq has used UTC+3 all year with no daylight saving since 2008,
 * so a fixed offset is exact and works the same on Hermes, V8 and Node.
 */
export const BAGHDAD_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

const pad = (n: number) => String(n).padStart(2, '0');

/** YYYY-MM-DD in Asia/Baghdad for a UTC timestamp. */
export function dayKey(ms: number): string {
  const d = new Date(ms + BAGHDAD_OFFSET_MS);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/** UTC ms of 00:00 Asia/Baghdad on the given day. */
export function dayStartMs(day: string): number {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d) - BAGHDAD_OFFSET_MS;
}

export function addDays(day: string, n: number): string {
  return dayKey(dayStartMs(day) + n * DAY + 1);
}

/** Whole days from a to b (b - a). */
export function dayDiff(a: string, b: string): number {
  return Math.round((dayStartMs(b) - dayStartMs(a)) / DAY);
}

/** 0 = Saturday … 6 = Friday (the Iraqi week). */
export function weekdayIndex(day: string): number {
  const js = new Date(dayStartMs(day) + BAGHDAD_OFFSET_MS).getUTCDay(); // 0 Sun..6 Sat
  return (js + 1) % 7;
}

/** Week id: the Saturday that starts the week containing `day`. */
export function weekId(day: string): string {
  return addDays(day, -weekdayIndex(day));
}

export function weekDays(day: string): string[] {
  const start = weekId(day);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

/** Days remaining in the leaderboard week (resets Saturday 00:00 Baghdad), counting today. */
export function daysLeftInWeek(day: string): number {
  return 7 - weekdayIndex(day);
}

/** Minutes since local midnight in Baghdad. */
export function minutesOfDay(ms: number): number {
  const d = new Date(ms + BAGHDAD_OFFSET_MS);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

/** Next UTC ms at which the Baghdad clock shows HH:MM. */
export function nextTimeOfDay(hhmm: string, now: number): number {
  const [h = 7, m = 0] = hhmm.split(':').map(Number);
  const today = dayKey(now);
  let at = dayStartMs(today) + (h * 60 + m) * 60 * 1000;
  if (at <= now) at += DAY;
  return at;
}

export const MINUTE = 60 * 1000;
export const DAY_MS = DAY;
