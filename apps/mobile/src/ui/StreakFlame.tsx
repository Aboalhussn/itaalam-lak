import { useEffect } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { FLAME_GLOW, FLAME_MOTION, FLAME_PATHS, FLAME_SPARKS, FLAME_TIERS } from '@itaalam/theme';
import type { FlameTier } from '@itaalam/core';

/** Bottom of the flame path (y=92 in the 100×100 artwork) after the tier's translate/scale, in % of the box. */
const originY = (tier: FlameTier) => {
  const a = FLAME_TIERS[tier]!;
  return `${a.ty + 92 * a.scale}%`;
};

function Spark({ i, size, color, period, live }: { i: number; size: number; color: string; period: number; live: boolean }) {
  const s = FLAME_SPARKS[i]!;
  const t = useSharedValue(0);
  useEffect(() => {
    if (!live) return;
    t.value = 0;
    const delay = (period * 1.6 * i) / FLAME_SPARKS.length;
    const id = setTimeout(() => {
      t.value = withRepeat(withTiming(1, { duration: period * 1.6, easing: Easing.out(Easing.quad) }), -1, false);
    }, delay);
    return () => clearTimeout(id);
  }, [live, period, i, t]);
  const style = useAnimatedStyle(() => ({
    opacity: live ? 1 - t.value : 1,
    transform: [{ translateY: live ? (-16 / 100) * size * t.value : 0 }, { scale: live ? 1 - 0.6 * t.value : 1 }],
  }));
  const d = (s.r * 2 * size) / 100;
  return (
    <Animated.View style={[{ position: 'absolute', left: ((s.cx - s.r) * size) / 100, top: ((s.cy - s.r) * size) / 100, width: d, height: d }, style]}>
      <Svg width={d} height={d} viewBox="0 0 2 2">
        <Circle cx={1} cy={1} r={1} fill={color} />
      </Svg>
    </Animated.View>
  );
}

/**
 * Streak flame from assets/brand/flame, drawn with react-native-svg.
 * Flicker on the flame group (scaleY 1 → 1.06 → 0.97 + slight skew, origin at the bottom); stronger and faster on
 * higher tiers. Sparks float up and fade on t3+, the glow pulses on t4+. Static when "reduce motion" is on.
 */
export function StreakFlame({ tier, size = 20, label, animate = true }: { tier: FlameTier; size?: number; label?: string; animate?: boolean }) {
  const art = FLAME_TIERS[tier]!;
  const motion = FLAME_MOTION[tier]!;
  const reduced = useReducedMotion();
  const live = animate && !reduced && tier > 0;
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = 0;
    if (live) t.value = withRepeat(withTiming(1, { duration: motion.ms, easing: Easing.inOut(Easing.sin) }), -1, false);
  }, [live, motion.ms, t]);
  const amp = motion.amp;
  const flicker = useAnimatedStyle(() => ({
    transform: [
      { scaleY: live ? interpolate(t.value, [0, 0.3, 0.6, 0.8, 1], [1, 1 + 0.06 * amp, 1 - 0.03 * amp, 1 + 0.02 * amp, 1]) : 1 },
      { skewX: `${live ? interpolate(t.value, [0, 0.3, 0.6, 0.8, 1], [0, -2 * amp, 1.5 * amp, -0.5 * amp, 0]) : 0}deg` },
    ],
  }));
  const glow = useAnimatedStyle(() => {
    const p = live ? Math.sin(t.value * Math.PI) : 0;
    return { opacity: 1 + p * 0.8, transform: [{ scale: 1 + p * 0.06 }] };
  });
  const fill = { position: 'absolute' as const, left: 0, top: 0, width: size, height: size };
  return (
    <View style={{ width: size, height: size }} accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label} importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}>
      {art.glow && (
        <Animated.View style={[fill, glow]}>
          <Svg width={size} height={size} viewBox="0 0 100 100">
            <Circle cx={FLAME_GLOW.cx} cy={FLAME_GLOW.cy} r={FLAME_GLOW.r} fill={art.glow.fill} opacity={art.glow.opacity} />
          </Svg>
        </Animated.View>
      )}
      <Animated.View style={[fill, { transformOrigin: ['50%', originY(tier), 0] }, flicker]}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <G transform={`translate(${art.tx} ${art.ty}) scale(${art.scale})`}>
            {art.outline ? (
              <Path d={FLAME_PATHS.outer} fill="none" stroke={art.outline.stroke} strokeWidth={art.outline.width} strokeLinejoin="round" />
            ) : (
              <Path d={FLAME_PATHS.outer} fill={art.outer} />
            )}
            {art.mid && <Path d={FLAME_PATHS.mid} fill={art.mid} />}
            {art.core && <Path d={FLAME_PATHS.core} fill={art.core} />}
          </G>
        </Svg>
      </Animated.View>
      {art.sparks && FLAME_SPARKS.map((_, i) => <Spark key={i} i={i} size={size} color={art.sparks!} period={motion.ms} live={live} />)}
      {art.crown && (
        <Svg width={size} height={size} viewBox="0 0 100 100" style={fill}>
          <Path d={FLAME_PATHS.crown} fill={art.crown} />
        </Svg>
      )}
    </View>
  );
}
