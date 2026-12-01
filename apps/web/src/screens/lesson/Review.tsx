import { useEffect, useState } from 'react';
import ar from '@itaalam/i18n';
import { GRADES, dayDiff, dayKey, gradeCard, intervalLabel, nextInterval, type Grade } from '@itaalam/core';
import { grammarById, wordById } from '@itaalam/content';
import { useApp } from '../../lib/store';
import { useSpeak } from '../../lib/useSpeak';
import { BoldWord, SmallChip } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { Tr } from '../../components/Translation';

const GRADE_STYLE: Record<Grade, { bg: string; fg: string }> = {
  again: { bg: 'var(--alertBg)', fg: 'var(--alert)' },
  hard: { bg: 'var(--warnBg)', fg: 'var(--warn)' },
  good: { bg: 'var(--successBg)', fg: 'var(--success)' },
  easy: { bg: 'var(--tint)', fg: 'var(--link)' },
};

export function useCardView(cardId: string) {
  const { state } = useApp();
  const card = state.cards[cardId];
  if (!card) return null;
  if (card.kind === 'word') {
    const w = wordById.get(card.refId);
    if (!w) return null;
    return { card, en: w.en, sub: `${w.ipa} · ${w.pos}`, ar: w.ar, exEn: w.exampleEn, exAr: w.exampleAr, topic: w.topic, speakText: w.en };
  }
  if (card.kind === 'custom') {
    const c = state.custom[card.refId];
    if (!c) return null;
    return { card, en: c.en, sub: c.ipa ? `${c.ipa}${c.pos ? ` · ${c.pos}` : ''}` : '', ar: c.ar, exEn: c.example ?? '', exAr: '', topic: c.topic, speakText: c.en };
  }
  const [lessonId, idx] = card.refId.split('#');
  const g = grammarById.get(lessonId ?? '');
  const ex = g?.exercises[Number(idx)];
  if (!g || !ex) return null;
  return { card, en: ex.prompt, sub: g.title, ar: ex.answer, exEn: ex.prompt.replace('___', ex.answer), exAr: ex.ar, topic: 'grammar', speakText: ex.prompt.replace('___', ex.answer), why: ex.why };
}

export default function Review({ cardId, onNext }: { cardId: string; onNext: () => void }) {
  const { update } = useApp();
  const view = useCardView(cardId);
  const { say } = useSpeak();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    setShown(false);
    if (view && view.card.kind !== 'grammar') say(view.speakText);
  }, [cardId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!view) onNext();
  }, [view, onNext]);
  if (!view) return null;
  const { card } = view;
  const isGrammar = card.kind === 'grammar';
  const last = card.lastReviewed ? dayDiff(dayKey(card.lastReviewed), dayKey(Date.now())) : null;

  const grade = (g: Grade) => {
    update((s) => gradeCard(s, cardId, g, Date.now()));
    onNext();
  };

  return (
    <>
      <div className="body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <SmallChip>{ar.reviewChip((isGrammar ? ar.stepNames.grammar : ar.topics[view.topic]) ?? '')}</SmallChip>
          <span className="muted" style={{ fontSize: 13 }}>{last === null ? ar.firstReview : ar.lastSeen(last)}</span>
        </div>
        <div className="card" style={{ borderRadius: 28, padding: '30px 22px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, boxShadow: '0 10px 28px var(--shadow)' }}>
          {isGrammar ? (
            <p className="en" lang="en" style={{ fontSize: 22, fontWeight: 700, textAlign: 'center', lineHeight: 1.5 }}>{view.en}</p>
          ) : (
            <p className="en" lang="en" style={{ fontSize: 34, fontWeight: 800, textAlign: 'center' }}>{view.en}</p>
          )}
          {view.sub && <p className="en" style={{ fontSize: 15, color: 'var(--muted)' }}>{view.sub}</p>}
          <button className="ib ib-primary" aria-label={ar.listen} style={{ width: 56, height: 56 }} onClick={() => say(shown || !isGrammar ? view.speakText : view.en.replace('___', '…'))}>
            <Icon name="speaker" size={24} />
          </button>
          <div style={{ width: '100%', height: 1.5, background: 'var(--line)', margin: '6px 0' }} />
          {shown ? (
            <>
              <p className={isGrammar ? 'en' : 'd'} style={{ fontSize: view.ar ? 26 : 16, fontWeight: 700, textAlign: 'center', color: view.ar ? undefined : 'var(--muted)' }}>{view.ar || ar.untranslated}</p>
              {view.exEn && (
                <p className="en" lang="en" style={{ fontSize: 16, lineHeight: 1.6, textAlign: 'center' }}>
                  {isGrammar ? view.exEn : <BoldWord text={view.exEn} word={view.en} />}
                </p>
              )}
              {view.exAr && <Tr text={view.exAr} style={{ textAlign: 'center' }} />}
              {'why' in view && view.why && <Tr text={view.why} style={{ fontSize: 13, textAlign: 'center', lineHeight: 1.6 }} />}
            </>
          ) : (
            <button className="btn btn-ghost" style={{ height: 52 }} onClick={() => setShown(true)} autoFocus>
              {ar.showMeaning}
            </button>
          )}
        </div>
        {shown && <p className="d" style={{ fontSize: 14, fontWeight: 600, textAlign: 'center' }}>{ar.howWell}</p>}
      </div>
      {shown && (
        <div className="foot" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8, padding: '16px 20px 30px' }}>
          {GRADES.map((g) => (
            <button key={g} className="grade" style={{ background: GRADE_STYLE[g].bg, color: GRADE_STYLE[g].fg }} onClick={() => grade(g)}>
              <span className="d" style={{ fontSize: 14, fontWeight: 700 }}>{ar.grades[g]}</span>
              <span style={{ fontSize: 12 }}>{intervalLabel(nextInterval(card, g))}</span>
            </button>
          ))}
        </div>
      )}
    </>
  );
}
