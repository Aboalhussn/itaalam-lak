import { View } from 'react-native';
import { router } from 'expo-router';
import ar from '@itaalam/i18n';
import { BADGES, cefrProgress, flameTier, dayKey, freezeAvailable, knownWordCount, levelFromXp, liveStreak, storiesDone, weekXpBars } from '@itaalam/core';
import { useApp } from '../../src/lib/store';
import { useColors } from '../../src/lib/theme';
import { Card, Header, IconBtn, Progress, Screen, T } from '../../src/ui/kit';
import { Icon, type IconName } from '../../src/ui/Icon';
import { StreakFlame } from '../../src/ui/StreakFlame';
import { Avatar } from '../../src/ui/Avatar';

export default function Profile() {
  const { state, catalog } = useApp();
  const c = useColors();
  const today = dayKey(Date.now());
  const cefr = cefrProgress(state, catalog);
  const days = Math.max(1, Math.round((Date.now() - state.profile.createdAt) / 86_400_000));
  const bars = weekXpBars(state.progress, today);
  const max = Math.max(30, ...bars.map((b) => b.xp));
  const acc = state.progress.quiz.total ? Math.round((state.progress.quiz.correct / state.progress.quiz.total) * 100) : 0;
  const stats = [[String(liveStreak(state.progress.streak, today)), ar.streakDays], [String(knownWordCount(state)), ar.knownWords], [String(storiesDone(state)), ar.storiesRead], [`${acc}%`, ar.quizAccuracy]];
  return (
    <Screen pad={110}>
      <Header title={ar.profile} right={<IconBtn icon="gear" label={ar.settings} onPress={() => router.push('/settings')} />} />
      <View style={{ paddingTop: 16, paddingHorizontal: 20, gap: 12 }}>
        <Card style={{ padding: 16, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={state.profile.name} photo={state.profile.photo} />
            <View style={{ flex: 1 }}>
              <T d w={700} size={18}>{state.profile.name}</T>
              <T size={13} muted>{state.profile.age !== null ? `${ar.levelSince(levelFromXp(state.progress.xp), days)} · ${ar.ageYears(state.profile.age)}` : ar.levelSince(levelFromXp(state.progress.xp), days)}</T>
            </View>
            <IconBtn icon="pencil" kind="tint" label={ar.editProfile} onPress={() => router.push('/edit-profile')} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T en w={700} size={13}>{cefr.level}</T>
            {cefr.next && <T size={13} muted>{`${cefr.pct}% للـ⁦${cefr.next}⁩`}</T>}
          </View>
          <View style={{ flexDirection: 'row' }}><Progress value={cefr.pct / 100} /></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <StreakFlame tier={flameTier(state.progress.streak, today)} size={16} animate={false} />
            <T size={12} muted style={{ flex: 1 }}>{freezeAvailable(state.progress.streak, today) ? ar.freezeLeft : ar.freezeUsed}</T>
          </View>
        </Card>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {stats.map(([v, k]) => (
            <Card key={k} radius={20} style={{ width: '48%', flexGrow: 1, padding: 14, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {k === ar.streakDays && <StreakFlame tier={flameTier(state.progress.streak, today)} size={28} label={ar.days(liveStreak(state.progress.streak, today))} />}
                <T en w={800} size={22} style={{ textAlign: 'right' }}>{v}</T>
              </View>
              <T size={13} muted>{k}</T>
            </Card>
          ))}
        </View>
        <Card radius={22} style={{ paddingVertical: 14, paddingHorizontal: 16, gap: 10 }}>
          <T d w={700} size={14}>{ar.weekPoints}</T>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 84 }}>
            {bars.map((b, i) => (
              <View key={b.day} style={{ flex: 1, alignItems: 'center', gap: 4 }} accessible accessibilityLabel={`${ar.weekDays[i]} ${b.xp}`}>
                <View style={{ alignSelf: 'stretch', height: Math.max(6, Math.round((b.xp / max) * 62)), borderRadius: 8, backgroundColor: b.isToday ? c.accent : c.tint }} />
                <T d size={11} muted center style={{ lineHeight: 14 }}>{ar.weekDays[i]}</T>
              </View>
            ))}
          </View>
        </Card>
        <T d w={700} size={14}>{ar.badges}</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 }}>
          {BADGES.map((b) => {
            const on = !!state.progress.badges[b.id];
            return (
              <View key={b.id} style={{ width: '25%', alignItems: 'center', gap: 6, opacity: on ? 1 : 0.45 }} accessible accessibilityLabel={`${ar.badgeNames[b.id]}${on ? ' ✓' : ''}`}>
                <View style={{ width: 56, height: 56, borderRadius: 20, backgroundColor: on ? c.accent : c.field, alignItems: 'center', justifyContent: 'center' }}>
                  {b.icon === 'flame' ? <StreakFlame tier={on ? 2 : 0} size={30} animate={false} /> : <Icon name={b.icon as IconName} size={24} color={on ? c.onAccent : c.muted} />}
                </View>
                <T size={11} muted center style={{ lineHeight: 15 }}>{ar.badgeNames[b.id] ?? ''}</T>
              </View>
            );
          })}
        </View>
      </View>
    </Screen>
  );
}
