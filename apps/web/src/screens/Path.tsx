import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { CHECKPOINT_PASS, buildPath, dayKey, flameTier, liveStreak, nodeProgress, openChest, startPathLesson, type PathNode, type PathUnit } from '@itaalam/core';
import { grammarById, storyById, wordById } from '@itaalam/content';
import { useApp } from '../lib/store';
import { speak } from '../lib/speech';
import { playSfx } from '../lib/sfx';
import { En, Mascot, Sheet, TabBar } from '../components/ui';
import { Icon, type IconName } from '../components/Icon';
import { Avatar } from '../components/Avatar';
import { StreakFlame } from '../components/StreakFlame';

const ICON: Record<PathNode['kind'], IconName> = { words: 'star', grammar: 'pencil', story: 'book', chest: 'star', checkpoint: 'trophy' };
const OFFSETS = [0, 42, 70, 42, 0, -42, -70, -42];
const ROW = 104;

export function nodeTitle(n: PathNode): string {
  if (n.kind === 'words') return ar.nodeWords(ar.topics[n.topic ?? 'daily'] ?? '');
  if (n.kind === 'grammar') return `${ar.nodeGrammar} · ${grammarById.get(n.grammarId ?? '')?.title ?? ''}`;
  if (n.kind === 'story') return `${ar.nodeStory} · ${storyById.get(n.storyId ?? '')?.title ?? ''}`;
  if (n.kind === 'chest') return ar.chestTitle;
  return `${ar.nodeTest} ⁦${n.level}⁩`;
}

/** Level colours as CSS variables (theme tokens unitA1 / unitA1Lip …). */
const unitVars = (level: string) => ({ '--face': `var(--unit${level})`, '--lip': `var(--unit${level}Lip)` }) as CSSProperties;

function Chest({ size, open, locked }: { size: number; open: boolean; locked: boolean }) {
  const face = locked ? 'var(--nodeLocked)' : 'var(--chest)';
  const lip = locked ? 'var(--nodeLockedLip)' : 'var(--chestLip)';
  const dark = locked ? 'var(--nodeLockedIcon)' : 'var(--chestDark)';
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      {open ? <path d="M10 22 L54 22 L58 8 L14 8 Z" fill={lip} /> : <path d="M8 28 Q8 12 24 12 L40 12 Q56 12 56 28 Z" fill={face} />}
      <rect x={8} y={28} width={48} height={26} rx={5} fill={face} />
      <rect x={8} y={44} width={48} height={10} rx={4} fill={lip} />
      <rect x={14} y={open ? 8 : 12} width={6} height={open ? 46 : 42} fill={lip} />
      <rect x={44} y={open ? 8 : 12} width={6} height={open ? 46 : 42} fill={lip} />
      <rect x={27} y={30} width={10} height={12} rx={3} fill={dark} />
    </svg>
  );
}

function Ring({ size, value }: { size: number; value: number }) {
  const r = size / 2 - 5;
  const len = 2 * Math.PI * r;
  return (
    <svg className="path-ring" width={size} height={size} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--line)" strokeWidth={8} fill="none" />
      {value > 0 && <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--face)" strokeWidth={8} fill="none" strokeLinecap="round" strokeDasharray={`${len * value} ${len}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />}
    </svg>
  );
}

function PathButton({ n, onPick, cur }: { n: PathNode; onPick: () => void; cur?: React.Ref<HTMLButtonElement> }) {
  const label = `${nodeTitle(n)}${n.status === 'done' ? ' ✓' : n.status === 'locked' ? ` · ${ar.lockedNode}` : ''}`;
  const current = n.status === 'current';
  if (n.kind === 'chest')
    return (
      <div className="path-slot">
        {current && <span className="path-bubble d" style={{ color: 'var(--chestDark)' }}>{ar.startBubble}</span>}
        <button ref={cur} className={`path-chest ${n.status}`} aria-label={label} onClick={onPick}>
          <Chest size={84} open={n.done} locked={n.status === 'locked'} />
        </button>
      </div>
    );
  return (
    <div className="path-slot">
      {current && <Ring size={n.kind === 'checkpoint' ? 116 : 106} value={nodeProgress(n)} />}
      {current && <span className="path-bubble d" style={{ color: 'var(--face)' }}>{ar.startBubble}</span>}
      <button ref={cur} className={`path-btn ${n.status} ${n.kind}`} aria-label={label} onClick={onPick}>
        <span className="face">
          <Icon name={n.status === 'locked' ? 'lock' : n.status === 'done' && n.kind !== 'checkpoint' ? 'check' : ICON[n.kind]} size={n.kind === 'checkpoint' ? 36 : 32} stroke={2.8} />
        </span>
      </button>
    </div>
  );
}

