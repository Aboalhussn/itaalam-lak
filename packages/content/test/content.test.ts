import { describe, expect, it } from 'vitest';
import { answerPlacement, buildDailyLesson, buildWeeklyTest, createInitialState, ensureSession, LEVELS, makeRng, nextPlacementItem, placementResult, startPlacement } from '@itaalam/core';
import { catalog } from '../src';
import { validateCatalog } from '../src/validate';

const NOW = Date.UTC(2026, 11, 1, 5, 0);

describe('content', () => {
  it('passes schema and cross checks', () => {
    const r = validateCatalog(catalog);
    expect(r.errors).toEqual([]);
  });
  it('has the phase-1 seed amounts', () => {
    expect(catalog.words.filter((w) => w.level !== 'B1').length).toBeGreaterThanOrEqual(300);
    expect(catalog.sentences.length).toBeGreaterThanOrEqual(120);
    expect(catalog.grammar.length).toBeGreaterThanOrEqual(8);
    expect(catalog.placement).toHaveLength(90);
  });
  it('builds full lessons for every level and length', () => {
    for (const level of LEVELS) {
      for (const minutes of [10, 15, 20] as const) {
        const s = createInitialState(NOW, `d-${level}`);
        s.profile.level = level;
        s.settings.lessonMinutes = minutes;
        const plan = buildDailyLesson(s, catalog, '2026-12-01', NOW);
        const kinds = plan.steps.map((x) => x.kind);
        expect(kinds).toEqual(['new', 'listening', 'speak', 'grammar', 'quiz']);
        const quiz = plan.steps.at(-1)!;
        if (quiz.kind === 'quiz') {
          expect(quiz.questions).toHaveLength(5);
          for (const q of quiz.questions) {
            expect(q.options[q.answer]).toBeDefined();
            expect(new Set(q.options).size).toBe(q.options.length);
          }
        }
      }
    }
  });
  it('builds a 20-question weekly test', () => {
    const s = ensureSession(createInitialState(NOW, 'w'), catalog, NOW);
    s.profile.level = 'A2';
    const qs = buildWeeklyTest(s, catalog, NOW);
    expect(qs).toHaveLength(20);
    expect(qs.filter((q) => q.type === 'grammar')).toHaveLength(5);
    expect(qs.filter((q) => q.type === 'listening')).toHaveLength(4);
    expect(qs.filter((q) => q.type === 'reading')).toHaveLength(3);
  });

  it('placement reaches every level from A1 to C2', () => {
    const run = (knows: (l: string) => boolean) => {
      let st = startPlacement();
      const rng = makeRng(1);
      for (let item = nextPlacementItem(catalog.placement, st, rng); item; item = nextPlacementItem(catalog.placement, st, rng)) {
        st = answerPlacement(st, item, knows(item.level));
      }
      return placementResult(st).level;
    };
    expect(run(() => true)).toBe('C2');
    expect(run(() => false)).toBe('A1');
    expect(run((l) => LEVELS.indexOf(l as never) <= LEVELS.indexOf('B2'))).toBe('B2');
    for (const l of LEVELS) expect(catalog.words.some((w) => w.level === l)).toBe(true);
  });
});
