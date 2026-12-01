import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { CHECKPOINT_PASS, buildPath, levelPathProgress, startPathLesson, type PathNode } from '@itaalam/core';
import { grammarById, storyById } from '@itaalam/content';
import { useApp } from '../lib/store';
import { Header, Sheet, TabBar } from '../components/ui';
import { Icon, type IconName } from '../components/Icon';

const ICON: Record<PathNode['kind'], IconName> = { words: 'star', grammar: 'pencil', story: 'book', checkpoint: 'trophy' };
const OFFSETS = [0, 46, 70, 46, 0, -46, -70, -46];

export function nodeTitle(n: PathNode): string {
  if (n.kind === 'words') return ar.nodeWords(ar.topics[n.topic ?? 'daily'] ?? '');
  if (n.kind === 'grammar') return `${ar.nodeGrammar} · ${grammarById.get(n.grammarId ?? '')?.title ?? ''}`;
  if (n.kind === 'story') return `${ar.nodeStory} · ${storyById.get(n.storyId ?? '')?.title ?? ''}`;
  return `${ar.nodeTest} ⁦${n.level}⁩`;
}

export default function Path() {
  const { state, catalog, update } = useApp();
  const nav = useNavigate();
  const units = useMemo(() => buildPath(state, catalog), [state, catalog]);
  const [picked, setPicked] = useState<PathNode | null>(null);
  const current = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    current.current?.scrollIntoView({ block: 'center' });
  }, []);
  const open = (n: PathNode) => {
    setPicked(null);
    if (n.kind === 'story' && n.storyId) return nav(`/stories/${n.storyId}`);
    if (n.kind === 'checkpoint') return nav(`/checkpoint/${n.level}`);
    update((s) => startPathLesson(s, catalog, n.id, Date.now()));
    nav('/lesson');
  };
  let k = 0;
  return (
    <div className="screen has-tabs">
      <Header title={ar.path} />
      <p className="muted" style={{ fontSize: 13, padding: '6px 20px 0' }}>{ar.pathHint}</p>
      {units.map((u, ui) => {
        const firstOfLevel = ui === 0 || units[ui - 1]!.level !== u.level;
        return (
          <section key={u.id} style={{ padding: '18px 20px 0', display: 'flex', flexDirection: 'column', gap: 14 }} aria-label={`${u.level} ${ar.unitN(u.index + 1)}`}>
            {firstOfLevel && (
              <div className="hero" style={{ borderRadius: 24, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <h2 className="d" style={{ fontSize: 20, fontWeight: 800 }}>{ar.levelTitle(u.level, ar.levelNames[u.level] ?? '')}</h2>
                <div className="progress" style={{ background: 'var(--heroOverlay)' }}>
                  <div style={{ width: `${Math.round(levelPathProgress(units, u.level) * 100)}%`, background: 'var(--accent)' }} />
                </div>
              </div>
            )}
            <div style={{ background: 'var(--tint)', color: 'var(--link)', borderRadius: 18, padding: '10px 14px', fontSize: 14, fontWeight: 700 }} className="d">
              {`${ar.unitN(u.index + 1)} · ${ar.topicsLong[u.topic] ?? ''}`}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, padding: '6px 0' }}>
              {u.nodes.map((n) => {
                const off = OFFSETS[k++ % OFFSETS.length]!;
                const cur = n.status === 'current';
                return (
                  <div key={n.id} style={{ transform: `translateX(${off}px)`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                    {cur && <span className="chip chip-sm chip-accent d">{ar.youAreHere}</span>}
                    <button
                      ref={cur ? current : undefined}
                      className={`path-node ${n.status} ${n.kind}`}
                      aria-label={`${nodeTitle(n)}${n.status === 'done' ? ' ✓' : n.status === 'locked' ? ` · ${ar.lockedNode}` : ''}`}
                      onClick={() => setPicked(n)}
                    >
                      <Icon name={n.status === 'locked' ? 'lock' : n.status === 'done' && n.kind !== 'checkpoint' ? 'check' : ICON[n.kind]} size={cur ? 34 : 28} stroke={2.4} />
                    </button>
                    {n.kind === 'words' && n.learned > 0 && n.status !== 'done' && <span className="en muted" style={{ fontSize: 11 }}>{`${n.learned}/${n.wordIds.length}`}</span>}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
      <div style={{ height: 40 }} />
      {picked && (
        <Sheet label={nodeTitle(picked)} onClose={() => setPicked(null)}>
          <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{nodeTitle(picked)}</h2>
          {picked.kind === 'words' && <p className="muted" style={{ fontSize: 14 }}>{ar.wordsLearned(picked.learned, picked.wordIds.length)}</p>}
          {picked.kind === 'checkpoint' && (
            <>
              <p className="muted" style={{ fontSize: 14, lineHeight: 1.7 }}>{ar.testIntro(picked.level, CHECKPOINT_PASS, 12)}</p>
              {state.progress.checkpoints[picked.level] !== undefined && <p style={{ fontSize: 14, color: 'var(--link)' }}>{ar.testBest(state.progress.checkpoints[picked.level]!)}</p>}
            </>
          )}
          {picked.status === 'locked' ? (
            <p className="muted" style={{ display: 'flex', gap: 8, alignItems: 'center', background: 'var(--field)', borderRadius: 16, padding: 14, fontSize: 14 }}>
              <Icon name="lock" />
              {ar.lockedNode}
            </p>
          ) : (
            <button className="btn btn-primary" onClick={() => open(picked)}>
              {picked.kind === 'checkpoint' ? ar.startTest : picked.status === 'done' ? ar.practiceNode : picked.status === 'current' && picked.learned > 0 ? ar.continueNode : ar.startNode}
            </button>
          )}
        </Sheet>
      )}
      <TabBar />
    </div>
  );
}
