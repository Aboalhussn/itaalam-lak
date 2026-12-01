import { useEffect } from 'react';
import { Modal, Pressable, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import ar from '@itaalam/i18n';
import type { FlameTier } from '@itaalam/core';
import { useColors } from '../lib/theme';
import { StreakFlame } from './StreakFlame';
import { Btn, T } from './kit';

/** Full-screen tier-up moment with a success haptic: the old flame grows into the new one, then continue. */
export function Celebration({ from, to, days, onDone }: { from: FlameTier; to: FlameTier; days: number; onDone: () => void }) {
  const c = useColors();
  const reduced = useReducedMotion();
  const oldP = useSharedValue(0);
  const newP = useSharedValue(reduced ? 1 : 0);
  const text = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (!reduced) {
      oldP.value = withTiming(1, { duration: 900 });
      newP.value = withDelay(600, withSequence(withTiming(1.15, { duration: 650 }), withSpring(1)));
      text.value = withDelay(1300, withTiming(1, { duration: 450 }));
    }
    const id = setTimeout(onDone, 3200);
    return () => clearTimeout(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const oldStyle = useAnimatedStyle(() => ({ opacity: reduced ? 0 : 1 - oldP.value, transform: [{ scale: 1 + oldP.value * 0.5 }] }));
  const newStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, newP.value * 1.4), transform: [{ scale: 0.4 + newP.value * 0.6 }] }));
  const textStyle = useAnimatedStyle(() => ({ opacity: text.value, transform: [{ translateY: (1 - text.value) * 20 }] }));
  return (
    <Modal visible transparent={false} animationType="fade" onRequestClose={onDone} statusBarTranslucent>
      <Pressable onPress={onDone} accessibilityLabel={ar.tierUp(days)} style={{ flex: 1, backgroundColor: c.hero, alignItems: 'center', justifyContent: 'center', gap: 22, padding: 32 }}>
        <View style={{ width: 200, height: 200 }}>
          <Animated.View style={[{ position: 'absolute' }, oldStyle]}>
            <StreakFlame tier={from} size={200} animate={false} />
          </Animated.View>
          <Animated.View style={[{ position: 'absolute' }, newStyle]}>
            <StreakFlame tier={to} size={200} />
          </Animated.View>
        </View>
        <Animated.View style={textStyle}>
          <T d w={800} size={26} center color={c.onHero} live>{ar.tierUp(days)}</T>
        </Animated.View>
        <Btn title={ar.continue} kind="accent" onPress={onDone} style={{ alignSelf: 'stretch' }} />
      </Pressable>
    </Modal>
  );
}
