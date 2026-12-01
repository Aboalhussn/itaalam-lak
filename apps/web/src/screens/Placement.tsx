import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ar from '@itaalam/i18n';
import {
  PLACEMENT_QUESTIONS,
  answerPlacement,
  makeRng,
  nextPlacementItem,
  placementResult,
  setPlacement,
  startPlacement,
  type PlacementItem,
} from '@itaalam/core';
import { useApp } from '../lib/store';
import { En, Foot, Option, SmallChip, TopBar } from '../components/ui';

function Prompt({ item }: { item: PlacementItem }) {
  if (item.skill === 'reading') {
    const [text, question] = item.prompt.split(' — ');
    return (
      <div className="card" style={{ padding: '22px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <p className="en" lang="en" style={{ fontSize: 17, lineHeight: 1.7, textAlign: 'left' }}>{text}</p>
        <p className="en" lang="en" style={{ fontSize: 18, fontWeight: 700, textAlign: 'left' }}>{question}</p>
      </div>
    );
  }
  const [a, b] = item.prompt.split('___');
  return (
    <div className="card" style={{ padding: '26px 20px', textAlign: 'center' }}>
      <p className="en" lang="en" style={{ fontSize: 22, fontWeight: 600, lineHeight: 1.6 }}>
        {a}
        {b !== undefined && (
          <>
            <span style={{ display: 'inline-block', minWidth: 80, borderBottom: '3px dashed var(--accent)' }}>&#160;</span>
            {b}
          </>
        )}
      </p>
    </div>
  );
}

export default function Placement() {
  const { state, catalog, update } = useApp();
  const nav = useNavigate();
  const rng = useMemo(() => makeRng(state.profile.deviceId), [state.profile.deviceId]);
  const [st, setSt] = useState(startPlacement);
  const [item, setItem] = useState(() => nextPlacementItem(catalog.placement, st, rng));
  const [choice, setChoice] = useState<number | null>(null);

  const submit = (correct: boolean) => {
    if (!item) return;
    const next = answerPlacement(st, item, correct);
    const ni = nextPlacementItem(catalog.placement, next, rng);
    setSt(next);
    setChoice(null);
    if (!ni) {
      const r = placementResult(next);
      update((s) => setPlacement(s, r.level, r.correct, r.total));
      nav('/placement/result');
      return;
    }
    setItem(ni);
  };

  if (!item) return null;
  const n = st.asked.length + 1;
  return (
    <div className="screen has-foot2">
      <TopBar to="/" progress={st.asked.length / PLACEMENT_QUESTIONS} label={<En>{`${n} / ${PLACEMENT_QUESTIONS}`}</En>} />
      <div className="body" style={{ paddingTop: 28, gap: 18 }}>
        <div>
          <SmallChip>{ar.placementChip(ar.skillNames[item.skill] ?? '')}</SmallChip>
        </div>
        <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>
          {item.instructionAr}
        </h2>
        <Prompt item={item} />
        <div className="options" role="radiogroup">
          {item.options.map((o, i) => (
            <Option key={o} lang={item.skill === 'vocab' ? 'ar' : 'en'} state={choice === i ? 'selected' : 'idle'} onClick={() => setChoice(i)}>
              {o}
            </Option>
          ))}
        </div>
        <p className="muted" style={{ fontSize: 13, textAlign: 'center' }}>
          {ar.placementHint}
        </p>
      </div>
      <Foot>
        <button className="btn btn-primary" disabled={choice === null} onClick={() => submit(choice === item.answer)}>
          {ar.confirm}
        </button>
        <button className="btn btn-ghost" onClick={() => submit(false)}>
          {ar.dontKnow}
        </button>
      </Foot>
    </div>
  );
}
