import { useEffect, useMemo, useState } from 'react';
import ar from '@itaalam/i18n';
import { checkDictation, checkOrdering, makeRng, orderingExercise, recordListening } from '@itaalam/core';
import { sentenceById } from '@itaalam/content';
import { useApp } from '../../lib/store';
import { useSpeak } from '../../lib/useSpeak';
import { Feedback, Foot } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { XP } from '@itaalam/core';
import { Tr } from '../../components/Translation';

export default function Listening({ sentenceId, seed, onNext }: { sentenceId: string; seed: string; onNext: () => void }) {
  const { catalog, update } = useApp();
  const { say } = useSpeak();
  const sentence = sentenceById.get(sentenceId);
  const ex = useMemo(
    () => (sentence ? orderingExercise(sentence, catalog.sentences, makeRng(`${seed}:${sentenceId}`)) : null),
    [sentence, catalog.sentences, seed, sentenceId],
  );
  // placed[i] = index into ex.chips
  const [placed, setPlaced] = useState<number[]>([]);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState<boolean | null>(null);

  useEffect(() => {
    setPlaced([]);
    setTyped('');
    setResult(null);
    if (sentence) say(sentence.en);
  }, [sentenceId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!sentence || !ex) return null;

  const check = () => {
    const ok = typing ? checkDictation(sentence.en, typed) : checkOrdering(ex.answer, placed.map((i) => ex.chips[i]!));
    setResult(ok);
    update((s) => recordListening(s, ok, Date.now()));
  };
  const canCheck = typing ? typed.trim().length > 0 : placed.length > 0;

  return (
    <>
      <div className="body" style={{ gap: 18 }}>
        <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{ar.listeningTitle}</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <button className="ib ib-primary" aria-label={ar.play} style={{ width: 72, height: 72, borderRadius: 24 }} onClick={() => say(sentence.en)}>
            <Icon name="speaker" size={30} />
          </button>
          <button className="ib ib-tint en" aria-label={ar.slow} style={{ width: 56, height: 56, borderRadius: 20, fontWeight: 700 }} onClick={() => say(sentence.en, 0.7)}>
            0.7×
          </button>
          <p className="muted" style={{ fontSize: 13, flex: 1 }}>{ar.listenAnyTimes}</p>
        </div>
        {typing ? (
          <textarea
            className="input en"
            dir="ltr"
            lang="en"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={ar.typeHere}
            aria-label={ar.typeHere}
            autoCapitalize="sentences"
            spellCheck={false}
            autoFocus
            disabled={result !== null}
          />
        ) : (
          <>
            <div className="dropzone" dir="ltr" aria-label={ar.listeningTitle}>
              {placed.map((ci, i) => (
                <button key={`${ci}-${i}`} className="chip en listen-chip placed" onClick={() => { if (result !== null) return; say(ex.chips[ci]!, 0.9); setPlaced(placed.filter((_, j) => j !== i)); }}>
                  {ex.chips[ci]}
                </button>
              ))}
            </div>
            <div dir="ltr" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
              {ex.chips.map((c, i) =>
                placed.includes(i) ? null : (
                  <button key={`${c}-${i}`} className="chip en listen-chip" onClick={() => { if (result !== null) return; say(c, 0.9); setPlaced([...placed, i]); }}>
                    {c}
                  </button>
                ),
              )}
            </div>
          </>
        )}
        <button className="link-btn" onClick={() => setTyping(!typing)} disabled={result !== null}>
          {typing ? ar.useChips : ar.typeInstead}
        </button>
      </div>
      {result === null ? (
        <Foot>
          <button className="btn btn-primary" disabled={!canCheck} onClick={check}>
            {ar.check}
          </button>
        </Foot>
      ) : (
        <Feedback ok={result} title={result ? ar.correct : ar.wrong} extra={<span className="en" style={{ fontWeight: 700 }}>{`+${result ? XP.listeningCorrect : XP.listeningTry} XP`}</span>} onNext={onNext}>
          <p className="en" lang="en" style={{ fontSize: 16, fontWeight: 600, textAlign: 'left' }}>{sentence.en}</p>
          <Tr className="" text={sentence.ar} />
        </Feedback>
      )}
    </>
  );
}
