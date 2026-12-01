import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import ar from '@itaalam/i18n';
import { storiesDone, dayKey, ensureSession, flameTier, levelFromXp, liveStreak, minutesOfDay, nextStory, stepSize, weekDays, weeklyUnlocked, type LessonStep } from '@itaalam/core';
import { grammarById } from '@itaalam/content';
import { useApp } from '../../src/lib/store';
import { useColors } from '../../src/lib/theme';
import { Btn, Card, Chip, IconBtn, Progress, Screen, T } from '../../src/ui/kit';
import { Icon, type IconName } from '../../src/ui/Icon';
import { StreakFlame } from '../../src/ui/StreakFlame';
import { ArtView } from '../../src/ui/Art';
import { PATH_DECOS } from '@itaalam/theme';

function stepCount(step: LessonStep): string {
  const n = stepSize(step);
  if (step.kind === 'review' || step.kind === 'new') return ar.countWords(n);
  if (step.kind === 'listening' || step.kind === 'speak') return ar.countSentences(n);
  if (step.kind === 'grammar') return `⁦${grammarById.get(step.lessonId)?.title ?? ''}⁩`;
  return ar.countQuestions(n);
}

export function RowCard({ icon, title, sub, onPress, accent, enTitle }: { icon: IconName; title: string; sub: string; onPress: () => void; accent?: boolean; enTitle?: boolean }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ backgroundColor: c.card, borderWidth: 1.5, borderColor: accent ? c.accent : c.line, borderRadius: 22, paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: accent ? c.accent : c.tint, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={22} color={accent ? c.onAccent : c.link} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        {enTitle ? <T size={12} muted>{sub}</T> : <T d w={700}>{title}</T>}
        {enTitle ? <T en w={700} size={16} style={{ textAlign: 'right' }}>{title}</T> : <T size={12} muted>{sub}</T>}
      </View>
      <Icon name="chevronLeft" color={c.muted} />
    </Pressable>
  );
}

export default function Home() {
  const { state, catalog } = useApp();
  const c = useColors();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  const today = dayKey(now);
  const s = state.session?.date === today ? state : ensureSession(state, catalog, now);
  const session = s.session!;
  const steps = session.plan.steps;
  const started = state.session?.date === today && (session.stepIndex > 0 || session.itemIndex > 0);
  const done = session.done;
  const current = done ? steps.length : session.stepIndex;
  const streak = liveStreak(state.progress.streak, today);
  const lessonDays = new Set(state.progress.lessonDays);
  const story = nextStory(state, catalog);
  return (
    <Screen pad={110}>
      <View style={{ backgroundColor: c.hero, borderBottomLeftRadius: 32, borderBottomRightRadius: 32, paddingTop: 56, paddingHorizontal: 20, paddingBottom: 22, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <T size={14} color={c.onHeroMuted}>{minutesOfDay(now) < 720 ? ar.goodMorning : ar.goodEvening}</T>
            <T d w={800} size={24} color={c.onHero}>{state.profile.name}</T>
          </View>
          <IconBtn icon="bell" kind="hero" label={ar.settings} onPress={() => router.push('/settings')} />
        </View>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          <Chip tone="accent" lead={<StreakFlame tier={flameTier(state.progress.streak, today)} size={20} />}>{ar.days(streak)}</Chip>
          <Chip tone="hero" icon="bolt"><T en w={600} size={13} color={c.onHero}>{`${state.progress.xp} XP`}</T></Chip>
          <Chip tone="hero">{`⁦${state.profile.level}⁩ · ${ar.levelN(levelFromXp(state.progress.xp))}`}</Chip>
        </View>
      </View>
      <View style={{ paddingTop: 16, paddingHorizontal: 20, gap: 12 }}>
        <Card radius={26} style={{ padding: 18, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <T d w={700} size={18}>{ar.todayLesson}</T>
            <Chip small icon="clock">{ar.minutes(state.settings.lessonMinutes)}</Chip>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Progress value={current / steps.length} height={8} />
            <T size={12} muted>{ar.stepOf(Math.min(current, steps.length), steps.length)}</T>
          </View>
          {steps.map((st, i) => {
            const isDone = i < current;
            const isCur = i === current && !done;
            return (
              <View key={st.kind} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 30 }} accessible accessibilityLabel={`${ar.stepNames[st.kind]} ${stepCount(st)}${isDone ? ' ✓' : ''}`}>
                {isDone ? (
                  <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.success, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="check" size={15} stroke={3} color={c.onSuccess} />
                  </View>
                ) : (
                  <View style={{ width: 26, height: 26, borderRadius: 13, borderWidth: isCur ? 3 : 2, borderColor: isCur ? c.accent : c.line, backgroundColor: isCur ? c.card : 'transparent' }} />
                )}
                <T w={isCur ? 700 : 500} style={{ flex: 1 }}>{ar.stepNames[st.kind]}</T>
                <T size={13} muted>{stepCount(st)}</T>
              </View>
            );
          })}
          {done ? (
            <Btn title={ar.lessonDoneToday} kind="ghost" icon="check" onPress={() => router.push('/done')} />
          ) : (
            <Btn title={started ? ar.continueLesson : ar.startLesson} onPress={() => router.push('/lesson')} />
          )}
        </Card>
        <Card radius={22} style={{ paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', justifyContent: 'space-between' }}>
          {weekDays(today).map((d, i) => {
            const did = lessonDays.has(d);
            const isToday = d === today;
            return (
              <View key={d} style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: did ? c.accent : 'transparent', borderWidth: did ? 0 : isToday ? 2.5 : 1.5, borderColor: isToday ? c.accent : c.line }}>
                {did ? <Icon name="check" size={14} stroke={3} color={c.onAccent} /> : <T d w={700} size={13} center color={isToday ? c.text : c.muted}>{ar.weekDays[i]}</T>}
              </View>
            );
          })}
        </Card>
        {weeklyUnlocked(state) && <RowCard accent icon="star" title={ar.weeklyCardTitle} sub={ar.weeklyCardSub} onPress={() => router.push('/weekly')} />}
        {story && <RowCard enTitle icon="book" title={story.title} sub={ar.storyForRoad(story.minutes)} onPress={() => router.push(`/story/${story.id}`)} />}
        <Pressable accessibilityRole="button" accessibilityLabel={ar.allStories} onPress={() => router.push('/stories')}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: c.hero, borderRadius: 24, paddingVertical: 14, paddingHorizontal: 16, opacity: pressed ? 0.9 : 1 })}>
          <ArtView art={PATH_DECOS[1]!} width={64} />
          <View style={{ flex: 1, gap: 4 }}>
            <T d w={800} size={17} color={c.onHero}>{ar.storiesCardTitle}</T>
            <T size={13} color={c.onHeroMuted}>{ar.storiesCardSub(storiesDone(state), catalog.stories.length)}</T>
            <View style={{ flexDirection: 'row', marginTop: 2 }}><Progress value={storiesDone(state) / Math.max(1, catalog.stories.length)} height={6} track={c.heroTrack} /></View>
          </View>
          <Icon name="chevronLeft" color={c.onHero} />
        </Pressable>
        <RowCard icon="pencil" title={ar.writingCardTitle} sub={ar.writingCardSub} onPress={() => router.push('/writing')} />
      </View>
    </Screen>
  );
}
