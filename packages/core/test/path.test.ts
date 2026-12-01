import { describe, expect, it } from 'vitest';
import { buildCheckpoint, buildPath, createInitialState, currentPathNode, finishCheckpoint, findPathNode, learnWord, setPlacement, startPathLesson, type AppState } from '../src';
import { catalog } from './fixture';

const NOW = Date.UTC(2026, 5, 1, 9);
const fresh = (): AppState => ({ ...createInitialState(NOW, 'dev-1'), profile: { ...createInitialState(NOW, 'dev-1').profile, onboarded: true, name: 'Ali' } });

describe('stages path', () => {
  it('starts at the first A1 word set and locks what comes after', () => {
    const units = buildPath(fresh(), catalog);
    const all = units.flatMap((u) => u.nodes);
    expect(all[0]!.status).toBe('current');
    expect(all[0]!.kind).toBe('words');
    expect(all.filter((n) => n.status === 'current')).toHaveLength(1);
    expect(all.find((n) => n.level === 'A2')!.status).toBe('locked');
    // Every level ends with a test.
    expect(all.filter((n) => n.kind === 'checkpoint').map((n) => n.level)).toEqual(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
    // The test of your own level can always be taken.
    expect(all.find((n) => n.id === 'A1-test')!.status).toBe('open');
  });

  it('moves on when a set is learned, and opens lower levels after placement', () => {
    let s = fresh();
    const first = currentPathNode(buildPath(s, catalog))!;
    for (const id of first.wordIds) s = learnWord(s, id, NOW);
    const next = currentPathNode(buildPath(s, catalog))!;
    expect(next.id).not.toBe(first.id);
    expect(findPathNode(buildPath(s, catalog), first.id)!.status).toBe('done');

    const b1 = setPlacement(fresh(), 'B1', 10, 15);
    const units = buildPath(b1, catalog);
    expect(units.flatMap((u) => u.nodes).filter((n) => n.level === 'A1').every((n) => n.status === 'open' || n.status === 'done')).toBe(true);
    expect(currentPathNode(units)!.level).toBe('B1');
  });

  it('starts a node as a lesson with its own words', () => {
    const s = fresh();
    const node = currentPathNode(buildPath(s, catalog))!;
    const next = startPathLesson(s, catalog, node.id, NOW);
    expect(next.session?.pathNodeId).toBe(node.id);
    const newStep = next.session!.plan.steps.find((x) => x.kind === 'new');
    expect(newStep && newStep.kind === 'new' && newStep.wordIds.every((id) => node.wordIds.includes(id))).toBe(true);
    expect(next.session!.plan.steps.at(-1)!.kind).toBe('quiz');
    // Locked nodes do not start.
    const locked = buildPath(s, catalog).flatMap((u) => u.nodes).find((n) => n.status === 'locked')!;
    expect(startPathLesson(s, catalog, locked.id, NOW)).toBe(s);
  });

  it('level test promotes only when passed at your level', () => {
    const s = fresh();
    const qs = buildCheckpoint(s, catalog, 'A1', NOW);
    expect(qs.length).toBeGreaterThan(0);
    expect(qs.every((q) => q.answer >= 0 && q.answer < q.options.length)).toBe(true);
    const fail = finishCheckpoint(s, 'A1', 5, 12);
    expect(fail.passed).toBe(false);
    expect(fail.state.profile.level).toBe('A1');
    const pass = finishCheckpoint(s, 'A1', 10, 12);
    expect(pass.promotedTo).toBe('A2');
    expect(pass.state.profile.level).toBe('A2');
    expect(pass.state.progress.checkpoints.A1).toBe(83);
    // Retaking a lower level's test does not move you down or up.
    const again = finishCheckpoint(pass.state, 'A1', 12, 12);
    expect(again.promotedTo).toBe(null);
    expect(again.state.profile.level).toBe('A2');
  });
});

describe('path chests', () => {
  it('every unit ends with a chest that opens once for XP when reached', async () => {
    const { openChest, CHEST_XP } = await import('../src');
    let s = fresh();
    const units = buildPath(s, catalog);
    expect(units.filter((u) => u.nodes.some((n) => n.kind === 'words')).every((u) => u.nodes.some((n) => n.kind === 'chest'))).toBe(true);
    const chest = units[0]!.nodes.find((n) => n.kind === 'chest')!;
    expect(openChest(s, catalog, chest.id, NOW)).toBe(null); // locked
    for (const n of units[0]!.nodes) {
      if (n.kind === 'words') for (const id of n.wordIds) s = learnWord(s, id, NOW);
      if (n.kind === 'grammar') s = { ...s, progress: { ...s.progress, grammarDone: [...s.progress.grammarDone, n.grammarId!] } };
      if (n.kind === 'story') s = { ...s, progress: { ...s.progress, stories: { ...s.progress.stories, [n.storyId!]: { progress: 1, done: true, quizCorrect: 4 } } } };
    }
    const xp = s.progress.xp;
    const r = openChest(s, catalog, chest.id, NOW)!;
    expect(r.state.progress.xp).toBe(xp + CHEST_XP);
    expect(openChest(r.state, catalog, chest.id, NOW)).toBe(null);
  });
});
