import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import ar from '@itaalam/i18n';
import { dueCards } from '@itaalam/core';
import { useApp } from '../src/lib/store';
import { useColors } from '../src/lib/theme';
import { Btn, Foot, Header, Screen, T, TopBar } from '../src/ui/kit';
import Review from '../src/screens/lesson/Review';

export default function ReviewSession() {
  const { state } = useApp();
  const c = useColors();
  const [ids] = useState(() => dueCards(state.cards, Date.now()).map((x) => x.id));
  const [i, setI] = useState(0);
  const [foot, setFoot] = useState<React.ReactNode>(null);
  if (i >= ids.length)
    return (
      <Screen foot={<Btn title={ar.notebook} onPress={() => router.back()} />}>
        <Header title={ar.reviewThem} onBack={() => router.back()} />
        <View style={{ paddingTop: 70, alignItems: 'center', gap: 8 }}>
          <T d w={700} size={20}>{ar.correct}</T>
          <T muted>{ar.quizMistakes(0)}</T>
        </View>
      </Screen>
    );
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 200 }}>
        <TopBar progress={i / ids.length} label={`⁦${i + 1} / ${ids.length}⁩`} onClose={() => router.back()} />
        <Review key={ids[i]} cardId={ids[i]!} onNext={() => { setFoot(null); setI((x) => x + 1); }} setFoot={setFoot} />
      </ScrollView>
      {foot && <Foot>{foot}</Foot>}
    </View>
  );
}
