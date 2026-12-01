import { useEffect } from 'react';
import ar from '@itaalam/i18n';
import { learnWord } from '@itaalam/core';
import { wordById } from '@itaalam/content';
import { useApp } from '../../lib/store';
import { useSpeak } from '../../lib/useSpeak';
import { Bidi, BoldWord, En, Foot, SmallChip } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { Tr } from '../../components/Translation';

export default function NewWord({ wordId, onNext }: { wordId: string; onNext: () => void }) {
  const { update } = useApp();
  const { say } = useSpeak();
  const w = wordById.get(wordId);
  useEffect(() => {
    if (w) say(w.en);
  }, [wordId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!w) return null;
  const next = () => {
    update((s) => learnWord(s, w.id, Date.now()));
    onNext();
  };
  return (
    <>
      <div className="body">
        <div style={{ display: 'flex', gap: 8 }}>
          <SmallChip tone="accent">{ar.newWord}</SmallChip>
          <SmallChip>{ar.topicsLong[w.topic]}</SmallChip>
        </div>
        <div className="card" style={{ borderRadius: 28, padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="ib ib-primary" aria-label={ar.listen} onClick={() => say(w.en)}>
                <Icon name="speaker" />
              </button>
              <button className="ib ib-tint en" aria-label={ar.listenSlow} style={{ fontSize: 12, fontWeight: 700 }} onClick={() => say(w.en, 0.7)}>
                0.7×
              </button>
            </div>
            <div style={{ textAlign: 'left', minWidth: 0 }}>
              <p className="en" lang="en" style={{ fontSize: w.en.length > 12 ? 26 : 32, fontWeight: 800, overflowWrap: 'anywhere' }}>{w.en}</p>
              <p className="en" style={{ fontSize: 14, color: 'var(--muted)' }}>{`${w.ipa} · ${w.pos}`}</p>
            </div>
          </div>
          <Tr kind="meaning" className="d" style={{ fontSize: 22, fontWeight: 700 }} text={w.ar} />
          <button className="field-box" style={{ border: 0, cursor: 'pointer', textAlign: 'inherit', color: 'inherit' }} onClick={() => say(w.exampleEn)} aria-label={`${ar.listen}: ${w.exampleEn}`}>
            <p className="en" lang="en" style={{ fontSize: 16, lineHeight: 1.6, textAlign: 'left', width: '100%' }}>
              <BoldWord text={w.exampleEn} word={w.en} />
            </p>
            <Tr text={w.exampleAr} />
          </button>
          {w.note && (
            <div style={{ background: 'var(--warnBg)', color: 'var(--warn)', borderRadius: 16, padding: '10px 14px', fontSize: 13, lineHeight: 1.6 }}>
              {ar.careful} <Bidi text={w.note} />
            </div>
          )}
        </div>
        <p style={{ alignSelf: 'center', color: 'var(--link)', font: "600 14px 'Alexandria',sans-serif", display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon name="plus" size={18} />
          {ar.inNotebook}
        </p>
      </div>
      <Foot>
        <button className="btn btn-primary" onClick={next}>
          {ar.gotItNext}
        </button>
      </Foot>
    </>
  );
}
