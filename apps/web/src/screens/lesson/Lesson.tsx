import { useCallback, useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { advance, dayKey, ensureSession, finishLesson, planProgress, stepSize } from '@itaalam/core';
import { useApp } from '../../lib/store';
import { En, Loading, TopBar } from '../../components/ui';
import Review from './Review';
import NewWord from './NewWord';
import Listening from './Listening';
import Speak from './Speak';
import Grammar from './Grammar';
import Quiz from './Quiz';
import QuizReview from './QuizReview';

export default function Lesson() {
  const { state, catalog, update } = useApp();
  const nav = useNavigate();
  const today = dayKey(Date.now());
  const session = state.session?.date === today ? state.session : null;

  useEffect(() => {
    if (!session) update((s) => ensureSession(s, catalog, Date.now()));
  }, [session, catalog, update]);

  const next = useCallback(() => {
    update(advance);
    window.scrollTo(0, 0);
  }, [update]);

  if (!session) return <Loading />;
  if (session.done) return <Navigate to="/done" replace />;
  const step = session.plan.steps[session.stepIndex];

  if (!step) {
    return (
      <QuizReview
        session={session}
        onBack={() => update((s) => (s.session ? { ...s, session: { ...s.session, stepIndex: s.session.plan.steps.length - 1, itemIndex: stepSize(s.session.plan.steps.at(-1)!) - 1 } } : s))}
        onFinish={() => {
          update((s) => finishLesson(s, catalog, Date.now()).state);
          nav('/done', { replace: true });
        }}
      />
    );
  }

  const i = session.itemIndex;
  const n = stepSize(step);
  const progress = planProgress(session.plan, session.stepIndex, i);
  const counted = step.kind === 'review' || step.kind === 'new' || step.kind === 'quiz';
  const label = counted ? <En>{`${i + 1} / ${n}`}</En> : ar.stepNames[step.kind];
  const seed = `${state.profile.deviceId}:${session.date}`;

  let content = null;
  switch (step.kind) {
    case 'review':
      content = <Review key={step.cardIds[i]} cardId={step.cardIds[i]!} onNext={next} />;
      break;
    case 'new':
      content = <NewWord key={step.wordIds[i]} wordId={step.wordIds[i]!} onNext={next} />;
      break;
    case 'listening':
      content = <Listening key={step.sentenceIds[i]} sentenceId={step.sentenceIds[i]!} seed={seed} onNext={next} />;
      break;
    case 'speak':
      content = <Speak key={step.sentenceIds[i]} sentenceId={step.sentenceIds[i]!} onNext={next} />;
      break;
    case 'grammar':
      content = <Grammar lessonId={step.lessonId} exercises={step.exercises} seed={seed} onNext={next} />;
      break;
    case 'quiz':
      content = <Quiz key={step.questions[i]!.id} q={step.questions[i]!} onNext={next} />;
      break;
  }
  return (
    <div className={`screen ${step.kind === 'review' ? 'has-foot2' : 'has-foot'}`}>
      <TopBar progress={progress} label={label} />
      {content}
    </div>
  );
}
