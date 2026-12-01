import { useCallback, useEffect } from 'react';
import correctUrl from '@assets/sounds/correct.wav?url';
import wrongUrl from '@assets/sounds/wrong.wav?url';
import completeUrl from '@assets/sounds/complete.wav?url';
import tapUrl from '@assets/sounds/tap.wav?url';
import { useApp } from './store';

const URLS = { correct: correctUrl, wrong: wrongUrl, complete: completeUrl, tap: tapUrl } as const;
export type Sfx = keyof typeof URLS;
const cache: Partial<Record<Sfx, HTMLAudioElement>> = {};

export function playSfx(name: Sfx) {
  if (typeof Audio === 'undefined') return;
  try {
    const a = (cache[name] ??= Object.assign(new Audio(URLS[name]), { volume: 0.7 }));
    a.currentTime = 0;
    void a.play().catch(() => {});
  } catch {
    /* sound is optional */
  }
}

/** Effect sounds that follow the «أصوات الصح والغلط» setting. */
export function useSfx() {
  const { state } = useApp();
  const on = state.settings.soundEffects;
  return useCallback((name: Sfx) => on && playSfx(name), [on]);
}

export function useSfxOnMount(name: Sfx | null) {
  const play = useSfx();
  useEffect(() => {
    if (name) play(name);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
