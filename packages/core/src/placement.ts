import type { Level, PlacementItem } from './models';
import { LEVELS } from './models';
import { type Rng, shuffle } from './rng';

export const PLACEMENT_QUESTIONS = 15;

export interface PlacementState {
  level: Level;
  asked: { id: string; level: Level; correct: boolean }[];
}

export const startPlacement = (): PlacementState => ({ level: 'A2', asked: [] });

/** Next unseen item at the current level (falls back to neighbouring levels). Null when done. */
export function nextPlacementItem(pool: PlacementItem[], st: PlacementState, rng: Rng): PlacementItem | null {
  if (st.asked.length >= PLACEMENT_QUESTIONS) return null;
  const seen = new Set(st.asked.map((a) => a.id));
  const order = [st.level, ...LEVELS.filter((l) => l !== st.level)];
  for (const level of order) {
    const items = pool.filter((p) => p.level === level && !seen.has(p.id));
    if (items.length) {
      // Rotate skills: avoid repeating the previous skill when possible.
      const lastSkill = pool.find((p) => p.id === st.asked[st.asked.length - 1]?.id)?.skill;
      const varied = items.filter((p) => p.skill !== lastSkill);
      return shuffle(varied.length ? varied : items, rng)[0] ?? null;
    }
  }
  return null;
}

/** Staircase: correct → one level up, wrong (or "I don't know") → one level down. */
export function answerPlacement(st: PlacementState, item: PlacementItem, correct: boolean): PlacementState {
  const i = LEVELS.indexOf(st.level);
  const next = correct ? Math.min(i + 1, LEVELS.length - 1) : Math.max(i - 1, 0);
  return { level: LEVELS[next] ?? st.level, asked: [...st.asked, { id: item.id, level: item.level, correct }] };
}

export function placementResult(st: PlacementState): { level: Level; correct: number; total: number } {
  const correct = st.asked.filter((a) => a.correct).length;
  let level: Level = 'A1';
  for (const l of LEVELS) {
    const at = st.asked.filter((a) => a.level === l);
    if (at.length < 2) continue;
    const acc = at.filter((a) => a.correct).length / at.length;
    if (acc >= 0.6) level = l;
  }
  return { level, correct, total: st.asked.length };
}
