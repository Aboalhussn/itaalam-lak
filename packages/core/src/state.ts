import type {
  AppState,
  Card,
  CardSource,
  Catalog,
  CustomWord,
  LessonSession,
  Level,
  Profile,
  QuizQuestion,
  Settings,
  Topic,
} from './models';
import { dayKey, dayStartMs, addDays } from './date';
import { type Grade, newCard, review } from './srs';
import { XP, addXp, awardBadges, completeDay, liveStreak, maybePromote } from './gamification';
import { buildDailyLesson, stepSize } from './lesson';
import { uuid } from './rng';

export const DEFAULT_SETTINGS: Settings = { dynamicIcon: true, soundEffects: true, voiceId: null, lessonMinutes: 15, explainMode: 'auto', accent: 'en-US', theme: 'system' };

export function createInitialState(now: number, deviceId: string = uuid()): AppState {
  return {
    version: 1,
    profile: {
      deviceId,
      name: '',
      level: 'A1',
      placementCorrect: 0,
      placementTotal: 0,
      reminderTime: '07:00',
      age: null,
      photo: null,
      reminderOn: true,
      groupCode: null,
      createdAt: now,
      onboarded: false,
    },
    settings: { ...DEFAULT_SETTINGS },
    cards: {},
    custom: {},
    progress: {
      xp: 0,
      xpByDay: {},
      streak: { current: 0, best: 0, lastDay: null, freezeWeek: null },
      openStreak: { current: 0, best: 0, lastDay: null, freezeWeek: null },
      lessonDays: [],
      learnedWordIds: [],
      grammarDone: [],
      stories: {},
      quiz: { correct: 0, total: 0 },
      speech: { attempts: 0, high: 0 },
      weekly: { lessonsAtLast: 0, lastScore: null, history: [] },
      badges: {},
      lessonsCompleted: 0,
      minutesTotal: 0,
      checkpoints: {},
      chests: [],
    },
    session: null,
    sync: { pushed: {}, lastSyncAt: null },
  };
}

export function setPlacement(state: AppState, level: Level, correct: number, total: number): AppState {
  return { ...state, profile: { ...state.profile, level, placementCorrect: correct, placementTotal: total } };
}

export const GROUP_CODE_RE = /^ITL-\d{4}$/;
export function normalizeGroupCode(raw: string): string | null {
  const s = raw.trim().toUpperCase().replace(/\s+/g, '');
  if (!s) return null;
  const digits = s.replace(/^ITL-?/, '');
  const code = `ITL-${digits}`;
  return GROUP_CODE_RE.test(code) ? code : null;
}

export function completeOnboarding(state: AppState, p: Pick<Profile, 'name' | 'reminderTime' | 'groupCode'>): AppState {
  return { ...state, profile: { ...state.profile, ...p, name: p.name.trim(), onboarded: true } };
}

export function updateSettings(state: AppState, patch: Partial<Settings>): AppState {
  const next = { ...state, settings: { ...state.settings, ...patch } };
  // Changing lesson length rebuilds an untouched session.
  if (patch.lessonMinutes && state.session && !state.session.done && state.session.stepIndex === 0 && state.session.itemIndex === 0) {
    next.session = null;
  }
  return next;
}

export function updateProfile(state: AppState, patch: Partial<Profile>): AppState {
  return { ...state, profile: { ...state.profile, ...patch } };
}

/** Count today towards the app-open streak (call on launch and when the app returns to the foreground). */
export function recordAppOpen(state: AppState, now: number): AppState {
  if (!state.profile.onboarded) return state;
  const today = dayKey(now);
  if (state.progress.openStreak.lastDay === today) return state;
  return { ...state, progress: { ...state.progress, openStreak: completeDay(state.progress.openStreak, today) } };
}

/* ---------- Lesson session ---------- */
export function ensureSession(state: AppState, catalog: Catalog, now: number): AppState {
  const today = dayKey(now);
  if (state.session && state.session.date === today) return state;
  const plan = buildDailyLesson(state, catalog, today, now);
  const session: LessonSession = {
    date: today,
    plan,
    stepIndex: 0,
    itemIndex: 0,
    startedAt: now,
    xp: 0,
    correct: 0,
    total: 0,
    wrong: [],
    done: false,
    finishedAt: null,
  };
  return { ...state, session };
}

function withSession(state: AppState, f: (s: LessonSession) => LessonSession): AppState {
  return state.session ? { ...state, session: f(state.session) } : state;
}

function gainXp(state: AppState, amount: number, now: number, inLesson = true): AppState {
  const progress = addXp(state.progress, amount, dayKey(now));
  const next = { ...state, progress };
  return inLesson ? withSession(next, (s) => ({ ...s, xp: s.xp + amount })) : next;
}

