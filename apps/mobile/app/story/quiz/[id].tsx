import { useState } from 'react';
import { View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import ar from '@itaalam/i18n';
import { finishStory } from '@itaalam/core';
import { storyById } from '@itaalam/content';
import { useApp } from '../../../src/lib/store';
import { useColors } from '../../../src/lib/theme';
import { Btn, Chip, LinkBtn, Mascot, Option, Screen, T, TopBar, type OptionState } from '../../../src/ui/kit';
import { Tr } from '../../../src/ui/Translation';
import { useSfx, useSfxOnMount } from '../../../src/lib/sfx';

export default function StoryQuiz() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const story = storyById.get(id ?? '');
  const { update } = useApp();
  const c = useColors();
  const sfx = useSfx();
  const [i, setI] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [finished, setFinished] = useState(false);
  if (!story) return <Redirect href="/stories" />;
  const total = story.questions.length;
  if (finished)
    return <StoryDone correct={correct} total={total} />;
  const q = story.questions[i]!;
  const stateOf = (k: number): OptionState => (!checked ? (choice === k ? 'selected' : 'idle') : k === q.answer ? 'correct' : k === choice ? 'wrong' : 'idle');
  const confirm = () => {
    if (!checked) {
      setChecked(true);
      sfx(choice === q.answer ? 'correct' : 'wrong');
      if (choice === q.answer) setCorrect((x) => x + 1);
    } else if (i + 1 < total) {
      setI(i + 1); setChoice(null); setChecked(false);
    } else {
      update((s) => finishStory(s, story.id, correct, Date.now()));
      setFinished(true);
    }
  };
  return (
    <Screen foot={<Btn title={checked ? ar.next : ar.confirm} disabled={choice === null} onPress={confirm} />}>
      <TopBar progress={(i + (checked ? 1 : 0)) / total} label={`⁦${i + 1} / ${total}⁩`} onClose={() => router.back()} />
      <View style={{ paddingTop: 24, paddingHorizontal: 20, gap: 16 }}>
        <Chip small>{`${ar.understandStory('')}⁦${story.title}⁩`}</Chip>
        <T en w={700} size={22}>{q.q}</T>
        <Tr text={q.qAr} />
        <View style={{ gap: 10 }}>
          {q.options.map((o, k) => <Option key={o} en label={o} state={stateOf(k)} disabled={checked} onPress={() => setChoice(k)} />)}
        </View>
        <LinkBtn title={ar.backToStory} onPress={() => router.back()} />
      </View>
    </Screen>
  );
}

function StoryDone({ correct, total }: { correct: number; total: number }) {
  const c = useColors();
  useSfxOnMount('complete');
  return (
    <Screen pad={180} foot={<><Btn title={ar.stories} onPress={() => router.replace('/stories')} /><Btn title={ar.backHome} kind="ghost" onPress={() => router.replace('/home')} /></>}>
      <View style={{ height: 360, backgroundColor: c.hero, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, overflow: 'hidden' }}>
        <Mascot style={{ position: 'absolute', left: 30, bottom: -60, height: 320 }} />
        <View style={{ position: 'absolute', right: 24, top: 90, width: 180, gap: 10 }}>
          <T d w={800} size={28} color={c.onHero}>{ar.storyDoneTitle}</T>
          <T size={15} color={c.onHeroMuted}>{ar.storyScore(correct, total)}</T>
          <Chip tone="accent"><T en w={600} size={13} color={c.onAccent}>{`+${15 + correct * 5} XP`}</T></Chip>
        </View>
      </View>
    </Screen>
  );
}
