import type { AppState, Catalog, Story } from './models';
import { LEVELS } from './models';

/** Stories are read in order inside each level; the first of a level is always open. */
export function storyUnlocked(state: AppState, catalog: Catalog, story: Story): boolean {
  const sameLevel = catalog.stories.filter((s) => s.level === story.level).sort((a, b) => a.order - b.order);
  const idx = sameLevel.findIndex((s) => s.id === story.id);
  if (idx <= 0) return true;
  const prev = sameLevel[idx - 1]!;
  return !!state.progress.stories[prev.id]?.done || !!state.progress.stories[story.id]?.done;
}

/** The story to suggest: in progress first, then the next unread one at (or below) the learner's level. */
export function nextStory(state: AppState, catalog: Catalog): Story | null {
  const sorted = [...catalog.stories].sort((a, b) => a.order - b.order);
  const inProgress = sorted.find((s) => {
    const p = state.progress.stories[s.id];
    return p && !p.done && p.progress > 0;
  });
  if (inProgress) return inProgress;
  const lvl = LEVELS.indexOf(state.profile.level);
  const candidates = [
    ...sorted.filter((s) => s.level === state.profile.level),
    ...sorted.filter((s) => LEVELS.indexOf(s.level) < lvl),
    ...sorted.filter((s) => LEVELS.indexOf(s.level) > lvl),
  ];
  return candidates.find((s) => !state.progress.stories[s.id]?.done && storyUnlocked(state, catalog, s)) ?? null;
}

import type { GlossaryItem, Pos } from './models';
import { XP, addXp, awardBadges } from './gamification';
import { dayKey } from './date';
import { wordCount } from './text';

export const storyWordCount = (s: Story) => wordCount(s.paragraphs.join(' '));

export function setStoryProgress(state: AppState, storyId: string, progress: number): AppState {
  const cur = state.progress.stories[storyId] ?? { progress: 0, done: false };
  if (progress <= cur.progress) return state;
  return { ...state, progress: { ...state.progress, stories: { ...state.progress.stories, [storyId]: { ...cur, progress: Math.min(1, progress) } } } };
}

/** Finishing the comprehension quiz marks the story read (+15 XP, +5 per correct answer the first time). */
export function finishStory(state: AppState, storyId: string, correct: number, now: number): AppState {
  const cur = state.progress.stories[storyId] ?? { progress: 1, done: false };
  const first = !cur.done;
  const xp = first ? XP.storyRead + correct * XP.storyQuizCorrect : 0;
  const progress = addXp(state.progress, xp, dayKey(now));
  const next: AppState = {
    ...state,
    progress: {
      ...progress,
      stories: { ...progress.stories, [storyId]: { progress: 1, done: true, quizCorrect: Math.max(correct, cur.quizCorrect ?? 0), finishedAt: cur.finishedAt ?? now } },
    },
  };
  return awardBadges(next, now).state;
}

function stems(token: string): string[] {
  const t = token.toLowerCase().replace(/[^a-z']/g, '').replace(/'s$/, '');
  const out = new Set([t]);
  if (t.endsWith('ies')) out.add(t.slice(0, -3) + 'y');
  if (t.endsWith('es')) out.add(t.slice(0, -2));
  if (t.endsWith('s')) out.add(t.slice(0, -1));
  if (t.endsWith('ed')) {
    out.add(t.slice(0, -2));
    out.add(t.slice(0, -1));
    if (t.endsWith('ied')) out.add(t.slice(0, -3) + 'y');
  }
  if (t.endsWith('ing')) {
    out.add(t.slice(0, -3));
    out.add(t.slice(0, -3) + 'e');
  }
  return [...out].filter(Boolean);
}

/** Meaning for a tapped word: the story glossary first, then the curriculum (with simple inflections). */
export function lookupWord(token: string, story: Story, catalog: Catalog): (GlossaryItem & { inGlossary: boolean }) | null {
  const forms = stems(token);
  const clean = forms[0] ?? '';
  const g = story.glossary.find((x) => x.en.toLowerCase() === clean || forms.includes(x.en.toLowerCase()));
  if (g) return { ...g, inGlossary: true };
  for (const f of forms) {
    const w = catalog.words.find((x) => x.en.toLowerCase() === f);
    if (w) return { en: w.en, ipa: w.ipa, pos: w.pos as Pos, ar: w.ar, inGlossary: false };
  }
  return null;
}
