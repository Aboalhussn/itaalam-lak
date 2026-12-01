import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import ar from '@itaalam/i18n';
import { CHECKPOINT_PASS, LEVELS, buildCheckpoint, finishCheckpoint, type Level, type QuizQuestion } from '@itaalam/core';
import { useApp } from '../../src/lib/store';
import { useColors } from '../../src/lib/theme';
import { useSfxOnMount } from '../../src/lib/sfx';
import { Btn, Chip, Header, Mascot, Screen, T, TopBar } from '../../src/ui/kit';
import { useQuestion } from '../../src/ui/Question';

function Run({ qs, onDone }: { qs: QuizQuestion[]; onDone: (correct: number) => void }) {
  const c = useColors();
  const [i, setI] = useState(0);
  const [correct, setCorrect] = useState(0);
  const q = qs[i]!;
  const { body, feedback } = useQuestion(q, (k) => k === q.answer && setCorrect((x) => x + 1), () => (i + 1 < qs.length ? setI(i + 1) : onDone(correct)), 0);
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 280 }}>
        <TopBar progress={i / qs.length} label={`⁦${i + 1} / ${qs.length}⁩`} onClose={() => router.back()} />
        <View style={{ paddingTop: 24, paddingHorizontal: 20, gap: 16 }}>{body}</View>
      </ScrollView>
      {feedback}
    </View>
  );
}

function Result({ pct, passed, promotedTo, onRetry }: { pct: number; passed: boolean; promotedTo: Level | null; onRetry: () => void }) {
  const c = useColors();
  useSfxOnMount(passed ? 'complete' : 'wrong');
  return (
    <Screen pad={180} foot={<>
      <Btn title={ar.backToPath} onPress={() => router.replace('/path')} />
      {!passed && <Btn title={ar.retry2} kind="ghost" onPress={onRetry} />}
    </>}>
      <View style={{ height: 380, backgroundColor: c.hero, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, overflow: 'hidden' }}>
        <Mascot style={{ position: 'absolute', left: 24, bottom: -60, height: 320 }} />
        <View style={{ position: 'absolute', right: 24, top: 80, width: 190, gap: 10 }}>
          <T d w={800} size={26} color={c.onHero}>{passed ? ar.testPassed : ar.testFailed}</T>
          <T en w={800} size={56} color={c.accent} style={{ textAlign: 'right', lineHeight: 62 }}>{`${pct}%`}</T>
          <T size={14} color={c.onHeroMuted}>{passed ? (promotedTo ? ar.testPromoted(promotedTo) : ar.testPassedOld) : ar.testNeed(pct, CHECKPOINT_PASS)}</T>
          {promotedTo && <Chip tone="accent">{`⁦${promotedTo}⁩ · ${ar.levelNames[promotedTo] ?? ''}`}</Chip>}
        </View>
      </View>
    </Screen>
  );
}

export default function Checkpoint() {
  const { level } = useLocalSearchParams<{ level: string }>();
  const { state, catalog, update } = useApp();
  const c = useColors();
  const [qs, setQs] = useState<QuizQuestion[] | null>(null);
  const [result, setResult] = useState<{ pct: number; passed: boolean; promotedTo: Level | null } | null>(null);
  if (!LEVELS.includes(level as Level)) return <Redirect href="/path" />;
  const lvl = level as Level;
  const start = () => { setResult(null); setQs(buildCheckpoint(state, catalog, lvl, Date.now())); };
  if (result) return <Result {...result} onRetry={start} />;
  if (qs)
    return <Run qs={qs} onDone={(correct) => {
      const r = finishCheckpoint(state, lvl, correct, qs.length);
      update(() => r.state);
      setQs(null);
      setResult({ pct: r.pct, passed: r.passed, promotedTo: r.promotedTo });
    }} />;
  const best = state.progress.checkpoints[lvl];
  return (
    <Screen foot={<Btn title={ar.startTest} onPress={start} />}>
      <Header title={`${ar.nodeTest} ⁦${lvl}⁩`} onBack={() => router.back()} />
      <View style={{ paddingTop: 20, paddingHorizontal: 20, gap: 14 }}>
        <View style={{ backgroundColor: c.hero, borderRadius: 26, padding: 20, gap: 10 }}>
          <Chip small tone="accent">{`⁦${lvl}⁩ · ${ar.levelNames[lvl] ?? ''}`}</Chip>
          <T size={15} color={c.onHero} style={{ lineHeight: 26 }}>{ar.testIntro(lvl, CHECKPOINT_PASS, 12)}</T>
        </View>
        {lvl === state.profile.level && <T size={14} muted>{ar.testOut}</T>}
        {best !== undefined && <T size={14} color={c.link}>{ar.testBest(best)}</T>}
      </View>
    </Screen>
  );
}
