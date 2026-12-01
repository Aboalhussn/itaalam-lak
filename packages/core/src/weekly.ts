import type { AppState, Catalog, QuizQuestion, Word } from './models';
import { LEVELS } from './models';
import { dayKey, weekId } from './date';
import { makeRng, pick, shuffle } from './rng';
import { clozeQuestion, grammarQuestion, listeningQuestion, meaningQuestion, readingQuestion } from './generators';
import { XP, addXp } from './gamification';

export const WEEKLY_SECTIONS = { vocab: 8, grammar: 5, listening: 4, reading: 3 } as const;

/** 20 questions from the week's words and grammar (SPEC §2). */
export function buildWeeklyTest(state: AppState, catalog: Catalog, now: number): QuizQuestion[] {
  const today = dayKey(now);
  const rng = makeRng(`${state.profile.deviceId}:weekly:${today}`);
  const byId = new Map(catalog.words.map((w) => [w.id, w]));
  const weekStart = weekId(today);
  const recentIds = Object.values(state.cards)
    .filter((c) => c.kind === 'word' && dayKey(c.createdAt) >= weekStart)
    .map((c) => c.refId);
  const learned = state.progress.learnedWordIds;
  const ids = recentIds.length >= 12 ? recentIds : [...new Set([...recentIds, ...learned.slice(-40)])];
  let words = ids.map((id) => byId.get(id)).filter((w): w is Word => !!w);
  const lvl = LEVELS.indexOf(state.profile.level);
  const pool = catalog.words.filter((w) => LEVELS.indexOf(w.level) <= lvl + 1);
  if (words.length < 12) words = [...words, ...pick(pool.filter((w) => w.level === state.profile.level), 12 - words.length, rng)];
  const picked = pick(words, WEEKLY_SECTIONS.vocab + WEEKLY_SECTIONS.listening, rng);
  const vocab = picked.slice(0, WEEKLY_SECTIONS.vocab).map((w, i) => (i % 2 ? clozeQuestion(w, pool, rng) : meaningQuestion(w, pool, rng)));
  const listening = picked.slice(WEEKLY_SECTIONS.vocab).map((w) => listeningQuestion(w, pool, rng));

  const lessons = catalog.grammar.filter((g) => state.progress.grammarDone.includes(g.id));
  const gPool = lessons.length ? lessons : catalog.grammar.filter((g) => g.level === state.profile.level);
  const exPairs = shuffle(
    gPool.flatMap((g) => g.exercises.map((_, i) => [g, i] as const)),
    rng,
  ).slice(0, WEEKLY_SECTIONS.grammar);
  const grammar = exPairs.map(([g, i]) => grammarQuestion(g, i, rng));

  const sPool = catalog.sentences.filter((s) => LEVELS.indexOf(s.level) <= lvl);
  const reading = pick(sPool, WEEKLY_SECTIONS.reading, rng).map((s) => readingQuestion(s, catalog.sentences, rng));
  return [...vocab, ...grammar, ...listening, ...reading];
}

export function finishWeeklyTest(state: AppState, correct: number, total: number, now: number): AppState {
  const score = total ? Math.round((correct / total) * 100) : 0;
  const week = weekId(dayKey(now));
  const progress = addXp(state.progress, XP.weeklyTest, dayKey(now));
  return {
    ...state,
    progress: {
      ...progress,
      weekly: {
        lessonsAtLast: state.progress.lessonsCompleted,
        lastScore: score,
        history: [...state.progress.weekly.history, { week, score }],
      },
    },
  };
}
