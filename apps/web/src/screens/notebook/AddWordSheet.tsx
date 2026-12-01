import { useState } from 'react';
import ar from '@itaalam/i18n';
import { TOPICS, addCustomWord, type Topic } from '@itaalam/core';
import { useApp } from '../../lib/store';
import { Sheet } from '../../components/ui';
import { Icon } from '../../components/Icon';

export default function AddWordSheet({ onClose }: { onClose: () => void }) {
  const { update, state } = useApp();
  const [en, setEn] = useState('');
  const [meaning, setMeaning] = useState('');
  const [example, setExample] = useState('');
  const [topic, setTopic] = useState<Topic>('work');
  const [error, setError] = useState<string | null>(null);
  const save = () => {
    const r = addCustomWord(state, { en, ar: meaning, example, topic }, Date.now());
    if (r.error) return setError(r.error === 'exists' ? ar.wordExists : ar.wordRequired);
    update((s) => addCustomWord(s, { en, ar: meaning, example, topic }, Date.now()).state);
    onClose();
  };
  return (
    <Sheet onClose={onClose} label={ar.addWordTitle}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{ar.addWordTitle}</h2>
        <button className="ib ib-card" aria-label={ar.close} onClick={onClose}><Icon name="close" /></button>
      </div>
      <label className="label">
        <span className="d">{ar.wordEn}</span>
        <input className="input en" dir="ltr" lang="en" value={en} onChange={(e) => setEn(e.target.value)} placeholder="commute" autoFocus autoCapitalize="none" maxLength={40} />
      </label>
      <label className="label">
        <span className="d">{ar.meaning}</span>
        <input className="input" value={meaning} onChange={(e) => setMeaning(e.target.value)} placeholder="التنقل اليومي للشغل" maxLength={60} />
      </label>
      <label className="label">
        <span className="d">{ar.exampleOptional}</span>
        <input className="input en" dir="ltr" lang="en" value={example} onChange={(e) => setExample(e.target.value)} placeholder="My commute takes 40 minutes." maxLength={120} />
      </label>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <span className="d" style={{ fontSize: 14, fontWeight: 600 }} id="topic-l">{ar.topic}</span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }} role="group" aria-labelledby="topic-l">
          {TOPICS.map((t) => (
            <button key={t} className="chip chip-toggle" aria-pressed={topic === t} onClick={() => setTopic(t)}>{ar.topics[t]}</button>
          ))}
        </div>
      </div>
      {error ? <p className="error-text" role="alert">{error}</p> : <p className="muted" style={{ fontSize: 13 }}>{ar.entersTomorrow}</p>}
      <button className="btn btn-primary" onClick={save}>{ar.addForReview}</button>
    </Sheet>
  );
}
