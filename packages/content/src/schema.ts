import { z } from 'zod';

export const level = z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
export const topic = z.enum(['daily', 'work', 'tech', 'conversation']);
export const pos = z.enum(['noun', 'verb', 'adjective', 'adverb', 'preposition', 'pronoun', 'conjunction', 'determiner', 'phrase', 'number', 'interjection']);

const arabic = z.string().min(1).regex(/[؀-ۿ]/, 'must contain Arabic');
const english = z
  .string()
  .min(1)
  .regex(/^[\x20-\x7E’—–éÉ…→]+$/, 'English text must be plain ASCII')
  .refine((s) => !/lorem|ipsum|placeholder|todo|xxx/i.test(s), 'placeholder text');
const ipa = z.string().regex(/^\/[^/]+\/$/, 'IPA must be wrapped in slashes');

export const wordSchema = z.object({
  id: z.string().regex(/^(a1|a2|b1|b2|c1|c2)-\d{3}$/),
  en: english,
  ipa,
  pos,
  ar: arabic,
  exampleEn: english,
  exampleAr: arabic,
  note: arabic.optional(),
  level,
  topic,
});

export const sentenceSchema = z.object({
  id: z.string().regex(/^s-(a1|a2|b1|b2|c1|c2)-\d{3}$/),
  en: english,
  ar: arabic,
  level,
  topic,
  wordIds: z.array(z.string()),
});

export const grammarSchema = z.object({
  id: z.string().regex(/^g-(a1|a2|b1|b2|c1|c2)-\d{2}$/),
  level,
  order: z.number().int().positive(),
  title: english,
  explainAr: arabic,
  explainEn: english,
  table: z.array(z.object({ subject: english, form: english })).min(2),
  examples: z.array(z.object({ en: english, ar: arabic })).min(2).max(3),
  exercises: z
    .array(
      z.object({
        prompt: english.refine((s) => s.split('___').length === 2, 'prompt needs exactly one ___'),
        options: z.array(english).min(3).max(4),
        answer: english,
        ar: arabic,
        why: arabic,
      }),
    )
    .min(3)
    .max(6),
});

export const storySchema = z.object({
  id: z.string().regex(/^st-\d{2}$/),
  level,
  order: z.number().int().min(1).max(24),
  title: english,
  minutes: z.number().int().min(1).max(15),
  paragraphs: z.array(english).min(2),
  glossary: z.array(z.object({ en: english, ipa, pos, ar: arabic })).min(4),
  questions: z
    .array(z.object({ q: english, qAr: arabic, options: z.array(english).length(4), answer: z.number().int().min(0).max(3) }))
    .length(4),
});

export const placementSchema = z.object({
  id: z.string().regex(/^p-(a1|a2|b1|b2|c1|c2)-\d{2}$/),
  level,
  skill: z.enum(['vocab', 'grammar', 'reading']),
  instructionAr: arabic,
  prompt: english,
  options: z.array(z.string().min(1)).length(4),
  answer: z.number().int().min(0).max(3),
});
