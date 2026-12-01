import { useEffect, type ReactNode } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ar from '@itaalam/i18n';
import type { Palette } from '@itaalam/theme';
import { useColors } from '../lib/theme';
import { Icon, type IconName } from './Icon';
import { useSfxOnMount } from '../lib/sfx';

export const FONTS = {
  d400: 'Alexandria_400Regular',
  d600: 'Alexandria_600SemiBold',
  d700: 'Alexandria_700Bold',
  d800: 'Alexandria_800ExtraBold',
  t400: 'IBMPlexSansArabic_400Regular',
  t500: 'IBMPlexSansArabic_500Medium',
  t600: 'IBMPlexSansArabic_600SemiBold',
  t700: 'IBMPlexSansArabic_700Bold',
} as const;

type W = 400 | 500 | 600 | 700 | 800;
function family(display: boolean, w: W) {
  if (display) return FONTS[`d${w === 500 ? 600 : w}` as keyof typeof FONTS];
  return FONTS[`t${w === 800 ? 700 : w}` as keyof typeof FONTS];
}

/** Text. `d` = Alexandria display font; `en` = English, LTR-isolated and left aligned. */
export function T({
  children,
  size = 15,
  w = 400,
  d,
  en,
  color,
  muted,
  center,
  style,
  lines,
  header,
  live,
}: {
  header?: boolean;
  live?: boolean;
  children: ReactNode;
  size?: number;
  w?: W;
  d?: boolean;
  en?: boolean;
  color?: string;
  muted?: boolean;
  center?: boolean;
  style?: StyleProp<TextStyle>;
  lines?: number;
}) {
  const c = useColors();
  return (
    <Text
      numberOfLines={lines}
      accessibilityRole={header ? 'header' : undefined}
      accessibilityLiveRegion={live ? 'polite' : undefined}
      style={[
        { fontFamily: family(!!d || !!en, w), fontSize: size, color: color ?? (muted ? c.muted : c.text), lineHeight: Math.round(size * 1.6) },
        en ? { writingDirection: 'ltr', textAlign: center ? 'center' : 'left' } : { writingDirection: 'rtl', textAlign: center ? 'center' : 'right' },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

/** Inline English inside Arabic text. */
export function E({ children, color, w }: { children: ReactNode; color?: string; w?: W }) {
  return <Text style={{ fontFamily: family(true, w ?? 600), writingDirection: 'ltr', ...(color ? { color } : {}) }}>{`⁦${String(children)}⁩`}</Text>;
}

/** Arabic with embedded Latin runs isolated LTR. */
export function bidi(text: string) {
  return text.replace(/([A-Za-z][A-Za-z0-9'’\-.,/ ]*[A-Za-z0-9.']|[A-Za-z])/g, '⁦$1⁩');
}

export function Screen({ children, foot, scroll = true, pad = 120, bg }: { children: ReactNode; foot?: ReactNode; scroll?: boolean; pad?: number; bg?: string }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: bg ?? c.page }}>
      {scroll ? <ScrollView contentContainerStyle={{ paddingBottom: pad + insets.bottom }} keyboardShouldPersistTaps="handled">{children}</ScrollView> : children}
      {foot && <Foot>{foot}</Foot>}
    </View>
  );
}

export function Foot({ children }: { children: ReactNode }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 30 + insets.bottom * 0.5, backgroundColor: c.page, gap: 10 }}>{children}</View>;
}

type BtnKind = 'primary' | 'accent' | 'ghost' | 'success' | 'alert';
export function Btn({ title, onPress, kind = 'primary', disabled, icon, style }: { title: string; onPress: () => void; kind?: BtnKind; disabled?: boolean; icon?: IconName; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const m: Record<BtnKind, { bg: string; fg: string; border?: string }> = {
    primary: { bg: c.primary, fg: c.onPrimary },
    accent: { bg: c.accent, fg: c.onAccent },
    ghost: { bg: 'transparent', fg: c.link, border: c.line },
    success: { bg: c.success, fg: c.onSuccess },
    alert: { bg: c.alert, fg: c.onSuccess },
  };
  const k = m[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        { height: 56, borderRadius: 999, backgroundColor: k.bg, borderWidth: k.border ? 1.5 : 0, borderColor: k.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {icon && <Icon name={icon} color={k.fg} />}
      <T d w={700} size={16} color={k.fg}>{title}</T>
    </Pressable>
  );
}

export function LinkBtn({ title, onPress, icon, size = 14 }: { title: string; onPress: () => void; icon?: IconName; size?: number }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ alignSelf: 'center', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, padding: 8 }}>
      {icon && <Icon name={icon} color={c.link} size={18} />}
      <T d w={600} size={size} color={c.link}>{title}</T>
    </Pressable>
  );
}

