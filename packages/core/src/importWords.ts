import type { AppState, Catalog, CustomWord, Topic } from './models';
import { newCard } from './srs';

/** One row from a word file: English is required, Arabic meaning and example are optional. */
export interface ImportEntry {
  en: string;
  ar?: string;
  example?: string;
}

const ARABIC = /[؀-ۿ]/;
const ENGLISH_WORD = /^[A-Za-z][A-Za-z' .\-/]*[A-Za-z.]$|^[A-Za-z]$/;
const HEADER = /^(word|words|english|en|term|vocabulary|كلمة|الكلمة|الكلمات)$/i;
export const IMPORT_LIMIT = 2000;

function splitCsvLine(line: string, sep: string): string[] {
  const out: string[] = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '"') {
      if (q && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else q = !q;
    } else if (ch === sep && !q) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out.map((c) => c.trim());
}

function clean(s: string): string {
  return s
    .replace(/^﻿/, '')
    .replace(/^\s*(?:\d+[.)\-:]|[-*•·–])\s*/, '') // numbering / bullets
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Read a word list from a .txt / .csv / .tsv file (Excel and Google Sheets can save as CSV).
 * Accepts one word per line, "word,meaning[,example]", tab-separated, or "word - meaning" / "word = meaning" / "word: meaning".
 * A line of English words separated by commas with no Arabic becomes several words.
 */
export function parseWordList(text: string): ImportEntry[] {
  const out: ImportEntry[] = [];
  const seen = new Set<string>();
  const push = (en: string, ar?: string, example?: string) => {
    const e = clean(en).replace(/^["']|["']$/g, '');
    if (!e || e.length > 60 || !ENGLISH_WORD.test(e) || HEADER.test(e)) return;
    const key = e.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    const a = ar?.trim();
    const x = example?.trim();
    out.push({ en: e, ...(a && ARABIC.test(a) ? { ar: a } : {}), ...(x && /[A-Za-z]/.test(x) && x.length > e.length ? { example: x } : {}) });
  };
  for (const raw of text.split(/\r?\n/)) {
    // Keep tabs for column detection; clean each column afterwards.
    const line = raw.replace(/^\uFEFF/, '').trim().replace(/^(?:\d+[.)\-:]|[-*•·–])\s*/, '');
    if (!line) continue;
    let cols: string[];
    if (line.includes('\t')) cols = line.split('\t').map((c) => c.trim());
    else if (line.includes(';') && !line.includes(',')) cols = splitCsvLine(line, ';');
    else if (line.includes(',')) cols = splitCsvLine(line, ',');
    else {
      const m = line.match(/^(.+?)\s+(?:[-–—=:|])\s+(.+)$/) ?? line.match(/^([A-Za-z][A-Za-z' .\-]*?)\s*[:=|]\s*(.+)$/);
      cols = m ? [m[1]!, m[2]!] : [line];
    }
    cols = cols.map(clean).filter((c) => c !== '');
    if (!cols.length) continue;
    if (HEADER.test(cols[0]!)) continue; // a header row such as "word,meaning,example"
    const hasArabic = cols.some((c) => ARABIC.test(c));
    // "apple, banana, car": a list of English words on one line.
    if (!hasArabic && cols.length > 1 && cols.every((c) => ENGLISH_WORD.test(clean(c)) && clean(c).split(' ').length <= 3)) {
      cols.forEach((c) => push(c));
      continue;
    }
    // English word first; meaning is the first Arabic column; example is an English sentence column.
    const en = cols[0]!;
    const ar = cols.slice(1).find((c) => ARABIC.test(c));
    const example = cols.slice(1).find((c) => !ARABIC.test(c) && /\s/.test(c));
    push(en, ar, example);
    if (out.length >= IMPORT_LIMIT) break;
  }
  return out.slice(0, IMPORT_LIMIT);
}

export interface ImportResult {
  state: AppState;
  added: number;
  /** Words already in the notebook. */
  existing: number;
  /** Words with no Arabic in the file whose meaning was filled from the app's dictionary. */
  filled: number;
  /** Words saved without a translation. */
  untranslated: number;
}

/**
 * Add imported words to the notebook. Words the app knows use the curriculum entry (meaning, IPA, example);
 * others become custom words, with an empty meaning if the file had none. All enter review from tomorrow.
 */
export function importWords(state: AppState, catalog: Catalog, entries: ImportEntry[], now: number, topic: Topic = 'daily'): ImportResult {
  const byEn = new Map(catalog.words.map((w) => [w.en.toLowerCase(), w]));
  const customByEn = new Map(Object.values(state.custom).map((c) => [c.en.toLowerCase(), c]));
  const cards = { ...state.cards };
  const custom = { ...state.custom };
  let added = 0;
  let existing = 0;
  let filled = 0;
  let untranslated = 0;
  entries.forEach((e, i) => {
    const key = e.en.toLowerCase();
    const known = byEn.get(key);
    if (known && !e.ar) {
      const id = `word:${known.id}`;
      if (cards[id]) return void existing++;
      cards[id] = newCard('word', known.id, 'user', now);
      added++;
      filled++;
      return;
    }
    const prev = customByEn.get(key);
    if (prev) {
      // Fill a missing meaning from a later file, otherwise skip.
      if (!prev.ar && e.ar) custom[prev.id] = { ...prev, ar: e.ar };
      return void existing++;
    }
    if (known && cards[`word:${known.id}`]) return void existing++;
    const id = `f${now.toString(36)}${i.toString(36)}`;
    const word: CustomWord = { id, en: e.en, ar: e.ar ?? '', topic, addedAt: now, ...(e.example ? { example: e.example } : {}) };
    custom[id] = word;
    customByEn.set(key, word);
    const card = newCard('custom', id, 'user', now);
    cards[card.id] = card;
    added++;
    if (!e.ar) untranslated++;
  });
  return { state: { ...state, cards, custom }, added, existing, filled, untranslated };
}

/** Give a word its meaning later (e.g. after importing it without one). */
export function setCustomMeaning(state: AppState, customId: string, ar: string): AppState {
  const c = state.custom[customId];
  if (!c) return state;
  return { ...state, custom: { ...state.custom, [customId]: { ...c, ar: ar.trim() } } };
}
