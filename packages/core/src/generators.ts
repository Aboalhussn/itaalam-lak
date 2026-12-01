import type { GrammarLesson, QuizQuestion, Sentence, Word } from './models';
import { type Rng, pick, shuffle } from './rng';
import { displayTokens, makeCloze } from './text';

function distractors<T>(pool: T[], n: number, rng: Rng, prefer: (t: T) => number): T[] {
  // Score candidates, take the best 3n, then randomise inside that band.
  const ranked = shuffle(pool, rng).sort((a, b) => prefer(b) - prefer(a));
  return pick(ranked.slice(0, Math.max(n * 3, n)), n, rng);
}

function similarWord(target: Word) {
  return (w: Word) => (w.pos === target.pos ? 3 : 0) + (w.level === target.level ? 2 : 0) + (w.topic === target.topic ? 1 : 0);
}

function uniqueBy<T>(items: T[], key: (t: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((t) => {
    const k = key(t);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** "What does X mean?" with Arabic options of the same pos/level/topic. */
export function meaningQuestion(word: Word, pool: Word[], rng: Rng): QuizQuestion {
  const others = uniqueBy(
    pool.filter((w) => w.id !== word.id && w.ar !== word.ar && w.en !== word.en),
    (w) => w.ar,
  );
  const wrong = distractors(others, 3, rng, similarWord(word)).map((w) => w.ar);
  const options = shuffle([word.ar, ...wrong], rng);
  return {
    id: `meaning:${word.id}`,
    type: 'meaning',
    prompt: word.en,
    options,
    optionsLang: 'ar',
    answer: options.indexOf(word.ar),
    refKind: 'word',
    refId: word.id,
    explainAr: `${word.en} معناها «${word.ar}».`,
    exampleEn: word.exampleEn,
  };
}

/** Fill-the-gap from the word's example sentence; falls back to a meaning question. */
export function clozeQuestion(word: Word, pool: Word[], rng: Rng): QuizQuestion {
  const cloze = makeCloze(word.exampleEn, word.en);
  if (!cloze) return meaningQuestion(word, pool, rng);
  const others = uniqueBy(
    pool.filter((w) => w.id !== word.id && w.en.toLowerCase() !== word.en.toLowerCase() && w.pos === word.pos),
    (w) => w.en.toLowerCase(),
  );
  const wrong = distractors(others.length >= 3 ? others : pool.filter((w) => w.id !== word.id), 3, rng, similarWord(word)).map(
    (w) => w.en,
  );
  const options = shuffle([word.en, ...wrong], rng);
  return {
    id: `cloze:${word.id}`,
    type: 'cloze',
    prompt: cloze,
    options,
    optionsLang: 'en',
    answer: options.indexOf(word.en),
    refKind: 'word',
    refId: word.id,
    explainAr: `الجملة: «${word.exampleAr}». الكلمة الصح ${word.en} يعني «${word.ar}».`,
    exampleEn: word.exampleEn,
  };
}

/** Hear a word, pick it from similar-looking English words. */
export function listeningQuestion(word: Word, pool: Word[], rng: Rng): QuizQuestion {
  const others = uniqueBy(
    pool.filter((w) => w.id !== word.id && w.en.toLowerCase() !== word.en.toLowerCase()),
    (w) => w.en.toLowerCase(),
  );
  const wrong = distractors(others, 3, rng, (w) => {
    const sameStart = w.en[0]?.toLowerCase() === word.en[0]?.toLowerCase() ? 2 : 0;
    const lenClose = Math.abs(w.en.length - word.en.length) <= 2 ? 1 : 0;
    return sameStart + lenClose + (w.level === word.level ? 1 : 0);
  }).map((w) => w.en);
  const options = shuffle([word.en, ...wrong], rng);
  return {
    id: `listening:${word.id}`,
    type: 'listening',
    prompt: word.en,
    audio: word.en,
    options,
    optionsLang: 'en',
    answer: options.indexOf(word.en),
    refKind: 'word',
    refId: word.id,
    explainAr: `سمعت ${word.en} (${word.ipa}) يعني «${word.ar}».`,
    exampleEn: word.exampleEn,
  };
}

export function grammarQuestion(lesson: GrammarLesson, exerciseIndex: number, rng: Rng): QuizQuestion {
  const ex = lesson.exercises[exerciseIndex];
  if (!ex) throw new Error(`exercise ${exerciseIndex} missing in ${lesson.id}`);
  const options = shuffle(ex.options, rng);
  return {
    id: `grammar:${lesson.id}#${exerciseIndex}`,
    type: 'grammar',
    prompt: ex.prompt,
    options,
    optionsLang: 'en',
    answer: options.indexOf(ex.answer),
    refKind: 'grammar',
    refId: `${lesson.id}#${exerciseIndex}`,
    explainAr: ex.why,
    exampleEn: ex.prompt.replace('___', ex.answer),
  };
}

/** Read an English sentence, choose its Arabic meaning. */
export function readingQuestion(sentence: Sentence, pool: Sentence[], rng: Rng): QuizQuestion {
  const others = uniqueBy(
    pool.filter((s) => s.id !== sentence.id && s.ar !== sentence.ar),
    (s) => s.ar,
  );
  const wrong = distractors(others, 3, rng, (s) => (s.level === sentence.level ? 2 : 0) + (s.topic === sentence.topic ? 1 : 0)).map(
    (s) => s.ar,
  );
  const options = shuffle([sentence.ar, ...wrong], rng);
  return {
    id: `reading:${sentence.id}`,
    type: 'reading',
    prompt: sentence.en,
    options,
    optionsLang: 'ar',
    answer: options.indexOf(sentence.ar),
    refKind: 'sentence',
    refId: sentence.id,
    explainAr: `معنى الجملة: «${sentence.ar}».`,
    exampleEn: sentence.en,
  };
}

export interface OrderingExercise {
  sentenceId: string;
  answer: string[];
  chips: string[];
}

/** Word chips for "listen and order": the sentence's words plus two distractors. */
export function orderingExercise(sentence: Sentence, pool: Sentence[], rng: Rng, extra = 2): OrderingExercise {
  const answer = displayTokens(sentence.en);
  const lower = new Set(answer.map((t) => t.toLowerCase()));
  const candidates = uniqueBy(
    pool
      .filter((s) => s.id !== sentence.id)
      .flatMap((s) => displayTokens(s.en))
      .filter((t) => !lower.has(t.toLowerCase()) && t.length > 1),
    (t) => t.toLowerCase(),
  );
  const extras = pick(candidates, extra, rng).map((t) => (t === 'I' ? t : t.toLowerCase()));
  return { sentenceId: sentence.id, answer, chips: shuffle([...answer, ...extras], rng) };
}

export function checkOrdering(answer: string[], attempt: string[]): boolean {
  return answer.length === attempt.length && answer.every((t, i) => t.toLowerCase() === attempt[i]?.toLowerCase());
}

export interface WritingPrompt {
  wordId: string;
  word: string;
  promptAr: string;
}

/** "Write a sentence about your day using X" — picks an adverb/verb that fits daily life. */
export function writingPrompt(pool: Word[], rng: Rng): WritingPrompt {
  const preferred = pool.filter((w) => w.topic === 'daily' && ['adverb', 'verb', 'adjective'].includes(w.pos) && !/\s/.test(w.en));
  const w = pick(preferred.length ? preferred : pool, 1, rng)[0];
  if (!w) throw new Error('empty word pool');
  return { wordId: w.id, word: w.en, promptAr: 'اكتب جملة عن يومك' };
}
