import { useState } from 'react';
import { Link } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { WEEKLY_EVERY, WEEKLY_SECTIONS, buildWeeklyTest, finishWeeklyTest, lessonsTowardWeekly, weeklyUnlocked, type QuizQuestion } from '@itaalam/core';
import { useApp } from '../lib/store';
import { QuestionCard } from '../components/Question';
import { En, Foot, Header, Mascot, TopBar } from '../components/ui';
import { Icon, type IconName } from '../components/Icon';

const ICONS: Record<string, IconName> = { vocab: 'notebook', grammar: 'pencil', listening: 'headphones', reading: 'book' };

export default function WeeklyTest() {
  const { state, catalog, update } = useApp();
  const [qs, setQs] = useState<QuizQuestion[] | null>(null);
  const [i, setI] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState<number | null>(null);
  const unlocked = weeklyUnlocked(state);
  const weekN = Math.floor((Date.now() - state.profile.createdAt) / (7 * 86_400_000)) + 1;

  if (done !== null)
    return (
      <div className="screen has-foot">
        <div className="hero" style={{ borderRadius: '0 0 36px 36px', height: 360, position: 'relative', overflow: 'hidden', flex: 'none' }}>
          <Mascot style={{ position: 'absolute', left: 30, bottom: -60, height: 320 }} />
          <div style={{ position: 'absolute', right: 24, top: 90, width: 180, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p style={{ fontSize: 15, color: 'var(--onHeroMuted)' }}>{ar.weeklyDone}</p>
            <En style={{ fontSize: 64, fontWeight: 800, color: 'var(--accent)', lineHeight: 1 }}>{`${done}%`}</En>
            <En className="chip chip-accent" style={{ alignSelf: 'flex-start' }}>+50 XP</En>
          </div>
        </div>
        <Foot><Link className="btn btn-primary" to="/home">{ar.backHome}</Link></Foot>
      </div>
    );

  if (qs) {
    const q = qs[i]!;
    return (
      <div className="screen has-foot">
        <TopBar to="/home" progress={i / qs.length} label={<En>{`${i + 1} / ${qs.length}`}</En>} />
        <div className="body" style={{ paddingBottom: 260 }}>
          <QuestionCard
            key={q.id + i}
            q={q}
            xp={0}
            onAnswer={(c) => c === q.answer && setCorrect((x) => x + 1)}
            onNext={() => {
              if (i + 1 < qs.length) return setI(i + 1);
              const score = Math.round((correct / qs.length) * 100);
              update((s) => finishWeeklyTest(s, correct, qs.length, Date.now()));
              setDone(score);
            }}
          />
        </div>
      </div>
    );
  }

  const last = state.progress.weekly.lastScore;
  return (
    <div className="screen has-foot">
      <Header title={ar.weeklyTest} back="/home" />
      <div style={{ padding: '20px 20px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="hero" style={{ borderRadius: 26, padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="chip chip-sm chip-accent" style={{ alignSelf: 'flex-start' }}>{ar.weekN(weekN)}</span>
          <h2 className="d" style={{ fontSize: 22, fontWeight: 800 }}>{ar.weeklyHeadline}</h2>
          <p style={{ fontSize: 14, color: 'var(--onHeroMuted)' }}>{ar.weeklyMeta}</p>
        </div>
        {(Object.keys(WEEKLY_SECTIONS) as (keyof typeof WEEKLY_SECTIONS)[]).map((k) => (
          <div key={k} className="card" style={{ borderRadius: 18, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ width: 42, height: 42, borderRadius: 14, background: 'var(--tint)', color: 'var(--link)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={ICONS[k]!} /></span>
            <span style={{ flex: 1, fontSize: 15, fontWeight: 600 }}>{ar.sections[k]}</span>
            <span className="muted" style={{ fontSize: 13 }}>{ar.countQuestions(WEEKLY_SECTIONS[k])}</span>
          </div>
        ))}
        {last !== null && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--successBg)', borderRadius: 18, padding: '12px 16px' }}>
            <span style={{ fontSize: 14, color: 'var(--success)' }}>{ar.lastWeekScore}</span>
            <En style={{ fontSize: 18, fontWeight: 800, color: 'var(--success)' }}>{`${last}%`}</En>
          </div>
        )}
        {!unlocked && (
          <div style={{ background: 'var(--warnBg)', color: 'var(--warn)', borderRadius: 18, padding: '12px 16px', fontSize: 14 }}>
            {ar.weeklyLocked} · {ar.weeklyLockedProgress(Math.min(WEEKLY_EVERY, lessonsTowardWeekly(state)))}
          </div>
        )}
      </div>
      <Foot>
        <button className="btn btn-primary" disabled={!unlocked} onClick={() => { setQs(buildWeeklyTest(state, catalog, Date.now())); setI(0); setCorrect(0); }}>
          {ar.startWeekly}
        </button>
      </Foot>
    </div>
  );
}
