/** LanguageTool public API client (free, no key). Writing correction is the only lesson feature that needs internet. */
export const LANGUAGETOOL_URL = 'https://api.languagetool.org/v2/check';

export interface WritingIssue {
  offset: number;
  length: number;
  original: string;
  replacement: string | null;
  message: string;
  hintAr: string;
  severity: 'error' | 'style';
  ruleId: string;
}

interface LTMatch {
  message: string;
  offset: number;
  length: number;
  replacements: { value: string }[];
  rule: { id: string; issueType?: string; category: { id: string } };
}

/** Sliding-window limiter: at most `max` calls per `windowMs` (public API limit is 20/min). */
export class RateLimiter {
  private stamps: number[] = [];
  constructor(private max = 20, private windowMs = 60_000) {}
  tryTake(now: number): boolean {
    this.stamps = this.stamps.filter((t) => now - t < this.windowMs);
    if (this.stamps.length >= this.max) return false;
    this.stamps.push(now);
    return true;
  }
}

/** Iraqi Arabic explanation for common LanguageTool rules. */
export function arabicHint(ruleId: string, category: string, original: string, replacement: string | null): string {
  const o = original.toLowerCase();
  const r = (replacement ?? '').toLowerCase();
  if (r && o === `${r}s`) return 'ويا I و you و we و they ما نضيف s للفعل.';
  if (r && (r === `${o}s` || r === `${o}es`)) return 'ويا he و she و it نضيف s للفعل.';
  if (/^(am|is|are|was|were)$/.test(o) && /^(am|is|are|was|were)$/.test(r)) return 'فعل to be لازم يناسب الفاعل: I am، he is، we are.';
  switch (ruleId) {
    case 'UPPERCASE_SENTENCE_START':
      return 'أول كلمة بالجملة تبدي بحرف كبير.';
    case 'I_LOWERCASE':
      return 'الضمير I دائماً يكتب كبير.';
    case 'EN_A_VS_AN':
      return 'قبل الكلمة اللي تبدي بصوت حرف علة نستخدم an، وغيرها a.';
    case 'ENGLISH_WORD_REPEAT_RULE':
      return 'الكلمة مكررة مرتين.';
    case 'DT_DT':
      return 'ما نحط أداتين ورا بعض (مثل the a).';
    case 'COMMA_PARENTHESIS_WHITESPACE':
    case 'WHITESPACE_RULE':
      return 'انتبه على الفراغات حول علامات الترقيم.';
    case 'MISSING_VERB':
      return 'الجملة ناقصها فعل.';
  }
  if (/AGREEMENT|AGR/.test(ruleId)) return 'الفعل لازم يناسب الفاعل.';
  if (/PAST|TENSE|VBD|VBN/.test(ruleId)) return 'انتبه على زمن الفعل.';
  switch (category) {
    case 'TYPOS':
      return 'غلط إملائي، شوف الكلمة المقترحة.';
    case 'CASING':
      return 'انتبه على الحروف الكبيرة والصغيرة.';
    case 'PUNCTUATION':
      return 'انتبه على علامات الترقيم.';
    case 'GRAMMAR':
      return 'غلط بالقواعد.';
    case 'CONFUSED_WORDS':
      return 'هالكلمة تنخلط ويا كلمة ثانية تشبهها.';
    default:
      return 'اقتراح لتحسين الجملة.';
  }
}

export function parseMatches(text: string, matches: LTMatch[]): WritingIssue[] {
  return matches.map((m) => {
    const original = text.slice(m.offset, m.offset + m.length);
    const replacement = m.replacements[0]?.value ?? null;
    const style = m.rule.issueType === 'style' || m.rule.category.id === 'STYLE' || m.rule.category.id === 'REDUNDANCY';
    return {
      offset: m.offset,
      length: m.length,
      original,
      replacement,
      message: m.message,
      hintAr: arabicHint(m.rule.id, m.rule.category.id, original, replacement),
      severity: style ? 'style' : 'error',
      ruleId: m.rule.id,
    };
  });
}

export class OfflineError extends Error {}
export class RateLimitError extends Error {}

export async function checkWriting(
  text: string,
  opts: { language?: 'en-US' | 'en-GB'; limiter?: RateLimiter; fetchImpl?: typeof fetch; now?: number } = {},
): Promise<WritingIssue[]> {
  if (opts.limiter && !opts.limiter.tryTake(opts.now ?? Date.now())) throw new RateLimitError('rate limited');
  const body = new URLSearchParams({ text, language: opts.language ?? 'en-US' });
  let res: Response;
  try {
    res = await (opts.fetchImpl ?? fetch)(LANGUAGETOOL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: body.toString(),
    });
  } catch {
    throw new OfflineError('network');
  }
  if (res.status === 429) throw new RateLimitError('rate limited');
  if (!res.ok) throw new Error(`LanguageTool ${res.status}`);
  const json = (await res.json()) as { matches: LTMatch[] };
  return parseMatches(text, json.matches ?? []);
}

/** Apply one suggestion to the text. */
export function applyFix(text: string, issue: WritingIssue): string {
  if (issue.replacement === null) return text;
  return text.slice(0, issue.offset) + issue.replacement + text.slice(issue.offset + issue.length);
}

export function usesWord(text: string, word: string): boolean {
  const esc = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${esc}\\b`, 'i').test(text);
}
