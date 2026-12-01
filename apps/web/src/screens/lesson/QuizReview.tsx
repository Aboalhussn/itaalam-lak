import ar from '@itaalam/i18n';
import type { LessonSession } from '@itaalam/core';
import { Bidi, En, Foot, Header } from '../../components/ui';
import { Icon } from '../../components/Icon';

export default function QuizReview({ session, onBack, onFinish }: { session: LessonSession; onBack: () => void; onFinish: () => void }) {
  const quiz = session.plan.steps.find((s) => s.kind === 'quiz');
  const total = quiz?.kind === 'quiz' ? quiz.questions.length : 0;
  const wrong = session.wrong;
  const correct = Math.max(0, total - wrong.length);
  const pct = total ? (correct / total) * 100 : 0;
  return (
    <div className="screen has-foot">
      <Header title={ar.quizResult} back={onBack} />
      <div className="body" style={{ paddingTop: 22 }}>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 18, padding: 18 }}>
          <div
            style={{ width: 84, height: 84, borderRadius: '50%', background: `conic-gradient(var(--success) 0 ${pct}%, var(--line) ${pct}% 100%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}
            role="img"
            aria-label={`${correct} / ${total}`}
          >
            <div style={{ width: 66, height: 66, borderRadius: '50%', background: 'var(--card)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <En style={{ fontSize: 20, fontWeight: 800 }}>{`${correct}/${total}`}</En>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <p className="d" style={{ fontSize: 18, fontWeight: 700 }}>{ar.quizPraise(correct, total)}</p>
            <p className="muted" style={{ fontSize: 14 }}>{ar.quizMistakes(wrong.length)}</p>
          </div>
        </div>
        {wrong.length > 0 && (
          <>
            <h3 className="d" style={{ fontSize: 15, fontWeight: 700 }}>{ar.wrongAnswers}</h3>
            {wrong.map(({ question: q, chosen }) => (
              <div key={q.id} className="card" style={{ borderRadius: 22, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <p className="en" lang="en" style={{ fontSize: 17, fontWeight: 600, textAlign: 'left' }}>{q.prompt}</p>
                <div style={{ display: 'flex', gap: 8 }}>
                  <div style={{ flex: 1, background: 'var(--alertBg)', color: 'var(--alert)', borderRadius: 14, padding: '10px 12px' }}>
                    <p style={{ fontSize: 12 }}>{ar.yourAnswer}</p>
                    <p className={q.optionsLang === 'en' ? 'en' : 'd'} style={{ fontSize: 17, fontWeight: 700, textDecoration: 'line-through' }}>{q.options[chosen]}</p>
                  </div>
                  <div style={{ flex: 1, background: 'var(--successBg)', color: 'var(--success)', borderRadius: 14, padding: '10px 12px' }}>
                    <p style={{ fontSize: 12 }}>{ar.rightAnswer}</p>
                    <p className={q.optionsLang === 'en' ? 'en' : 'd'} style={{ fontSize: 17, fontWeight: 700 }}>{q.options[q.answer]}</p>
                  </div>
                </div>
                <p className="muted" style={{ fontSize: 14, lineHeight: 1.7 }}><Bidi text={q.explainAr} /></p>
              </div>
            ))}
            {wrong.some((w) => w.question.refKind !== 'sentence') && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'var(--tint)', borderRadius: 18, padding: '12px 14px', fontSize: 13, color: 'var(--link)' }}>
                <Icon name="notebook" />
                {ar.addedToReview}
              </div>
            )}
          </>
        )}
      </div>
      <Foot>
        <button className="btn btn-primary" onClick={onFinish}>
          {ar.finish}
        </button>
      </Foot>
    </div>
  );
}
