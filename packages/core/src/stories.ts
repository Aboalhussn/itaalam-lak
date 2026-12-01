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
