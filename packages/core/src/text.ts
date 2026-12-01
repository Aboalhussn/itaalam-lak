/** Text helpers for comparing English answers. */
export function normalizeApostrophes(s: string): string {
  return s.replace(/[‘’ʼ`]/g, "'");
}

/** Lower-case word tokens without punctuation (keeps inner apostrophes and digits). */
export function tokens(s: string): string[] {
  return normalizeApostrophes(s)
    .toLowerCase()
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .split(/[\s]+/)
    .map((t) => t.replace(/^'+|'+$/g, '').replace(/^-+|-+$/g, ''))
    .filter(Boolean);
}

/** Tokens as displayed: original casing, punctuation stripped from the ends. */
export function displayTokens(s: string): string[] {
  return normalizeApostrophes(s)
    .split(/\s+/)
    .map((t) => t.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, ''))
    .filter(Boolean);
}

export function sameText(a: string, b: string): boolean {
  return tokens(a).join(' ') === tokens(b).join(' ');
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(
        (prev[j] ?? 0) + 1,
        (cur[j - 1] ?? 0) + 1,
        (prev[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    prev = cur;
  }
  return prev[n] ?? 0;
}

export function similarity(a: string, b: string): number {
  const max = Math.max(a.length, b.length);
  return max === 0 ? 1 : 1 - levenshtein(a, b) / max;
}

/** Replace the first whole-word occurrence of `word` (or a simple inflection) with `___`. */
export function makeCloze(sentence: string, word: string): string | null {
  const w = word.trim();
  if (!w || /\s/.test(w)) {
    const idx = sentence.toLowerCase().indexOf(w.toLowerCase());
    if (idx < 0) return null;
    return sentence.slice(0, idx) + '___' + sentence.slice(idx + w.length);
  }
  const esc = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\b${esc}\\b`, 'i');
  if (!re.test(sentence)) return null;
  return sentence.replace(re, '___');
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter((t) => /[A-Za-z0-9]/.test(t)).length;
}
