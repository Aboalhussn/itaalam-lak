import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import ar from '@itaalam/i18n';
import { CHECKPOINT_PASS, buildPath, dayKey, flameTier, liveStreak, nodeProgress, openChest, startPathLesson, type Level, type PathNode, type PathUnit } from '@itaalam/core';
import { grammarById, storyById, wordById } from '@itaalam/content';
import type { Palette } from '@itaalam/theme';
import { useApp } from '../../src/lib/store';
import { useColors } from '../../src/lib/theme';
import { useSpeak } from '../../src/lib/speech';
import { playSfx } from '../../src/lib/sfx';
import { Btn, Mascot, Sheet, T } from '../../src/ui/kit';
import { Icon, type IconName } from '../../src/ui/Icon';
import { Avatar } from '../../src/ui/Avatar';
import { StreakFlame } from '../../src/ui/StreakFlame';

const ICON: Record<PathNode['kind'], IconName> = { words: 'star', grammar: 'pencil', story: 'book', chest: 'star', checkpoint: 'trophy' };
/** A gentle S-curve, like a trail: horizontal offsets in px. */
const OFFSETS = [0, 42, 70, 42, 0, -42, -70, -42];
const ROW = 104;
const BTN_W = 78;
const BTN_H = 70;
const LIP = 8;

export function unitColors(c: Palette, level: Level) {
  const key = `unit${level}` as const;
  return { face: c[key], lip: c[`${key}Lip`] };
}

export function nodeTitle(n: PathNode): string {
  if (n.kind === 'words') return ar.nodeWords(ar.topics[n.topic ?? 'daily'] ?? '');
  if (n.kind === 'grammar') return `${ar.nodeGrammar} · ${grammarById.get(n.grammarId ?? '')?.title ?? ''}`;
  if (n.kind === 'story') return `${ar.nodeStory} · ${storyById.get(n.storyId ?? '')?.title ?? ''}`;
  if (n.kind === 'chest') return ar.chestTitle;
  return `${ar.nodeTest} ⁦${n.level}⁩`;
}

/** Treasure chest drawn in code (open once collected). */
function Chest({ size, open, face, lip, dark }: { size: number; open: boolean; face: string; lip: string; dark: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      {open ? (
        <Path d="M10 22 L54 22 L58 8 L14 8 Z" fill={lip} />
      ) : (
        <Path d="M8 28 Q8 12 24 12 L40 12 Q56 12 56 28 Z" fill={face} />
      )}
      <Rect x={8} y={28} width={48} height={26} rx={5} fill={face} />
      <Rect x={8} y={44} width={48} height={10} rx={4} fill={lip} />
      <Rect x={14} y={open ? 8 : 12} width={6} height={open ? 46 : 42} fill={lip} />
      <Rect x={44} y={open ? 8 : 12} width={6} height={open ? 46 : 42} fill={lip} />
      <Rect x={27} y={30} width={10} height={12} rx={3} fill={dark} />
    </Svg>
  );
}

/** The "ابدي" bubble that bobs above the current button. */
function StartBubble({ color }: { color: string }) {
  const c = useColors();
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withRepeat(withSequence(withTiming(-6, { duration: 700, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 700, easing: Easing.inOut(Easing.quad) })), -1, false);
  }, [y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View style={[{ position: 'absolute', top: -46, alignSelf: 'center', alignItems: 'center' }, style]} pointerEvents="none">
      <View style={{ backgroundColor: c.card, borderWidth: 2, borderColor: c.line, borderRadius: 14, paddingVertical: 6, paddingHorizontal: 14 }}>
        <T d w={800} size={14} color={color}>{ar.startBubble}</T>
      </View>
      <View style={{ width: 12, height: 12, backgroundColor: c.card, borderRightWidth: 2, borderBottomWidth: 2, borderColor: c.line, transform: [{ rotate: '45deg' }], marginTop: -7 }} />
    </Animated.View>
  );
}

