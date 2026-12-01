import { View } from 'react-native';
import { Redirect, router } from 'expo-router';
import ar from '@itaalam/i18n';
import { dayKey, flameTier, liveStreak, nextStory, tierForDays, tierUp } from '@itaalam/core';
import { StreakFlame } from '../src/ui/StreakFlame';
import { Celebration } from '../src/ui/Celebration';
import { useApp } from '../src/lib/store';
import { useColors } from '../src/lib/theme';
import { Btn, Chip, Mascot, Screen, T } from '../src/ui/kit';
import { useSfxOnMount } from '../src/lib/sfx';

export default function Done() {
  const { state, catalog, update } = useApp();
  const c = useColors();
  useSfxOnMount('complete');
  const s = state.session;
  if (!s || !s.done) return <Redirect href="/home" />;
  const streak = liveStreak(state.progress.streak, dayKey(Date.now()));
  const newStep = s.plan.steps.find((x) => x.kind === 'new');
  const stats = [
    [`+${s.xp} XP`, ar.xpToday, true],
    [String(newStep?.kind === 'new' ? newStep.wordIds.length : 0), ar.newWords, true],
    [`${s.total ? Math.round((s.correct / s.total) * 100) : 100}%`, ar.accuracy, true],
    [ar.minShort(Math.min(99, Math.max(1, Math.round(((s.finishedAt ?? Date.now()) - s.startedAt) / 60000)))), ar.lessonTime, false],
  ] as const;
  const story = nextStory(state, catalog);
  const newTier = s.celebrated ? null : tierUp(s.streakBefore ?? streak, streak);
  return (
    <Screen pad={180} foot={<>
      {s.pathNodeId && <Btn title={ar.backToPath} icon="path" onPress={() => router.replace('/path')} />}
      {story && !s.pathNodeId && <Btn title={ar.readStory} kind="accent" icon="book" onPress={() => router.push(`/story/${story.id}`)} />}
      <Btn title={ar.backHome} kind="ghost" onPress={() => router.replace('/home')} />
    </>}>
      {newTier !== null && (
        <Celebration
          from={tierForDays(s.streakBefore ?? 0)}
          to={newTier}
          days={streak}
          onDone={() => update((x) => (x.session ? { ...x, session: { ...x.session, celebrated: true } } : x))}
        />
      )}
      <View style={{ height: 400, backgroundColor: c.hero, borderBottomLeftRadius: 40, borderBottomRightRadius: 40, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', width: 260, height: 260, borderRadius: 130, backgroundColor: c.accent, left: -40, top: 120 }} />
        <Mascot style={{ position: 'absolute', left: 30, bottom: -40, height: 340 }} />
        <View style={{ position: 'absolute', right: 24, top: 90, width: 170, gap: 10 }}>
          <Chip tone="accent" lead={<StreakFlame tier={flameTier(state.progress.streak, dayKey(Date.now()))} size={20} />}>{ar.daysExcl(streak)}</Chip>
          <T d w={800} size={30} color={c.onHero} style={{ lineHeight: 40 }}>{ar.doneTitle}</T>
          <T size={15} color={c.onHeroMuted}>{ar.donePraise}</T>
        </View>
      </View>
      <View style={{ paddingTop: 20, paddingHorizontal: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {stats.map(([v, k, en]) => (
          <View key={k} style={{ width: '48%', flexGrow: 1, backgroundColor: c.card, borderWidth: 1.5, borderColor: c.line, borderRadius: 20, padding: 14, gap: 2 }}>
            <T en={en} d={!en} w={800} size={22} style={{ textAlign: 'right' }}>{v}</T>
            <T size={13} muted>{k}</T>
          </View>
        ))}
      </View>
    </Screen>
  );
}
