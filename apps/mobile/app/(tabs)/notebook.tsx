import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import ar from '@itaalam/i18n';
import { dueTodayCount, filterNotebook, notebookEntries, type NotebookEntry, type NotebookFilter } from '@itaalam/core';
import { useApp } from '../../src/lib/store';
import { useColors } from '../../src/lib/theme';
import { useSpeak } from '../../src/lib/speech';
import { Btn, Card, FONTS, Header, IconBtn, Mascot, Screen, T, Toggle } from '../../src/ui/kit';
import { Icon } from '../../src/ui/Icon';
import AddWordSheet from '../../src/screens/AddWordSheet';

export default function Notebook() {
  const { state, catalog } = useApp();
  const c = useColors();
  const [filter, setFilter] = useState<NotebookFilter>('all');
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const all = useMemo(() => notebookEntries(state, catalog), [state, catalog]);
  const list = filterNotebook(all, filter, q);
  const due = dueTodayCount(state, Date.now());
  if (!all.length)
    return (
      <Screen pad={110}>
        <Header title={ar.notebook} />
        <View style={{ paddingTop: 40, paddingHorizontal: 32, alignItems: 'center', gap: 14 }}>
          <View style={{ width: 220, height: 220, borderRadius: 110, backgroundColor: c.tint, overflow: 'hidden', alignItems: 'center' }}>
            <Mascot flip style={{ height: 340, marginTop: 18 }} />
          </View>
          <T d w={700} size={20} center>{ar.emptyTitle}</T>
          <T size={15} muted center>{ar.emptyText}</T>
          <Btn title={ar.addFirst} icon="plus" onPress={() => setAdding(true)} style={{ alignSelf: 'stretch' }} />
        </View>
        <AddWordSheet visible={adding} onClose={() => setAdding(false)} />
      </Screen>
    );
  const filters: [NotebookFilter, string][] = [['all', ar.filterAllN(all.length)], ['stories', ar.fromStories], ['mine', ar.addedByMe], ['hard', ar.hard]];
  return (
    <View style={{ flex: 1 }}>
      <Screen pad={110}>
        <Header title={ar.notebook} />
        <View style={{ paddingTop: 18, paddingHorizontal: 20, gap: 12 }}>
          <View style={{ height: 52, borderRadius: 999, backgroundColor: c.card, borderWidth: 1.5, borderColor: c.line, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 }}>
            <Icon name="search" color={c.muted} />
            <TextInput value={q} onChangeText={setQ} placeholder={ar.searchWords} placeholderTextColor={c.muted} accessibilityLabel={ar.searchWords} style={{ flex: 1, fontSize: 15, color: c.text, fontFamily: FONTS.t400, textAlign: 'right' }} />
          </View>
          {due > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: c.warnBg, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 14 }}>
              <T size={14} color={c.warn}><T w={700} size={14} color={c.warn}>{ar.dueToday(due)}</T> {ar.dueTodaySuffix}</T>
              <Pressable accessibilityRole="button" onPress={() => router.push('/review')} style={{ padding: 8 }}><T d w={700} size={14} color={c.warn}>{ar.reviewThem}</T></Pressable>
            </View>
          )}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {filters.map(([f, l]) => <Toggle key={f} label={l} on={filter === f} onPress={() => setFilter(f)} />)}
          </ScrollView>
          {!list.length && <T muted center>{ar.noResults}</T>}
          {list.map((e) => <Row key={e.cardId} e={e} />)}
        </View>
      </Screen>
      <IconBtn icon="plus" kind="accent" size={60} iconSize={26} label={ar.addWord} onPress={() => setAdding(true)} style={{ position: 'absolute', left: 20, bottom: 104, elevation: 6 }} />
      <AddWordSheet visible={adding} onClose={() => setAdding(false)} />
    </View>
  );
}

function Row({ e }: { e: NotebookEntry }) {
  const c = useColors();
  const { say } = useSpeak();
  const label = e.source === 'story' ? (e.storyOrder ? ar.storyN(e.storyOrder) : ar.fromStories) : ar.sources[e.source] ?? '';
  return (
    <Card radius={18} style={{ paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <IconBtn icon="speaker" kind="tint" size={40} iconSize={18} label={`${ar.listen} ${e.en}`} onPress={() => say(e.en)} />
      <View style={{ flex: 1, gap: 2 }}>
        <T en w={700} size={16} style={{ textAlign: 'right' }}>{e.en}</T>
        <T size={13} muted>{e.ar}</T>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 6 }}>
        <View style={{ backgroundColor: c.field, borderRadius: 999, height: 26, paddingHorizontal: 10, justifyContent: 'center' }}><T d w={600} size={12} muted>{label}</T></View>
        <View style={{ flexDirection: 'row', gap: 3 }} accessible accessibilityLabel={ar.strength(e.strength)}>
          {[1, 2, 3, 4, 5].map((n) => <View key={n} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: n <= e.strength ? c.accent : c.line }} />)}
        </View>
      </View>
    </Card>
  );
}
