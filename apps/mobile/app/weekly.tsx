import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import ar from '@itaalam/i18n';
import { WEEKLY_EVERY, WEEKLY_SECTIONS, buildWeeklyTest, finishWeeklyTest, lessonsTowardWeekly, weeklyUnlocked, type QuizQuestion } from '@itaalam/core';
import { useApp } from '../src/lib/store';
import { useColors } from '../src/lib/theme';
import { Btn, Card, Chip, Header, Mascot, Screen, T, TopBar } from '../src/ui/kit';
import { useQuestion } from '../src/ui/Question';
import { Icon, type IconName } from '../src/ui/Icon';

const ICONS: Record<string, IconName> = { vocab: 'notebook', grammar: 'pencil', listening: 'headphones', reading: 'book' };

function Run({ qs, onDone }: { qs: QuizQuestion[]; onDone: (correct: number) => void }) {
  const c = useColors();
  const [i, setI] = useState(0);
  const [correct, setCorrect] = useState(0);
  const q = qs[i]!;
  const { body, feedback } = useQuestion(q, (k) => k === q.answer && setCorrect((x) => x + 1), () => (i + 1 < qs.length ? setI(i + 1) : onDone(correct)), 0);
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 280 }}>
        <TopBar progress={i / qs.length} label={`⁦${i + 1} / ${qs.length}⁩`} />
        <View style={{ paddingTop: 24, paddingHorizontal: 20, gap: 16 }}>{body}</View>
      </ScrollView>
      {feedback}
    </View>
  );
}

export default function Weekly() {
  const { state, catalog, update } = useApp();
  const c = useColors();
  const [qs, setQs] = useState<QuizQuestion[] | null>(null);
  const [score, setScore] = useState<number | null>(null);
  const unlocked = weeklyUnlocked(state);
  const weekN = Math.floor((Date.now() - state.profile.createdAt) / (7 * 86_400_000)) + 1;
  if (score !== null)
    return (
      <Screen foot={<Btn title={ar.backHome} onPress={() => router.replace('/home')} />}>
        <View style={{ height: 360, backgroundColor: c.hero, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, overflow: 'hidden' }}>
          <Mascot style={{ position: 'absolute', left: 30, bottom: -60, height: 320 }} />
          <View style={{ position: 'absolute', right: 24, top: 90, width: 180, gap: 10 }}>
            <T size={15} color={c.onHeroMuted}>{ar.weeklyDone}</T>
            <T en w={800} size={64} color={c.accent} style={{ textAlign: 'right', lineHeight: 70 }}>{`${score}%`}</T>
            <Chip tone="accent"><T en w={600} size={13} color={c.onAccent}>+50 XP</T></Chip>
          </View>
        </View>
      </Screen>
    );
  if (qs)
    return <Run qs={qs} onDone={(correct) => { update((s) => finishWeeklyTest(s, correct, qs.length, Date.now())); setScore(Math.round((correct / qs.length) * 100)); }} />;
  const last = state.progress.weekly.lastScore;
  return (
    <Screen foot={<Btn title={ar.startWeekly} disabled={!unlocked} onPress={() => setQs(buildWeeklyTest(state, catalog, Date.now()))} />}>
      <Header title={ar.weeklyTest} onBack={() => router.back()} />
      <View style={{ paddingTop: 20, paddingHorizontal: 20, gap: 14 }}>
        <View style={{ backgroundColor: c.hero, borderRadius: 26, padding: 20, gap: 10 }}>
          <Chip small tone="accent">{ar.weekN(weekN)}</Chip>
          <T d w={800} size={22} color={c.onHero}>{ar.weeklyHeadline}</T>
          <T size={14} color={c.onHeroMuted}>{ar.weeklyMeta}</T>
        </View>
        {(Object.keys(WEEKLY_SECTIONS) as (keyof typeof WEEKLY_SECTIONS)[]).map((k) => (
          <Card key={k} radius={18} style={{ paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: c.tint, alignItems: 'center', justifyContent: 'center' }}><Icon name={ICONS[k]!} color={c.link} /></View>
            <T w={600} style={{ flex: 1 }}>{ar.sections[k] ?? k}</T>
            <T size={13} muted>{ar.countQuestions(WEEKLY_SECTIONS[k])}</T>
          </Card>
        ))}
        {last !== null && (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: c.successBg, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 16 }}>
            <T size={14} color={c.success}>{ar.lastWeekScore}</T>
            <T en w={800} size={18} color={c.success}>{`${last}%`}</T>
          </View>
        )}
        {!unlocked && (
          <View style={{ backgroundColor: c.warnBg, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 16 }}>
            <T size={14} color={c.warn}>{`${ar.weeklyLocked} · ${ar.weeklyLockedProgress(Math.min(WEEKLY_EVERY, lessonsTowardWeekly(state)))}`}</T>
          </View>
        )}
      </View>
    </Screen>
  );
}
