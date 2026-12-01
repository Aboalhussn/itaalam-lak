import { Link, Navigate } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { dayKey, flameTier, liveStreak, tierForDays, tierUp } from '@itaalam/core';
import { useApp } from '../lib/store';
import { nextStory } from '@itaalam/core';
import { En, Foot, Mascot } from '../components/ui';
import { Icon } from '../components/Icon';
import { StreakFlame } from '../components/StreakFlame';
import { Celebration } from '../components/Celebration';
import { useSfxOnMount } from '../lib/sfx';

export default function Done() {
  const { state, catalog, update } = useApp();
  useSfxOnMount('complete');
  const s = state.session;
  if (!s || !s.done) return <Navigate to="/home" replace />;
  const today = dayKey(Date.now());
  const streak = liveStreak(state.progress.streak, today);
  const newStep = s.plan.steps.find((x) => x.kind === 'new');
  const newCount = newStep?.kind === 'new' ? newStep.wordIds.length : 0;
  const acc = s.total ? Math.round((s.correct / s.total) * 100) : 100;
  const minutes = Math.max(1, Math.round(((s.finishedAt ?? Date.now()) - s.startedAt) / 60000));
  const story = nextStory(state, catalog);
  const newTier = s.celebrated ? null : tierUp(s.streakBefore ?? streak, streak);
  const stats = [
    { v: <En>{`+${s.xp} XP`}</En>, k: ar.xpToday },
    { v: <En>{String(newCount)}</En>, k: ar.newWords },
    { v: <En>{`${acc}%`}</En>, k: ar.accuracy },
    { v: <span className="d">{ar.minShort(Math.min(minutes, 99))}</span>, k: ar.lessonTime },
  ];
  return (
    <div className="screen has-foot2">
      {newTier !== null && (
        <Celebration
          from={tierForDays(s.streakBefore ?? 0)}
          to={newTier}
          days={streak}
          onDone={() => update((x) => (x.session ? { ...x, session: { ...x.session, celebrated: true } } : x))}
        />
      )}
      <div className="hero" style={{ borderRadius: '0 0 40px 40px', height: 400, position: 'relative', overflow: 'hidden', flex: 'none' }}>
        <div style={{ position: 'absolute', width: 260, height: 260, borderRadius: '50%', background: 'var(--accent)', left: -40, top: 120 }} />
        <Mascot style={{ position: 'absolute', left: 30, bottom: -40, height: 340 }} />
        <div style={{ position: 'absolute', right: 24, top: 90, width: 170, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="chip chip-accent" style={{ alignSelf: 'flex-start' }}>
            <StreakFlame tier={flameTier(state.progress.streak, today)} size={20} />
            {ar.daysExcl(streak)}
          </span>
          <h1 className="d" style={{ fontSize: 30, fontWeight: 800, lineHeight: 1.35 }}>{ar.doneTitle}</h1>
          <p style={{ fontSize: 15, color: 'var(--onHeroMuted)' }}>{ar.donePraise}</p>
        </div>
      </div>
      <div style={{ padding: '20px 20px 0', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
        {stats.map((x) => (
          <div key={x.k} className="stat">
            <span className="v">{x.v}</span>
            <span className="k">{x.k}</span>
          </div>
        ))}
      </div>
      <Foot>
        {s.pathNodeId && (
          <Link className="btn btn-primary" to="/path">
            <Icon name="path" />
            {ar.backToPath}
          </Link>
        )}
        {story && !s.pathNodeId && (
          <Link className="btn btn-accent" to={`/stories/${story.id}`}>
            <Icon name="book" />
            {ar.readStory}
          </Link>
        )}
        <Link className="btn btn-ghost" to="/home">
          {ar.backHome}
        </Link>
      </Foot>
    </div>
  );
}
