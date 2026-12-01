import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { dueTodayCount, filterNotebook, notebookEntries, type NotebookEntry, type NotebookFilter } from '@itaalam/core';
import { useApp } from '../../lib/store';
import { speak } from '../../lib/speech';
import { En, Header, Mascot, TabBar } from '../../components/ui';
import { Icon } from '../../components/Icon';
import AddWordSheet from './AddWordSheet';

export default function Notebook() {
  const { state, catalog } = useApp();
  const [filter, setFilter] = useState<NotebookFilter>('all');
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const all = useMemo(() => notebookEntries(state, catalog), [state, catalog]);
  const list = filterNotebook(all, filter, q);
  const due = dueTodayCount(state, Date.now());

  if (all.length === 0)
    return (
      <div className="screen has-tabs">
        <Header title={ar.notebook} />
        <div style={{ padding: '40px 32px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, textAlign: 'center' }}>
          <div style={{ width: 220, height: 220, borderRadius: '50%', background: 'var(--tint)', position: 'relative', overflow: 'hidden' }}>
            <Mascot flip style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', top: 18, height: 340 }} />
          </div>
          <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{ar.emptyTitle}</h2>
          <p className="muted" style={{ fontSize: 15, lineHeight: 1.7 }}>{ar.emptyText}</p>
          <button className="btn btn-primary" onClick={() => setAdding(true)}>
            <Icon name="plus" />
            {ar.addFirst}
          </button>
        </div>
        {adding && <AddWordSheet onClose={() => setAdding(false)} />}
        <TabBar />
      </div>
    );

  const filters: [NotebookFilter, string][] = [['all', ar.filterAllN(all.length)], ['stories', ar.fromStories], ['mine', ar.addedByMe], ['hard', ar.hard]];
  return (
    <div className="screen has-tabs">
      <Header title={ar.notebook} />
      <div style={{ padding: '18px 20px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label style={{ height: 52, borderRadius: 999, background: 'var(--card)', border: '1.5px solid var(--line)', display: 'flex', alignItems: 'center', gap: 10, padding: '0 16px', color: 'var(--muted)' }}>
          <Icon name="search" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={ar.searchWords} aria-label={ar.searchWords} style={{ all: 'unset', flex: 1, fontSize: 15, color: 'var(--text)' }} />
        </label>
        {due > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--warnBg)', borderRadius: 18, padding: '12px 14px' }}>
            <p style={{ fontSize: 14, color: 'var(--warn)' }}><b>{ar.dueToday(due)}</b> {ar.dueTodaySuffix}</p>
            <Link to="/review" className="d" style={{ fontSize: 14, fontWeight: 700, color: 'var(--warn)', padding: 8 }}>{ar.reviewThem}</Link>
          </div>
        )}
        <div className="chips-row" role="group" aria-label={ar.notebook}>
          {filters.map(([f, label]) => (
            <button key={f} className="chip chip-toggle" aria-pressed={filter === f} onClick={() => setFilter(f)}>{label}</button>
          ))}
        </div>
        {list.length === 0 && <p className="muted" style={{ textAlign: 'center', padding: 24 }}>{ar.noResults}</p>}
        {list.map((e) => <Row key={e.cardId} e={e} />)}
      </div>
      <button aria-label={ar.addWord} onClick={() => setAdding(true)} style={{ position: 'fixed', left: 'max(20px, calc(50% - 220px))', bottom: 104, width: 60, height: 60, borderRadius: '50%', background: 'var(--accent)', color: 'var(--onAccent)', border: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 10px 28px var(--shadow)', cursor: 'pointer', zIndex: 11 }}>
        <Icon name="plus" size={26} stroke={2.5} />
      </button>
      {adding && <AddWordSheet onClose={() => setAdding(false)} />}
      <TabBar />
    </div>
  );
}

function Row({ e }: { e: NotebookEntry }) {
  const { state } = useApp();
  const label = e.source === 'story' ? (e.storyOrder ? ar.storyN(e.storyOrder) : ar.fromStories) : ar.sources[e.source] ?? '';
  return (
    <div className="card" style={{ borderRadius: 18, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
      <button className="ib ib-tint" aria-label={`${ar.listen} ${e.en}`} style={{ width: 40, height: 40 }} onClick={() => speak(e.en, { accent: state.settings.accent })}>
        <Icon name="speaker" size={18} />
      </button>
      <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
        <En style={{ fontSize: 16, fontWeight: 700, textAlign: 'right' }}>{e.en}</En>
        <span className="muted" style={{ fontSize: 13 }}>{e.ar}</span>
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
        <span className="chip chip-sm chip-field">{label}</span>
        <span style={{ display: 'flex', gap: 3 }} role="img" aria-label={ar.strength(e.strength)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <span key={n} style={{ width: 7, height: 7, borderRadius: '50%', background: n <= e.strength ? 'var(--accent)' : 'var(--line)' }} />
          ))}
        </span>
      </span>
    </div>
  );
}
