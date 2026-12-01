import { useState } from 'react';
import { View } from 'react-native';
import ar from '@itaalam/i18n';
import { TOPICS, addCustomWord, type Topic } from '@itaalam/core';
import { useApp } from '../lib/store';
import { useColors } from '../lib/theme';
import { Btn, IconBtn, Input, Sheet, T, Toggle } from '../ui/kit';

export default function AddWordSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { state, update } = useApp();
  const c = useColors();
  const [en, setEn] = useState('');
  const [meaning, setMeaning] = useState('');
  const [example, setExample] = useState('');
  const [topic, setTopic] = useState<Topic>('work');
  const [error, setError] = useState<string | null>(null);
  const save = () => {
    const input = { en, ar: meaning, example, topic };
    const r = addCustomWord(state, input, Date.now());
    if (r.error) return setError(r.error === 'exists' ? ar.wordExists : ar.wordRequired);
    update((s) => addCustomWord(s, input, Date.now()).state);
    setEn(''); setMeaning(''); setExample(''); setError(null);
    onClose();
  };
  return (
    <Sheet visible={visible} onClose={onClose} label={ar.addWordTitle}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T d w={700} size={20}>{ar.addWordTitle}</T>
        <IconBtn icon="close" label={ar.close} onPress={onClose} />
      </View>
      <View style={{ gap: 8 }}><T d w={600} size={14}>{ar.wordEn}</T><Input en value={en} onChangeText={setEn} placeholder="commute" autoCapitalize="none" maxLength={40} /></View>
      <View style={{ gap: 8 }}><T d w={600} size={14}>{ar.meaning}</T><Input value={meaning} onChangeText={setMeaning} placeholder="التنقل اليومي للشغل" maxLength={60} /></View>
      <View style={{ gap: 8 }}><T d w={600} size={14}>{ar.exampleOptional}</T><Input en value={example} onChangeText={setExample} placeholder="My commute takes 40 minutes." maxLength={120} /></View>
      <View style={{ gap: 8 }}>
        <T d w={600} size={14}>{ar.topic}</T>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>{TOPICS.map((t) => <Toggle key={t} label={ar.topics[t] ?? t} on={topic === t} onPress={() => setTopic(t)} />)}</View>
      </View>
      <T size={13} color={error ? c.alert : c.muted}>{error ?? ar.entersTomorrow}</T>
      <Btn title={ar.addForReview} onPress={save} />
    </Sheet>
  );
}
