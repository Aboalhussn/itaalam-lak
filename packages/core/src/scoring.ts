import { displayTokens, normalizeApostrophes, similarity, tokens } from './text';

export type WordMark = 'ok' | 'warn';
export interface SpeechResult {
  words: { text: string; mark: WordMark }[];
  score: number; // 0..100
  firstWarn: string | null;
}

const CONTRACTIONS: Record<string, string> = {
  "i'd": 'i would',
  "i'm": 'i am',
  "it's": 'it is',
  "don't": 'do not',
  "can't": 'cannot',
  "i'll": 'i will',
  "we're": 'we are',
  "they're": 'they are',
  "you're": 'you are',
  "he's": 'he is',
  "she's": 'she is',
  "that's": 'that is',
  "doesn't": 'does not',
  "didn't": 'did not',
  "isn't": 'is not',
  "aren't": 'are not',
  "won't": 'will not',
  "let's": 'let us',
};

function expand(ts: string[]): string[] {
  return ts.flatMap((t) => (CONTRACTIONS[t] ?? t).split(' '));
}

/**
 * Compare a target sentence with what speech recognition heard.
 * Words are aligned with an LCS over normalised tokens; near misses (similarity ≥ 0.75) count half.
 */
export function compareSpeech(target: string, heard: string): SpeechResult {
  const shown = normalizeApostrophes(target).split(/\s+/).filter(Boolean);
  const targetNorm = shown.map((w) => tokens(w).join(' '));
  const heardTokens = expand(tokens(heard));
  const heardSet = new Set(heardTokens);
  const heardJoined = ` ${heardTokens.join(' ')} `;

  let points = 0;
  const words = shown.map((text, i) => {
    const norm = targetNorm[i] ?? '';
    if (!norm) return { text, mark: 'ok' as WordMark };
    const exp = expand([norm]).join(' ');
    if (heardSet.has(norm) || heardJoined.includes(` ${exp} `)) {
      points += 1;
      return { text, mark: 'ok' as WordMark };
    }
    const best = heardTokens.reduce((m, h) => Math.max(m, similarity(norm, h)), 0);
    if (best >= 0.75) points += 0.5;
    return { text, mark: 'warn' as WordMark };
  });
  const scorable = targetNorm.filter(Boolean).length || 1;
  const score = Math.round((points / scorable) * 100);
  const warn = words.find((w) => w.mark === 'warn');
  return { words, score, firstWarn: warn ? (displayTokens(warn.text)[0] ?? warn.text) : null };
}

/** Typed dictation: accept if the words match ignoring case and punctuation. */
export function checkDictation(target: string, typed: string): boolean {
  const a = expand(tokens(target)).join(' ');
  const b = expand(tokens(typed)).join(' ');
  return a === b || similarity(a, b) >= 0.95;
}
