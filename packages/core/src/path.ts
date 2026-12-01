import type { AppState, Catalog, Level, LessonPlan, LessonSession, LessonStep, QuizQuestion, Topic, Word } from './models';
import { LEVELS } from './models';
import { dayKey } from './date';
import { makeRng, shuffle } from './rng';
import { buildQuiz, LESSON_COUNTS } from './lesson';
import { clozeQuestion, grammarQuestion, listeningQuestion, meaningQuestion } from './generators';
import { addXp, explainModeFor, nextLevel } from './gamification';
import { wordCount } from './text';

/* The stages path (Duolingo-style): every CEFR level is a run of units; a unit is a few word sets,
   then the level's grammar lessons and stories spread along the way, and a level test at the end
   that really moves the learner to the next level. */

export type PathNodeKind = 'words' | 'grammar' | 'story' | 'chest' | 'checkpoint';
export type PathNodeStatus = 'done' | 'current' | 'open' | 'locked';

export interface PathNode {
  id: string;
  kind: PathNodeKind;
  level: Level;
  unit: number;
  topic: Topic | null;
  /** Word ids for a word set. */
  wordIds: string[];
  grammarId: string | null;
  storyId: string | null;
  /** Words learned in a set (0..wordIds.length). */
  learned: number;
  done: boolean;
  status: PathNodeStatus;
}

export interface PathUnit {
  id: string;
  level: Level;
  index: number;
  topic: Topic;
  nodes: PathNode[];
}

export const PATH_SET_SIZE = 8;
export const PATH_SETS_PER_UNIT = 4;
export const CHECKPOINT_PASS = 75;
export const CHECKPOINT_SIZE = 12;
export const CHEST_XP = 20;

const TOPIC_ORDER: Topic[] = ['daily', 'conversation', 'work', 'tech'];

function wordSets(words: Word[]): { topic: Topic; ids: string[] }[] {
  const sets: { topic: Topic; ids: string[] }[] = [];
  for (const topic of TOPIC_ORDER) {
    const ws = words.filter((w) => w.topic === topic).sort((a, b) => a.id.localeCompare(b.id));
    for (let i = 0; i < ws.length; i += PATH_SET_SIZE) sets.push({ topic, ids: ws.slice(i, i + PATH_SET_SIZE).map((w) => w.id) });
  }
  return sets;
}

/** Group word sets into units of one topic each, rotating topics (daily, conversation, work, tech, daily…). */
function unitSets(words: Word[]): { topic: Topic; sets: { topic: Topic; ids: string[] }[] }[] {
  const queues = new Map(TOPIC_ORDER.map((t) => [t, wordSets(words).filter((s) => s.topic === t)]));
  const out: { topic: Topic; sets: { topic: Topic; ids: string[] }[] }[] = [];
  for (let u = 0; [...queues.values()].some((q) => q.length); u++) {
    const order = [...TOPIC_ORDER.slice(u % TOPIC_ORDER.length), ...TOPIC_ORDER.slice(0, u % TOPIC_ORDER.length)];
    const topic = order.find((t) => queues.get(t)!.length)!;
    const sets = queues.get(topic)!.splice(0, PATH_SETS_PER_UNIT);
    out.push({ topic, sets });
  }
  return out;
}

