import type { AppState, Catalog, ExplainMode, Level, Progress, Streak } from './models';
import { LEVELS } from './models';
import { addDays, dayDiff, weekDays, weekId } from './date';

export const XP = {
  review: 2,
  newWord: 3,
  listeningCorrect: 10,
  listeningTry: 4,
  speakGood: 10,
  speakTry: 5,
  grammar: 10,
  quizCorrect: 10,
  lessonBonus: 20,
  storyRead: 15,
  storyQuizCorrect: 5,
  writing: 10,
  weeklyTest: 50,
} as const;

export const XP_PER_LEVEL = 100;
export const levelFromXp = (xp: number) => Math.floor(xp / XP_PER_LEVEL) + 1;
export const xpIntoLevel = (xp: number) => xp % XP_PER_LEVEL;

export function addXp(progress: Progress, amount: number, day: string): Progress {
  if (amount <= 0) return progress;
  return {
    ...progress,
    xp: progress.xp + amount,
    xpByDay: { ...progress.xpByDay, [day]: (progress.xpByDay[day] ?? 0) + amount },
  };
}

export function xpForWeek(progress: Progress, week: string): number {
  return weekDays(week).reduce((s, d) => s + (progress.xpByDay[d] ?? 0), 0);
}

export function weekXpBars(progress: Progress, today: string): { day: string; xp: number; isToday: boolean }[] {
  return weekDays(today).map((d) => ({ day: d, xp: progress.xpByDay[d] ?? 0, isToday: d === today }));
}

/** Free freeze: one missed day per week keeps the streak alive. */
export function freezeAvailable(streak: Streak, today: string): boolean {
  return streak.freezeWeek !== weekId(today);
}

/** Streak to display today (0 if it has lapsed and cannot be saved by the freeze). */
export function liveStreak(streak: Streak, today: string): number {
  if (!streak.lastDay) return 0;
  const gap = dayDiff(streak.lastDay, today);
  if (gap <= 1) return streak.current;
  if (gap === 2 && freezeAvailable(streak, addDays(today, -1))) return streak.current;
  return 0;
}

/** Call when today's lesson is finished. */
export function completeDay(streak: Streak, today: string): Streak {
  if (streak.lastDay === today) return streak;
  let current = 1;
  let freezeWeek = streak.freezeWeek;
  if (streak.lastDay) {
    const gap = dayDiff(streak.lastDay, today);
    const missed = addDays(today, -1);
    if (gap === 1) current = streak.current + 1;
    else if (gap === 2 && freezeAvailable(streak, missed)) {
      current = streak.current + 1;
      freezeWeek = weekId(missed);
    }
  }
  return { current, best: Math.max(streak.best, current), lastDay: today, freezeWeek };
}

/* ---------- Badges ---------- */
export interface BadgeDef {
  id: string;
  icon: 'flame' | 'book' | 'notebook' | 'mic' | 'star' | 'trophy';
  test: (ctx: BadgeContext) => boolean;
}
export interface BadgeContext {
  state: AppState;
  knownWords: number;
  storiesDone: number;
  groupRank: number | null;
}

export const BADGES: BadgeDef[] = [
  { id: 'streak7', icon: 'flame', test: (c) => c.state.progress.streak.best >= 7 },
  { id: 'words100', icon: 'notebook', test: (c) => c.knownWords >= 100 },
  { id: 'stories5', icon: 'book', test: (c) => c.storiesDone >= 5 },
  { id: 'speak90', icon: 'mic', test: (c) => c.state.progress.speech.high >= 10 },
  { id: 'streak30', icon: 'star', test: (c) => c.state.progress.streak.best >= 30 },
  { id: 'top', icon: 'trophy', test: (c) => c.groupRank === 1 },
  { id: 'words500', icon: 'notebook', test: (c) => c.knownWords >= 500 },
  { id: 'stories24', icon: 'book', test: (c) => c.storiesDone >= 24 },
];