/** Move to the next item / step. Returns the new state. */
export function advance(state: AppState): AppState {
  return withSession(state, (s) => {
    const step = s.plan.steps[s.stepIndex];
    if (!step) return s;
    if (s.itemIndex + 1 < stepSize(step)) return { ...s, itemIndex: s.itemIndex + 1 };
    return { ...s, stepIndex: s.stepIndex + 1, itemIndex: 0 };
  });
}

export function gradeCard(state: AppState, cardId: string, grade: Grade, now: number): AppState {
  const card = state.cards[cardId];
  if (!card) return state;
  const cards = { ...state.cards, [cardId]: review(card, grade, now) };
  return gainXp({ ...state, cards }, XP.review, now, !!state.session && !state.session.done);
}

/** A new curriculum word was studied: it joins the notebook and SRS (first review tomorrow). */
export function learnWord(state: AppState, wordId: string, now: number): AppState {
  if (state.progress.learnedWordIds.includes(wordId)) return state;
  const card = newCard('word', wordId, 'lesson', now);
  const cards = state.cards[card.id] ? state.cards : { ...state.cards, [card.id]: card };
  const progress = { ...state.progress, learnedWordIds: [...state.progress.learnedWordIds, wordId] };
  return gainXp({ ...state, cards, progress }, XP.newWord, now);
}

export function recordAnswer(state: AppState, correct: boolean, xp: number, now: number): AppState {
  const next = withSession(state, (s) => ({ ...s, correct: s.correct + (correct ? 1 : 0), total: s.total + 1 }));
  return gainXp(next, xp, now);
}

export function recordListening(state: AppState, correct: boolean, now: number): AppState {
  return recordAnswer(state, correct, correct ? XP.listeningCorrect : XP.listeningTry, now);
}

export function recordSpeech(state: AppState, score: number, now: number): AppState {
  const speech = { attempts: state.progress.speech.attempts + 1, high: state.progress.speech.high + (score >= 90 ? 1 : 0) };
  const next = { ...state, progress: { ...state.progress, speech } };
  return gainXp(next, score >= 70 ? XP.speakGood : XP.speakTry, now);
}

export function completeGrammar(state: AppState, lessonId: string, correct: number, total: number, now: number): AppState {
  const grammarDone = state.progress.grammarDone.includes(lessonId)
    ? state.progress.grammarDone
    : [...state.progress.grammarDone, lessonId];
  let next: AppState = { ...state, progress: { ...state.progress, grammarDone } };
  next = withSession(next, (s) => ({ ...s, correct: s.correct + correct, total: s.total + total }));
  return gainXp(next, XP.grammar, now);
}

/** Add (or reset) an SRS card for a wrongly answered question, due tomorrow. */
export function addMistakeCard(state: AppState, q: QuizQuestion, now: number): AppState {
  if (q.refKind === 'sentence') return state;
  const kind = q.refKind === 'grammar' ? 'grammar' : 'word';
  const id = `${kind}:${q.refId}`;
  const existing = state.cards[id];
  const tomorrow = dayStartMs(addDays(dayKey(now), 1));
  const card: Card = existing
    ? { ...existing, due: Math.min(existing.due, tomorrow), intervalMin: 0, reps: 0, lapses: existing.lapses + 1 }
    : newCard(kind, q.refId, 'quiz', now);
  return { ...state, cards: { ...state.cards, [id]: card } };
}

export function answerQuiz(state: AppState, q: QuizQuestion, chosen: number, now: number): AppState {
  const correct = chosen === q.answer;
  let next = recordAnswer(state, correct, correct ? XP.quizCorrect : 0, now);
  next = { ...next, progress: { ...next.progress, quiz: { correct: next.progress.quiz.correct + (correct ? 1 : 0), total: next.progress.quiz.total + 1 } } };
  if (!correct) {
    next = addMistakeCard(next, q, now);
    next = withSession(next, (s) => ({ ...s, wrong: [...s.wrong, { question: q, chosen }] }));
  }
  return next;
}

export function finishLesson(state: AppState, catalog: Catalog, now: number): { state: AppState; earned: string[] } {
  const s = state.session;
  if (!s || s.done) return { state, earned: [] };
  const today = dayKey(now);
  const streakBefore = liveStreak(state.progress.streak, today);
  let next = gainXp(state, XP.lessonBonus, now);
  const minutes = Math.max(1, Math.round((now - s.startedAt) / 60000));
  next = {
    ...next,
    session: { ...next.session!, done: true, finishedAt: now, streakBefore },
    progress: {
      ...next.progress,
      streak: completeDay(next.progress.streak, today),
      lessonDays: next.progress.lessonDays.includes(today) ? next.progress.lessonDays : [...next.progress.lessonDays, today],
      lessonsCompleted: next.progress.lessonsCompleted + 1,
      minutesTotal: next.progress.minutesTotal + Math.min(minutes, 60),
    },
  };
  next = maybePromote(next, catalog);
  return awardBadges(next, now);
}