/** The whole path with each node's status for this learner. */
export function buildPath(state: AppState, catalog: Catalog): PathUnit[] {
  const learned = new Set(state.progress.learnedWordIds);
  for (const c of Object.values(state.cards)) if (c.kind === 'word') learned.add(c.refId);
  const levelIdx = LEVELS.indexOf(state.profile.level);
  const units: PathUnit[] = [];
  for (const level of LEVELS) {
    const groups = unitSets(catalog.words.filter((w) => w.level === level));
    const grammar = catalog.grammar.filter((g) => g.level === level).sort((a, b) => a.order - b.order);
    const stories = catalog.stories.filter((s) => s.level === level);
    const unitCount = Math.max(1, groups.length, grammar.length ? Math.ceil(grammar.length / 2) : 0);
    for (let u = 0; u < unitCount; u++) {
      const nodes: PathNode[] = [];
      const base = { level, unit: u, wordIds: [] as string[], grammarId: null, storyId: null, learned: 0, done: false, status: 'locked' as PathNodeStatus };
      const mySets = groups[u]?.sets ?? [];
      const myGrammar = grammar.filter((_, i) => Math.floor((i * unitCount) / grammar.length) === u);
      const myStories = stories.filter((_, i) => Math.floor((i * unitCount) / stories.length) === u);
      mySets.forEach((s, i) => {
        const n = s.ids.filter((id) => learned.has(id)).length;
        nodes.push({ ...base, id: `${level}-${u}-w${i}`, kind: 'words', topic: s.topic, wordIds: s.ids, learned: n, done: n === s.ids.length });
        // A grammar lesson after the second set, so grammar sits among the words.
        if (i === 1 && myGrammar[0]) {
          const g = myGrammar.shift()!;
          nodes.push({ ...base, id: `${level}-${u}-g-${g.id}`, kind: 'grammar', topic: null, grammarId: g.id, done: state.progress.grammarDone.includes(g.id) });
        }
      });
      for (const g of myGrammar)
        nodes.push({ ...base, id: `${level}-${u}-g-${g.id}`, kind: 'grammar', topic: null, grammarId: g.id, done: state.progress.grammarDone.includes(g.id) });
      for (const st of myStories)
        nodes.push({ ...base, id: `${level}-${u}-s-${st.id}`, kind: 'story', topic: null, storyId: st.id, done: !!state.progress.stories[st.id]?.done });
      // A reward chest closes every unit.
      if (nodes.length) nodes.push({ ...base, id: `${level}-${u}-chest`, kind: 'chest', topic: null, done: state.progress.chests.includes(`${level}-${u}-chest`) });
      if (u === unitCount - 1) {
        const passed = LEVELS.indexOf(level) < levelIdx || (state.progress.checkpoints[level] ?? 0) >= CHECKPOINT_PASS;
        nodes.push({ ...base, id: `${level}-test`, kind: 'checkpoint', topic: null, done: passed });
      }
      if (nodes.length) units.push({ id: `${level}-${u}`, level, index: u, topic: groups[u]?.topic ?? TOPIC_ORDER[u % TOPIC_ORDER.length]!, nodes });
    }
  }
  // Statuses: levels below yours are open for practice; from your level on, the first unfinished
  // node is "current" and later ones stay locked. Your level's test is always open (test out).
  let current = false;
  for (const unit of units)
    for (const n of unit.nodes) {
      const li = LEVELS.indexOf(n.level);
      if (n.done) n.status = 'done';
      else if (li < levelIdx) n.status = 'open';
      else if (!current) {
        n.status = 'current';
        current = true;
      } else n.status = n.kind === 'checkpoint' && li === levelIdx ? 'open' : 'locked';
    }
  return units;
}

export function findPathNode(units: PathUnit[], id: string): PathNode | null {
  for (const u of units) for (const n of u.nodes) if (n.id === id) return n;
  return null;
}

/** The node to continue from (for the home screen and auto-scroll). */
export function currentPathNode(units: PathUnit[]): PathNode | null {
  for (const u of units) for (const n of u.nodes) if (n.status === 'current') return n;
  return null;
}

/** Share of a level's nodes finished, 0..1. */
export function levelPathProgress(units: PathUnit[], level: Level): number {
  const nodes = units.filter((u) => u.level === level).flatMap((u) => u.nodes);
  return nodes.length ? nodes.filter((n) => n.done).length / nodes.length : 0;
}

/** Open a reached chest: +CHEST_XP once. Returns null when it is locked or already open. */
export function openChest(state: AppState, catalog: Catalog, nodeId: string, now: number): { state: AppState; xp: number } | null {
  const node = findPathNode(buildPath(state, catalog), nodeId);
  if (!node || node.kind !== 'chest' || node.done || node.status === 'locked') return null;
  const progress = addXp({ ...state.progress, chests: [...state.progress.chests, nodeId] }, CHEST_XP, dayKey(now));
  return { state: { ...state, progress }, xp: CHEST_XP };
}

/** Share of a unit done, 0..1 (for the ring around the current button). */
export function nodeProgress(node: PathNode): number {
  if (node.done) return 1;
  return node.kind === 'words' && node.wordIds.length ? node.learned / node.wordIds.length : 0;
}

