import { useCallback, useEffect } from 'react';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { useApp } from './store';

/** Original effect sounds from assets/sounds (see its README). */
const SOURCES = {
  correct: require('../../../../assets/sounds/correct.wav'),
  wrong: require('../../../../assets/sounds/wrong.wav'),
  complete: require('../../../../assets/sounds/complete.wav'),
  tap: require('../../../../assets/sounds/tap.wav'),
} as const;
export type Sfx = keyof typeof SOURCES;

const players: Partial<Record<Sfx, AudioPlayer>> = {};
let modeSet = false;
function player(name: Sfx): AudioPlayer | null {
  try {
    if (!modeSet) {
      modeSet = true;
      // Mix with other audio and respect the silent switch on iOS; effects are short.
      void setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
    }
    if (!players[name]) {
      const p = createAudioPlayer(SOURCES[name]);
      p.volume = 0.7;
      players[name] = p;
    }
    return players[name]!;
  } catch {
    return null;
  }
}

export function playSfx(name: Sfx) {
  const p = player(name);
  if (!p) return;
  try {
    void p.seekTo(0);
    p.play();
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

/** Play a sound once when a component appears (e.g. the correct / wrong panel). */
export function useSfxOnMount(name: Sfx | null) {
  const play = useSfx();
  useEffect(() => {
    if (name) play(name);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}