export function IconBtn({ icon, label, onPress, kind = 'card', size = 44, radius, iconSize = 20, style, children }: {
  icon?: IconName; label: string; onPress: () => void; kind?: 'card' | 'primary' | 'tint' | 'accent' | 'hero'; size?: number; radius?: number; iconSize?: number; style?: StyleProp<ViewStyle>; children?: ReactNode;
}) {
  const c = useColors();
  const m = {
    card: { bg: c.card, fg: c.text, border: c.line },
    primary: { bg: c.primary, fg: c.onPrimary },
    tint: { bg: c.tint, fg: c.link },
    accent: { bg: c.accent, fg: c.onAccent },
    hero: { bg: c.heroOverlaySoft, fg: c.onHero },
  }[kind];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4}
      style={[{ width: size, height: size, borderRadius: radius ?? size / 2, backgroundColor: m.bg, borderWidth: 'border' in m ? 1.5 : 0, borderColor: 'border' in m ? m.border : undefined, alignItems: 'center', justifyContent: 'center' }, style]}>
      {icon ? <Icon name={icon} color={m.fg} size={iconSize} /> : children}
    </Pressable>
  );
}

export function Chip({ children, tone = 'tint', small, icon, lead, style }: { children: ReactNode; tone?: 'tint' | 'accent' | 'hero' | 'warn' | 'field'; small?: boolean; icon?: IconName; lead?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const m = { tint: [c.tint, c.link], accent: [c.accent, c.onAccent], hero: [c.heroOverlay, c.onHero], warn: [c.warnBg, c.warn], field: [c.field, c.muted] }[tone];
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 6, height: small ? 26 : 34, paddingHorizontal: small ? 10 : 14, borderRadius: 999, backgroundColor: m[0], alignSelf: 'flex-start' }, style]}>
      {lead}
      {icon && <Icon name={icon} size={small ? 14 : 16} color={m[1]!} />}
      {typeof children === 'string' ? <T d w={600} size={small ? 12 : 13} color={m[1]}>{children}</T> : children}
    </View>
  );
}

export function Toggle({ label, on, onPress, en, style }: { label: string; on: boolean; onPress: () => void; en?: boolean; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: on }} onPress={onPress}
      style={[{ minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: on ? c.primary : c.line, backgroundColor: on ? c.primary : c.card, alignItems: 'center', justifyContent: 'center' }, style]}>
      <T d={!en} en={en} center w={600} size={13} color={on ? c.onPrimary : c.text}>{label}</T>
    </Pressable>
  );
}

export function Card({ children, style, radius = 24 }: { children: ReactNode; style?: StyleProp<ViewStyle>; radius?: number }) {
  const c = useColors();
  return <View style={[{ backgroundColor: c.card, borderWidth: 1.5, borderColor: c.line, borderRadius: radius }, style]}>{children}</View>;
}

export function Progress({ value, height = 10, track, fill }: { value: number; height?: number; track?: string; fill?: string }) {
  const c = useColors();
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }} style={{ flex: 1, height, borderRadius: height / 2, backgroundColor: track ?? c.line, overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height: '100%', borderRadius: height / 2, backgroundColor: fill ?? c.accent }} />
    </View>
  );
}

export function TopBar({ progress, label, onClose }: { progress: number; label: string; onClose?: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: Math.max(56, insets.top + 12), paddingHorizontal: 20 }}>
      <IconBtn icon="close" label={ar.close} onPress={onClose ?? (() => router.replace('/home'))} />
      <Progress value={progress} />
      <T d w={700} size={13} muted>{label}</T>
    </View>
  );
}

export function Header({ title, onBack, right }: { title: string; onBack?: () => void; right?: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: Math.max(56, insets.top + 12), paddingHorizontal: 20 }}>
      {onBack ? <IconBtn icon="back" label={ar.back} onPress={onBack} /> : <View style={{ width: 44 }} />}
      <T d w={700} size={18} center header style={{ flex: 1 }}>{title}</T>
      {right ?? <View style={{ width: 44 }} />}
    </View>
  );
}

