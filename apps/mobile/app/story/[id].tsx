import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import ar from '@itaalam/i18n';
import { addStoryWord, isInNotebook, lookupWord, setStoryProgress, storyUnlocked } from '@itaalam/core';
import { storyById } from '@itaalam/content';
import { useApp } from '../../src/lib/store';
import { useColors } from '../../src/lib/theme';
import { useSpeak } from '../../src/lib/speech';
import { Btn, Chip, FONTS, Foot, Header, IconBtn, Progress, Sheet, T } from '../../src/ui/kit';
import { Tr } from '../../src/ui/Translation';

const SIZES = [16, 18, 21];

export default function StoryReader() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const story = storyById.get(id ?? '');
  const { state, catalog, update } = useApp();
  const c = useColors();
  const { say, playing, stop } = useSpeak();
  const [size, setSize] = useState(1);
  const [rate, setRate] = useState<0.75 | 1>(0.75);
  const [readIdx, setReadIdx] = useState(-1);
  const [picked, setPicked] = useState<number | null>(null);
  const [added, setAdded] = useState(false);
  const { tokens, full } = useMemo(() => {
    const out: { text: string; start: number; para: number }[] = [];
    let full = '';
    story?.paragraphs.forEach((p, pi) => {
      if (pi) full += '\n';
      for (const m of p.matchAll(/\S+/g)) out.push({ text: m[0], start: full.length + (m.index ?? 0), para: pi });
      full += p;
    });
    return { tokens: out, full };
  }, [story]);
  if (!story || !storyUnlocked(state, catalog, story)) return <Redirect href="/stories" />;
  const progress = state.progress.stories[story.id]?.progress ?? 0;
  const tok = picked !== null ? tokens[picked] : null;
  const word = tok ? lookupWord(tok.text, story, catalog) : null;
  const clean = tok?.text.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, '') ?? '';
  const inBook = word ? isInNotebook(state, catalog, word.en) : false;
  const toggle = () => {
    if (playing) return stop();
    say(full, rate, 'story', (ci) => {
      const idx = tokens.findIndex((t, i) => ci >= t.start && ci < (tokens[i + 1]?.start ?? Infinity));
      setReadIdx(idx);
      if (idx >= 0) update((s) => setStoryProgress(s, story.id, Math.round((idx / tokens.length) * 20) / 20));
    });
  };
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}
        onScroll={(e) => {
          const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
          const frac = Math.min(1, (contentOffset.y + layoutMeasurement.height) / contentSize.height);
          update((s) => setStoryProgress(s, story.id, Math.round(frac * 20) / 20));
        }} scrollEventThrottle={500}>
        <Header title={ar.storyN(story.order)} onBack={() => router.back()} right={<IconBtn label={ar.fontSize} onPress={() => setSize((size + 1) % 3)}><T d w={700} center>Aa</T></IconBtn>} />
        <View style={{ paddingTop: 18, paddingHorizontal: 22, gap: 14 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip small>{`⁦${story.level}⁩`}</Chip>
            <Chip small>{ar.minutesShort(story.minutes)}</Chip>
          </View>
          <T en w={800} size={28}>{story.title}</T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.card, borderWidth: 1.5, borderColor: c.line, borderRadius: 999, padding: 6 }}>
            <IconBtn icon={playing ? 'pause' : 'speaker'} kind="primary" label={playing ? ar.pauseStory : ar.playStory} onPress={toggle} />
            <Progress value={readIdx >= 0 ? readIdx / tokens.length : progress} height={6} />
            <Pressable accessibilityRole="button" onPress={() => setRate(rate === 1 ? 0.75 : 1)} style={{ height: 36, paddingHorizontal: 14, borderRadius: 999, backgroundColor: c.tint, justifyContent: 'center' }}>
              <T en w={600} size={13} color={c.link}>{rate === 1 ? '1×' : '0.75×'}</T>
            </Pressable>
          </View>
          <T size={12} muted>{ar.tapWordHint}</T>
          {story.paragraphs.map((_, pi) => (
            <Text key={pi} style={{ writingDirection: 'ltr', textAlign: 'left', fontFamily: FONTS.t400, fontSize: SIZES[size], lineHeight: SIZES[size]! * 1.9, color: c.text }}>
              {tokens.map((t, ti) => (t.para !== pi ? null : (
                <Text key={ti} accessibilityRole="button" onPress={() => { setPicked(ti); setAdded(false); say(lookupWord(t.text, story, catalog)?.en ?? t.text, 0.9, 'w'); }}
                  style={picked === ti ? { backgroundColor: c.accent, color: c.onAccent } : readIdx === ti ? { backgroundColor: c.tint } : undefined}>
                  {t.text + ' '}
                </Text>
              )))}
            </Text>
          ))}
        </View>
      </ScrollView>
      <Foot>
        <Btn title={ar.storyQuestions} onPress={() => { update((s) => setStoryProgress(s, story.id, 1)); router.push(`/story/quiz/${story.id}`); }} />
      </Foot>
      <Sheet visible={!!tok} card label={clean} onClose={() => setPicked(null)}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <IconBtn icon="speaker" kind="tint" label={ar.listenWord} onPress={() => say(word?.en ?? clean, 0.9, 'w')} />
          <View style={{ flex: 1 }}>
            <T en w={800} size={24}>{word?.en ?? clean}</T>
            {word && <T en size={13} muted>{`${word.ipa} · ${word.pos}`}</T>}
          </View>
        </View>
        {word?.ar ? <Tr kind="meaning" d w={700} size={20} color={c.text} text={word.ar} /> : <T d w={700} size={20}>{ar.noMeaning}</T>}
        {word && (
          <Btn title={inBook || added ? ar.addedToNotebook : ar.addToNotebook} icon={inBook || added ? 'check' : 'plus'} kind={inBook || added ? 'ghost' : 'primary'} disabled={inBook || added}
            onPress={() => { update((s) => addStoryWord(s, catalog, word, story.id, Date.now())); setAdded(true); }} />
        )}
      </Sheet>
    </View>
  );
}
