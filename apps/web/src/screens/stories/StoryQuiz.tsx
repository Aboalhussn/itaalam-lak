import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { finishStory } from '@itaalam/core';
import { storyById } from '@itaalam/content';
import { useApp } from '../../lib/store';
import { En, Foot, Mascot, Option, SmallChip, TopBar, type OptionState } from '../../components/ui';
import { Tr } from '../../components/Translation';
import { useSfx, useSfxOnMount } from '../../lib/sfx';

export default function StoryQuiz() {
  const { id = '' } = useParams();
  const story = storyById.get(id);
  const { update } = useApp();
  const nav = useNavigate();
  const sfx = useSfx();
  const [i, setI] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  const [correct, setCorrect] = useState(0);
  const [finished, setFinished] = useState(false);
  if (!story) return <Navigate to="/stories" replace />;
  const q = story.questions[i]!;
  const total = story.questions.length;

  if (finished) return <StoryDone correct={correct} total={total} />;

  const stateOf = (k: number): OptionState => {
    if (!checked) return choice === k ? 'selected' : 'idle';
    if (k === q.answer) return 'correct';
    if (k === choice) return 'wrong';
    return 'idle';
  };
  const confirm = () => {
    if (!checked) {
      setChecked(true);
      sfx(choice === q.answer ? 'correct' : 'wrong');
      if (choice === q.answer) setCorrect((c) => c + 1);
      return;
    }
    if (i + 1 < total) {
      setI(i + 1);
      setChoice(null);
      setChecked(false);
    } else {
      const final = correct;
      update((s) => finishStory(s, story.id, final, Date.now()));
      setFinished(true);
    }
  };
  return (
    <div className="screen has-foot">
      <TopBar to={`/stories/${story.id}`} progress={(i + (checked ? 1 : 0)) / total} label={<En>{`${i + 1} / ${total}`}</En>} />
      <div className="body">
        <div>
          <SmallChip>
            {ar.understandStory('')}
            <En>{story.title}</En>
          </SmallChip>
        </div>
        <h2 className="en" lang="en" style={{ fontSize: 22, fontWeight: 700, textAlign: 'left', lineHeight: 1.5 }}>{q.q}</h2>
        <Tr text={q.qAr} />
        <div className="options">
          {q.options.map((o, k) => (
            <Option key={o} lang="en" state={stateOf(k)} disabled={checked} onClick={() => setChoice(k)}>{o}</Option>
          ))}
        </div>
        <button className="link-btn" onClick={() => nav(`/stories/${story.id}`)}>{ar.backToStory}</button>
      </div>
      <Foot>
        <button className="btn btn-primary" disabled={choice === null} onClick={confirm}>
          {checked ? ar.next : ar.confirm}
        </button>
      </Foot>
    </div>
  );
}

function StoryDone({ correct, total }: { correct: number; total: number }) {
  useSfxOnMount('complete');
  return (
    <div className="screen has-foot">
      <div className="hero" style={{ borderRadius: '0 0 36px 36px', height: 360, position: 'relative', overflow: 'hidden', flex: 'none' }}>
        <Mascot style={{ position: 'absolute', left: 30, bottom: -60, height: 320 }} />
        <div style={{ position: 'absolute', right: 24, top: 90, width: 180, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h1 className="d" style={{ fontSize: 28, fontWeight: 800 }}>{ar.storyDoneTitle}</h1>
          <p style={{ fontSize: 15, color: 'var(--onHeroMuted)' }}>{ar.storyScore(correct, total)}</p>
          <En className="chip chip-accent" style={{ alignSelf: 'flex-start' }}>{`+${15 + correct * 5} XP`}</En>
        </div>
      </div>
      <Foot>
        <Link className="btn btn-primary" to="/stories">{ar.stories}</Link>
        <Link className="btn btn-ghost" to="/home">{ar.backHome}</Link>
      </Foot>
    </div>
  );
}