function Ring({ size, value, track, color }: { size: number; value: number; track: string; color: string }) {
  const r = size / 2 - 5;
  const len = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size} style={{ position: 'absolute' }} pointerEvents="none">
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={8} fill="none" />
      {value > 0 && (
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={8} fill="none" strokeLinecap="round"
          strokeDasharray={`${len * value} ${len}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      )}
    </Svg>
  );
}

/** Raised 3D button: a face sitting on a darker lip; it sinks when pressed. */
function PathButton({ n, onPress }: { n: PathNode; onPress: () => void }) {
  const c = useColors();
  const { face, lip } = unitColors(c, n.level);
  const locked = n.status === 'locked';
  const cur = n.status === 'current';
  const f = locked ? c.nodeLocked : face;
  const l = locked ? c.nodeLockedLip : lip;
  const label = `${nodeTitle(n)}${n.status === 'done' ? ' ✓' : locked ? ` · ${ar.lockedNode}` : ''}`;
  if (n.kind === 'chest') {
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ opacity: n.done ? 0.75 : 1, transform: [{ scale: pressed ? 0.94 : 1 }] })}>
        {cur && <StartBubble color={c.chestDark} />}
        <Chest size={84} open={n.done} face={locked ? c.nodeLocked : c.chest} lip={locked ? c.nodeLockedLip : c.chestLip} dark={locked ? c.nodeLockedIcon : c.chestDark} />
      </Pressable>
    );
  }
  const big = n.kind === 'checkpoint';
  const w = big ? 88 : BTN_W;
  const h = big ? 80 : BTN_H;
  return (
    <View style={{ width: w + 28, height: h + LIP + 28, alignItems: 'center', justifyContent: 'center' }}>
      {cur && <Ring size={w + 28} value={nodeProgress(n)} track={c.line} color={face} />}
      {cur && <StartBubble color={face} />}
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ width: w, height: h + LIP }}>
        {({ pressed }) => (
          <>
            <View style={{ position: 'absolute', top: LIP, width: w, height: h, borderRadius: h / 2, backgroundColor: l }} />
            <View style={{ position: 'absolute', top: pressed ? LIP - 2 : 0, width: w, height: h, borderRadius: h / 2, backgroundColor: f, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={locked ? 'lock' : n.status === 'done' && !big ? 'check' : ICON[n.kind]} size={big ? 36 : 32} stroke={2.8} color={locked ? c.nodeLockedIcon : c.onUnit} />
            </View>
          </>
        )}
      </Pressable>
    </View>
  );
}

function UnitBanner({ u, onGuide }: { u: PathUnit; onGuide: () => void }) {
  const c = useColors();
  const { face, lip } = unitColors(c, u.level);
  return (
    <View style={{ backgroundColor: c.page, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'stretch', backgroundColor: face, borderRadius: 20, borderBottomWidth: 5, borderBottomColor: lip, overflow: 'hidden' }}>
        <View style={{ flex: 1, paddingVertical: 14, paddingHorizontal: 18, gap: 2 }}>
          <T d w={600} size={13} color={c.onHeroMuted}>{ar.unitHeading(u.level, u.index + 1)}</T>
          <T d w={800} size={19} color={c.onUnit}>{ar.topicsLong[u.topic] ?? ''}</T>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={ar.unitGuide} onPress={onGuide}
          style={({ pressed }) => ({ width: 64, alignItems: 'center', justifyContent: 'center', borderStartWidth: 2, borderStartColor: lip, opacity: pressed ? 0.7 : 1 })}>
          <Icon name="notebook" size={26} stroke={2.4} color={c.onUnit} />
        </Pressable>
      </View>
    </View>
  );
}

function UnitBody({ u, start, onPick }: { u: PathUnit; start: number; onPick: (n: PathNode) => void }) {
  const locked = u.nodes.every((n) => n.status === 'locked');
  const phase = u.index % 2 === 0 ? 0 : 4;
  // The mascot stands on the side the trail curves away from.
  const decoRight = OFFSETS[(phase + 2) % OFFSETS.length]! < 0;
  return (
    <View style={{ height: u.nodes.length * ROW + 30, marginTop: 56 }}>
      {u.nodes.length > 2 && (
        <View pointerEvents="none" style={{ position: 'absolute', top: ROW * 0.6, [decoRight ? 'right' : 'left']: 22, opacity: locked ? 0.3 : 1 }}>
          <Mascot flip={decoRight} style={{ height: 150 }} />
        </View>
      )}
      {u.nodes.map((n, i) => (
        <View key={n.id} style={{ position: 'absolute', top: i * ROW, left: 0, right: 0, alignItems: 'center' }}>
          <View style={{ transform: [{ translateX: OFFSETS[(start + phase + i) % OFFSETS.length]! }] }}>
            <PathButton n={n} onPress={() => onPick(n)} />
          </View>
        </View>
      ))}
    </View>
  );
}

export default function PathScreen() {
  const { state, catalog, update } = useApp();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { say } = useSpeak();
  const units = useMemo(() => buildPath(state, catalog), [state, catalog]);
  const [picked, setPicked] = useState<PathNode | null>(null);
  const [guide, setGuide] = useState<PathUnit | null>(null);
  const [reward, setReward] = useState<number | null>(null);
  const scroll = useRef<{ scrollTo: (o: { y: number; animated: boolean }) => void } | null>(null);
  const scrolled = useRef(false);
  const today = dayKey(Date.now());
  const streak = liveStreak(state.progress.streak, today);

  const open = (n: PathNode) => {
    setPicked(null);
    if (n.kind === 'story' && n.storyId) return router.push(`/story/${n.storyId}`);
    if (n.kind === 'checkpoint') return router.push(`/checkpoint/${n.level}`);
    if (n.kind === 'chest') {
      const r = openChest(state, catalog, n.id, Date.now());
      if (r) {
        update(() => r.state);
        if (state.settings.soundEffects) playSfx('complete');
        setReward(r.xp);
      }
      return;
    }
    update((s) => startPathLesson(s, catalog, n.id, Date.now()));
    router.push('/lesson');
  };

  // ScrollView children: [banner, body] per unit; every banner sticks until the next one pushes it up.
  const children: React.ReactNode[] = [];
  const sticky: number[] = [];
  units.forEach((u) => {
    sticky.push(children.length);
    children.push(<UnitBanner key={`${u.id}-b`} u={u} onGuide={() => setGuide(u)} />);
    children.push(
      <View key={`${u.id}-n`}
        onLayout={u.nodes.some((n) => n.status === 'current') ? (e) => {
          if (scrolled.current) return;
          scrolled.current = true;
          const y = e.nativeEvent.layout.y;
          setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, y - 160), animated: false }), 0);
        } : undefined}>
        <UnitBody u={u} start={0} onPick={setPicked} />
      </View>,
    );
  });

  const guideWords = guide ? guide.nodes.flatMap((n) => n.wordIds).map((id) => wordById.get(id)).filter((w) => !!w) : [];

  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      {/* Top bar: photo, level and streak flame */}
      <View style={{ paddingTop: insets.top + 10, paddingBottom: 8, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: c.page, borderBottomWidth: 1.5, borderBottomColor: c.line }}>
        <Pressable accessibilityRole="button" accessibilityLabel={ar.profile} onPress={() => router.replace('/profile')}>
          <Avatar name={state.profile.name} photo={state.profile.photo} size={42} />
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} accessible accessibilityLabel={`${ar.yourLevel} ${state.profile.level}`}>
          <View style={{ backgroundColor: unitColors(c, state.profile.level).face, borderBottomWidth: 3, borderBottomColor: unitColors(c, state.profile.level).lip, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 3 }}>
            <T en w={800} size={15} color={c.onUnit}>{state.profile.level}</T>
          </View>
          <T d w={600} size={13} muted>{ar.levelNames[state.profile.level] ?? ''}</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} accessible accessibilityLabel={ar.streakShort(streak)}>
          <T en w={800} size={18} color={streak > 0 ? c.chestDark : c.muted}>{String(streak)}</T>
          <StreakFlame tier={flameTier(state.progress.streak, today)} size={30} />
        </View>
      </View>
      <ScrollView ref={scroll as never} stickyHeaderIndices={sticky} contentContainerStyle={{ paddingBottom: 130 + insets.bottom }}>
        {children}
      </ScrollView>

      <Sheet visible={!!picked} label={picked ? nodeTitle(picked) : ''} onClose={() => setPicked(null)}>
        {picked && (
          <>
            <T d w={700} size={20}>{nodeTitle(picked)}</T>
            {picked.kind === 'words' && <T size={14} muted>{ar.wordsLearned(picked.learned, picked.wordIds.length)}</T>}
            {picked.kind === 'chest' && <T size={14} muted>{picked.done ? ar.chestEmpty : picked.status === 'locked' ? ar.chestHint : ar.chestReward(20)}</T>}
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
            ) : picked.kind === 'chest' ? (
              !picked.done && <Btn title={ar.chestOpen} kind="accent" onPress={() => open(picked)} />
            ) : (
              <Btn title={picked.kind === 'checkpoint' ? ar.startTest : picked.status === 'done' ? ar.practiceNode : picked.status === 'current' && picked.learned > 0 ? ar.continueNode : ar.startNode} onPress={() => open(picked)} />
            )}
          </>
        )}
      </Sheet>

      <Sheet visible={reward !== null} label={ar.chestOpened} onClose={() => setReward(null)}>
        <View style={{ alignItems: 'center', gap: 10, paddingVertical: 6 }}>
          <Chest size={110} open face={c.chest} lip={c.chestLip} dark={c.chestDark} />
          <T d w={800} size={22} center>{ar.chestOpened}</T>
          <T d w={600} size={16} center color={c.link}>{ar.chestReward(reward ?? 0)}</T>
        </View>
        <Btn title={ar.next} onPress={() => setReward(null)} />
      </Sheet>

      <Sheet visible={!!guide} label={ar.unitGuide} onClose={() => setGuide(null)}>
        <T d w={700} size={20}>{`${ar.unitGuide} · ${guide ? ar.unitHeading(guide.level, guide.index + 1) : ''}`}</T>
        <T size={13} muted>{ar.unitGuideHint}</T>
        <ScrollView style={{ maxHeight: 380 }}>
          {guideWords.map((w) => (
            <Pressable key={w!.id} accessibilityRole="button" onPress={() => say(w!.en, 0.9)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: c.line }}>
              <Icon name="speaker" size={18} color={c.link} />
              <T en w={700} size={16} style={{ flex: 1 }}>{w!.en}</T>
              <T size={14} muted>{w!.ar}</T>
            </Pressable>
          ))}
        </ScrollView>
      </Sheet>
    </View>
  );
}
