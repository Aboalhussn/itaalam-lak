import type { Catalog, Word } from '../src/models';

const w = (id: string, en: string, ar: string, pos: Word['pos'], level: Word['level'], topic: Word['topic'], ex: string): Word => ({
  id,
  en,
  ipa: '/x/',
  pos,
  ar,
  exampleEn: ex,
  exampleAr: 'مثال',
  level,
  topic,
});

export const catalog: Catalog = {
  words: [
    w('a1-001', 'apple', 'تفاحة', 'noun', 'A1', 'daily', 'I eat an apple every day.'),
    w('a1-002', 'water', 'ماي', 'noun', 'A1', 'daily', 'Can I have some water?'),
    w('a1-003', 'office', 'مكتب', 'noun', 'A1', 'work', 'My office is small.'),
    w('a1-004', 'phone', 'تلفون', 'noun', 'A1', 'tech', 'My phone is new.'),
    w('a1-005', 'hello', 'هلو، مرحبا', 'interjection', 'A1', 'conversation', 'Hello, how are you?'),
    w('a1-006', 'bread', 'خبز', 'noun', 'A1', 'daily', 'We buy bread in the morning.'),
    w('a1-007', 'boss', 'المدير', 'noun', 'A1', 'work', 'My boss is kind.'),
    w('a1-008', 'laptop', 'لابتوب', 'noun', 'A1', 'tech', 'I work on my laptop.'),
    w('a1-009', 'eat', 'ياكل', 'verb', 'A1', 'daily', 'We eat lunch at two.'),
    w('a1-010', 'drink', 'يشرب', 'verb', 'A1', 'daily', 'I drink tea every morning.'),
    w('a2-001', 'deadline', 'آخر موعد للتسليم', 'noun', 'A2', 'work', 'The deadline for the design is Friday.'),
    w('a2-002', 'borrow', 'يستعير', 'verb', 'A2', 'daily', 'Can I borrow your charger?'),
    w('a2-003', 'appointment', 'موعد', 'noun', 'A2', 'work', "I have a doctor's appointment at 10."),
    w('a2-004', 'download', 'ينزّل', 'verb', 'A2', 'tech', 'Download the app today.'),
  ],
  sentences: [
    { id: 's-001', en: 'Could you send me the file, please?', ar: 'ممكن تدزلي الملف رجاءً؟', level: 'A2', topic: 'work', wordIds: [] },
    { id: 's-002', en: "I'd like a cup of tea, please.", ar: 'أريد كوب چاي، رجاءً.', level: 'A1', topic: 'daily', wordIds: [] },
    { id: 's-003', en: 'My phone is new.', ar: 'تلفوني جديد.', level: 'A1', topic: 'tech', wordIds: ['a1-004'] },
    { id: 's-004', en: 'I eat an apple every day.', ar: 'آكل تفاحة كل يوم.', level: 'A1', topic: 'daily', wordIds: ['a1-001'] },
    { id: 's-005', en: 'We buy bread in the morning.', ar: 'نشتري خبز الصبح.', level: 'A1', topic: 'daily', wordIds: ['a1-006'] },
  ],
  grammar: [
    {
      id: 'g-a1-01',
      level: 'A1',
      order: 1,
      title: 'Present Simple',
      explainAr: 'للعادات',
      explainEn: 'For habits',
      table: [{ subject: 'He / She / It', form: 'work[s]' }],
      examples: [{ en: 'She *works* in a bank.', ar: 'هي تشتغل بمصرف.' }],
      exercises: [
        { prompt: 'She ___ to work by bus.', options: ['go', 'goes', 'going'], answer: 'goes', ar: 'هي تروح للشغل بالباص.', why: 'ويا she نضيف es' },
        { prompt: 'They ___ tea.', options: ['drink', 'drinks', 'drinking'], answer: 'drink', ar: 'هم يشربون چاي.', why: 'ويا they بدون s' },
      ],
    },
  ],
  stories: [],
  placement: [
    ...(['A1', 'A2', 'B1'] as const).flatMap((level) =>
      Array.from({ length: 15 }, (_, i) => ({
        id: `p-${level}-${i}`,
        level,
        skill: (['vocab', 'grammar', 'reading'] as const)[i % 3]!,
        instructionAr: 'اختار',
        prompt: `Q ${level} ${i} ___`,
        options: ['a', 'b', 'c', 'd'],
        answer: 1,
      })),
    ),
  ],
};
