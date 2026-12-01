import type { Accent } from '@itaalam/core';

/* ---------- Text to speech (speechSynthesis, offline voices) ---------- */
let voicesCache: SpeechSynthesisVoice[] = [];
function loadVoices() {
  if (!('speechSynthesis' in window)) return [];
  voicesCache = window.speechSynthesis.getVoices();
  return voicesCache;
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

function pickVoice(accent: Accent): SpeechSynthesisVoice | undefined {
  const voices = voicesCache.length ? voicesCache : loadVoices();
  const exact = voices.filter((v) => v.lang.replace('_', '-') === accent);
  const local = exact.find((v) => v.localService) ?? exact[0];
  return local ?? voices.find((v) => v.lang.startsWith('en'));
}

export const ttsSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function speak(text: string, opts: { accent: Accent; rate?: number; onEnd?: () => void; onBoundary?: (charIndex: number) => void }) {
  if (!ttsSupported()) {
    opts.onEnd?.();
    return;
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = opts.accent;
  const v = pickVoice(opts.accent);
  if (v) u.voice = v;
  u.rate = opts.rate ?? 1;
  u.onend = () => opts.onEnd?.();
  u.onerror = () => opts.onEnd?.();
  if (opts.onBoundary) u.onboundary = (e) => opts.onBoundary?.(e.charIndex);
  synth.speak(u);
}

export function stopSpeaking() {
  if (ttsSupported()) window.speechSynthesis.cancel();
}

/* ---------- Speech recognition (webkitSpeechRecognition) ---------- */
interface RecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

function Recognition(): (new () => RecognitionLike) | null {
  const w = window as unknown as { SpeechRecognition?: new () => RecognitionLike; webkitSpeechRecognition?: new () => RecognitionLike };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export const recognitionSupported = () => typeof window !== 'undefined' && !!Recognition();

/** Listen once. Resolves with the alternatives heard (best first). */
export function listenOnce(accent: Accent): { promise: Promise<string[]>; stop: () => void } {
  const R = Recognition();
  if (!R) return { promise: Promise.reject(new Error('unsupported')), stop: () => {} };
  const rec = new R();
  rec.lang = accent;
  rec.interimResults = false;
  rec.maxAlternatives = 3;
  rec.continuous = false;
  let heard: string[] = [];
  const promise = new Promise<string[]>((resolve, reject) => {
    rec.onresult = (e) => {
      const r = e.results[0];
      if (r) heard = Array.from({ length: r.length }, (_, i) => r[i]!.transcript);
    };
    rec.onerror = (e) => reject(new Error(e.error));
    rec.onend = () => (heard.length ? resolve(heard) : reject(new Error('no-speech')));
  });
  rec.start();
  return { promise, stop: () => rec.stop() };
}
