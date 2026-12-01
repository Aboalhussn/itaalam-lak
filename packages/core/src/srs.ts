import type { Card, CardKind, CardSource } from './models';
import { DAY_MS, MINUTE, addDays, dayKey, dayStartMs } from './date';

export type Grade = 'again' | 'hard' | 'good' | 'easy';
export const GRADES: readonly Grade[] = ['again', 'hard', 'good', 'easy'] as const;

export const DEFAULT_EASE = 2.5;
const MIN_EASE = 1.3;
const DAY_MIN = 24 * 60;

/**
 * SM-2 style scheduling with four grades (SPEC §6):
 * again → 1 min; hard → 10 min / ×1.2; good → 1 day first, then ×ease (2.5);
 * easy → 4 days first, then ×ease×1.4 (≈×3.5).
 */
export function nextInterval(card: Pick<Card, 'intervalMin' | 'reps' | 'ease'>, grade: Grade): number {
  const { intervalMin, reps, ease } = card;
  switch (grade) {
    case 'again':
      return 1;
    case 'hard':
      return reps === 0 ? 10 : Math.max(10, Math.round(intervalMin * 1.2));
    case 'good':
      return reps === 0 || intervalMin < DAY_MIN ? DAY_MIN : Math.round(intervalMin * ease);
    case 'easy':
      return reps === 0 || intervalMin < DAY_MIN ? 4 * DAY_MIN : Math.round(intervalMin * ease * 1.4);
  }
}

export function review(card: Card, grade: Grade, now: number): Card {
  const intervalMin = nextInterval(card, grade);
  let ease = card.ease;
  if (grade === 'again') ease = Math.max(MIN_EASE, ease - 0.2);
  else if (grade === 'hard') ease = Math.max(MIN_EASE, ease - 0.15);
  else if (grade === 'easy') ease = ease + 0.15;
  return {
    ...card,
    ease,
    intervalMin,
    reps: grade === 'again' ? 0 : card.reps + 1,
    lapses: grade === 'again' ? card.lapses + 1 : card.lapses,
    due: now + intervalMin * MINUTE,
    lastReviewed: now,
  };
}

export function newCard(
  kind: CardKind,
  refId: string,
  source: CardSource,
  now: number,
  opts: { dueTomorrow?: boolean; storyId?: string } = {},
): Card {
  const due = opts.dueTomorrow === false ? now : dayStartMs(addDays(dayKey(now), 1));
  return {
    id: `${kind}:${refId}`,
    kind,
    refId,
    source,
    ...(opts.storyId ? { storyId: opts.storyId } : {}),
    ease: DEFAULT_EASE,
    intervalMin: 0,
    reps: 0,
    lapses: 0,
    due,
    lastReviewed: null,
    createdAt: now,
  };
}

/** Cards due by the end of the Baghdad day containing `now`, oldest first. */
export function dueCards(cards: Record<string, Card>, now: number): Card[] {
  const endOfDay = dayStartMs(dayKey(now)) + DAY_MS;
  return Object.values(cards)
    .filter((c) => c.due < endOfDay)
    .sort((a, b) => a.due - b.due);
}

/** 1–5 strength dots from the current interval (SRS stage). */
export function strength(card: Pick<Card, 'intervalMin' | 'reps'>): number {
  const d = card.intervalMin / DAY_MIN;
  if (d >= 60) return 5;
  if (d >= 21) return 4;
  if (d >= 7) return 3;
  if (d >= 3) return 2;
  return 1;
}

export function isHard(card: Card): boolean {
  return card.lapses >= 2 || card.ease < 2.1;
}

/** Human label for an interval, Iraqi Arabic, matching the Review design. */
export function intervalLabel(minutes: number): string {
  if (minutes < 2) return 'بعد دقيقة';
  if (minutes < 60) return `بعد ${minutes} د`;
  if (minutes < DAY_MIN) return `بعد ${Math.round(minutes / 60)} س`;
  const days = Math.round(minutes / DAY_MIN);
  if (days === 1) return 'باچر';
  if (days === 2) return 'بعد يومين';
  if (days <= 10) return `بعد ${days} أيام`;
  if (days < 30) return `بعد ${days} يوم`;
  const months = Math.round(days / 30);
  return months <= 1 ? 'بعد شهر' : `بعد ${months} أشهر`;
}