export function knownWordCount(state: AppState): number {
  return Object.values(state.cards).filter((c) => c.kind !== 'grammar').length;
}

export function storiesDone(state: AppState): number {
  return Object.values(state.progress.stories).filter((s) => s.done).length;
}

/** Returns state with any newly earned badges stamped, plus the new ids. */
export function awardBadges(state: AppState, now: number, groupRank: number | null = null): { state: AppState; earned: string[] } {
  const ctx: BadgeContext = { state, knownWords: knownWordCount(state), storiesDone: storiesDone(state), groupRank };
  const earned = BADGES.filter((b) => !state.progress.badges[b.id] && b.test(ctx)).map((b) => b.id);
  if (!earned.length) return { state, earned };
  const badges = { ...state.progress.badges };
  for (const id of earned) badges[id] = now;
  return { state: { ...state, progress: { ...state.progress, badges } }, earned };
}

/* ---------- CEFR progress ---------- */
export function nextLevel(level: Level): Level | null {
  const i = LEVELS.indexOf(level);
  return LEVELS[i + 1] ?? null;
}

/**
 * Progress through the current CEFR level: words learned (60%), grammar lessons (25%), stories (15%).
 */
export function cefrProgress(state: AppState, catalog: Catalog): { level: Level; next: Level | null; pct: number } {
  const level = state.profile.level;
  const words = catalog.words.filter((w) => w.level === level);
  const learned = new Set(state.progress.learnedWordIds);
  const wordPart = words.length ? words.filter((w) => learned.has(w.id)).length / words.length : 0;
  const lessons = catalog.grammar.filter((g) => g.level === level);
  const gramPart = lessons.length ? lessons.filter((g) => state.progress.grammarDone.includes(g.id)).length / lessons.length : 0;
  const stories = catalog.stories.filter((s) => s.level === level);
  const storyPart = stories.length ? stories.filter((s) => state.progress.stories[s.id]?.done).length / stories.length : 0;
  const pct = Math.round((wordPart * 0.6 + gramPart * 0.25 + storyPart * 0.15) * 100);
  return { level, next: nextLevel(level), pct: Math.min(100, pct) };
}

/** Promote to the next CEFR level when 90% of the current one is done. */
export function maybePromote(state: AppState, catalog: Catalog): AppState {
  const { next, pct } = cefrProgress(state, catalog);
  if (!next || pct < 90) return state;
  return { ...state, profile: { ...state.profile, level: next } };
}

/** Explanation language: fixed by the learner, or fading with the level (A1 Iraqi → A2 mixed → B1+ English). */
export function explainModeFor(state: AppState): ExplainMode {
  const s = state.settings.explainMode;
  if (s !== 'auto') return s;
  return state.profile.level === 'A1' ? 'ar' : state.profile.level === 'A2' ? 'mixed' : 'en';
}

export type TranslationShow = 'show' | 'tap';
/**
 * Where Arabic translations appear (the UI chrome stays Iraqi Arabic):
 * - ar: everything translated.
 * - mixed: word meanings shown, sentence/example translations behind «اظهر الترجمة».
 * - en: meanings and sentences in English first; Arabic only on tap. Quizzes avoid Arabic options.
 */
export function translationPolicy(mode: ExplainMode): { meaning: TranslationShow; sentence: TranslationShow } {
  if (mode === 'ar') return { meaning: 'show', sentence: 'show' };
  if (mode === 'mixed') return { meaning: 'show', sentence: 'tap' };
  return { meaning: 'tap', sentence: 'tap' };
}

/* ---------- Weekly test unlock ---------- */
export const WEEKLY_EVERY = 7;
export function lessonsTowardWeekly(state: AppState): number {
  return state.progress.lessonsCompleted - state.progress.weekly.lessonsAtLast;
}
export function weeklyUnlocked(state: AppState): boolean {
  return lessonsTowardWeekly(state) >= WEEKLY_EVERY;
}