/** A short lesson for one node (words or grammar). Stories open the reader; tests use buildCheckpoint. */
export function buildNodeLesson(state: AppState, catalog: Catalog, node: PathNode, now: number): LessonPlan {
  const date = dayKey(now);
  const rng = makeRng(`${state.profile.deviceId}:${node.id}:${now}`);
  const n = LESSON_COUNTS[state.settings.lessonMinutes];
  const byId = new Map(catalog.words.map((w) => [w.id, w]));
  const steps: LessonStep[] = [];
  if (node.kind === 'words') {
    const learned = new Set(state.progress.learnedWordIds);
    const words = node.wordIds.map((id) => byId.get(id)).filter((w): w is Word => !!w);
    const fresh = words.filter((w) => !learned.has(w.id));
    const teach = (fresh.length ? fresh : words).slice(0, Math.max(n.newWords, 6));
    steps.push({ kind: 'new', wordIds: teach.map((w) => w.id) });
    const focus = new Set(teach.map((w) => w.id));
    const lvl = LEVELS.indexOf(node.level);
    const pool = catalog.sentences.filter((s) => LEVELS.indexOf(s.level) <= lvl && wordCount(s.en) <= 12);
    const ranked = shuffle(pool, rng).sort((a, b) => b.wordIds.filter((id) => focus.has(id)).length - a.wordIds.filter((id) => focus.has(id)).length);
    const listen = ranked.slice(0, 2);
    if (listen.length) steps.push({ kind: 'listening', sentenceIds: listen.map((s) => s.id) });
    const speak = ranked.filter((s) => wordCount(s.en) <= 9 && !listen.includes(s)).slice(0, 1);
    if (speak.length) steps.push({ kind: 'speak', sentenceIds: speak.map((s) => s.id) });
    steps.push({ kind: 'quiz', questions: buildQuiz({ ...state, profile: { ...state.profile, level: node.level } }, catalog, teach, null, Math.min(6, teach.length + 2), rng) });
  } else if (node.kind === 'grammar' && node.grammarId) {
    const g = catalog.grammar.find((x) => x.id === node.grammarId);
    if (g) {
      const idx = g.exercises.map((_, i) => i);
      const shown = idx.slice(0, Math.min(3, idx.length));
      steps.push({ kind: 'grammar', lessonId: g.id, exercises: shown });
      steps.push({ kind: 'quiz', questions: buildQuiz({ ...state, profile: { ...state.profile, level: node.level } }, catalog, [], { id: g.id, unused: idx.slice(shown.length) }, 4, rng) });
    }
  }
  return { date, minutes: state.settings.lessonMinutes, steps };
}

/** Start a path node as the current lesson (it counts as today's lesson, like any lesson). */
export function startPathLesson(state: AppState, catalog: Catalog, nodeId: string, now: number): AppState {
  const node = findPathNode(buildPath(state, catalog), nodeId);
  if (!node || node.status === 'locked' || (node.kind !== 'words' && node.kind !== 'grammar')) return state;
  const session: LessonSession = {
    date: dayKey(now),
    plan: buildNodeLesson(state, catalog, node, now),
    stepIndex: 0,
    itemIndex: 0,
    startedAt: now,
    xp: 0,
    correct: 0,
    total: 0,
    wrong: [],
    done: false,
    finishedAt: null,
    pathNodeId: node.id,
  };
  return { ...state, session };
}

/** Level test: words and grammar of that level, no Arabic options in English-only mode. */
export function buildCheckpoint(state: AppState, catalog: Catalog, level: Level, now: number): QuizQuestion[] {
  const rng = makeRng(`${state.profile.deviceId}:test:${level}:${now}`);
  const words = catalog.words.filter((w) => w.level === level);
  const learned = new Set(state.progress.learnedWordIds);
  const pool = catalog.words.filter((w) => Math.abs(LEVELS.indexOf(w.level) - LEVELS.indexOf(level)) <= 1);
  const ordered = [...shuffle(words.filter((w) => learned.has(w.id)), rng), ...shuffle(words.filter((w) => !learned.has(w.id)), rng)];
  const grammar = shuffle(catalog.grammar.filter((g) => g.level === level), rng);
  const gCount = Math.min(grammar.length, 4);
  const makers = explainModeFor(state) === 'en' ? [clozeQuestion, listeningQuestion, clozeQuestion] : [meaningQuestion, clozeQuestion, listeningQuestion];
  const qs: QuizQuestion[] = [];
  for (const w of ordered.slice(0, CHECKPOINT_SIZE - gCount)) qs.push(makers[qs.length % makers.length]!(w, pool, rng));
  grammar.slice(0, gCount).forEach((g) => qs.push(grammarQuestion(g, Math.floor(rng() * g.exercises.length), rng)));
  return shuffle(qs, rng);
}

/** Record a level test. Passing your current level's test moves you up a level. */
export function finishCheckpoint(state: AppState, level: Level, correct: number, total: number): { state: AppState; pct: number; passed: boolean; promotedTo: Level | null } {
  const pct = total ? Math.round((correct / total) * 100) : 0;
  const passed = pct >= CHECKPOINT_PASS;
  const best = Math.max(pct, state.progress.checkpoints[level] ?? 0);
  let next: AppState = { ...state, progress: { ...state.progress, checkpoints: { ...state.progress.checkpoints, [level]: best } } };
  let promotedTo: Level | null = null;
  const up = nextLevel(level);
  if (passed && up && LEVELS.indexOf(state.profile.level) <= LEVELS.indexOf(level)) {
    promotedTo = up;
    next = { ...next, profile: { ...next.profile, level: up } };
  }
  return { state: next, pct, passed, promotedTo };
}
