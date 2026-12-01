import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import ar from '@itaalam/i18n';
import type { LessonSession } from '@itaalam/core';
import { useColors } from '../../lib/theme';
import { Btn, Card, Header, Screen, T, bidi } from '../../ui/kit';
import { Icon } from '../../ui/Icon';

export function Ring({ pct, label, size = 84 }: { pct: number; label: string; size?: number }) {
  const c = useColors();
  const r = size / 2 - 5;
  const len = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessible accessibilityLabel={label}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.line} strokeWidth={9} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.success} strokeWidth={9} fill="none" strokeDasharray={`${(len * pct) / 100} ${len}`} />
      </Svg>
      <T en w={800} size={20} center>{label}</T>
    </View>
  );
}

export default function QuizReview({ session, onBack, onFinish }: { session: LessonSession; onBack: () => void; onFinish: () => void }) {
  const c = useColors();
  const quiz = session.plan.steps.find((s) => s.kind === 'quiz');
  const total = quiz?.kind === 'quiz' ? quiz.questions.length : 0;
  const wrong = session.wrong;
  const correct = Math.max(0, total - wrong.length);
  return (
    <Screen foot={<Btn title={ar.finish} onPress={onFinish} />}>
      <Header title={ar.quizResult} onBack={onBack} />
      <View style={{ paddingTop: 22, paddingHorizontal: 20, gap: 16 }}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 18, padding: 18 }}>
          <Ring pct={total ? (correct / total) * 100 : 0} label={`${correct}/${total}`} />
          <View style={{ gap: 4, flex: 1 }}>
            <T d w={700} size={18}>{ar.quizPraise(correct, total)}</T>
            <T size={14} muted>{ar.quizMistakes(wrong.length)}</T>
          </View>
        </Card>
        {wrong.length > 0 && <T d w={700}>{ar.wrongAnswers}</T>}
        {wrong.map(({ question: q, chosen }) => (
          <Card key={q.id} radius={22} style={{ padding: 16, gap: 12 }}>
            <T en w={600} size={17}>{q.prompt}</T>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1, backgroundColor: c.alertBg, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12 }}>
                <T size={12} color={c.alert}>{ar.yourAnswer}</T>
                <T en={q.optionsLang === 'en'} d w={700} size={17} color={c.alert} style={{ textDecorationLine: 'line-through', textAlign: 'right' }}>{q.options[chosen] ?? ''}</T>
              </View>
              <View style={{ flex: 1, backgroundColor: c.successBg, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 12 }}>
                <T size={12} color={c.success}>{ar.rightAnswer}</T>
                <T en={q.optionsLang === 'en'} d w={700} size={17} color={c.success} style={{ textAlign: 'right' }}>{q.options[q.answer] ?? ''}</T>
              </View>
            </View>
            <T size={14} muted>{bidi(q.explainAr)}</T>
          </Card>
        ))}
        {wrong.some((w) => w.question.refKind !== 'sentence') && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.tint, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 14 }}>
            <Icon name="notebook" color={c.link} />
            <T size={13} color={c.link}>{ar.addedToReview}</T>
          </View>
        )}
      </View>
    </Screen>
  );
}
