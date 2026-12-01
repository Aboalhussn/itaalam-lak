import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { addStoryWord, isInNotebook, lookupWord, setStoryProgress, storyUnlocked } from '@itaalam/core';
import { storyById } from '@itaalam/content';
import { useApp } from '../../lib/store';
import { speak, stopSpeaking } from '../../lib/speech';
import { En, Foot, Header, Sheet, SmallChip } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { Tr } from '../../components/Translation';

const SIZES = [16, 18, 21];

export default function StoryReader() {
  const { id = '' } = useParams();
  const story = storyById.get(id);
  const { state, catalog, update } = useApp();
  const nav = useNavigate();
  const [size, setSize] = useState(1);
  const [rate, setRate] = useState<0.75 | 1>(0.75);
  const [playing, setPlaying] = useState(false);
  const [readIdx, setReadIdx] = useState(-1);
  const [picked, setPicked] = useState<number | null>(null);
  const [added, setAdded] = useState(false);
  const textRef = useRef<HTMLDivElement>(null);

  // Tokens with their character offsets in the full text (for TTS boundary events).
  const { tokens, full } = useMemo(() => {
    const out: { text: string; start: number; para: number }[] = [];
    let full = '';
    story?.paragraphs.forEach((p, pi) => {
      if (pi) full += '\n';
      for (const m of p.matchAll(/\S+/g)) out.push({ text: m[0], start: full.length + (m.index ?? 0), para: pi });
      full += p;
    });
    return { tokens: out, full };
  }, [story]);

  useEffect(() => () => stopSpeaking(), []);
  useEffect(() => {
    const onScroll = () => {
      const el = textRef.current;
      if (!el || !story) return;
      const r = el.getBoundingClientRect();
      const frac = Math.min(1, Math.max(0, (window.innerHeight - r.top) / (r.height + 120)));
      update((s) => setStoryProgress(s, story.id, Math.round(frac * 20) / 20));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [story, update]);

  if (!story) return <Navigate to="/stories" replace />;
  if (!storyUnlocked(state, catalog, story)) return <Navigate to="/stories" replace />;
  const progress = state.progress.stories[story.id]?.progress ?? 0;
  const pickedTok = picked !== null ? tokens[picked] : null;
  const word = pickedTok ? lookupWord(pickedTok.text, story, catalog) : null;
  const cleanPicked = pickedTok?.text.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, '') ?? '';
  const inBook = word ? isInNotebook(state, catalog, word.en) : false;

  const toggleTts = () => {
    if (playing) {
      stopSpeaking();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    speak(full, {
      accent: state.settings.accent,
      rate,
      onEnd: () => {
        setPlaying(false);
        setReadIdx(-1);
      },
      onBoundary: (ci) => {
        const idx = tokens.findIndex((t, i) => ci >= t.start && ci < (tokens[i + 1]?.start ?? Infinity));
        setReadIdx(idx);
        if (idx >= 0) update((s) => setStoryProgress(s, story.id, Math.round((idx / tokens.length) * 20) / 20));
      },
    });
  };
  const ttsPct = readIdx >= 0 ? readIdx / tokens.length : progress;

  return (
    <div className="screen has-foot">
      <Header
        title={ar.storyN(story.order)}
        back="/stories"
        right={
          <button className="ib ib-card d" aria-label={ar.fontSize} style={{ fontWeight: 700 }} onClick={() => setSize((size + 1) % SIZES.length)}>
            Aa
          </button>
        }
      />
      <div style={{ padding: '18px 22px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          <SmallChip><En>{story.level}</En></SmallChip>
          <SmallChip>{ar.minutesShort(story.minutes)}</SmallChip>
        </div>
        <h1 className="en" lang="en" style={{ fontSize: 28, fontWeight: 800, textAlign: 'left' }}>{story.title}</h1>
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 10, borderRadius: 999, padding: 6 }}>
          <button className="ib ib-primary" aria-label={playing ? ar.pauseStory : ar.playStory} aria-pressed={playing} onClick={toggleTts}>
            <Icon name={playing ? 'pause' : 'speaker'} />
          </button>
          <div style={{ flex: 1, height: 6, borderRadius: 3, background: 'var(--line)' }}>
            <div style={{ width: `${ttsPct * 100}%`, height: '100%', borderRadius: 3, background: 'var(--accent)' }} />
          </div>
          <button className="chip en chip-tint" style={{ height: 36, cursor: 'pointer' }} onClick={() => setRate(rate === 1 ? 0.75 : 1)} aria-label={`${rate}×`}>
            {rate === 1 ? '1×' : '0.75×'}
          </button>
        </div>
        <p className="muted" style={{ fontSize: 12 }}>{ar.tapWordHint}</p>
        <div ref={textRef} lang="en" dir="ltr" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {story.paragraphs.map((p, pi) => (
            <p key={pi} style={{ fontFamily: "'IBM Plex Sans Arabic',sans-serif", fontSize: SIZES[size], lineHeight: 1.9, textAlign: 'left' }}>
              {tokens.map((t, ti) =>
                t.para !== pi ? null : (
                  <Fragment key={ti}>
                    <button
                      className={`word ${picked === ti ? 'picked' : readIdx === ti ? 'reading' : ''}`}
                      onClick={() => {
                        setPicked(ti);
                        setAdded(false);
                        const w = lookupWord(t.text, story, catalog);
                        speak(w?.en ?? t.text.replace(/[^A-Za-z' -]/g, ''), { accent: state.settings.accent, rate: 0.9 });
                      }}
                    >
                      {t.text}
                    </button>{' '}
                  </Fragment>
                ),
              )}
            </p>
          ))}
        </div>
      </div>
      <Foot>
        <button className="btn btn-primary" onClick={() => { update((s) => setStoryProgress(s, story.id, 1)); nav(`/stories/${story.id}/quiz`); }}>
          {ar.storyQuestions}
        </button>
      </Foot>
      {pickedTok && (
        <Sheet card scrim={false} label={cleanPicked} onClose={() => setPicked(null)}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <button className="ib ib-tint" aria-label={ar.listenWord} onClick={() => speak(word?.en ?? cleanPicked, { accent: state.settings.accent, rate: 0.9 })}>
              <Icon name="speaker" />
            </button>
            <div style={{ textAlign: 'left' }}>
              <p className="en" lang="en" style={{ fontSize: 24, fontWeight: 800 }}>{word?.en ?? cleanPicked}</p>
              {word && <p className="en" style={{ fontSize: 13, color: 'var(--muted)' }}>{`${word.ipa} · ${word.pos}`}</p>}
            </div>
          </div>
          {word?.ar ? <Tr kind="meaning" className="d" style={{ fontSize: 20, fontWeight: 700 }} text={word.ar} /> : <p className="d" style={{ fontSize: 20, fontWeight: 700 }}>{ar.noMeaning}</p>}
          {word && (
            <button
              className={`btn ${inBook || added ? 'btn-ghost' : 'btn-primary'}`}
              disabled={inBook || added}
              onClick={() => {
                update((s) => addStoryWord(s, catalog, word, story.id, Date.now()));
                setAdded(true);
              }}
            >
              <Icon name={inBook || added ? 'check' : 'plus'} />
              {inBook || added ? ar.addedToNotebook : ar.addToNotebook}
            </button>
          )}
        </Sheet>
      )}
    </div>
  );
}
