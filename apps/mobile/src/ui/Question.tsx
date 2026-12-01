import { useEffect, useState } from 'react';
import { View } from 'react-native';
import ar from '@itaalam/i18n';
import type { QuizQuestion } from '@itaalam/core';
import { useColors } from '../lib/theme';
import { useSpeak } from '../lib/speech';
import { Card, Feedback, IconBtn, Option, T, type OptionState } from './kit';

function Blank({ text }: { text: string }) {
  const c = useColors();
  const [a, b] = text.split('___');
  return (
    <Card style={{ paddingVertical: 24, paddingHorizontal: 20 }}>
      <T en center w={600} size={21}>
        {a}
        <T en w={600} size={21} color={c.accent}>{'_____'}</T>
        {b}
      </T>
    </Card>
  );
}

export function QuestionPrompt({ q }: { q: QuizQuestion }) {
  const c = useColors();
  const { say } = useSpeak();
  useEffect(() => {
    if (q.type === 'listening' && q.audio) say(q.audio);
  }, [q.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (q.type === 'meaning')
    return (
      <T d w={700} size={20}>
        {ar.meaningOf} <T en w={700} size={20} color={c.warn} style={{ backgroundColor: c.warnBg }}>{` ${q.prompt} `}</T>؟
      </T>
    );
  if (q.type === 'cloze' || q.type === 'grammar')
    return (
      <>
        <T d w={700} size={20}>{ar.chooseWord}</T>
        <Blank text={q.prompt} />
      </>
    );
  if (q.type === 'listening')
    return (
      <>
        <T d w={700} size={20}>{ar.listenChoose}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <IconBtn icon="speaker" kind="primary" label={ar.play} size={72} radius={24} iconSize={30} onPress={() => say(q.audio ?? q.prompt)} />
          <IconBtn kind="tint" label={ar.slow} size={56} radius={20} onPress={() => say(q.audio ?? q.prompt, 0.7)}>
            <T en w={700} color={c.link}>0.7×</T>
          </IconBtn>
        </View>
      </>
    );
  return (
    <>
      <T d w={700} size={20}>{ar.chooseMeaning}</T>
      <Card style={{ padding: 20 }}>
        <T en w={600} size={19}>{q.prompt}</T>
      </Card>
    </>
  );
}

/** MCQ with instant feedback panel. Render inside a screen; the panel is absolutely positioned. */
export function useQuestion(q: QuizQuestion, onAnswer: (i: number) => void, onNext: () => void, xp = 10) {
  const c = useColors();
  const { say } = useSpeak();
  const [chosen, setChosen] = useState<number | null>(null);
  useEffect(() => {
    setChosen(null);
  }, [q.id]);
  const answered = chosen !== null;
  const ok = chosen === q.answer;
  const stateOf = (i: number): OptionState => (!answered ? 'idle' : i === q.answer ? 'correct' : i === chosen ? 'wrong' : 'idle');
  const body = (
    <>
      <QuestionPrompt q={q} />
      <View style={{ gap: 10 }}>
        {q.options.map((o, i) => (
          <Option key={`${q.id}-${i}`} label={o} en={q.optionsLang === 'en'} state={stateOf(i)} disabled={answered} onPress={() => { if (q.optionsLang === 'en') say(o, 0.9); setChosen(i); onAnswer(i); }} />
        ))}
      </View>
    </>
  );
  const feedback = answered ? (
    <Feedback ok={ok} title={ok ? ar.correct : ar.wrong} extra={ok && xp > 0 ? `+${xp} XP` : undefined} onNext={onNext}>
      {!ok && <T size={14} color={c.alert}>{`${ar.answerWas} ${q.optionsLang === 'en' ? `⁦${q.options[q.answer]}⁩` : q.options[q.answer]}`}</T>}
      {q.exampleEn ? <T en size={14} color={ok ? c.success : c.alert}>{q.exampleEn}</T> : null}
    </Feedback>
  ) : null;
  return { body, feedback };
}
