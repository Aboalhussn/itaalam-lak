import type { AppState, Catalog, LessonMinutes, LessonPlan, LessonStep, QuizQuestion, Sentence, Word } from './models';
import { LEVELS, TOPICS } from './models';
import { dayStartMs, DAY_MS } from './date';
import { dueCards } from './srs';
import { type Rng, makeRng, pick, shuffle } from './rng';
import { clozeQuestion, grammarQuestion, listeningQuestion, meaningQuestion } from './generators';
import { explainModeFor } from './gamification';
import { wordCount } from './text';

export const LESSON_COUNTS: Record<LessonMinutes, { review: number; newWords: number; listening: number; speak: number; grammarEx: number; quiz: number }> = {
  10: { review: 8, newWords: 5, listening: 2, speak: 2, grammarEx: 1, quiz: 5 },
  15: { review: 12, newWords: 6, listening: 4, speak: 3, grammarEx: 2, quiz: 5 },
  20: { review: 20, newWords: 8, listening: 5, speak: 4, grammarEx: 3, quiz: 5 },
};

/** Topic of the day rotates daily → work → tech → conversation. */
export function topicOfDay(date: string) {
  const n = Math.round(dayStartMs(date) / DAY_MS);
  return TOPICS[((n % TOPICS.length) + TOPICS.length) % TOPICS.length]!;
}

/** Curriculum words not yet seen, at the learner's level first, favouring today's topic. */
export function pickNewWords(state: AppState, catalog: Catalog, date: string, count: number): Word[] {
  const seen = new Set(state.progress.learnedWordIds);
  for (const c of Object.values(state.cards)) if (c.kind === 'word') seen.add(c.refId);
  const start = LEVELS.indexOf(state.profile.level);
  const topic = topicOfDay(date);
  const out: Word[] = [];
  // Current level first, then higher levels, then anything left below.
  const order = [...LEVELS.slice(start), ...LEVELS.slice(0, start).reverse()];
  for (const level of order) {
    const fresh = catalog.words.filter((w) => w.level === level && !seen.has(w.id));
    const ordered = [...fresh.filter((w) => w.topic === topic), ...fresh.filter((w) => w.topic !== topic)];
    for (const w of ordered) {
      if (out.length >= count) return out;
      out.push(w);
    }
  }
  return out;
}

function sentencesFor(state: AppState, catalog: Catalog, focus: Set<string>, rng: Rng, maxWords: number): Sentence[] {
  const lvl = LEVELS.indexOf(state.profile.level);
  const allowed = new Set(LEVELS.slice(0, lvl + 1));
  const known = new Set(state.progress.learnedWordIds);
  const pool = catalog.sentences.filter((s) => allowed.has(s.level) && wordCount(s.en) <= maxWords);
  const score = (s: Sentence) =>
    (s.level === state.profile.level ? 2 : 0) +
    s.wordIds.reduce((n, id) => n + (focus.has(id) ? 3 : known.has(id) ? 1 : 0), 0) +
    rng();
  return shuffle(pool, rng).sort((a, b) => score(b) - score(a));
}

export function nextGrammarLesson(state: AppState, catalog: Catalog) {
  const lvl = LEVELS.indexOf(state.profile.level);
  const ordered = catalog.grammar
    .filter((g) => LEVELS.indexOf(g.level) <= lvl)
    .sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || a.order - b.order);
  const atLevel = ordered.filter((g) => g.level === state.profile.level);
  const todo = [...atLevel, ...ordered].find((g) => !state.progress.grammarDone.includes(g.id));
  return todo ?? ordered[ordered.length - 1] ?? catalog.grammar[0];
}

