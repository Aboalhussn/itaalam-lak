import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Redirect, router } from 'expo-router';
import ar from '@itaalam/i18n';
import { advance, answerQuiz, dayKey, ensureSession, finishLesson, planProgress, stepSize } from '@itaalam/core';
import { useApp } from '../src/lib/store';
import { useColors } from '../src/lib/theme';
import { Chip, Foot, Loading, TopBar } from '../src/ui/kit';
import { useQuestion } from '../src/ui/Question';
import Review from '../src/screens/lesson/Review';
import NewWord from '../src/screens/lesson/NewWord';
import Listening from '../src/screens/lesson/Listening';
import Speak from '../src/screens/lesson/Speak';
import Grammar from '../src/screens/lesson/Grammar';
import QuizReview from '../src/screens/lesson/QuizReview';
import type { QuizQuestion } from '@itaalam/core';

function QuizStep({ q, onNext, setOverlay }: { q: QuizQuestion; onNext: () => void; setOverlay: (n: React.ReactNode) => void }) {
  const { update } = useApp();
  const { body, feedback } = useQuestion(q, (i) => update((s) => answerQuiz(s, q, i, Date.now())), onNext);
  useEffect(() => setOverlay(feedback), [feedback !== null, q.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={{ paddingTop: 24, paddingHorizontal: 20, gap: 16 }}>
      <Chip small>{ar.quizChip}</Chip>
      {body}
    </View>
  );
}

export default function Lesson() {
  const { state, catalog, update } = useApp();
  const c = useColors();
  const [foot, setFoot] = useState<React.ReactNode>(null);
  const [overlay, setOverlay] = useState<React.ReactNode>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const today = dayKey(Date.now());
  const session = state.session?.date === today ? state.session : null;
  useEffect(() => {
    if (!session) update((s) => ensureSession(s, catalog, Date.now()));
  }, [session, catalog, update]);
  const next = useCallback(() => {
    setOverlay(null);
    setFoot(null);
    update(advance);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [update]);
  if (!session) return <Loading />;
  if (session.done) return <Redirect href="/done" />;
  const step = session.plan.steps[session.stepIndex];
  if (!step)
    return (
      <QuizReview
        session={session}
        onBack={() => update((s) => (s.session ? { ...s, session: { ...s.session, stepIndex: s.session.plan.steps.length - 1, itemIndex: stepSize(s.session.plan.steps.at(-1)!) - 1 } } : s))}
        onFinish={() => {
          update((s) => finishLesson(s, catalog, Date.now()).state);
          router.replace('/done');
        }}
      />
    );
  const i = session.itemIndex;
  const n = stepSize(step);
  const counted = step.kind === 'review' || step.kind === 'new' || step.kind === 'quiz';
  const seed = `${state.profile.deviceId}:${session.date}`;
  const props = { onNext: next, setFoot };
  let content: React.ReactNode = null;
  if (step.kind === 'review') content = <Review key={step.cardIds[i]} cardId={step.cardIds[i]!} {...props} />;
  else if (step.kind === 'new') content = <NewWord key={step.wordIds[i]} wordId={step.wordIds[i]!} {...props} />;
  else if (step.kind === 'listening') content = <Listening key={step.sentenceIds[i]} sentenceId={step.sentenceIds[i]!} seed={seed} setOverlay={setOverlay} {...props} />;
  else if (step.kind === 'speak') content = <Speak key={step.sentenceIds[i]} sentenceId={step.sentenceIds[i]!} {...props} />;
  else if (step.kind === 'grammar') content = <Grammar lessonId={step.lessonId} exercises={step.exercises} seed={seed} {...props} />;
  else content = <QuizStep key={step.questions[i]!.id} q={step.questions[i]!} onNext={next} setOverlay={setOverlay} />;
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: 280 }} keyboardShouldPersistTaps="handled">
        <TopBar progress={planProgress(session.plan, session.stepIndex, i)} label={counted ? `⁦${i + 1} / ${n}⁩` : ar.stepNames[step.kind] ?? ''} />
        {content}
      </ScrollView>
      {foot && !overlay && <Foot>{foot}</Foot>}
      {overlay}
    </View>
  );
}
