import { useEffect, useMemo, useState } from 'react';
import ar from '@itaalam/i18n';
import { completeGrammar, explainModeFor, makeRng, shuffle } from '@itaalam/core';
import { grammarById } from '@itaalam/content';
import { useApp } from '../../lib/store';
import { useSpeak } from '../../lib/useSpeak';
import { Foot, Rich, SmallChip } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { Tr } from '../../components/Translation';
import { useSfx } from '../../lib/sfx';

export default function Grammar({ lessonId, exercises, seed, onNext }: { lessonId: string; exercises: number[]; seed: string; onNext: () => void }) {
  const { state, update } = useApp();
  const { say } = useSpeak();
  const sfx = useSfx();
  const lesson = grammarById.get(lessonId);
  const mode = explainModeFor(state);
  const [showAr, setShowAr] = useState(false);
  const [answers, setAnswers] = useState<(string | null)[]>(() => exercises.map(() => null));
  useEffect(() => {
    setAnswers(exercises.map(() => null));
  }, [lessonId]); // eslint-disable-line react-hooks/exhaustive-deps
  const shuffled = useMemo(
    () => exercises.map((i) => shuffle(lesson?.exercises[i]?.options ?? [], makeRng(`${seed}:${lessonId}:${i}`))),
    [exercises, lesson, seed, lessonId],
  );
  if (!lesson) return null;
  const current = answers.findIndex((a) => a === null);
  const allDone = current === -1;

  const finish = () => {
    const correct = exercises.filter((i, k) => answers[k] === lesson.exercises[i]?.answer).length;
    update((s) => completeGrammar(s, lesson.id, correct, exercises.length, Date.now()));
    onNext();
  };

  return (
    <>
      <div className="body" style={{ paddingTop: 22, gap: 14 }}>
        <div>
          <SmallChip tone="accent">{ar.grammarOfDay}</SmallChip>
        </div>
        <h2 className="en" lang="en" style={{ fontSize: 26, fontWeight: 800, textAlign: 'right' }}>{lesson.title}</h2>
        {mode === 'ar' && <p style={{ fontSize: 15, lineHeight: 1.8 }}>{lesson.explainAr}</p>}
        {mode === 'mixed' && (
          <>
            <p style={{ fontSize: 15, lineHeight: 1.8 }}>{lesson.explainAr}</p>
            <p className="en" lang="en" style={{ fontSize: 14, lineHeight: 1.7, textAlign: 'left', color: 'var(--muted)' }}>{lesson.explainEn}</p>
          </>
        )}
        {mode === 'en' && (
          <>
            <p className="en" lang="en" style={{ fontSize: 15, lineHeight: 1.7, textAlign: 'left' }}>{lesson.explainEn}</p>
            {showAr ? (
              <p className="muted" style={{ fontSize: 14, lineHeight: 1.8 }}>{lesson.explainAr}</p>
            ) : (
              <button className="link-btn" style={{ alignSelf: 'flex-start', padding: 0 }} onClick={() => setShowAr(true)}>{ar.showArabic}</button>
            )}
          </>
        )}
        <div className="card" style={{ borderRadius: 22, overflow: 'hidden' }}>
          <div dir="ltr" lang="en" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', fontFamily: "'Alexandria',sans-serif", fontSize: 15 }}>
            {lesson.table.map((r, i) => {
              const border = i < lesson.table.length - 1 ? '1.5px solid var(--line)' : undefined;
              return [
                <div key={`s${i}`} style={{ padding: '12px 16px', borderBottom: border }}>{r.subject}</div>,
                <div key={`f${i}`} style={{ padding: '12px 16px', borderBottom: border, fontWeight: 700 }}>
                  <Rich text={r.form} />
                </div>,
              ];
            })}
          </div>
        </div>
        <div className="field-box" style={{ gap: 8 }}>
          {lesson.examples.map((e) => (
            <button key={e.en} onClick={() => say(e.en.replace(/\*/g, ''))} style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', textAlign: 'inherit', color: 'inherit', display: 'flex', flexDirection: 'column', gap: 2 }}>
              <span className="en" lang="en" style={{ fontSize: 15, textAlign: 'left', width: '100%' }}><Rich text={e.en} /></span>
              <Tr text={e.ar} style={{ fontSize: 13 }} />
            </button>
          ))}
        </div>
        <h3 className="d" style={{ fontSize: 15, fontWeight: 700 }}>{ar.tryIt}</h3>
        {exercises.map((exIdx, k) => {
          const ex = lesson.exercises[exIdx];
          if (!ex || k > (allDone ? exercises.length : current)) return null;
          const a = answers[k];
          if (a !== null && a !== undefined) {
            const ok = a === ex.answer;
            const filled = ex.prompt.split('___');
            return (
              <div key={k} style={{ background: ok ? 'var(--successBg)' : 'var(--alertBg)', border: `2px solid ${ok ? 'var(--success)' : 'var(--alert)'}`, borderRadius: 18, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 6 }} role="status">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ color: ok ? 'var(--success)' : 'var(--alert)' }}><Icon name={ok ? 'check' : 'close'} stroke={2.5} /></span>
                  <p className="en" lang="en" style={{ fontSize: 17, textAlign: 'left', flex: 1 }}>
                    {filled[0]}
                    <b style={{ color: 'var(--success)' }}>{ex.answer}</b>
                    {filled[1]}
                  </p>
                </div>
                {!ok && <p style={{ fontSize: 13, color: 'var(--alert)', lineHeight: 1.6 }}>{ex.why}</p>}
              </div>
            );
          }
          const parts = ex.prompt.split('___');
          return (
            <div key={k} className="card" style={{ borderRadius: 18, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p className="en" lang="en" style={{ fontSize: 17, textAlign: 'left' }}>
                {parts[0]}
                <span style={{ display: 'inline-block', minWidth: 56, borderBottom: '3px dashed var(--accent)' }}>&#160;</span>
                {parts[1]}
              </p>
              <div dir="ltr" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {shuffled[k]!.map((o) => (
                  <button key={o} className="chip en chip-toggle" onClick={() => { sfx(o === ex.answer ? 'correct' : 'wrong'); setAnswers(answers.map((x, j) => (j === k ? o : x))); }}>
                    {o}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <Foot>
        <button className="btn btn-primary" disabled={!allDone} onClick={finish}>
          {ar.gotIt}
        </button>
      </Foot>
    </>
  );
}