/** Today's lesson (SPEC §3). Deterministic for a given learner + day. */
export function buildDailyLesson(state: AppState, catalog: Catalog, date: string, now: number): LessonPlan {
  const minutes = state.settings.lessonMinutes;
  const n = LESSON_COUNTS[minutes];
  const rng = makeRng(`${state.profile.deviceId}:${date}`);
  const steps: LessonStep[] = [];

  const due = dueCards(state.cards, now).slice(0, n.review);
  if (due.length) steps.push({ kind: 'review', cardIds: due.map((c) => c.id) });

  const newWords = pickNewWords(state, catalog, date, n.newWords);
  if (newWords.length) steps.push({ kind: 'new', wordIds: newWords.map((w) => w.id) });

  const focus = new Set(newWords.map((w) => w.id));
  const listen = sentencesFor(state, catalog, focus, rng, 12).slice(0, n.listening);
  if (listen.length) steps.push({ kind: 'listening', sentenceIds: listen.map((s) => s.id) });
  const used = new Set(listen.map((s) => s.id));
  const speakPool = sentencesFor(state, catalog, focus, rng, 9);
  const fresh = speakPool.filter((s) => !used.has(s.id));
  const speak = (fresh.length ? fresh : speakPool).slice(0, n.speak);
  if (speak.length) steps.push({ kind: 'speak', sentenceIds: speak.map((s) => s.id) });

  const lesson = nextGrammarLesson(state, catalog);
  const exIdx = lesson ? lesson.exercises.map((_, i) => i) : [];
  const gramEx = exIdx.slice(0, n.grammarEx);
  if (lesson) steps.push({ kind: 'grammar', lessonId: lesson.id, exercises: gramEx });

  steps.push({ kind: 'quiz', questions: buildQuiz(state, catalog, newWords, lesson ? { id: lesson.id, unused: exIdx.slice(n.grammarEx) } : null, n.quiz, rng) });
  return { date, minutes, steps };
}

export function buildQuiz(
  state: AppState,
  catalog: Catalog,
  newWords: Word[],
  grammar: { id: string; unused: number[] } | null,
  count: number,
  rng: Rng,
): QuizQuestion[] {
  const byId = new Map(catalog.words.map((w) => [w.id, w]));
  const learned = state.progress.learnedWordIds.map((id) => byId.get(id)).filter((w): w is Word => !!w);
  const lvl = LEVELS.indexOf(state.profile.level);
  const pool = catalog.words.filter((w) => LEVELS.indexOf(w.level) <= lvl + 1);
  const subjects = [...shuffle(newWords, rng), ...pick(learned, count, rng)];
  // In English-only mode the quiz avoids Arabic answer options.
  const makers = explainModeFor(state) === 'en' ? [clozeQuestion, listeningQuestion] : [meaningQuestion, clozeQuestion, meaningQuestion, listeningQuestion];
  const qs: QuizQuestion[] = [];
  const seen = new Set<string>();
  for (const w of subjects) {
    if (qs.length >= count - (grammar ? 1 : 0)) break;
    if (seen.has(w.id)) continue;
    seen.add(w.id);
    const make = makers[qs.length % makers.length]!;
    qs.push(make(w, pool, rng));
  }
  const g = grammar && catalog.grammar.find((l) => l.id === grammar.id);
  if (g) {
    const idx = grammar!.unused.length ? grammar!.unused[0]! : Math.floor(rng() * g.exercises.length);
    qs.push(grammarQuestion(g, idx, rng));
  }
  while (qs.length < count && pool.length) {
    const w = pool[Math.floor(rng() * pool.length)]!;
    if (seen.has(w.id)) continue;
    seen.add(w.id);
    qs.push(meaningQuestion(w, pool, rng));
  }
  return shuffle(qs, rng);
}

/** Number of items in a step (for progress bars). */
export function stepSize(step: LessonStep): number {
  switch (step.kind) {
    case 'review':
      return step.cardIds.length;
    case 'new':
      return step.wordIds.length;
    case 'listening':
    case 'speak':
      return step.sentenceIds.length;
    case 'grammar':
      return 1;
    case 'quiz':
      return step.questions.length;
  }
}

/** Overall progress 0..1 through the plan. */
export function planProgress(plan: LessonPlan, stepIndex: number, itemIndex: number): number {
  const sizes = plan.steps.map(stepSize);
  const total = sizes.reduce((a, b) => a + b, 0) || 1;
  const done = sizes.slice(0, stepIndex).reduce((a, b) => a + b, 0) + itemIndex;
  return Math.min(1, done / total);
}
