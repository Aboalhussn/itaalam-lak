import { z } from 'zod';
import type { Catalog } from '@itaalam/core';
import { makeCloze, wordCount } from '@itaalam/core';
import { grammarSchema, placementSchema, sentenceSchema, storySchema, wordSchema } from './schema';

export interface Report {
  errors: string[];
  counts: Record<string, number>;
}

/** Schema + cross-item checks. Used by CI (`pnpm validate:content`) and tests. */
export function validateCatalog(c: Catalog, opts: { requireFull?: boolean } = {}): Report {
  const errors: string[] = [];
  const check = <T>(name: string, schema: z.ZodType<T>, items: unknown[]) =>
    items.forEach((it, i) => {
      const r = schema.safeParse(it);
      if (!r.success)
        errors.push(
          `${name}[${i}] ${(it as { id?: string }).id ?? ''}: ${r.error.issues.map((x) => `${x.path.join('.')} ${x.message}`).join('; ')}`,
        );
    });
  check('word', wordSchema, c.words);
  check('sentence', sentenceSchema, c.sentences);
  check('grammar', grammarSchema, c.grammar);
  check('story', storySchema, c.stories);
  check('placement', placementSchema, c.placement);

  const dup = (name: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) errors.push(`duplicate ${name} id ${id}`);
      seen.add(id);
    }
  };
  dup('word', c.words.map((w) => w.id));
  dup('sentence', c.sentences.map((s) => s.id));
  dup('grammar', c.grammar.map((g) => g.id));
  dup('story', c.stories.map((s) => s.id));
  dup('placement', c.placement.map((p) => p.id));
  dup('word headword', c.words.map((w) => `${w.en.toLowerCase()}|${w.pos}`));
  dup('sentence text', c.sentences.map((s) => s.en.toLowerCase()));

  const wordIds = new Set(c.words.map((w) => w.id));
  for (const w of c.words) {
    if (!w.id.startsWith(w.level.toLowerCase())) errors.push(`word ${w.id} id/level mismatch`);
    if (!makeCloze(w.exampleEn, w.en)) errors.push(`word ${w.id} "${w.en}": example must contain the word`);
  }
  for (const s of c.sentences) {
    for (const id of s.wordIds) if (!wordIds.has(id)) errors.push(`sentence ${s.id} links unknown word ${id}`);
    if (!s.id.includes(s.level.toLowerCase())) errors.push(`sentence ${s.id} id/level mismatch`);
  }
  for (const g of c.grammar) {
    for (const [i, e] of g.exercises.entries()) {
      if (!e.options.includes(e.answer)) errors.push(`grammar ${g.id} ex ${i}: answer not in options`);
      if (new Set(e.options).size !== e.options.length) errors.push(`grammar ${g.id} ex ${i}: duplicate options`);
    }
  }
  for (const s of c.stories) {
    const words = wordCount(s.paragraphs.join(' '));
    const RANGE = { A1: [120, 300], A2: [250, 500], B1: [400, 800], B2: [500, 1000], C1: [600, 1200], C2: [700, 1400] } as const;
    const [min, max] = RANGE[s.level];
    if (words < min || words > max) errors.push(`story ${s.id} has ${words} words, expected ${min}-${max} for ${s.level}`);
    const text = s.paragraphs.join(' ').toLowerCase();
    for (const g of s.glossary) if (!text.includes(g.en.toLowerCase())) errors.push(`story ${s.id} glossary "${g.en}" not in text`);
    for (const [i, q] of s.questions.entries()) if (new Set(q.options).size !== 4) errors.push(`story ${s.id} q${i}: duplicate options`);
  }
  const sorted = [...c.stories].sort((a, b) => a.order - b.order);
  for (let i = 1; i < sorted.length; i++) {
    const a = sorted[i - 1]!;
    const b = sorted[i]!;
    if (wordCount(b.paragraphs.join(' ')) < wordCount(a.paragraphs.join(' ')) - 20)
      errors.push(`story ${b.id} should not be much shorter than ${a.id}`);
  }
  for (const level of ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const) {
    const n = c.placement.filter((p) => p.level === level).length;
    if (n !== 15) errors.push(`placement needs 15 ${level} items, has ${n}`);
  }
  for (const p of c.placement) if (new Set(p.options).size !== 4) errors.push(`placement ${p.id}: duplicate options`);

  const counts = {
    words: c.words.length,
    sentences: c.sentences.length,
    grammar: c.grammar.length,
    stories: c.stories.length,
    placement: c.placement.length,
  };
  if (opts.requireFull) {
    const targets = { words: 1400, sentences: 580, grammar: 36, stories: 24 };
    for (const [k, v] of Object.entries(targets)) if ((counts as Record<string, number>)[k]! < v) errors.push(`${k}: ${counts[k as keyof typeof counts]} < ${v}`);
  }
  return { errors, counts };
}
