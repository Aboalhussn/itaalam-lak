import { useState } from 'react';
import { Link } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { dueCards } from '@itaalam/core';
import { useApp } from '../lib/store';
import { En, Foot, Header, TopBar } from '../components/ui';
import Review from './lesson/Review';

/** Review today's due notebook cards outside the daily lesson. */
export default function ReviewSession() {
  const { state } = useApp();
  const [ids] = useState(() => dueCards(state.cards, Date.now()).map((c) => c.id));
  const [i, setI] = useState(0);
  if (i >= ids.length)
    return (
      <div className="screen has-foot">
        <Header title={ar.reviewThem} back="/notebook" />
        <div style={{ padding: '70px 32px 0', textAlign: 'center' }}>
          <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{ar.correct}</h2>
          <p className="muted">{ar.quizMistakes(0)}</p>
        </div>
        <Foot>
          <Link className="btn btn-primary" to="/notebook">{ar.notebook}</Link>
        </Foot>
      </div>
    );
  return (
    <div className="screen has-foot2">
      <TopBar to="/notebook" progress={i / ids.length} label={<En>{`${i + 1} / ${ids.length}`}</En>} />
      <Review key={ids[i]} cardId={ids[i]!} onNext={() => setI((x) => x + 1)} />
    </div>
  );
}
