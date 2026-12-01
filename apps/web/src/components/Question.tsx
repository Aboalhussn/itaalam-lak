import { useEffect, useState } from 'react';
import ar from '@itaalam/i18n';
import type { QuizQuestion } from '@itaalam/core';
import { En, Feedback, Option, type OptionState } from './ui';
import { Icon } from './Icon';
import { useSpeak } from '../lib/useSpeak';

function Blank({ text }: { text: string }) {
  const [a, b] = text.split('___');
  return (
    <div className="card" style={{ padding: '24px 20px', textAlign: 'center' }}>
      <p className="en" lang="en" style={{ fontSize: 21, fontWeight: 600, lineHeight: 1.6 }}>
        {a}
        <span style={{ display: 'inline-block', minWidth: 70, borderBottom: '3px dashed var(--accent)' }} aria-label="blank">&#160;</span>
        {b}
      </p>
    </div>
  );
}

export function QuestionPrompt({ q }: { q: QuizQuestion }) {
  const { say } = useSpeak();
  useEffect(() => {
    if (q.type === 'listening' && q.audio) say(q.audio);
  }, [q.id]); // eslint-disable-line react-hooks/exhaustive-deps
  switch (q.type) {
    case 'meaning':
      return (
        <h2 className="d" style={{ fontSize: 20, fontWeight: 700, lineHeight: 1.6 }}>
          {ar.meaningOf} <En style={{ background: 'var(--warnBg)', color: 'var(--warn)', padding: '0 8px', borderRadius: 8 }}>{q.prompt}</En>؟
        </h2>
      );
    case 'cloze':
    case 'grammar':
      return (
        <>
          <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{ar.chooseWord}</h2>
          <Blank text={q.prompt} />
        </>
      );
    case 'listening':
      return (
        <>
          <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{ar.listenChoose}</h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <button className="ib ib-primary" aria-label={ar.play} style={{ width: 72, height: 72, borderRadius: 24 }} onClick={() => say(q.audio ?? q.prompt)}>
              <Icon name="speaker" size={30} />
            </button>
            <button className="ib ib-tint en" aria-label={ar.slow} style={{ width: 56, height: 56, borderRadius: 20, fontWeight: 700 }} onClick={() => say(q.audio ?? q.prompt, 0.7)}>
              0.7×
            </button>
          </div>
        </>
      );
    case 'reading':
      return (
        <>
          <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{ar.chooseMeaning}</h2>
          <div className="card" style={{ padding: '22px 20px' }}>
            <p className="en" lang="en" style={{ fontSize: 19, fontWeight: 600, lineHeight: 1.6, textAlign: 'left' }}>{q.prompt}</p>
          </div>
        </>
      );
  }
}

/** One multiple-choice question with instant feedback. */
export function QuestionCard({ q, onAnswer, onNext, xp = 10 }: { q: QuizQuestion; onAnswer: (chosen: number) => void; onNext: () => void; xp?: number }) {
  const { say } = useSpeak();
  const [chosen, setChosen] = useState<number | null>(null);
  useEffect(() => {
    setChosen(null);
  }, [q.id]);
  const answered = chosen !== null;
  const ok = chosen === q.answer;
  const stateOf = (i: number): OptionState => {
    if (!answered) return 'idle';
    if (i === q.answer) return 'correct';
    if (i === chosen) return 'wrong';
    return 'idle';
  };
  return (
    <>
      <QuestionPrompt q={q} />
      <div className="options">
        {q.options.map((o, i) => (
          <Option
            key={`${q.id}-${i}`}
            lang={q.optionsLang}
            state={stateOf(i)}
            disabled={answered}
            onClick={() => {
              if (q.optionsLang === 'en') say(o, 0.9);
              setChosen(i);
              onAnswer(i);
            }}
          >
            {o}
          </Option>
        ))}
      </div>
      {answered && (
        <Feedback
          ok={ok}
          title={ok ? ar.correct : ar.wrong}
          extra={ok && xp > 0 ? <En style={{ fontWeight: 700 }}>{`+${xp} XP`}</En> : undefined}
          onNext={onNext}
        >
          {!ok && (
            <p style={{ fontSize: 14 }}>
              {ar.answerWas} <b className={q.optionsLang === 'en' ? 'en' : 'd'}>{q.options[q.answer]}</b>
            </p>
          )}
          {q.exampleEn && (
            <p className="en" lang="en" style={{ fontSize: 14, textAlign: 'left' }}>
              {q.exampleEn}
            </p>
          )}
        </Feedback>
      )}
    </>
  );
}
