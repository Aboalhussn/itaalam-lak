import ar from '@itaalam/i18n';
import { answerQuiz, type QuizQuestion } from '@itaalam/core';
import { useApp } from '../../lib/store';
import { QuestionCard } from '../../components/Question';
import { SmallChip } from '../../components/ui';

export default function Quiz({ q, onNext }: { q: QuizQuestion; onNext: () => void }) {
  const { update } = useApp();
  return (
    <div className="body" style={{ paddingBottom: 260 }}>
      <div>
        <SmallChip>{ar.quizChip}</SmallChip>
      </div>
      <QuestionCard q={q} onAnswer={(i) => update((s) => answerQuiz(s, q, i, Date.now()))} onNext={onNext} />
    </div>
  );
}
