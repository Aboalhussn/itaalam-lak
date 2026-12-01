import { useState, type CSSProperties } from 'react';
import ar from '@itaalam/i18n';
import { explainModeFor, translationPolicy } from '@itaalam/core';
import { useApp } from '../lib/store';

export function useTranslationPolicy() {
  const { state } = useApp();
  return translationPolicy(explainModeFor(state));
}

/** An Arabic translation that follows «لغة الشرح»: shown, or behind «اظهر الترجمة». */
export function Tr({ text, kind = 'sentence', className = 'muted', style }: { text: string; kind?: 'meaning' | 'sentence'; className?: string; style?: CSSProperties }) {
  const policy = useTranslationPolicy();
  const [shown, setShown] = useState<string | null>(null);
  if (!text) return null;
  if (policy[kind] === 'show' || shown === text) return <p className={className} style={{ fontSize: 14, ...style }}>{text}</p>;
  return (
    <button type="button" className="link-btn d" style={{ fontSize: 13, alignSelf: style?.textAlign === 'center' ? 'center' : 'flex-start', minHeight: 32 }} onClick={() => setShown(text)}>
      {ar.showTranslation}
    </button>
  );
}
