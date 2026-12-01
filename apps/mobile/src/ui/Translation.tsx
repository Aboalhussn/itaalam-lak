import { useState } from 'react';
import { Pressable } from 'react-native';
import ar from '@itaalam/i18n';
import { explainModeFor, translationPolicy } from '@itaalam/core';
import { useApp } from '../lib/store';
import { useColors } from '../lib/theme';
import { T } from './kit';

/** Which translations to show right away, from «لغة الشرح» (auto follows the level). */
export function useTranslationPolicy() {
  const { state } = useApp();
  return translationPolicy(explainModeFor(state));
}

/**
 * An Arabic translation that follows the explain-language setting:
 * shown directly, or behind a small «اظهر الترجمة» link.
 */
export function Tr({ text, kind = 'sentence', size = 14, center, color, w, d }: { text: string; kind?: 'meaning' | 'sentence'; size?: number; center?: boolean; color?: string; w?: 400 | 500 | 600 | 700 | 800; d?: boolean }) {
  const policy = useTranslationPolicy();
  const c = useColors();
  const [shown, setShown] = useState<string | null>(null);
  if (!text) return null;
  if (policy[kind] === 'show' || shown === text) {
    return <T size={size} center={center} w={w} d={d} color={color} muted={!color}>{text}</T>;
  }
  return (
    <Pressable accessibilityRole="button" onPress={() => setShown(text)} hitSlop={8} style={{ alignSelf: center ? 'center' : 'flex-start', minHeight: 32, justifyContent: 'center' }}>
      <T d w={600} size={13} color={c.link}>{ar.showTranslation}</T>
    </Pressable>
  );
}
