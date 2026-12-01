import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import ar from '@itaalam/i18n';
import { PLACEMENT_QUESTIONS, answerPlacement, makeRng, nextPlacementItem, placementResult, setPlacement, startPlacement, type PlacementItem } from '@itaalam/core';
import { useApp } from '../src/lib/store';
import { useColors } from '../src/lib/theme';
import { Btn, Card, Chip, Option, Screen, T, TopBar } from '../src/ui/kit';

function Prompt({ item }: { item: PlacementItem }) {
  const c = useColors();
  if (item.skill === 'reading') {
    const [text, q] = item.prompt.split(' — ');
    return (
      <Card style={{ padding: 20, gap: 12 }}>
        <T en size={17}>{text}</T>
        <T en size={18} w={700}>{q}</T>
      </Card>
    );
  }
  const [a, b] = item.prompt.split('___');
  return (
    <Card style={{ paddingVertical: 26, paddingHorizontal: 20 }}>
      <T en center w={600} size={22}>
        {a}
        {b !== undefined && <T en w={600} size={22} color={c.accent}>{'______'}</T>}
        {b}
      </T>
    </Card>
  );
}

export default function Placement() {
  const { state, catalog, update } = useApp();
  const rng = useMemo(() => makeRng(state.profile.deviceId), [state.profile.deviceId]);
  const [st, setSt] = useState(startPlacement);
  const [item, setItem] = useState(() => nextPlacementItem(catalog.placement, st, rng));
  const [choice, setChoice] = useState<number | null>(null);
  const submit = (correct: boolean) => {
    if (!item) return;
    const next = answerPlacement(st, item, correct);
    const ni = nextPlacementItem(catalog.placement, next, rng);
    setSt(next);
    setChoice(null);
    if (!ni) {
      const r = placementResult(next);
      update((s) => setPlacement(s, r.level, r.correct, r.total));
      router.replace('/placement-result');
      return;
    }
    setItem(ni);
  };
  if (!item) return null;
  return (
    <Screen
      pad={180}
      foot={
        <>
          <Btn title={ar.confirm} disabled={choice === null} onPress={() => submit(choice === item.answer)} />
          <Btn title={ar.dontKnow} kind="ghost" onPress={() => submit(false)} />
        </>
      }
    >
      <TopBar progress={st.asked.length / PLACEMENT_QUESTIONS} label={`${st.asked.length + 1} / ${PLACEMENT_QUESTIONS}`} onClose={() => router.replace('/')} />
      <View style={{ paddingTop: 28, paddingHorizontal: 20, gap: 18 }}>
        <Chip small>{ar.placementChip(ar.skillNames[item.skill] ?? '')}</Chip>
        <T d w={700} size={20}>{item.instructionAr}</T>
        <Prompt item={item} />
        <View style={{ gap: 10 }}>
          {item.options.map((o, i) => (
            <Option key={o} label={o} en={item.skill !== 'vocab'} state={choice === i ? 'selected' : 'idle'} onPress={() => setChoice(i)} />
          ))}
        </View>
        <T size={13} muted center>{ar.placementHint}</T>
      </View>
    </Screen>
  );
}
