import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import ar from '@itaalam/i18n';
import { compareSpeech, recordSpeech, type SpeechResult } from '@itaalam/core';
import { sentenceById } from '@itaalam/content';
import { useApp } from '../../lib/store';
import { useColors } from '../../lib/theme';
import { offlineRecognitionStatus, useSpeak, type OfflineStatus } from '../../lib/speech';
import { Btn, Card, IconBtn, LinkBtn, T, bidi } from '../../ui/kit';
import { Tr } from '../../ui/Translation';
import { Icon } from '../../ui/Icon';

export default function Speak({ sentenceId, onNext, setFoot }: { sentenceId: string; onNext: () => void; setFoot: (n: React.ReactNode) => void }) {
  const { state, update } = useApp();
  const c = useColors();
  const { say } = useSpeak();
  const sentence = sentenceById.get(sentenceId)!;
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<SpeechResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState<OfflineStatus>('unknown');
  const best = useRef(-1);
  useEffect(() => {
    void offlineRecognitionStatus(state.settings.accent).then(setOffline);
  }, [state.settings.accent]);

  useSpeechRecognitionEvent('result', (e) => {
    if (!e.isFinal) return;
    const alts = e.results.map((r) => r.transcript);
    const scored = alts.map((a) => compareSpeech(sentence.en, a)).sort((a, b) => b.score - a.score)[0];
    if (scored) {
      setResult(scored);
      best.current = Math.max(best.current, scored.score);
    }
  });
  useSpeechRecognitionEvent('end', () => setListening(false));
  useSpeechRecognitionEvent('error', (e) => {
    setListening(false);
    setError(e.error === 'not-allowed' ? ar.micDenied : ar.speechError);
  });

  useEffect(() => {
    setFoot(<Btn title={result || offline === 'unsupported' ? ar.next : ar.skip} onPress={() => {
      if (best.current >= 0) update((s) => recordSpeech(s, best.current, Date.now()));
      onNext();
    }} />);
  }, [result, offline]); // eslint-disable-line react-hooks/exhaustive-deps

  const record = async () => {
    if (listening) return ExpoSpeechRecognitionModule.stop();
    setError(null);
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) return setError(ar.micDenied);
    setListening(true);
    ExpoSpeechRecognitionModule.start({ lang: state.settings.accent, interimResults: false, maxAlternatives: 3, requiresOnDeviceRecognition: offline === 'ready', continuous: false });
  };
  const tone = result ? (result.score >= 70 ? [c.successBg, c.success] : [c.warnBg, c.warn]) : null;
  return (
    <View style={{ paddingTop: 24, paddingHorizontal: 20, gap: 18 }}>
      <T d w={700} size={20}>{ar.speakTitle}</T>
      <Card radius={26} style={{ paddingVertical: 22, paddingHorizontal: 18, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <IconBtn icon="speaker" kind="tint" label={ar.listen} onPress={() => say(sentence.en, 0.9)} />
          <T en w={700} size={22} style={{ flex: 1 }}>
            {result
              ? result.words.map((w, i) => (
                  <T en key={i} w={700} size={22} color={w.mark === 'ok' ? c.success : c.warn} style={w.mark === 'warn' ? { textDecorationLine: 'underline' } : undefined}>{`${w.text} `}</T>
                ))
              : sentence.en}
          </T>
        </View>
        <Tr text={sentence.ar} />
      </Card>
      {offline === 'unsupported' ? (
        <View style={{ backgroundColor: c.warnBg, borderRadius: 20, padding: 16 }}>
          <T size={14} color={c.warn}>{ar.speechUnsupported}</T>
        </View>
      ) : (
        <View style={{ alignItems: 'center', gap: 12, paddingTop: 10 }}>
          <View style={{ width: 132, height: 132, borderRadius: 66, backgroundColor: c.warnBg, alignItems: 'center', justifyContent: 'center' }}>
            <IconBtn kind="accent" size={96} label={ar.record} onPress={() => void record()}>
              <Icon name={listening ? 'pause' : 'mic'} size={40} color={c.onAccent} />
            </IconBtn>
          </View>
          <T size={13} muted>{listening ? ar.listeningNow : ar.pressAndTalk}</T>
          {offline === 'missing' && <LinkBtn icon="download" title={ar.offlinePack} onPress={() => router.push('/speech-pack')} />}
        </View>
      )}
      {error && <T size={13} center color={c.alert}>{error}</T>}
      {result && tone && (
        <View style={{ backgroundColor: tone[0], borderRadius: 20, paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 }} accessibilityLiveRegion="polite">
          <T en w={800} size={26} color={tone[1]}>{`${result.score}%`}</T>
          <T size={14} color={tone[1]} style={{ flex: 1 }}>{bidi(ar.speakFeedback(result.score, result.firstWarn))}</T>
        </View>
      )}
    </View>
  );
}
