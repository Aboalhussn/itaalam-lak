export type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
/** CEFR levels in order, beginner to mastery. */
export const LEVELS: readonly Level[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export type Topic = 'daily' | 'work' | 'tech' | 'conversation';
export const TOPICS: readonly Topic[] = ['daily', 'work', 'tech', 'conversation'] as const;
export type Pos =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'adverb'
  | 'preposition'
  | 'pronoun'
  | 'conjunction'
  | 'determiner'
  | 'phrase'
  | 'number'
  | 'interjection';

/* ---------- Content ---------- */
export interface Word {
  id: string;
  en: string;
  ipa: string;
  pos: Pos;
  ar: string;
  exampleEn: string;
  exampleAr: string;
  note?: string;
  level: Level;
  topic: Topic;
}

export interface Sentence {
  id: string;
  en: string;
  ar: string;
  level: Level;
  topic: Topic;
  wordIds: string[];
}

export interface GrammarExercise {
  /** English sentence with a single `___` gap. */
  prompt: string;
  options: string[];
  answer: string;
  /** Arabic meaning of the completed sentence. */
  ar: string;
  /** Short Iraqi Arabic explanation of why the answer is right. */
  why: string;
}

export interface GrammarLesson {
  id: string;
  level: Level;
  order: number;
  title: string;
  explainAr: string;
  explainEn: string;
  /** Pattern table rows. `form` may wrap the highlighted part in [brackets]. */
  table: { subject: string; form: string }[];
  /** Example sentences; `*word*` is bold. */
  examples: { en: string; ar: string }[];
  exercises: GrammarExercise[];
}

export interface GlossaryItem {
  en: string;
  ipa: string;
  pos: Pos;
  ar: string;
}

export interface StoryQuestion {
  q: string;
  qAr: string;
  options: string[];
  answer: number;
}

export interface Story {
  id: string;
  level: Level;
  order: number;
  title: string;
  minutes: number;
  paragraphs: string[];
  glossary: GlossaryItem[];
  questions: StoryQuestion[];
}

export type PlacementSkill = 'vocab' | 'grammar' | 'reading';
export interface PlacementItem {
  id: string;
  level: Level;
  skill: PlacementSkill;
  instructionAr: string;
  /** English prompt; may contain `___`. */
  prompt: string;
  options: string[];
  answer: number;
}

export interface Catalog {
  words: Word[];
  sentences: Sentence[];
  grammar: GrammarLesson[];
  stories: Story[];
  placement: PlacementItem[];
}

/* ---------- Learner state ---------- */
export type ExplainMode = 'ar' | 'mixed' | 'en';
export type Accent = 'en-US' | 'en-GB';
export type ThemePref = 'system' | 'light' | 'dark';
export type LessonMinutes = 10 | 15 | 20;

export interface Profile {
  deviceId: string;
  name: string;
  level: Level;
  placementCorrect: number;
  placementTotal: number;
  reminderTime: string; // HH:MM 24h, Asia/Baghdad (any hour, morning or evening)
  age: number | null;
  /** Small square photo as a data URI (kept on the device and in the cloud backup). */
  photo: string | null;
  reminderOn: boolean;
  groupCode: string | null;
  createdAt: number;
  onboarded: boolean;
}

export interface Settings {
  /** Android: the app icon follows how long you've been away. Web: the tab favicon does. */
  dynamicIcon: boolean;
  /** Correct / wrong / finish sound effects. */
  soundEffects: boolean;
  /** Text-to-speech voice id chosen in Settings (null = best available for the accent). */
  voiceId: string | null;
  lessonMinutes: LessonMinutes;
  explainMode: 'auto' | ExplainMode;
  accent: Accent;
  theme: ThemePref;
}

export type CardKind = 'word' | 'custom' | 'grammar';
export type CardSource = 'lesson' | 'story' | 'user' | 'quiz';
export interface Card {
  id: string;
  kind: CardKind;
  refId: string;
  source: CardSource;
  storyId?: string;
  ease: number;
  intervalMin: number;
  reps: number;
  lapses: number;
  due: number;
  lastReviewed: number | null;
  createdAt: number;
}

export interface CustomWord {
  id: string;
  en: string;
  ar: string;
  example?: string;
  topic: Topic;
  ipa?: string;
  pos?: Pos;
  addedAt: number;
}

export interface StoryProgress {
  progress: number; // 0..1 reading position
  done: boolean;
  quizCorrect?: number;
  finishedAt?: number;
}

export interface Streak {
  current: number;
  best: number;
  lastDay: string | null;
  /** Week id (Saturday day key) in which the free freeze was used. */
  freezeWeek: string | null;
}

export interface Progress {
  xp: number;
  xpByDay: Record<string, number>;
  /** Days in a row with a finished daily lesson. */
  streak: Streak;
  /** Days in a row the app was opened (shown on the friends board). */
  openStreak: Streak;
  lessonDays: string[];
  learnedWordIds: string[];
  grammarDone: string[];
  stories: Record<string, StoryProgress>;
  quiz: { correct: number; total: number };
  speech: { attempts: number; high: number };
  weekly: { lessonsAtLast: number; lastScore: number | null; history: { week: string; score: number }[] };
  badges: Record<string, number>;
  lessonsCompleted: number;
  minutesTotal: number;
  /** Best level-test score (0–100) per CEFR level on the stages path. */
  checkpoints: Record<string, number>;
  /** Chests opened on the stages path (node ids). */
  chests: string[];
}

export interface SyncState {
  /** XP already pushed per week id. */
  pushed: Record<string, number>;
  /** Last app-open streak pushed, as "day:streak". */
  streakPushed?: string;
  lastSyncAt: number | null;
}

export interface AppState {
  version: 1;
  profile: Profile;
  settings: Settings;
  cards: Record<string, Card>;
  custom: Record<string, CustomWord>;
  progress: Progress;
  session: LessonSession | null;
  sync: SyncState;
  /** Last local change (ms); set by the apps' store on every update. */
  updatedAt?: number;
  /** Cloud copy bookkeeping when signed in. */
  cloud?: { syncedAt: number };
}

/* ---------- Lesson ---------- */
export type QuizType = 'meaning' | 'cloze' | 'listening' | 'grammar' | 'reading';
export interface QuizQuestion {
  id: string;
  type: QuizType;
  /** English prompt (word, sentence with ___, or sentence to read). */
  prompt: string;
  /** Text to speak for listening questions. */
  audio?: string;
  options: string[];
  optionsLang: 'en' | 'ar';
  answer: number;
  refKind: 'word' | 'grammar' | 'sentence';
  refId: string;
  /** Arabic explanation shown when reviewing a wrong answer. */
  explainAr: string;
  /** Full English sentence shown after answering. */
  exampleEn?: string;
}

export type LessonStep =
  | { kind: 'review'; cardIds: string[] }
  | { kind: 'new'; wordIds: string[] }
  | { kind: 'listening'; sentenceIds: string[] }
  | { kind: 'speak'; sentenceIds: string[] }
  | { kind: 'grammar'; lessonId: string; exercises: number[] }
  | { kind: 'quiz'; questions: QuizQuestion[] };

export type StepKind = LessonStep['kind'];

export interface LessonPlan {
  date: string;
  minutes: LessonMinutes;
  steps: LessonStep[];
}

export interface WrongAnswer {
  question: QuizQuestion;
  chosen: number;
}

export interface LessonSession {
  date: string;
  plan: LessonPlan;
  stepIndex: number;
  itemIndex: number;
  startedAt: number;
  xp: number;
  correct: number;
  total: number;
  wrong: WrongAnswer[];
  done: boolean;
  finishedAt: number | null;
  /** Live streak before this lesson finished (for the tier-up celebration). */
  streakBefore?: number;
  /** Started from a node on the stages path (not the daily plan). */
  pathNodeId?: string;
  /** The tier-up celebration was already shown. */
  celebrated?: boolean;
}
