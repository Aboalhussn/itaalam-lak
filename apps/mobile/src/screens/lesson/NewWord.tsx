import { useEffect } from 'react';
import { View } from 'react-native';
import ar from '@itaalam/i18n';
import { learnWord } from '@itaalam/core';
import { wordById } from '@itaalam/content';
import { useApp } from '../../lib/store';
import { useColors } from '../../lib/theme';
import { useSpeak } from '../../lib/speech';
import { Btn, Card, Chip, IconBtn, T, bidi } from '../../ui/kit';
import { Icon } from '../../ui/Icon';
import { Tr } from '../../ui/Translation';
import { Pressable } from 'react-native';

export default function NewWord({ wordId, onNext, setFoot }: { wordId: string; onNext: () => void; setFoot: (n: React.ReactNode) => void }) {
  const { update } = useApp();
  const c = useColors();
  const { say } = useSpeak();
  const w = wordById.get(wordId);
  useEffect(() => {
    if (w) say(w.en);
    setFoot(<Btn title={ar.gotItNext} onPress={() => { update((s) => learnWord(s, wordId, Date.now())); onNext(); }} />);
  }, [wordId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!w) return null;
  return (
    <View style={{ paddingTop: 24, paddingHorizontal: 20, gap: 16 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Chip small tone="accent">{ar.newWord}</Chip>
        <Chip small>{ar.topicsLong[w.topic] ?? ''}</Chip>
      </View>
      <Card radius={28} style={{ paddingVertical: 24, paddingHorizontal: 20, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <IconBtn icon="speaker" kind="primary" label={ar.listen} onPress={() => say(w.en)} />
            <IconBtn kind="tint" label={ar.listenSlow} onPress={() => say(w.en, 0.7)}><T en w={700} size={12} color={c.link}>0.7×</T></IconBtn>
          </View>
          <View style={{ flex: 1 }}>
            <T en w={800} size={w.en.length > 12 ? 26 : 32}>{w.en}</T>
            <T en size={14} muted>{`${w.ipa} · ${w.pos}`}</T>
          </View>
        </View>
        <Tr kind="meaning" d w={700} size={22} color={c.text} text={w.ar} />
        <Pressable accessibilityRole="button" accessibilityLabel={`${ar.listen}: ${w.exampleEn}`} onPress={() => say(w.exampleEn)} style={{ backgroundColor: c.field, borderRadius: 18, paddingVertical: 14, paddingHorizontal: 16, gap: 6 }}>
          <T en size={16}>{w.exampleEn}</T>
          <Tr text={w.exampleAr} />
        </Pressable>
        {w.note && (
          <View style={{ backgroundColor: c.warnBg, borderRadius: 16, paddingVertical: 10, paddingHorizontal: 14 }}>
            <T size={13} color={c.warn}>{`${ar.careful} ${bidi(w.note)}`}</T>
          </View>
        )}
      </Card>
      <View style={{ alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon name="plus" size={18} color={c.link} />
        <T d w={600} size={14} color={c.link}>{ar.inNotebook}</T>
      </View>
    </View>
  );
}
