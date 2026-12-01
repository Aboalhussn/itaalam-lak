import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { CHECKPOINT_PASS, LEVELS, buildCheckpoint, finishCheckpoint, type Level, type QuizQuestion } from '@itaalam/core';
import { useApp } from '../lib/store';
import { useSfxOnMount } from '../lib/sfx';
import { QuestionCard } from '../components/Question';
import { En, Foot, Header, Mascot, TopBar } from '../components/ui';

type Res = { pct: number; passed: boolean; promotedTo: Level | null };

function Result({ pct, passed, promotedTo, onRetry }: Res & { onRetry: () => void }) {
  useSfxOnMount(passed ? 'complete' : 'wrong');
  return (
    <div className="screen has-foot">
      <div className="hero" style={{ borderRadius: '0 0 36px 36px', height: 380, position: 'relative', overflow: 'hidden', flex: 'none' }}>
        <Mascot style={{ position: 'absolute', left: 24, bottom: -60, height: 320 }} />
        <div style={{ position: 'absolute', right: 24, top: 80, width: 190, display: 'flex', flexDirection: 'column', gap: 10 }} role="status">
          <h1 className="d" style={{ fontSize: 26, fontWeight: 800 }}>{passed ? ar.testPassed : ar.testFailed}</h1>
          <En style={{ fontSize: 56, fontWeight: 800, color: 'var(--accent)', lineHeight: 1 }}>{`${pct}%`}</En>
          <p style={{ fontSize: 14, color: 'var(--onHeroMuted)', lineHeight: 1.6 }}>{passed ? (promotedTo ? ar.testPromoted(promotedTo) : ar.testPassedOld) : ar.testNeed(pct, CHECKPOINT_PASS)}</p>
          {promotedTo && <span className="chip chip-accent" style={{ alignSelf: 'flex-start' }}><En>{promotedTo}</En>&#160;· {ar.levelNames[promotedTo]}</span>}
        </div>
      </div>
      <Foot>
        <Link className="btn btn-primary" to="/path">{ar.backToPath}</Link>
        {!passed && <button className="btn btn-ghost" onClick={onRetry}>{ar.retry2}</button>}
      </Foot>
    </div>
  );
}

export default function Checkpoint() {
  const { level } = useParams();
  const { state, catalog, update } = useApp();
  const [qs, setQs] = useState<QuizQuestion[] | null>(null);
  const [i, setI] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [result, setResult] = useState<Res | null>(null);
  if (!LEVELS.includes(level as Level)) return <Navigate to="/path" replace />;
  const lvl = level as Level;
  const start = () => {
    setResult(null);
    setI(0);
    setCorrect(0);
    setQs(buildCheckpoint(state, catalog, lvl, Date.now()));
  };
  if (result) return <Result {...result} onRetry={start} />;
  if (qs) {
    const q = qs[i]!;
    return (
      <div className="screen has-foot">
        <TopBar to="/path" progress={i / qs.length} label={<En>{`${i + 1} / ${qs.length}`}</En>} />
        <div className="body" style={{ paddingBottom: 260 }}>
          <QuestionCard
            key={q.id + i}
            q={q}
            xp={0}
            onAnswer={(c) => c === q.answer && setCorrect((x) => x + 1)}
            onNext={() => {
              if (i + 1 < qs.length) return setI(i + 1);
              const r = finishCheckpoint(state, lvl, correct, qs.length);
              update(() => r.state);
              setQs(null);
              setResult({ pct: r.pct, passed: r.passed, promotedTo: r.promotedTo });
            }}
          />
        </div>
      </div>
    );
  }
  const best = state.progress.checkpoints[lvl];
  return (
    <div className="screen has-foot">
      <Header title={<>{ar.nodeTest}&#160;<En>{lvl}</En></>} back="/path" />
      <div style={{ padding: '20px 20px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="hero" style={{ borderRadius: 26, padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span className="chip chip-sm chip-accent" style={{ alignSelf: 'flex-start' }}><En>{lvl}</En>&#160;· {ar.levelNames[lvl]}</span>
          <p style={{ fontSize: 15, lineHeight: 1.7 }}>{ar.testIntro(lvl, CHECKPOINT_PASS, 12)}</p>
        </div>
        {lvl === state.profile.level && <p className="muted" style={{ fontSize: 14 }}>{ar.testOut}</p>}
        {best !== undefined && <p style={{ fontSize: 14, color: 'var(--link)' }}>{ar.testBest(best)}</p>}
      </div>
      <Foot><button className="btn btn-primary" onClick={start}>{ar.startTest}</button></Foot>
    </div>
  );
}
