import { useCallback, useEffect, useState } from 'react';
import { speak, stopSpeaking } from './speech';
import { useApp } from './store';

/** TTS bound to the learner's accent setting; tracks which text is playing. */
export function useSpeak() {
  const { state } = useApp();
  const [playing, setPlaying] = useState<string | null>(null);
  useEffect(() => () => stopSpeaking(), []);
  const say = useCallback(
    (text: string, rate = 1, key = text) => {
      setPlaying(key);
      speak(text, { accent: state.settings.accent, rate, onEnd: () => setPlaying((p) => (p === key ? null : p)) });
    },
    [state.settings.accent],
  );
  return { say, playing, stop: () => (stopSpeaking(), setPlaying(null)) };
}
