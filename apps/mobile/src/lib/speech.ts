import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { ExpoSpeechRecognitionModule } from 'expo-speech-recognition';
import type { Accent } from '@itaalam/core';
import { useApp } from './store';

/* ---------- Voice choice ---------- */
export interface VoiceInfo {
  id: string;
  name: string;
  language: string;
  quality: string;
  network: boolean;
}
let voiceCache: VoiceInfo[] | null = null;
/** English voices of the device TTS engine, best first (enhanced, on-device). */
export async function englishVoices(accent?: Accent): Promise<VoiceInfo[]> {
  if (!voiceCache) {
    const all = await Speech.getAvailableVoicesAsync().catch(() => []);
    voiceCache = all
      .filter((v) => v.language?.toLowerCase().startsWith('en'))
      .map((v) => ({
        id: v.identifier,
        name: v.name,
        language: v.language.replace('_', '-'),
        quality: String(v.quality ?? 'Default'),
        network: /network/i.test(v.identifier),
      }));
  }
  const want = accent?.toLowerCase();
  const score = (v: VoiceInfo) =>
    (want && v.language.toLowerCase() === want ? 4 : 0) + (v.quality === 'Enhanced' ? 2 : 0) + (v.network ? -1 : 1);
  return [...voiceCache].sort((a, b) => score(b) - score(a));
}

/** The chosen voice, or the best on-device one for the accent. */
export async function resolveVoice(accent: Accent, chosen: string | null): Promise<string | undefined> {
  const list = await englishVoices(accent);
  if (chosen && list.some((v) => v.id === chosen)) return chosen;
  return list.find((v) => v.language.toLowerCase() === accent.toLowerCase())?.id;
}

/** Device TTS (offline). */
export function useSpeak() {
  const { state } = useApp();
  const [playing, setPlaying] = useState<string | null>(null);
  const [voice, setVoice] = useState<string | undefined>(undefined);
  useEffect(() => () => void Speech.stop(), []);
  useEffect(() => {
    void resolveVoice(state.settings.accent, state.settings.voiceId).then(setVoice);
  }, [state.settings.accent, state.settings.voiceId]);
  const say = useCallback(
    (text: string, rate = 1, key = text, onBoundary?: (charIndex: number) => void) => {
      void Speech.stop();
      setPlaying(key);
      Speech.speak(text, {
        language: state.settings.accent,
        ...(voice ? { voice } : {}),
        rate,
        onDone: () => setPlaying((p) => (p === key ? null : p)),
        onStopped: () => setPlaying((p) => (p === key ? null : p)),
        onError: () => setPlaying(null),
        ...(onBoundary ? { onBoundary: (e: { charIndex: number }) => onBoundary(e.charIndex) } : {}),
      });
    },
    [state.settings.accent, voice],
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
