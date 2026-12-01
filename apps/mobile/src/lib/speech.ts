import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import type { Accent } from '@itaalam/core';
import { useApp } from './store';

/** Device TTS (offline). */
export function useSpeak() {
  const { state } = useApp();
  const [playing, setPlaying] = useState<string | null>(null);
  useEffect(() => () => void Speech.stop(), []);
  const say = useCallback(
    (text: string, rate = 1, key = text, onBoundary?: (charIndex: number) => void) => {
      void Speech.stop();
      setPlaying(key);
      Speech.speak(text, {
        language: state.settings.accent,
        rate,
        onDone: () => setPlaying((p) => (p === key ? null : p)),
        onStopped: () => setPlaying((p) => (p === key ? null : p)),
        onError: () => setPlaying(null),
        ...(onBoundary ? { onBoundary: (e: { charIndex: number }) => onBoundary(e.charIndex) } : {}),
      });
    },
    [state.settings.accent],
  );
  const stop = useCallback(() => {
    void Speech.stop();
    setPlaying(null);
  }, []);
  return { say, playing, stop };
}

export type OfflineStatus = 'ready' | 'missing' | 'unknown' | 'unsupported';

/** Is on-device English recognition available? Used to offer the offline pack screen. */
export async function offlineRecognitionStatus(accent: Accent): Promise<OfflineStatus> {
  try {
    if (!ExpoSpeechRecognitionModule.isRecognitionAvailable()) return 'unsupported';
    if (!ExpoSpeechRecognitionModule.supportsOnDeviceRecognition()) return 'unknown';
    if (Platform.OS !== 'android') return 'ready';
    const { installedLocales } = await ExpoSpeechRecognitionModule.getSupportedLocales({ androidRecognitionServicePackage: 'com.google.android.as' });
    if (!installedLocales.length) return 'unknown';
    const want = accent.toLowerCase();
    return installedLocales.some((l) => l.toLowerCase().replace('_', '-') === want || l.toLowerCase().startsWith('en')) ? 'ready' : 'missing';
  } catch {
    return 'unknown';
  }
}

export async function downloadOfflinePack(accent: Accent) {
  return ExpoSpeechRecognitionModule.androidTriggerOfflineModelDownload({ locale: accent });
}
