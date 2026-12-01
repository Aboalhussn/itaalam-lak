import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import ar from '@itaalam/i18n';
import { XP, checkDictation, checkOrdering, makeRng, orderingExercise, recordListening } from '@itaalam/core';
import { sentenceById } from '@itaalam/content';
import { useApp } from '../../lib/store';
import { useColors } from '../../lib/theme';
import { useSpeak } from '../../lib/speech';
import { Btn, Feedback, IconBtn, Input, LinkBtn, T } from '../../ui/kit';
import { Tr } from '../../ui/Translation';

export default function Listening({ sentenceId, seed, onNext, setFoot, setOverlay }: { sentenceId: string; seed: string; onNext: () => void; setFoot: (n: React.ReactNode) => void; setOverlay: (n: React.ReactNode) => void }) {
  const { catalog, update } = useApp();
  const c = useColors();
  const { say } = useSpeak();
  const sentence = sentenceById.get(sentenceId)!;
  const ex = useMemo(() => orderingExercise(sentence, catalog.sentences, makeRng(`${seed}:${sentenceId}`)), [sentence, catalog.sentences, seed, sentenceId]);
  const [placed, setPlaced] = useState<number[]>([]);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState<boolean | null>(null);
  useEffect(() => {
    say(sentence.en);
  }, [sentenceId]); // eslint-disable-line react-hooks/exhaustive-deps
  const canCheck = typing ? typed.trim().length > 0 : placed.length > 0;
  useEffect(() => {
    if (result !== null) {
      setFoot(null);
      setOverlay(
        <Feedback ok={result} title={result ? ar.correct : ar.wrong} extra={`+${result ? XP.listeningCorrect : XP.listeningTry} XP`} onNext={onNext}>
          <T en w={600} size={16} color={result ? c.success : c.alert}>{sentence.en}</T>
          <Tr text={sentence.ar} color={result ? c.success : c.alert} />
        </Feedback>,
      );
      return;
    }
    setOverlay(null);
    setFoot(
      <Btn title={ar.check} disabled={!canCheck} onPress={() => {
        const ok = typing ? checkDictation(sentence.en, typed) : checkOrdering(ex.answer, placed.map((i) => ex.chips[i]!));
        setResult(ok);
        update((s) => recordListening(s, ok, Date.now()));
      }} />,
    );
  }, [result, canCheck, typing, typed, placed, c]); // eslint-disable-line react-hooks/exhaustive-deps

  const chip = (label: string, on: boolean, onPress: () => void, key: string) => (
    <Pressable key={key} accessibilityRole="button" onPress={() => { if (result !== null) return; say(label, 0.9); onPress(); }}
      style={{ height: 46, paddingHorizontal: 16, borderRadius: 999, justifyContent: 'center', backgroundColor: on ? c.tint : c.card, borderWidth: 1.5, borderColor: on ? c.primary : c.line, borderBottomWidth: on ? 1.5 : 4 }}>
      <T en w={600} size={16}>{label}</T>
    </Pressable>
  );
  return (
    <View style={{ paddingTop: 24, paddingHorizontal: 20, gap: 18 }}>
      <T d w={700} size={20}>{ar.listeningTitle}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <IconBtn icon="speaker" kind="primary" label={ar.play} size={72} radius={24} iconSize={30} onPress={() => say(sentence.en)} />
        <IconBtn kind="tint" label={ar.slow} size={56} radius={20} onPress={() => say(sentence.en, 0.7)}><T en w={700} color={c.link}>0.7×</T></IconBtn>
        <T size={13} muted style={{ flex: 1 }}>{ar.listenAnyTimes}</T>
      </View>
      {typing ? (
        <Input en multiline value={typed} onChangeText={setTyped} placeholder={ar.typeHere} accessibilityLabel={ar.typeHere} autoFocus editable={result === null} autoCorrect={false} />
      ) : (
        <>
          <View style={{ direction: 'ltr', minHeight: 120, borderRadius: 22, backgroundColor: c.card, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.muted, padding: 14, flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignContent: 'flex-start' }}>
            {placed.map((ci, i) => chip(ex.chips[ci]!, true, () => setPlaced(placed.filter((_, j) => j !== i)), `p${ci}-${i}`))}
          </View>
          <View style={{ direction: 'ltr', flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
            {ex.chips.map((w, i) => (placed.includes(i) ? null : chip(w, false, () => setPlaced([...placed, i]), `c${i}`)))}
          </View>
        </>
      )}
      <LinkBtn title={typing ? ar.useChips : ar.typeInstead} onPress={() => result === null && setTyping(!typing)} />
    </View>
  );
}
