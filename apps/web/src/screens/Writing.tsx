import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ar from '@itaalam/i18n';
import {
  LEVELS,
  OfflineError,
  RateLimitError,
  RateLimiter,
  XP,
  addXp,
  applyFix,
  checkWriting,
  dayKey,
  makeRng,
  usesWord,
  writingPrompt,
  type WritingIssue,
} from '@itaalam/core';
import { useApp } from '../lib/store';
import { useOnline } from '../lib/hooks';
import { Bidi, En, Foot, Header, TopBar } from '../components/ui';
import { Icon } from '../components/Icon';

const limiter = new RateLimiter(20, 60_000);

export function Offline({ onRetry, title = ar.writeSentence }: { onRetry: () => void; title?: string }) {
  const nav = useNavigate();
  return (
    <div className="screen has-foot2">
      <Header title={title} back="/home" />
      <div style={{ padding: '70px 32px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, textAlign: 'center' }}>
        <span style={{ width: 96, height: 96, borderRadius: 32, background: 'var(--warnBg)', color: 'var(--warn)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="wifiOff" size={44} />
        </span>
        <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{ar.noNet}</h2>
        <p className="muted" style={{ fontSize: 15, lineHeight: 1.7 }}>{ar.noNetText}</p>
      </div>
      <Foot>
        <button className="btn btn-primary" onClick={onRetry}>{ar.tryAgain}</button>
        <button className="btn btn-ghost" onClick={() => nav('/home')}>{ar.continueWithoutWriting}</button>
      </Foot>
    </div>
  );
}

export default function Writing() {
  const { state, catalog, update } = useApp();
  const nav = useNavigate();
  const online = useOnline();
  const [forcedOffline, setForcedOffline] = useState(false);
  const today = dayKey(Date.now());
  const prompt = useMemo(() => {
    const lvl = LEVELS.indexOf(state.profile.level);
    const learned = new Set(state.progress.learnedWordIds);
    const pool = catalog.words.filter((w) => learned.has(w.id) || LEVELS.indexOf(w.level) <= lvl);
    return writingPrompt(pool, makeRng(`${state.profile.deviceId}:write:${today}`));
  }, [catalog.words, state.profile.level, state.profile.deviceId, state.progress.learnedWordIds, today]);
  const [text, setText] = useState('');
  const [issues, setIssues] = useState<WritingIssue[] | null>(null);
  const [checking, setChecking] = useState(false);
  const [limited, setLimited] = useState(false);
  const timer = useRef<number>(undefined);
  const awarded = useRef(false);

  const run = async (t: string) => {
    if (!t.trim()) return setIssues(null);
    setChecking(true);
    setLimited(false);
    try {
      setIssues(await checkWriting(t, { language: state.settings.accent, limiter }));
    } catch (e) {
      if (e instanceof OfflineError) setForcedOffline(true);
      else if (e instanceof RateLimitError) setLimited(true);
    } finally {
      setChecking(false);
    }
  };
  useEffect(() => {
    window.clearTimeout(timer.current);
    if (!text.trim()) {
      setIssues(null);
      return;
    }
    timer.current = window.setTimeout(() => void run(text), 1200);
    return () => window.clearTimeout(timer.current);
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!online || forcedOffline) return <Offline onRetry={() => { setForcedOffline(false); if (navigator.onLine && text) void run(text); }} />;
  const used = usesWord(text, prompt.word);
  const errors = issues?.filter((i) => i.severity === 'error') ?? [];
  const next = () => {
    if (!awarded.current && used && text.trim().split(/\s+/).length >= 3) {
      awarded.current = true;
      update((s) => ({ ...s, progress: addXp(s.progress, XP.writing, dayKey(Date.now())) }));
    }
    nav('/home');
  };

  return (
    <div className="screen has-foot">
      <TopBar progress={issues ? (errors.length ? 0.66 : 1) : text ? 0.33 : 0} label={ar.writing} />
      <div className="body">
        <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{ar.writingTitle}</h2>
        <p style={{ fontSize: 15 }}>
          {ar.useWord} <En style={{ background: 'var(--warnBg)', color: 'var(--warn)', padding: '2px 8px', borderRadius: 8, fontWeight: 700 }}>{prompt.word}</En>
        </p>
        <textarea
          className="input en"
          dir="ltr"
          lang="en"
          style={{ borderRadius: 22, fontSize: 18, textAlign: 'left' }}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={ar.writingPlaceholder}
          aria-label={ar.writingTitle}
          spellCheck={false}
          maxLength={400}
        />
        {(checking || limited || issues) && (
          <div className="card" style={{ borderRadius: 22, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 12 }} aria-live="polite">
            {checking && <p className="muted" style={{ fontSize: 13 }}>{ar.checking}</p>}
            {limited && <p style={{ fontSize: 13, color: 'var(--warn)' }}>{ar.rateLimited}</p>}
            {!checking &&
              issues?.map((i, k) => (
                <div key={`${i.offset}-${k}`} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: i.severity === 'error' ? 'var(--alert)' : 'var(--warn)', marginTop: 8, flex: 'none' }} />
                  <div style={{ flex: 1 }}>
                    <p className="en" style={{ fontSize: 16, textAlign: 'right' }}>
                      <s style={{ color: 'var(--alert)' }}>{i.original}</s>
                      {i.replacement !== null && <> → <b style={{ color: 'var(--success)' }}>{i.replacement}</b></>}
                    </p>
                    <p className="muted" style={{ fontSize: 13, lineHeight: 1.6 }}><Bidi text={i.hintAr} /></p>
                  </div>
                  {i.replacement !== null && (
                    <button className="chip" style={{ cursor: 'pointer', background: 'var(--successBg)', color: 'var(--success)', minHeight: 44 }} onClick={() => setText(applyFix(text, i))}>
                      {ar.fixIt}
                    </button>
                  )}
                </div>
              ))}
            {!checking && issues && (
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', background: used ? 'var(--success)' : 'var(--warn)', marginTop: 8, flex: 'none' }} />
                <p style={{ flex: 1, fontSize: 13, color: 'var(--muted)', lineHeight: 1.6 }}>
                  {used ? (issues.length === 0 ? ar.noErrors : <>استخدمت <En>{prompt.word}</En> صح</>) : <Bidi text={ar.missingWord(prompt.word)} />}
                </p>
              </div>
            )}
          </div>
        )}
        <p className="muted" style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon name="wifiOff" size={14} />
          <Bidi text={ar.needsNet} />
        </p>
      </div>
      <Foot>
        <button className="btn btn-primary" onClick={next}>{ar.next}</button>
      </Foot>
    </div>
  );
}
