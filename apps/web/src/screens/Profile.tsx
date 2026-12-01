import { Link } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { BADGES, cefrProgress, flameTier, dayKey, freezeAvailable, knownWordCount, levelFromXp, liveStreak, storiesDone, weekXpBars } from '@itaalam/core';
import { useApp } from '../lib/store';
import { En, Header, TabBar } from '../components/ui';
import { Icon, type IconName } from '../components/Icon';
import { StreakFlame } from '../components/StreakFlame';
import { Avatar } from '../components/Avatar';

export default function Profile() {
  const { state, catalog } = useApp();
  const today = dayKey(Date.now());
  const cefr = cefrProgress(state, catalog);
  const days = Math.max(1, Math.round((Date.now() - state.profile.createdAt) / 86_400_000));
  const bars = weekXpBars(state.progress, today);
  const max = Math.max(30, ...bars.map((b) => b.xp));
  const acc = state.progress.quiz.total ? Math.round((state.progress.quiz.correct / state.progress.quiz.total) * 100) : 0;
  const stats = [
    [String(liveStreak(state.progress.streak, today)), ar.streakDays],
    [String(knownWordCount(state)), ar.knownWords],
    [String(storiesDone(state)), ar.storiesRead],
    [`${acc}%`, ar.quizAccuracy],
  ];
  return (
    <div className="screen has-tabs">
      <Header title={ar.profile} right={<Link className="ib ib-card" to="/settings" aria-label={ar.settings}><Icon name="gear" /></Link>} />
      <div style={{ padding: '16px 20px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Avatar name={state.profile.name} photo={state.profile.photo} />
            <div style={{ flex: 1 }}>
              <p className="d" style={{ fontSize: 18, fontWeight: 700 }}>{state.profile.name}</p>
              <p className="muted" style={{ fontSize: 13 }}>
                {ar.levelSince(levelFromXp(state.progress.xp), days)}
                {state.profile.age !== null && ` · ${ar.ageYears(state.profile.age)}`}
              </p>
            </div>
            <Link className="ib ib-tint" to="/profile/edit" aria-label={ar.editProfile}><Icon name="pencil" /></Link>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
            <En style={{ fontWeight: 700 }}>{cefr.level}</En>
            {cefr.next && <span className="muted">{`${cefr.pct}% للـ`}<En>{cefr.next}</En></span>}
          </div>
          <div className="progress"><div style={{ width: `${cefr.pct}%` }} /></div>
          <p className="muted" style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
            <StreakFlame tier={flameTier(state.progress.streak, today)} size={16} animate={false} />
            {freezeAvailable(state.progress.streak, today) ? ar.freezeLeft : ar.freezeUsed}
          </p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
          {stats.map(([v, k]) => (
            <div key={k} className="stat">
              <span className="v" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                {k === ar.streakDays && <StreakFlame tier={flameTier(state.progress.streak, today)} size={28} label={ar.days(liveStreak(state.progress.streak, today))} />}
                <En>{v}</En>
              </span>
              <span className="k">{k}</span>
            </div>
          ))}
        </div>
        <div className="card" style={{ borderRadius: 22, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <p className="d" style={{ fontSize: 14, fontWeight: 700 }}>{ar.weekPoints}</p>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 84 }} role="img" aria-label={bars.map((b, i) => `${ar.weekDays[i]} ${b.xp}`).join('، ')}>
            {bars.map((b, i) => (
              <div key={b.day} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                <div style={{ width: '100%', height: Math.max(6, Math.round((b.xp / max) * 62)), borderRadius: 8, background: b.isToday ? 'var(--accent)' : 'var(--tint)' }} />
                <span className="d" style={{ fontSize: 11, color: 'var(--muted)' }}>{ar.weekDays[i]}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="d" style={{ fontSize: 14, fontWeight: 700 }}>{ar.badges}</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 10, rowGap: 14 }}>
          {BADGES.map((b) => {
            const on = !!state.progress.badges[b.id];
            return (
              <div key={b.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, opacity: on ? 1 : 0.45 }}>
                <span style={{ width: 56, height: 56, borderRadius: 20, background: on ? 'var(--accent)' : 'var(--field)', color: on ? 'var(--onAccent)' : 'var(--muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {b.icon === 'flame' ? <StreakFlame tier={on ? 2 : 0} size={30} animate={false} /> : <Icon name={b.icon as IconName} size={24} />}
                </span>
                <span style={{ fontSize: 11, textAlign: 'center', color: 'var(--muted)' }}>{ar.badgeNames[b.id]}</span>
                <span className="sr-only">{on ? '✓' : ar.locked}</span>
              </div>
            );
          })}
        </div>
      </div>
      <TabBar />
    </div>
  );
}
