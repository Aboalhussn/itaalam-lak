import { useEffect, useRef, useState } from 'react';
import ar from '@itaalam/i18n';
import { compareSpeech, recordSpeech, type SpeechResult } from '@itaalam/core';
import { sentenceById } from '@itaalam/content';
import { useApp } from '../../lib/store';
import { useSpeak } from '../../lib/useSpeak';
import { listenOnce, recognitionSupported } from '../../lib/speech';
import { Bidi, Foot } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { Tr } from '../../components/Translation';

export default function Speak({ sentenceId, onNext }: { sentenceId: string; onNext: () => void }) {
  const { state, update } = useApp();
  const { say } = useSpeak();
  const sentence = sentenceById.get(sentenceId);
  const [listening, setListening] = useState(false);
  const [result, setResult] = useState<SpeechResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const best = useRef(-1);
  const stopRef = useRef<() => void>(() => {});
  const supported = recognitionSupported();

  useEffect(() => {
    setResult(null);
    setError(null);
    best.current = -1;
    return () => stopRef.current();
  }, [sentenceId]);
  if (!sentence) return null;

  const record = async () => {
    if (listening) {
      stopRef.current();
      return;
    }
    setError(null);
    setListening(true);
    const r = listenOnce(state.settings.accent);
    stopRef.current = r.stop;
    try {
      const alts = await r.promise;
      const scored = alts.map((a) => compareSpeech(sentence.en, a)).sort((a, b) => b.score - a.score)[0]!;
      setResult(scored);
      best.current = Math.max(best.current, scored.score);
    } catch (e) {
      const msg = (e as Error).message;
      setError(msg === 'not-allowed' || msg === 'service-not-allowed' ? ar.micDenied : ar.speechError);
    } finally {
      setListening(false);
    }
  };

  const next = () => {
    if (best.current >= 0) update((s) => recordSpeech(s, best.current, Date.now()));
    onNext();
  };

  const tone = result ? (result.score >= 70 ? { bg: 'var(--successBg)', fg: 'var(--success)' } : { bg: 'var(--warnBg)', fg: 'var(--warn)' }) : null;
  return (
    <>
      <div className="body" style={{ gap: 18 }}>
        <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{ar.speakTitle}</h2>
        <div className="card" style={{ borderRadius: 26, padding: '22px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <button className="ib ib-tint" aria-label={ar.listen} onClick={() => say(sentence.en, 0.9)}>
              <Icon name="speaker" />
            </button>
            <p className="en" lang="en" style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.5, textAlign: 'left', flex: 1 }}>
              {result
                ? result.words.map((w, i) => (
                    <span key={i}>
                      <span style={w.mark === 'ok' ? { color: 'var(--success)' } : { color: 'var(--warn)', textDecoration: 'underline wavy' }}>{w.text}</span>{' '}
                    </span>
                  ))
                : sentence.en}
            </p>
          </div>
          <Tr text={sentence.ar} />
        </div>
        {supported ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, paddingTop: 10 }}>
            <div style={{ width: 132, height: 132, borderRadius: '50%', background: 'var(--warnBg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <button
                className="ib"
                aria-label={ar.record}
                aria-pressed={listening}
                onClick={record}
                style={{ width: 96, height: 96, background: 'var(--accent)', color: 'var(--onAccent)', transform: listening ? 'scale(1.08)' : undefined, transition: 'transform .2s' }}
              >
                <Icon name={listening ? 'pause' : 'mic'} size={40} />
              </button>
            </div>
            <p className="muted" style={{ fontSize: 13 }} aria-live="polite">{listening ? ar.listeningNow : ar.pressAndTalk}</p>
          </div>
        ) : (
          <div style={{ background: 'var(--warnBg)', color: 'var(--warn)', borderRadius: 20, padding: '14px 16px', fontSize: 14, lineHeight: 1.6 }}>
            <Bidi text={ar.speechUnsupported} />
          </div>
        )}
        {error && <p className="error-text" role="alert" style={{ textAlign: 'center' }}>{error}</p>}
        {result && tone && (
          <div style={{ background: tone.bg, borderRadius: 20, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12 }} role="status">
            <span className="en" style={{ fontSize: 26, fontWeight: 800, color: tone.fg }}>{`${result.score}%`}</span>
            <p style={{ fontSize: 14, lineHeight: 1.6, color: tone.fg }}>
              <Bidi text={ar.speakFeedback(result.score, result.firstWarn)} />
            </p>
          </div>
        )}
      </div>
      <Foot>
        <button className="btn btn-primary" onClick={next}>
          {result || !supported ? ar.next : ar.skip}
        </button>
      </Foot>
    </>
  );
}
