import { describe, expect, it } from 'vitest';
import {
  completeDay,
  createInitialState,
  daysAway,
  flameTier,
  iconState,
  sunsetIsNext,
  sunsetWarningAt,
  tierForDays,
  tierUp,
  dayStartMs,
  finishLesson,
  ensureSession,
  type Streak,
} from '../src';
import { catalog } from './fixture';

const st = (current: number, lastDay: string | null, freezeWeek: string | null = null): Streak => ({ current, best: current, lastDay, freezeWeek });

describe('flameTier', () => {
  it.each([
    [0, 0], [1, 1], [6, 1], [7, 2], [29, 2], [30, 3], [99, 3], [100, 4], [364, 4], [365, 5], [1000, 5],
  ])('%i days → t%i', (days, tier) => {
    expect(tierForDays(days)).toBe(tier);
    expect(flameTier(st(days, days ? '2026-12-01' : null), '2026-12-01')).toBe(tier);
  });
  it('uses the live streak: yesterday still counts, a lapsed streak is t0', () => {
    expect(flameTier(st(30, '2026-11-30'), '2026-12-01')).toBe(3);
    expect(flameTier(st(30, '2026-11-27'), '2026-12-01')).toBe(0);
  });
  it('the weekly freeze keeps the flame for one missed day', () => {
    // Last lesson Sunday 29th, missed Monday 30th, today Tuesday 1st (week starts Saturday 28th).
    expect(flameTier(st(7, '2026-11-29'), '2026-12-01')).toBe(2);
    // Freeze already used this week → the flame goes out.
    expect(flameTier(st(7, '2026-11-29', '2026-11-28'), '2026-12-01')).toBe(0);
  });
});

describe('tierUp', () => {
  it('celebrates crossing 7, 30, 100 and 365 only', () => {
    expect(tierUp(6, 7)).toBe(2);
    expect(tierUp(29, 30)).toBe(3);
    expect(tierUp(99, 100)).toBe(4);
    expect(tierUp(364, 365)).toBe(5);
    expect(tierUp(0, 1)).toBeNull();
    expect(tierUp(7, 8)).toBeNull();
    expect(tierUp(30, 30)).toBeNull();
    expect(tierUp(5, 6)).toBeNull();
  });
  it('a freeze-saved day can still cross a milestone', () => {
    const before = st(6, '2026-11-29');
    const after = completeDay(before, '2026-12-01'); // missed the 30th, freeze used
    expect(after.current).toBe(7);
    expect(tierUp(6, after.current)).toBe(2);
  });
});

describe('daysAway and iconState', () => {
  const p = (days: string[]) => ({ lessonDays: days, streak: st(days.length, days.at(-1) ?? null) });
  it('counts whole Baghdad days since the last lesson', () => {
    expect(daysAway(p([]), '2026-12-01')).toBe(0);
    expect(daysAway(p(['2026-12-01']), '2026-12-01')).toBe(0);
    expect(daysAway(p(['2026-11-25', '2026-11-30']), '2026-12-01')).toBe(1);
    expect(daysAway(p(['2026-11-24']), '2026-12-01')).toBe(7);
  });
  it.each([
    [0, 'sunrise'], [1, 'sunrise'], [2, 'sunset'], [3, 'moon'], [6, 'moon'], [7, 'sleep'], [40, 'sleep'],
  ] as const)('%i days away → %s', (away, state) => {
    expect(iconState(away)).toBe(state);
  });
  it('day boundaries follow Asia/Baghdad, not UTC', () => {
    const progress = p(['2026-11-30']);
    // 23:30 Baghdad on 1 Dec is 20:30 UTC: still day 1 (sunrise); 00:30 Baghdad on 2 Dec is day 2 (sunset).
    expect(iconState(daysAway(progress, '2026-12-01'))).toBe('sunrise');
    expect(iconState(daysAway(progress, '2026-12-02'))).toBe('sunset');
  });
  it('warns on the evening before the sunset', () => {
    const progress = p(['2026-11-30']);
    const at = sunsetWarningAt(progress, dayStartMs('2026-12-01'));
    expect(at).toBe(dayStartMs('2026-12-01') + 20 * 3600_000);
    expect(sunsetWarningAt(progress, at! + 1)).toBeNull();
    expect(sunsetIsNext(progress, dayStartMs('2026-12-01') + 1)).toBe(true);
    expect(sunsetIsNext(progress, dayStartMs('2026-11-30') + 1)).toBe(false);
  });
  it('finishing a lesson brings the icon back to sunrise and records the streak before', () => {
    const NOW = dayStartMs('2026-12-05') + 9 * 3600_000;
    let s = createInitialState(NOW, 'd');
    s.progress.lessonDays = ['2026-11-30'];
    s.progress.streak = st(6, '2026-11-30');
    expect(iconState(daysAway(s.progress, '2026-12-05'))).toBe('moon');
    s = ensureSession(s, catalog, NOW);
    s = finishLesson(s, catalog, NOW).state;
    expect(iconState(daysAway(s.progress, '2026-12-05'))).toBe('sunrise');
    expect(s.session!.streakBefore).toBe(0);
  });
});
