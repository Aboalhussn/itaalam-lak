import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import ar from '@itaalam/i18n';
import { completeGrammar, explainModeFor, makeRng, shuffle } from '@itaalam/core';
import { grammarById } from '@itaalam/content';
import { useApp } from '../../lib/store';
import { useColors } from '../../lib/theme';
import { useSpeak } from '../../lib/speech';
import { Btn, Card, Chip, LinkBtn, T, Toggle } from '../../ui/kit';
import { Tr } from '../../ui/Translation';
import { useSfx } from '../../lib/sfx';
import { Icon } from '../../ui/Icon';

/** `*bold*` / `[mark]` markup as nested Text. */
export function RichT({ text, size = 15, en = true }: { text: string; size?: number; en?: boolean }) {
  const c = useColors();
  const parts = text.split(/(\*[^*]+\*|\[[^\]]+\])/g);
  return (
    <T en={en} size={size}>
      {parts.map((p, i) =>
        p.startsWith('*') ? <T en key={i} w={700} size={size}>{p.slice(1, -1)}</T> : p.startsWith('[') ? <T en key={i} w={700} size={size} color={c.onAccent} style={{ backgroundColor: c.accent }}>{` ${p.slice(1, -1)} `}</T> : p,
      )}
    </T>
  );
}

export default function Grammar({ lessonId, exercises, seed, onNext, setFoot }: { lessonId: string; exercises: number[]; seed: string; onNext: () => void; setFoot: (n: React.ReactNode) => void }) {
  const { state, update } = useApp();
  const c = useColors();
  const { say } = useSpeak();
  const sfx = useSfx();
  const lesson = grammarById.get(lessonId)!;
  const mode = explainModeFor(state);
  const [showAr, setShowAr] = useState(false);
  const [answers, setAnswers] = useState<(string | null)[]>(exercises.map(() => null));
  const shuffled = useMemo(() => exercises.map((i) => shuffle(lesson.exercises[i]?.options ?? [], makeRng(`${seed}:${lessonId}:${i}`))), [exercises, lesson, seed, lessonId]);
  const current = answers.findIndex((a) => a === null);
  const allDone = current === -1;
  useEffect(() => {
    setFoot(<Btn title={ar.gotIt} disabled={!allDone} onPress={() => {
      const correct = exercises.filter((i, k) => answers[k] === lesson.exercises[i]?.answer).length;
      update((s) => completeGrammar(s, lesson.id, correct, exercises.length, Date.now()));
      onNext();
    }} />);
  }, [allDone]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={{ paddingTop: 22, paddingHorizontal: 20, gap: 14 }}>
      <Chip small tone="accent">{ar.grammarOfDay}</Chip>
      <T en w={800} size={26} style={{ textAlign: 'right' }}>{lesson.title}</T>
      {mode !== 'en' && <T size={15} style={{ lineHeight: 27 }}>{lesson.explainAr}</T>}
      {mode === 'mixed' && <T en size={14} muted>{lesson.explainEn}</T>}
      {mode === 'en' && <T en size={15}>{lesson.explainEn}</T>}
      {mode === 'en' && (showAr ? <T size={14} muted>{lesson.explainAr}</T> : <LinkBtn title={ar.showArabic} onPress={() => setShowAr(true)} />)}
      <Card radius={22} style={{ overflow: 'hidden' }}>
        {lesson.table.map((r, i) => (
          <View key={i} style={{ direction: 'ltr', flexDirection: 'row', borderBottomWidth: i < lesson.table.length - 1 ? 1.5 : 0, borderColor: c.line }}>
            <View style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 16 }}><T en size={15}>{r.subject}</T></View>
            <View style={{ flex: 1, paddingVertical: 12, paddingHorizontal: 16 }}><T en w={700} size={15}><RichT text={r.form} /></T></View>
          </View>
        ))}
      </Card>
      <View style={{ backgroundColor: c.field, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 16, gap: 8 }}>
        {lesson.examples.map((e) => (
          <Pressable key={e.en} accessibilityRole="button" onPress={() => say(e.en.replace(/\*/g, ''))}>
            <RichT text={e.en} />
            <Tr size={13} text={e.ar} />
          </Pressable>
        ))}
      </View>
      <T d w={700}>{ar.tryIt}</T>
      {exercises.map((exIdx, k) => {
        const ex = lesson.exercises[exIdx];
        if (!ex || (!allDone && k > current)) return null;
        const a = answers[k];
        const [p0, p1] = ex.prompt.split('___');
        if (a != null) {
          const ok = a === ex.answer;
          return (
            <View key={k} style={{ backgroundColor: ok ? c.successBg : c.alertBg, borderWidth: 2, borderColor: ok ? c.success : c.alert, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 16, gap: 6 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Icon name={ok ? 'check' : 'close'} color={ok ? c.success : c.alert} stroke={2.5} />
                <T en size={17} style={{ flex: 1 }}>{p0}<T en w={700} size={17} color={c.success}>{ex.answer}</T>{p1}</T>
              </View>
              {!ok && <T size={13} color={c.alert}>{ex.why}</T>}
            </View>
          );
        }
        return (
          <Card key={k} radius={18} style={{ paddingVertical: 14, paddingHorizontal: 16, gap: 12 }}>
            <T en size={17}>{p0}<T en size={17} color={c.accent}>{'_____'}</T>{p1}</T>
            <View style={{ direction: 'ltr', flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {shuffled[k]!.map((o) => <Toggle key={o} en label={o} on={false} onPress={() => { sfx(o === ex.answer ? 'correct' : 'wrong'); setAnswers(answers.map((x, j) => (j === k ? o : x))); }} />)}
            </View>
          </Card>
        );
      })}
    </View>
  );
}
