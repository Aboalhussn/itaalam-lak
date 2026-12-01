import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import ar from '@itaalam/i18n';
import { LEVELS, storiesDone, type Level, storyUnlocked, storyWordCount, type Story } from '@itaalam/core';
import { useApp } from '../../src/lib/store';
import { useColors } from '../../src/lib/theme';
import { Header, IconBtn, Input, Progress, Screen, T, Toggle } from '../../src/ui/kit';
import { Icon } from '../../src/ui/Icon';

type Filter = 'all' | Level | 'done';

export default function Stories() {
  const { state, catalog } = useApp();
  const c = useColors();
  const [filter, setFilter] = useState<Filter>('all');
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState('');
  const read = storiesDone(state);
  const list = [...catalog.stories]
    .sort((a, b) => a.order - b.order)
    .filter((s) => (filter === 'all' ? true : filter === 'done' ? state.progress.stories[s.id]?.done : s.level === filter))
    .filter((s) => !q.trim() || s.title.toLowerCase().includes(q.trim().toLowerCase()));
  // Only levels that have stories get a filter chip.
  const levels = LEVELS.filter((l) => catalog.stories.some((s) => s.level === l));
  const filters: [Filter, string][] = [['all', ar.filterAll], ...levels.map((l) => [l, l] as [Filter, string]), ['done', ar.filterDone]];
  return (
    <Screen pad={110}>
      <Header title={ar.stories} onBack={() => (router.canGoBack() ? router.back() : router.replace('/home'))} right={<IconBtn icon={searching ? 'close' : 'search'} label={ar.search} onPress={() => { setSearching(!searching); setQ(''); }} />} />
      <View style={{ paddingTop: 18, paddingHorizontal: 20, gap: 12 }}>
        {searching && <Input en value={q} onChangeText={setQ} placeholder={ar.searchStories} autoFocus style={{ borderRadius: 999 }} />}
        <View style={{ backgroundColor: c.hero, borderRadius: 22, paddingVertical: 16, paddingHorizontal: 18, gap: 10 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <T d w={700} color={c.onHero}>{ar.readXofY(read, catalog.stories.length)}</T>
            <T en w={700} color={c.accent}>A1 → C2</T>
          </View>
          <View style={{ flexDirection: 'row' }}><Progress value={read / Math.max(1, catalog.stories.length)} height={8} track={c.heroTrack} /></View>
          <T size={12} color={c.onHeroMuted}>{ar.storiesHint}</T>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {filters.map(([f, l]) => <Toggle key={f} en={f.length === 2} label={l} on={filter === f} onPress={() => setFilter(f)} />)}
        </ScrollView>
        {list.length === 0 && <T muted center>{ar.noResults}</T>}
        {list.map((s) => <Row key={s.id} s={s} />)}
      </View>
    </Screen>
  );
}

function Row({ s }: { s: Story }) {
  const { state, catalog } = useApp();
  const c = useColors();
  const p = state.progress.stories[s.id];
  const unlocked = storyUnlocked(state, catalog, s);
  const inProgress = !!p && !p.done && p.progress > 0;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: !unlocked }} disabled={!unlocked} onPress={() => router.push(`/story/${s.id}`)}
      style={{ opacity: unlocked ? 1 : 0.55, backgroundColor: c.card, borderWidth: 1.5, borderColor: inProgress ? c.accent : c.line, borderRadius: 20, paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: c.tint, alignItems: 'center', justifyContent: 'center' }}>
        <T en w={800} color={c.link} center>{String(s.order)}</T>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T en w={700} style={{ textAlign: 'right' }}>{s.title}</T>
        <T size={12} muted>{`⁦${s.level}⁩ · ${ar.storyMeta(s.minutes, storyWordCount(s))}`}</T>
      </View>
      {p?.done ? (
        <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: c.successBg, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" size={16} stroke={2.5} color={c.success} /></View>
      ) : inProgress ? (
        <View style={{ backgroundColor: c.warnBg, borderRadius: 999, paddingHorizontal: 10, height: 26, justifyContent: 'center' }}><T en w={600} size={12} color={c.warn}>{`${Math.round(p.progress * 100)}%`}</T></View>
      ) : (
        <Icon name={unlocked ? 'chevronLeft' : 'lock'} color={c.muted} />
      )}
    </Pressable>
  );
}
