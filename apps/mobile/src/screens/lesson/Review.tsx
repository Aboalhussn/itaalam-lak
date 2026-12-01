import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import ar from '@itaalam/i18n';
import { GRADES, dayDiff, dayKey, gradeCard, intervalLabel, nextInterval, type AppState, type Grade } from '@itaalam/core';
import { grammarById, wordById } from '@itaalam/content';
import { useApp } from '../../lib/store';
import { useColors } from '../../lib/theme';
import { useSpeak } from '../../lib/speech';
import { Btn, Card, Chip, IconBtn, T } from '../../ui/kit';
import { Tr } from '../../ui/Translation';

export function cardView(state: AppState, cardId: string) {
  const card = state.cards[cardId];
  if (!card) return null;
  if (card.kind === 'word') {
    const w = wordById.get(card.refId);
    return w ? { card, en: w.en, sub: `${w.ipa} · ${w.pos}`, ar: w.ar, exEn: w.exampleEn, exAr: w.exampleAr, topic: w.topic as string, speakText: w.en, why: '' } : null;
  }
  if (card.kind === 'custom') {
    const x = state.custom[card.refId];
    return x ? { card, en: x.en, sub: x.ipa ?? '', ar: x.ar, exEn: x.example ?? '', exAr: '', topic: x.topic as string, speakText: x.en, why: '' } : null;
  }
  const [lid, idx] = card.refId.split('#');
  const g = grammarById.get(lid ?? '');
  const ex = g?.exercises[Number(idx)];
  return g && ex ? { card, en: ex.prompt, sub: g.title, ar: ex.answer, exEn: ex.prompt.replace('___', ex.answer), exAr: ex.ar, topic: 'grammar', speakText: ex.prompt.replace('___', ex.answer), why: ex.why } : null;
}

export default function Review({ cardId, onNext, setFoot }: { cardId: string; onNext: () => void; setFoot: (n: React.ReactNode) => void }) {
  const { state, update } = useApp();
  const c = useColors();
  const { say } = useSpeak();
  const view = cardView(state, cardId);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!view) onNext();
    else if (view.card.kind !== 'grammar') say(view.speakText);
  }, [cardId]); // eslint-disable-line react-hooks/exhaustive-deps
  const grades = { again: [c.alertBg, c.alert], hard: [c.warnBg, c.warn], good: [c.successBg, c.success], easy: [c.tint, c.link] } as const;
  useEffect(() => {
    if (!view || !shown) return setFoot(null);
    setFoot(
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {GRADES.map((g: Grade) => (
          <Pressable key={g} accessibilityRole="button" onPress={() => { update((s) => gradeCard(s, cardId, g, Date.now())); onNext(); }}
            style={{ flex: 1, height: 68, borderRadius: 18, backgroundColor: grades[g][0], alignItems: 'center', justifyContent: 'center' }}>
            <T d w={700} size={14} center color={grades[g][1]}>{ar.grades[g]}</T>
            <T size={12} center color={grades[g][1]} style={{ lineHeight: 16 }}>{intervalLabel(nextInterval(view.card, g))}</T>
          </Pressable>
        ))}
      </View>,
    );
  }, [shown, cardId, c]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!view) return null;
  const isG = view.card.kind === 'grammar';
  const last = view.card.lastReviewed ? dayDiff(dayKey(view.card.lastReviewed), dayKey(Date.now())) : null;
  return (
    <View style={{ paddingTop: 24, paddingHorizontal: 20, gap: 16 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Chip small>{ar.reviewChip((isG ? ar.stepNames.grammar : ar.topics[view.topic]) ?? '')}</Chip>
        <T size={13} muted>{last === null ? ar.firstReview : ar.lastSeen(last)}</T>
      </View>
      <Card radius={28} style={{ paddingVertical: 30, paddingHorizontal: 22, alignItems: 'center', gap: 14, shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 14, elevation: 4 }}>
        <T en center w={isG ? 700 : 800} size={isG ? 22 : 34}>{view.en}</T>
        {!!view.sub && <T en center size={15} muted>{view.sub}</T>}
        <IconBtn icon="speaker" kind="primary" size={56} iconSize={24} label={ar.listen} onPress={() => say(shown || !isG ? view.speakText : view.en.replace('___', '…'))} />
        <View style={{ alignSelf: 'stretch', height: 1.5, backgroundColor: c.line, marginVertical: 6 }} />
        {shown ? (
          <>
            <T d={!isG} en={isG} center w={700} size={view.ar ? 26 : 16} muted={!view.ar}>{view.ar || ar.untranslated}</T>
            {!!view.exEn && <T en center size={16}>{view.exEn}</T>}
            {!!view.exAr && <Tr center text={view.exAr} />}
            {!!view.why && <Tr center size={13} text={view.why} />}
          </>
        ) : (
          <Btn title={ar.showMeaning} kind="ghost" onPress={() => setShown(true)} style={{ alignSelf: 'stretch' }} />
        )}
      </Card>
      {shown && <T d w={600} size={14} center>{ar.howWell}</T>}
    </View>
  );
}
