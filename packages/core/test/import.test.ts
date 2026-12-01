import { describe, expect, it } from 'vitest';
import { createInitialState, importWords, notebookEntries, parseWordList } from '../src';
import { catalog } from './fixture';

const NOW = Date.UTC(2026, 11, 1, 5);

describe('parseWordList', () => {
  it('reads one English word per line, numbering and bullets removed', () => {
    expect(parseWordList('1. apple\n- borrow\n• take off\n\n2) Hello world')).toEqual([{ en: 'apple' }, { en: 'borrow' }, { en: 'take off' }, { en: 'Hello world' }]);
  });
  it('reads CSV / TSV / dash formats with optional Arabic and example', () => {
    const csv = 'word,meaning,example\ncommute,التنقل اليومي للشغل,My commute takes 40 minutes.\n"get on well","يتفاهم ويا",\nfeedback\t\tThanks for your feedback.\nrent - إيجار\nqueue: طابور';
    expect(parseWordList(csv)).toEqual([
      { en: 'commute', ar: 'التنقل اليومي للشغل', example: 'My commute takes 40 minutes.' },
      { en: 'get on well', ar: 'يتفاهم ويا' },
      { en: 'feedback', example: 'Thanks for your feedback.' },
      { en: 'rent', ar: 'إيجار' },
      { en: 'queue', ar: 'طابور' },
    ]);
  });
  it('splits comma lists of English words, skips duplicates, headers and junk', () => {
    expect(parseWordList('apple, banana, car\nApple\nكلمة\n12345\nword')).toEqual([{ en: 'apple' }, { en: 'banana' }, { en: 'car' }]);
  });
});

describe('importWords', () => {
  it('adds words without Arabic, fills known meanings from the dictionary and skips existing ones', () => {
    const s = createInitialState(NOW, 'd');
    const r = importWords(s, catalog, parseWordList('apple\nborrow\nzeitgeist\ncommute,التنقل'), NOW);
    expect(r.added).toBe(4);
    expect(r.filled).toBe(2);
    expect(r.untranslated).toBe(1);
    const list = notebookEntries(r.state, catalog);
    expect(list.find((e) => e.en === 'zeitgeist')!.ar).toBe('');
    expect(list.find((e) => e.en === 'apple')!.ar).toBe('تفاحة');
    const again = importWords(r.state, catalog, parseWordList('apple\nzeitgeist,روح العصر'), NOW);
    expect(again.added).toBe(0);
    expect(again.existing).toBe(2);
    expect(notebookEntries(again.state, catalog).find((e) => e.en === 'zeitgeist')!.ar).toBe('روح العصر');
  });
});
