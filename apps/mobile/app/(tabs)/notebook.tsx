import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import ar from '@itaalam/i18n';
import { dueTodayCount, filterNotebook, importWords, notebookEntries, parseWordList, setCustomMeaning, type ImportResult, type NotebookEntry, type NotebookFilter } from '@itaalam/core';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useApp } from '../../src/lib/store';
import { useColors } from '../../src/lib/theme';
import { useSpeak } from '../../src/lib/speech';
import { Btn, Card, FONTS, Header, IconBtn, Input, Mascot, Screen, Sheet, T, Toggle } from '../../src/ui/kit';
import { Icon } from '../../src/ui/Icon';
import AddWordSheet from '../../src/screens/AddWordSheet';

export default function Notebook() {
  const { state, catalog, update } = useApp();
  const c = useColors();
  const [report, setReport] = useState<Omit<ImportResult, 'state'> | 'none' | 'failed' | null>(null);
  const [editing, setEditing] = useState<NotebookEntry | null>(null);
  const [meaning, setMeaning] = useState('');
  const pickFile = async () => {
    const r = await DocumentPicker.getDocumentAsync({ type: ['text/plain', 'text/csv', 'text/comma-separated-values', 'text/tab-separated-values', 'application/csv', '*/*'], copyToCacheDirectory: true });
    if (r.canceled || !r.assets[0]) return;
    try {
      const entries = parseWordList(await new File(r.assets[0].uri).text());
      if (!entries.length) return setReport('none');
      const res = importWords(state, catalog, entries, Date.now());
      update(() => res.state);
      setReport({ added: res.added, existing: res.existing, filled: res.filled, untranslated: res.untranslated });
    } catch {
      setReport('failed');
    }
  };
  const sheets = (
    <>
      <Sheet visible={!!report} label={ar.importTitle} onClose={() => setReport(null)}>
        <T d w={700} size={20}>{ar.importTitle}</T>
        {report === 'none' || report === 'failed' ? (
          <T color={c.alert}>{report === 'none' ? ar.importNone : ar.importWordsFailed}</T>
        ) : report ? (
          <View style={{ gap: 8 }}>
            <T w={700} color={c.success}>{ar.importAdded(report.added)}</T>
            {report.filled > 0 && <T muted>{ar.importFilled(report.filled)}</T>}
            {report.untranslated > 0 && <T muted>{ar.importUntranslated(report.untranslated)}</T>}
            {report.existing > 0 && <T muted>{ar.importExisting(report.existing)}</T>}
            <T muted>{ar.entersTomorrow}</T>
          </View>
        ) : null}
        <Btn title={ar.continue} onPress={() => setReport(null)} />
      </Sheet>
      <Sheet visible={!!editing} label={ar.addMeaning} onClose={() => setEditing(null)}>
        <T d w={700} size={20}>{ar.addMeaning}</T>
        <T en w={800} size={22}>{editing?.en ?? ''}</T>
        <Input value={meaning} onChangeText={setMeaning} placeholder={ar.meaning} accessibilityLabel={ar.meaning} autoFocus maxLength={60} />
        <Btn title={ar.save} disabled={!meaning.trim()} onPress={() => { if (editing) update((s) => setCustomMeaning(s, editing.cardId.replace(/^custom:/, ''), meaning)); setEditing(null); }} />
      </Sheet>
    </>
  );
  const edit = (e: NotebookEntry) => { setMeaning(''); setEditing(e); };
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
          <Btn title={ar.importFile} icon="upload" kind="ghost" onPress={() => void pickFile()} style={{ alignSelf: 'stretch' }} />
          <T size={12} muted center>{ar.importHint}</T>
        </View>
        <AddWordSheet visible={adding} onClose={() => setAdding(false)} />
        {sheets}
      </Screen>
    );
  const filters: [NotebookFilter, string][] = [['all', ar.filterAllN(all.length)], ['stories', ar.fromStories], ['mine', ar.addedByMe], ['hard', ar.hard]];
  return (
    <View style={{ flex: 1 }}>
      <Screen pad={110}>
        <Header title={ar.notebook} right={<IconBtn icon="upload" label={ar.importFile} onPress={() => void pickFile()} />} />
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
          {list.map((e) => <Row key={e.cardId} e={e} onEdit={() => edit(e)} />)}
        </View>
      </Screen>
      <IconBtn icon="plus" kind="accent" size={60} iconSize={26} label={ar.addWord} onPress={() => setAdding(true)} style={{ position: 'absolute', left: 20, bottom: 104, elevation: 6 }} />
      <AddWordSheet visible={adding} onClose={() => setAdding(false)} />
      {sheets}
    </View>
  );
}

function Row({ e, onEdit }: { e: NotebookEntry; onEdit: () => void }) {
  const c = useColors();
  const { say } = useSpeak();
  const label = e.source === 'story' ? (e.storyOrder ? ar.storyN(e.storyOrder) : ar.fromStories) : ar.sources[e.source] ?? '';
  return (
    <Card radius={18} style={{ paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <IconBtn icon="speaker" kind="tint" size={40} iconSize={18} label={`${ar.listen} ${e.en}`} onPress={() => say(e.en)} />
      <View style={{ flex: 1, gap: 2 }}>
        <T en w={700} size={16} style={{ textAlign: 'right' }}>{e.en}</T>
        {e.ar ? (
          <T size={13} muted>{e.ar}</T>
        ) : e.cardId.startsWith('custom:') ? (
          <Pressable accessibilityRole="button" onPress={onEdit} hitSlop={6}><T size={13} color={c.link}>{ar.noTranslation}</T></Pressable>
        ) : (
          <T size={13} muted>{ar.untranslated}</T>
        )}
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
