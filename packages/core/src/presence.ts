import type { Progress, Streak } from './models';
import { addDays, dayDiff, dayStartMs, dayKey } from './date';
import { liveStreak } from './gamification';

/* ---------- Streak flame ---------- */
export type FlameTier = 0 | 1 | 2 | 3 | 4 | 5;

/** Tier boundaries from assets/brand/README.md: 0 | 1–6 | 7–29 | 30–99 | 100–364 | 365+. */
export function tierForDays(days: number): FlameTier {
  if (days >= 365) return 5;
  if (days >= 100) return 4;
  if (days >= 30) return 3;
  if (days >= 7) return 2;
  if (days >= 1) return 1;
  return 0;
}

/** Flame for the live streak shown today (a lapsed streak is t0; the weekly freeze keeps it alive). */
export function flameTier(streak: Streak, today: string): FlameTier {
  return tierForDays(liveStreak(streak, today));
}

/** Milestones that are celebrated: 7, 30, 100 and 365 days. Returns the new tier, or null. */
export function tierUp(before: number, after: number): FlameTier | null {
  const a = tierForDays(before);
  const b = tierForDays(after);
  return b > a && b >= 2 ? b : null;
}

/* ---------- App icon by absence ---------- */
export type IconState = 'sunrise' | 'sunset' | 'moon' | 'sleep';
export const ICON_STATES: readonly IconState[] = ['sunrise', 'sunset', 'moon', 'sleep'] as const;

/** Last day (Asia/Baghdad) with a completed lesson, or null if none yet. */
export function lastLessonDay(progress: Pick<Progress, 'lessonDays' | 'streak'>): string | null {
  const days = [...progress.lessonDays, ...(progress.streak.lastDay ? [progress.streak.lastDay] : [])];
  return days.length ? days.reduce((a, b) => (a > b ? a : b)) : null;
}

/**
 * Whole days since the last completed lesson, in Asia/Baghdad.
 * A learner who has never finished a lesson counts as 0 (a fresh start is a sunrise, not a sleeping icon).
 */
export function daysAway(progress: Pick<Progress, 'lessonDays' | 'streak'>, today: string): number {
  const last = lastLessonDay(progress);
  return last ? Math.max(0, dayDiff(last, today)) : 0;
}

/** sunrise 0–1 · sunset 2 · moon 3–6 · sleep 7+. */
export function iconState(away: number): IconState {
  if (away >= 7) return 'sleep';
  if (away >= 3) return 'moon';
  if (away === 2) return 'sunset';
  return 'sunrise';
}

/** Adaptive-icon background colours from assets/brand/README.md. */
export const ICON_STATE_BG: Record<IconState, string> = {
  sunrise: '#0B0558',
  sunset: '#2B1A5E',
  moon: '#08043D',
  sleep: '#05032A',
};

export const SUNSET_WARNING_TIME = '20:00';

/**
 * When to warn that the icon is about to turn to sunset: the evening of the day after the last lesson
 * (end of day 1 with no lesson). Null if there is no lesson yet or that moment has passed.
 */
export function sunsetWarningAt(progress: Pick<Progress, 'lessonDays' | 'streak'>, now: number, hhmm = SUNSET_WARNING_TIME): number | null {
  const last = lastLessonDay(progress);
  if (!last) return null;
  const [h = 20, m = 0] = hhmm.split(':').map(Number);
  const at = dayStartMs(addDays(last, 1)) + (h * 60 + m) * 60_000;
  return at > now ? at : null;
}

/** True during day 1 of absence: today's evening reminder should use the sunset wording. */
export function sunsetIsNext(progress: Pick<Progress, 'lessonDays' | 'streak'>, now: number): boolean {
  return lastLessonDay(progress) !== null && daysAway(progress, dayKey(now)) === 1;
}
