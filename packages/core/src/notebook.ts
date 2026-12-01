import type { AppState, Card, Catalog, Topic } from './models';
import { dueCards, isHard, strength } from './srs';

export type NotebookFilter = 'all' | 'stories' | 'mine' | 'hard';

export interface NotebookEntry {
  cardId: string;
  en: string;
  ar: string;
  topic: Topic | 'grammar';
  source: Card['source'];
  storyOrder: number | null;
  strength: number;
  hard: boolean;
  createdAt: number;
}

/** Everything the learner has met, newest first (grammar mistake cards are review-only). */
export function notebookEntries(state: AppState, catalog: Catalog): NotebookEntry[] {
  const words = new Map(catalog.words.map((w) => [w.id, w]));
  const stories = new Map(catalog.stories.map((s) => [s.id, s.order]));
  const out: NotebookEntry[] = [];
  for (const c of Object.values(state.cards)) {
    let en = '';
    let ar = '';
    let topic: NotebookEntry['topic'] = 'daily';
    if (c.kind === 'word') {
      const w = words.get(c.refId);
      if (!w) continue;
      en = w.en;
      ar = w.ar;
      topic = w.topic;
    } else if (c.kind === 'custom') {
      const w = state.custom[c.refId];
      if (!w) continue;
      en = w.en;
      ar = w.ar;
      topic = w.topic;
    } else continue;
    out.push({
      cardId: c.id,
      en,
      ar,
      topic,
      source: c.source,
      storyOrder: c.storyId ? (stories.get(c.storyId) ?? null) : null,
      strength: strength(c),
      hard: isHard(c),
      createdAt: c.createdAt,
    });
  }
  return out.sort((a, b) => b.createdAt - a.createdAt);
}

export function filterNotebook(entries: NotebookEntry[], filter: NotebookFilter, query: string): NotebookEntry[] {
  const q = query.trim().toLowerCase();
  return entries.filter((e) => {
    if (filter === 'stories' && e.source !== 'story') return false;
    if (filter === 'mine' && e.source !== 'user') return false;
    if (filter === 'hard' && !e.hard) return false;
    if (q && !e.en.toLowerCase().includes(q) && !e.ar.includes(q)) return false;
    return true;
  });
}

export function dueTodayCount(state: AppState, now: number): number {
  return dueCards(state.cards, now).length;
}
