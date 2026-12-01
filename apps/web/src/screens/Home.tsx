import { Link } from 'react-router-dom';
import ar from '@itaalam/i18n';
import {
  dayKey,
  storiesDone,
  flameTier,
  ensureSession,
  levelFromXp,
  liveStreak,
  minutesOfDay,
  stepSize,
  weekDays,
  weeklyUnlocked,
  type LessonStep,
} from '@itaalam/core';
import { grammarById } from '@itaalam/content';
import { useApp } from '../lib/store';
import { useNow } from '../lib/hooks';
import { En, TabBar } from '../components/ui';
import { Icon } from '../components/Icon';
import { StreakFlame } from '../components/StreakFlame';
import { nextStory } from '@itaalam/core';
import { PATH_DECOS } from '@itaalam/theme';
import { ArtView } from '../components/Art';

function stepCount(step: LessonStep) {
  const n = stepSize(step);
  switch (step.kind) {
    case 'review':
    case 'new':
      return ar.countWords(n);
    case 'listening':
    case 'speak':
      return ar.countSentences(n);
    case 'grammar':
      return <En>{grammarById.get(step.lessonId)?.title ?? ''}</En>;
    case 'quiz':
      return ar.countQuestions(n);
  }
}

export default function Home() {
  const { state, catalog } = useApp();
  const now = useNow();
  const today = dayKey(now);
  // Preview today's plan without saving it until the learner starts.
  const s = state.session?.date === today ? state : ensureSession(state, catalog, now);
  const session = s.session!;
  const steps = session.plan.steps;
  const started = state.session?.date === today && (session.stepIndex > 0 || session.itemIndex > 0);
  const done = session.done;
  const current = done ? steps.length : session.stepIndex;
  const streak = liveStreak(state.progress.streak, today);
  const level = levelFromXp(state.progress.xp);
  const week = weekDays(today);
  const lessonDays = new Set(state.progress.lessonDays);
  const story = nextStory(state, catalog);
  const greeting = minutesOfDay(now) < 12 * 60 ? ar.goodMorning : ar.goodEvening;

  return (
    <div className="screen has-tabs">
      <div className="hero" style={{ borderRadius: '0 0 32px 32px', padding: '56px 20px 22px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <p className="hero-muted" style={{ fontSize: 14 }}>{greeting}</p>
            <h1 className="d" style={{ fontSize: 24, fontWeight: 800 }}>{state.profile.name}</h1>
          </div>
          <Link className="ib" to="/settings" aria-label={ar.settings} style={{ background: 'var(--heroOverlaySoft)', color: 'var(--onHero)' }}>
            <Icon name="bell" />
          </Link>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <span className="chip chip-accent">
            <StreakFlame tier={flameTier(state.progress.streak, today)} size={20} />
            {ar.days(streak)}
          </span>
          <span className="chip chip-hero">
            <Icon name="bolt" size={16} />
            <En>{`${state.progress.xp} XP`}</En>
          </span>
          <span className="chip chip-hero">
            <En>{state.profile.level}</En> · {ar.levelN(level)}
          </span>
        </div>
      </div>

      <div style={{ padding: '16px 20px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <section className="card" style={{ borderRadius: 26, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }} aria-labelledby="today-h">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 id="today-h" className="d" style={{ fontSize: 18, fontWeight: 700 }}>{ar.todayLesson}</h2>
            <span className="chip chip-sm chip-tint">
              <Icon name="clock" size={14} />
              {ar.minutes(state.settings.lessonMinutes)}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div className="progress" style={{ height: 8 }}>
              <div style={{ width: `${(current / steps.length) * 100}%` }} />
            </div>
            <span className="muted" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>{ar.stepOf(Math.min(current, steps.length), steps.length)}</span>
          </div>
          <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column' }}>
            {steps.map((st, i) => {
              const isDone = i < current;
              const isCur = i === current && !done;
              return (
                <li key={st.kind} style={{ display: 'flex', alignItems: 'center', gap: 12, height: 30 }}>
                  {isDone ? (
                    <span style={{ width: 26, height: 26, borderRadius: '50%', background: 'var(--success)', color: 'var(--onSuccess)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="check" size={15} stroke={3} />
                    </span>
                  ) : isCur ? (
                    <span style={{ width: 26, height: 26, borderRadius: '50%', border: '3px solid var(--accent)', background: 'var(--card)' }} />
                  ) : (
                    <span style={{ width: 26, height: 26, borderRadius: '50%', border: '2px solid var(--line)' }} />
                  )}
                  <span style={{ flex: 1, fontSize: 15, fontWeight: isCur ? 700 : 500 }}>{ar.stepNames[st.kind]}</span>
                  <span className="muted" style={{ fontSize: 13 }}>{stepCount(st)}</span>
                  {isDone && <span className="sr-only">✓</span>}
                </li>
              );
            })}
          </ol>
          {done ? (
            <Link className="btn btn-ghost" to="/done">
              <Icon name="check" stroke={2.5} />
              {ar.lessonDoneToday}
            </Link>
          ) : (
            <Link className="btn btn-primary" to="/lesson">
              {started ? ar.continueLesson : ar.startLesson}
            </Link>
          )}
        </section>

        <div className="card" style={{ borderRadius: 22, padding: '12px 14px', display: 'flex', justifyContent: 'space-between' }} aria-label={ar.days(streak)}>
          {week.map((d, i) => {
            const did = lessonDays.has(d);
            const isToday = d === today;
            const base = { width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700 } as const;
            return did ? (
              <span key={d} className="d" style={{ ...base, background: 'var(--accent)', color: 'var(--onAccent)' }}>
                <Icon name="check" size={14} stroke={3} />
              </span>
            ) : (
              <span key={d} className="d" style={{ ...base, border: isToday ? '2.5px solid var(--accent)' : '1.5px solid var(--line)', color: isToday ? 'var(--text)' : 'var(--muted)' }}>
                {ar.weekDays[i]}
              </span>
            );
          })}
        </div>

        {weeklyUnlocked(state) && (
          <Link to="/weekly" className="row-card" style={{ borderRadius: 22, borderColor: 'var(--accent)' }}>
            <span style={{ width: 48, height: 48, borderRadius: 16, background: 'var(--accent)', color: 'var(--onAccent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="star" size={22} />
            </span>
            <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span className="d" style={{ fontSize: 15, fontWeight: 700 }}>{ar.weeklyCardTitle}</span>
              <span className="muted" style={{ fontSize: 12 }}>{ar.weeklyCardSub}</span>
            </span>
            <Icon name="chevronLeft" color="var(--muted)" />
          </Link>
        )}

        {story && (
          <Link to={`/stories/${story.id}`} className="row-card" style={{ borderRadius: 22 }}>
            <span style={{ width: 48, height: 48, borderRadius: 16, background: 'var(--tint)', color: 'var(--link)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="book" size={22} />
            </span>
            <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span className="muted" style={{ fontSize: 12 }}>{ar.storyForRoad(story.minutes)}</span>
              <En style={{ fontSize: 16, fontWeight: 700, textAlign: 'right' }}>{story.title}</En>
            </span>
            <Icon name="chevronLeft" color="var(--muted)" />
          </Link>
        )}

        <Link to="/stories" className="hero stories-card" aria-label={ar.allStories}>
          <ArtView art={PATH_DECOS[1]!} width={64} />
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span className="d" style={{ fontSize: 17, fontWeight: 800 }}>{ar.storiesCardTitle}</span>
            <span style={{ fontSize: 13, color: 'var(--onHeroMuted)' }}>{ar.storiesCardSub(storiesDone(state), catalog.stories.length)}</span>
            <span className="progress" style={{ height: 6, background: 'var(--heroTrack)', marginTop: 2 }}>
              <span style={{ display: 'block', height: '100%', width: `${Math.round((storiesDone(state) / Math.max(1, catalog.stories.length)) * 100)}%`, background: 'var(--accent)' }} />
            </span>
          </span>
          <Icon name="chevronLeft" />
        </Link>
        <Link to="/writing" className="row-card" style={{ borderRadius: 22 }}>
          <span style={{ width: 48, height: 48, borderRadius: 16, background: 'var(--tint)', color: 'var(--link)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="pencil" size={22} />
          </span>
          <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span className="d" style={{ fontSize: 15, fontWeight: 700 }}>{ar.writingCardTitle}</span>
            <span className="muted" style={{ fontSize: 12 }}>{ar.writingCardSub}</span>
          </span>
          <Icon name="chevronLeft" color="var(--muted)" />
        </Link>
      </div>
      <TabBar />
    </div>
  );
}