export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong';
export function Option({ label, state, onPress, disabled, en }: { label: string; state: OptionState; onPress: () => void; disabled?: boolean; en?: boolean }) {
  const c = useColors();
  const s = {
    idle: { bg: c.card, border: c.line, bw: 1.5, fg: c.text },
    selected: { bg: c.tint, border: c.primary, bw: 2, fg: c.text },
    correct: { bg: c.successBg, border: c.success, bw: 2, fg: c.success },
    wrong: { bg: c.alertBg, border: c.alert, bw: 2, fg: c.alert },
  }[state];
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: state === 'selected', disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={{ minHeight: 58, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 18, backgroundColor: s.bg, borderWidth: s.bw, borderColor: s.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
      <T d={!en} en={en} w={600} size={16} color={s.fg} style={{ flex: 1 }}>{label}</T>
      {state === 'correct' && <Icon name="check" color={s.fg} stroke={2.5} />}
      {state === 'wrong' && <Icon name="close" color={s.fg} stroke={2.5} />}
    </Pressable>
  );
}

export function Feedback({ ok, title, extra, children, onNext, nextLabel = ar.next }: { ok: boolean; title: string; extra?: string; children?: ReactNode; onNext: () => void; nextLabel?: string }) {
  const c = useColors();
  useSfxOnMount(ok ? 'correct' : 'wrong');
  const insets = useSafeAreaInsets();
  const fg = ok ? c.success : c.alert;
  return (
    <View accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: ok ? c.successBg : c.alertBg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: 30 + insets.bottom * 0.5, gap: 14 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: fg, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={ok ? 'check' : 'close'} color={c.onSuccess} stroke={3} />
        </View>
        <T d w={700} size={18} color={fg} style={{ flex: 1 }}>{title}</T>
        {extra && <T en w={700} color={fg}>{extra}</T>}
      </View>
      {children}
      <Btn title={nextLabel} kind={ok ? 'success' : 'alert'} onPress={onNext} />
    </View>
  );
}

export function Sheet({ visible, onClose, children, label, card }: { visible: boolean; onClose: () => void; children: ReactNode; label: string; card?: boolean }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} accessibilityLabel={label}>
      <Pressable style={{ flex: 1, backgroundColor: c.scrim }} onPress={onClose} accessibilityLabel={ar.close} />
      <View style={{ backgroundColor: card ? c.card : c.page, borderTopLeftRadius: card ? 28 : 32, borderTopRightRadius: card ? 28 : 32, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 30 + insets.bottom, gap: 16 }}>
        <View style={{ alignSelf: 'center', width: 44, height: 5, borderRadius: 3, backgroundColor: c.line }} />
        {children}
      </View>
    </Modal>
  );
}

export function Input(props: TextInputProps & { en?: boolean; invalid?: boolean; multiline?: boolean }) {
  const c = useColors();
  const { en, invalid, style, ...rest } = props;
  return (
    <TextInput
      placeholderTextColor={c.muted}
      {...rest}
      style={[
        { minHeight: 56, borderRadius: 18, backgroundColor: c.card, borderWidth: 1.5, borderColor: invalid ? c.alert : c.line, paddingHorizontal: 16, fontSize: 16, color: c.text, fontFamily: en ? FONTS.d400 : FONTS.t400, textAlign: en ? 'left' : 'right', writingDirection: en ? 'ltr' : 'rtl' },
        props.multiline ? { minHeight: 120, paddingTop: 16, textAlignVertical: 'top' } : null,
        style,
      ]}
    />
  );
}

export function Loading() {
  const c = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: c.page, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={ar.loading}>
      <ActivityIndicator color={c.primary} size="large" />
    </View>
  );
}

export const mascot = require('../../../../assets/mascot.png');
export const mascotFlip = require('../../../../assets/mascot-flip.png');
export function Mascot({ flip, style, alt }: { flip?: boolean; style?: StyleProp<any>; alt?: string }) {
  return <Image source={flip ? mascotFlip : mascot} style={[{ aspectRatio: 258 / 673 }, style]} resizeMode="contain" accessible={!!alt} accessibilityLabel={alt} />;
}

export function useOnMount(f: () => void | (() => void)) {
  useEffect(f, []); // eslint-disable-line react-hooks/exhaustive-deps
}

export type { Palette };
