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

let preferred: string | null = null;
/** The learner's chosen voice (voiceURI), or null for the best available one. */
export function setPreferredVoice(id: string | null) {
  preferred = id;
}

/** Natural / enhanced voices sound much better than the robotic defaults. */
function quality(v: SpeechSynthesisVoice): number {
  const n = v.name.toLowerCase();
  return (/natural|neural|premium|enhanced|online/.test(n) ? 3 : 0) + (/google/.test(n) ? 2 : 0) + (/siri|samantha|daniel|karen|moira/.test(n) ? 1 : 0);
}

/** English voices of this browser, best first for the accent. */
export function englishVoices(accent: Accent): SpeechSynthesisVoice[] {
  const voices = (voicesCache.length ? voicesCache : loadVoices()).filter((v) => v.lang.toLowerCase().startsWith('en'));
  const score = (v: SpeechSynthesisVoice) => (v.lang.replace('_', '-') === accent ? 10 : 0) + quality(v);
  return [...voices].sort((a, b) => score(b) - score(a));
}

function pickVoice(accent: Accent): SpeechSynthesisVoice | undefined {
  const list = englishVoices(accent);
  return (preferred ? list.find((v) => v.voiceURI === preferred) : undefined) ?? list[0];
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