/* ---------- Notebook ---------- */
export function addCustomWord(
  state: AppState,
  input: { en: string; ar: string; example?: string; topic: Topic },
  now: number,
): { state: AppState; error?: 'empty' | 'exists' } {
  const en = input.en.trim();
  const ar = input.ar.trim();
  if (!en || !ar) return { state, error: 'empty' };
  const exists = Object.values(state.custom).some((c) => c.en.toLowerCase() === en.toLowerCase());
  if (exists) return { state, error: 'exists' };
  const id = `u${now.toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
  const word: CustomWord = { id, en, ar, topic: input.topic, addedAt: now, ...(input.example?.trim() ? { example: input.example.trim() } : {}) };
  const card = newCard('custom', id, 'user', now);
  return { state: { ...state, custom: { ...state.custom, [id]: word }, cards: { ...state.cards, [card.id]: card } } };
}

/** Add a word met in a story. Uses the curriculum word if it exists, otherwise a custom entry. */
export function addStoryWord(
  state: AppState,
  catalog: Catalog,
  item: { en: string; ar: string; ipa?: string; pos?: CustomWord['pos'] },
  storyId: string,
  now: number,
): AppState {
  const cw = catalog.words.find((w) => w.en.toLowerCase() === item.en.toLowerCase());
  if (cw) {
    const id = `word:${cw.id}`;
    if (state.cards[id]) return state;
    const card = newCard('word', cw.id, 'story', now, { storyId });
    return { ...state, cards: { ...state.cards, [id]: card } };
  }
  const existing = Object.values(state.custom).find((c) => c.en.toLowerCase() === item.en.toLowerCase());
  if (existing) return state;
  const id = `s${now.toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
  const word: CustomWord = {
    id,
    en: item.en,
    ar: item.ar,
    topic: 'daily',
    addedAt: now,
    ...(item.ipa ? { ipa: item.ipa } : {}),
    ...(item.pos ? { pos: item.pos } : {}),
  };
  const card = newCard('custom', id, 'story', now, { storyId });
  return { ...state, custom: { ...state.custom, [id]: word }, cards: { ...state.cards, [card.id]: card } };
}

export function isInNotebook(state: AppState, catalog: Catalog, en: string): boolean {
  const lower = en.toLowerCase();
  const cw = catalog.words.find((w) => w.en.toLowerCase() === lower);
  if (cw && state.cards[`word:${cw.id}`]) return true;
  return Object.values(state.custom).some((c) => c.en.toLowerCase() === lower);
}

export function cardSourceLabel(source: CardSource): CardSource {
  return source;
}

/* ---------- Profile editing ---------- */
/** A small square avatar (data URI) fits easily in the state blob and the cloud backup. */
export const PHOTO_MAX_CHARS = 200_000;
export const AGE_MIN = 5;
export const AGE_MAX = 100;
export type ProfileEditError = 'name' | 'age' | 'photo';

export function parseAge(text: string): number | null | 'invalid' {
  const t = text.trim().replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  if (!t) return null;
  if (!/^\d{1,3}$/.test(t)) return 'invalid';
  const n = Number(t);
  return n >= AGE_MIN && n <= AGE_MAX ? n : 'invalid';
}

/** Validate and save name / age / photo. Unchanged fields can be left out. */
export function editProfile(
  state: AppState,
  patch: { name?: string; age?: number | null; photo?: string | null },
): { ok: true; state: AppState } | { ok: false; error: ProfileEditError } {
  const next: Partial<Profile> = {};
  if (patch.name !== undefined) {
    const name = patch.name.trim().replace(/\s+/g, ' ');
    if (!name || name.length > 30) return { ok: false, error: 'name' };
    next.name = name;
  }
  if (patch.age !== undefined) {
    if (patch.age !== null && (!Number.isInteger(patch.age) || patch.age < AGE_MIN || patch.age > AGE_MAX)) return { ok: false, error: 'age' };
    next.age = patch.age;
  }
  if (patch.photo !== undefined) {
    if (patch.photo !== null && (!/^data:image\/(jpeg|png|webp);base64,/.test(patch.photo) || patch.photo.length > PHOTO_MAX_CHARS)) return { ok: false, error: 'photo' };
    next.photo = patch.photo;
  }
  return { ok: true, state: updateProfile(state, next) };
}
