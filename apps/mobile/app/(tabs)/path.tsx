import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ar from '@itaalam/i18n';
import { CHECKPOINT_PASS, buildPath, levelPathProgress, startPathLesson, type PathNode } from '@itaalam/core';
import { grammarById, storyById } from '@itaalam/content';
import { useApp } from '../../src/lib/store';
import { useColors } from '../../src/lib/theme';
import { Btn, Header, Progress, Sheet, T } from '../../src/ui/kit';
import { Icon, type IconName } from '../../src/ui/Icon';

const ICON: Record<PathNode['kind'], IconName> = { words: 'star', grammar: 'pencil', story: 'book', checkpoint: 'trophy' };
/** Zig-zag like a trail: horizontal offsets in px. */
const OFFSETS = [0, 46, 70, 46, 0, -46, -70, -46];

export function nodeTitle(n: PathNode): string {
  if (n.kind === 'words') return ar.nodeWords(ar.topics[n.topic ?? 'daily'] ?? '');
  if (n.kind === 'grammar') return `${ar.nodeGrammar} · ${grammarById.get(n.grammarId ?? '')?.title ?? ''}`;
  if (n.kind === 'story') return `${ar.nodeStory} · ${storyById.get(n.storyId ?? '')?.title ?? ''}`;
  return `${ar.nodeTest} ⁦${n.level}⁩`;
}

export default function PathScreen() {
  const { state, catalog, update } = useApp();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const units = useMemo(() => buildPath(state, catalog), [state, catalog]);
  const [picked, setPicked] = useState<PathNode | null>(null);
  const scroll = useRef<{ scrollTo: (o: { y: number; animated: boolean }) => void } | null>(null);
  const scrolled = useRef(false);
  const open = (n: PathNode) => {
    setPicked(null);
    if (n.kind === 'story' && n.storyId) return router.push(`/story/${n.storyId}`);
    if (n.kind === 'checkpoint') return router.push(`/checkpoint/${n.level}`);
    update((s) => startPathLesson(s, catalog, n.id, Date.now()));
    router.push('/lesson');
  };
  let k = 0;
  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <ScrollView ref={scroll as never} contentContainerStyle={{ paddingBottom: 130 + insets.bottom }}>
        <Header title={ar.path} />
        <T size={13} muted style={{ paddingHorizontal: 20, paddingTop: 6 }}>{ar.pathHint}</T>
        {units.map((u, ui) => {
          const firstOfLevel = ui === 0 || units[ui - 1]!.level !== u.level;
          return (
            <View key={u.id} style={{ paddingHorizontal: 20, paddingTop: 18, gap: 14 }}
              onLayout={u.nodes.some((n) => n.status === 'current') ? (e) => {
                if (scrolled.current) return;
                scrolled.current = true;
                const y = e.nativeEvent.layout.y;
                setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, y - 40), animated: false }), 0);
              } : undefined}>
              {firstOfLevel && (
                <View style={{ backgroundColor: c.hero, borderRadius: 24, padding: 18, gap: 10 }}>
                  <T d w={800} size={20} color={c.onHero}>{ar.levelTitle(u.level, ar.levelNames[u.level] ?? '')}</T>
                  <Progress value={levelPathProgress(units, u.level)} track={c.heroOverlay} fill={c.accent} />
                </View>
              )}
              <View style={{ backgroundColor: c.tint, borderRadius: 18, paddingVertical: 10, paddingHorizontal: 14 }}>
                <T d w={700} size={14} color={c.link}>{`${ar.unitN(u.index + 1)} · ${ar.topicsLong[u.topic] ?? ''}`}</T>
              </View>
              <View style={{ alignItems: 'center', gap: 16, paddingVertical: 6 }}>
                {u.nodes.map((n) => {
                  const off = OFFSETS[k++ % OFFSETS.length]!;
                  const cur = n.status === 'current';
                  const size = cur ? 84 : n.kind === 'checkpoint' ? 80 : 70;
                  const bg = n.status === 'done' ? c.success : cur ? c.primary : n.status === 'open' ? c.card : c.field;
                  const fg = n.status === 'done' ? c.onPrimary : cur ? c.onPrimary : n.status === 'open' ? c.link : c.muted;
                  return (
                    <View key={n.id} style={{ transform: [{ translateX: off }], alignItems: 'center', gap: 6 }}>
                      {cur && (
                        <View style={{ backgroundColor: c.accent, borderRadius: 12, paddingVertical: 4, paddingHorizontal: 10 }}>
                          <T d w={700} size={12} color={c.onAccent}>{ar.youAreHere}</T>
                        </View>
                      )}
                      <Pressable accessibilityRole="button" accessibilityLabel={`${nodeTitle(n)}${n.status === 'done' ? ' ✓' : n.status === 'locked' ? ` · ${ar.lockedNode}` : ''}`}
                        onPress={() => setPicked(n)}
                        style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', borderWidth: n.status === 'open' ? 3 : 0, borderColor: c.primary, borderBottomWidth: n.status === 'open' ? 6 : 6, borderBottomColor: n.status === 'locked' ? c.line : n.status === 'done' ? c.success : c.link, opacity: pressed ? 0.8 : 1, transform: [{ translateY: pressed ? 2 : 0 }] })}>
                        <Icon name={n.status === 'locked' ? 'lock' : n.status === 'done' && n.kind !== 'checkpoint' ? 'check' : ICON[n.kind]} size={cur ? 34 : 28} stroke={2.4} color={fg} />
                      </Pressable>
                      {n.kind === 'words' && n.learned > 0 && n.status !== 'done' && <T en size={11} muted>{`${n.learned}/${n.wordIds.length}`}</T>}
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}
      </ScrollView>
      <Sheet visible={!!picked} label={picked ? nodeTitle(picked) : ''} onClose={() => setPicked(null)}>
        {picked && (
          <>
            <T d w={700} size={20}>{nodeTitle(picked)}</T>
            {picked.kind === 'words' && <T size={14} muted>{ar.wordsLearned(picked.learned, picked.wordIds.length)}</T>}
            {picked.kind === 'checkpoint' && (
              <>
                <T size={14} muted>{ar.testIntro(picked.level, CHECKPOINT_PASS, 12)}</T>
                {state.progress.checkpoints[picked.level] !== undefined && <T size={14} color={c.link}>{ar.testBest(state.progress.checkpoints[picked.level]!)}</T>}
              </>
            )}
            {picked.status === 'locked' ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.field, borderRadius: 16, padding: 14 }}>
                <Icon name="lock" color={c.muted} />
                <T size={14} muted style={{ flex: 1 }}>{ar.lockedNode}</T>
              </View>
            ) : (
              <Btn title={picked.kind === 'checkpoint' ? ar.startTest : picked.status === 'done' ? ar.practiceNode : picked.status === 'current' && picked.learned > 0 ? ar.continueNode : ar.startNode} onPress={() => open(picked)} />
            )}
          </>
        )}
      </Sheet>
    </View>
  );
}