export default function Path() {
  const { state, catalog, update } = useApp();
  const nav = useNavigate();
  const units = useMemo(() => buildPath(state, catalog), [state, catalog]);
  const [picked, setPicked] = useState<PathNode | null>(null);
  const [guide, setGuide] = useState<PathUnit | null>(null);
  const [reward, setReward] = useState<number | null>(null);
  const current = useRef<HTMLButtonElement>(null);
  const today = dayKey(Date.now());
  const streak = liveStreak(state.progress.streak, today);
  useEffect(() => {
    current.current?.scrollIntoView({ block: 'center' });
  }, []);
  const open = (n: PathNode) => {
    setPicked(null);
    if (n.kind === 'story' && n.storyId) return nav(`/stories/${n.storyId}`);
    if (n.kind === 'checkpoint') return nav(`/checkpoint/${n.level}`);
    if (n.kind === 'chest') {
      const r = openChest(state, catalog, n.id, Date.now());
      if (r) {
        update(() => r.state);
        if (state.settings.soundEffects) playSfx('complete');
        setReward(r.xp);
      }
      return;
    }
    update((s) => startPathLesson(s, catalog, n.id, Date.now()));
    nav('/lesson');
  };
  const guideWords = guide ? guide.nodes.flatMap((n) => n.wordIds).map((id) => wordById.get(id)).filter((w) => !!w) : [];
  return (
    <div className="screen has-tabs path-screen">
      <header className="path-top">
        <Link to="/profile" aria-label={ar.profile}><Avatar name={state.profile.name} photo={state.profile.photo} size={42} /></Link>
        <span className="path-level" style={unitVars(state.profile.level)} aria-label={`${ar.yourLevel} ${state.profile.level}`}>
          <En className="chip-level">{state.profile.level}</En>
          <span className="muted d" style={{ fontSize: 13 }}>{ar.levelNames[state.profile.level]}</span>
        </span>
        <span className="path-streak" aria-label={ar.streakShort(streak)}>
          <En style={{ color: streak > 0 ? 'var(--chestDark)' : 'var(--muted)' }}>{String(streak)}</En>
          <StreakFlame tier={flameTier(state.progress.streak, today)} size={30} />
        </span>
      </header>
      {units.map((u) => {
        const locked = u.nodes.every((n) => n.status === 'locked');
        const phase = u.index % 2 === 0 ? 0 : 4;
        const decoRight = OFFSETS[(phase + 2) % OFFSETS.length]! < 0;
        return (
          <section key={u.id} style={unitVars(u.level)} aria-label={ar.unitHeading(u.level, u.index + 1)}>
            <div className="path-banner-wrap">
              <div className="path-banner">
                <div style={{ flex: 1, padding: '14px 18px' }}>
                  <p className="d" style={{ fontSize: 13, fontWeight: 600, color: 'var(--onHeroMuted)' }}>{ar.unitHeading(u.level, u.index + 1)}</p>
                  <h2 className="d" style={{ fontSize: 19, fontWeight: 800 }}>{ar.topicsLong[u.topic]}</h2>
                </div>
                <button className="path-guide" aria-label={ar.unitGuide} onClick={() => setGuide(u)}><Icon name="notebook" size={26} stroke={2.4} /></button>
              </div>
            </div>
            <div className="path-body" style={{ height: u.nodes.length * ROW + 30 }}>
              {u.nodes.length > 2 && (
                <div className="path-deco" style={{ top: ROW * 0.6, [decoRight ? 'right' : 'left']: 22, opacity: locked ? 0.3 : 1 }} aria-hidden="true">
                  <Mascot flip={decoRight} style={{ height: 150 }} />
                </div>
              )}
              {u.nodes.map((n, i) => (
                <div key={n.id} className="path-row" style={{ top: i * ROW }}>
                  <div style={{ transform: `translateX(${OFFSETS[(phase + i) % OFFSETS.length]}px)` }}>
                    <PathButton n={n} onPick={() => setPicked(n)} cur={n.status === 'current' ? current : undefined} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
      <div style={{ height: 40 }} />
      {picked && (
        <Sheet label={nodeTitle(picked)} onClose={() => setPicked(null)}>
          <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{nodeTitle(picked)}</h2>
          {picked.kind === 'words' && <p className="muted" style={{ fontSize: 14 }}>{ar.wordsLearned(picked.learned, picked.wordIds.length)}</p>}
          {picked.kind === 'chest' && <p className="muted" style={{ fontSize: 14 }}>{picked.done ? ar.chestEmpty : picked.status === 'locked' ? ar.chestHint : ar.chestReward(20)}</p>}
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
          ) : picked.kind === 'chest' ? (
            !picked.done && <button className="btn btn-accent" onClick={() => open(picked)}>{ar.chestOpen}</button>
          ) : (
            <button className="btn btn-primary" onClick={() => open(picked)}>
              {picked.kind === 'checkpoint' ? ar.startTest : picked.status === 'done' ? ar.practiceNode : picked.status === 'current' && picked.learned > 0 ? ar.continueNode : ar.startNode}
            </button>
          )}
        </Sheet>
      )}
      {reward !== null && (
        <Sheet label={ar.chestOpened} onClose={() => setReward(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }} role="status">
            <Chest size={110} open locked={false} />
            <h2 className="d" style={{ fontSize: 22, fontWeight: 800 }}>{ar.chestOpened}</h2>
            <p className="d" style={{ fontSize: 16, fontWeight: 600, color: 'var(--link)' }}>{ar.chestReward(reward)}</p>
          </div>
          <button className="btn btn-primary" onClick={() => setReward(null)}>{ar.next}</button>
        </Sheet>
      )}
      {guide && (
        <Sheet label={ar.unitGuide} onClose={() => setGuide(null)}>
          <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{`${ar.unitGuide} · ${ar.unitHeading(guide.level, guide.index + 1)}`}</h2>
          <p className="muted" style={{ fontSize: 13 }}>{ar.unitGuideHint}</p>
          <div style={{ maxHeight: 380, overflowY: 'auto' }}>
            {guideWords.map((w) => (
              <button key={w!.id} className="guide-row" onClick={() => speak(w!.en, { accent: state.settings.accent, rate: 0.9 })}>
                <Icon name="speaker" size={18} />
                <span className="en" lang="en" style={{ flex: 1, fontWeight: 700, textAlign: 'left' }}>{w!.en}</span>
                <span className="muted" style={{ fontSize: 14 }}>{w!.ar}</span>
              </button>
            ))}
          </div>
        </Sheet>
      )}
      <TabBar />
    </div>
  );
}
