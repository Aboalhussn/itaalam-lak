import { useState } from 'react';
import { Link } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { LEVELS, storiesDone, type Level, storyUnlocked, storyWordCount, type Story } from '@itaalam/core';
import { useApp } from '../../lib/store';
import { En, Header, TabBar } from '../../components/ui';
import { Icon } from '../../components/Icon';

type Filter = 'all' | Level | 'done';

export default function Stories() {
  const { state, catalog } = useApp();
  const [filter, setFilter] = useState<Filter>('all');
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState('');
  const read = storiesDone(state);
  const list = [...catalog.stories]
    .sort((a, b) => a.order - b.order)
    .filter((s) => (filter === 'all' ? true : filter === 'done' ? state.progress.stories[s.id]?.done : s.level === filter))
    .filter((s) => !q.trim() || s.title.toLowerCase().includes(q.trim().toLowerCase()));
  // Only levels that have stories get a filter chip.
  const levels = LEVELS.filter((l) => catalog.stories.some((s) => s.level === l));
  const filters: [Filter, string][] = [['all', ar.filterAll], ...levels.map((l) => [l, l] as [Filter, string]), ['done', ar.filterDone]];

  return (
    <div className="screen has-tabs">
      <Header
        title={ar.stories}
        back="/home"
        right={
          <button className="ib ib-card" aria-label={ar.search} aria-expanded={searching} onClick={() => { setSearching(!searching); setQ(''); }}>
            <Icon name={searching ? 'close' : 'search'} />
          </button>
        }
      />
      <div style={{ padding: '18px 20px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {searching && (
          <input className="input en" dir="ltr" style={{ borderRadius: 999, textAlign: 'right' }} value={q} onChange={(e) => setQ(e.target.value)} placeholder={ar.searchStories} aria-label={ar.searchStories} autoFocus />
        )}
        <div className="hero" style={{ borderRadius: 22, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <p className="d" style={{ fontSize: 15, fontWeight: 700 }}>{ar.readXofY(read, catalog.stories.length)}</p>
            <En style={{ color: 'var(--accent)', fontWeight: 700 }}>A1 → C2</En>
          </div>
          <div style={{ height: 8, borderRadius: 4, background: 'var(--heroTrack)' }}>
            <div style={{ width: `${(read / Math.max(1, catalog.stories.length)) * 100}%`, height: '100%', borderRadius: 4, background: 'var(--accent)' }} />
          </div>
          <p style={{ fontSize: 12, color: 'var(--onHeroMuted)' }}>{ar.storiesHint}</p>
        </div>
        <div className="chips-row" role="group" aria-label={ar.stories}>
          {filters.map(([f, label]) => (
            <button key={f} className={`chip chip-toggle ${f.length === 2 ? 'en' : ''}`} aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {label}
            </button>
          ))}
        </div>
        {list.length === 0 && <p className="muted" style={{ textAlign: 'center', padding: 24 }}>{ar.noResults}</p>}
        {list.map((s) => <StoryRow key={s.id} story={s} />)}
      </div>
      <TabBar />
    </div>
  );
}

function StoryRow({ story }: { story: Story }) {
  const { state, catalog } = useApp();
  const p = state.progress.stories[story.id];
  const unlocked = storyUnlocked(state, catalog, story);
  const inProgress = p && !p.done && p.progress > 0;
  const inner = (
    <>
      <span className="en" style={{ width: 42, height: 42, borderRadius: 14, background: 'var(--tint)', color: 'var(--link)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, flex: 'none' }}>
        {story.order}
      </span>
      <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
        <En style={{ fontSize: 15, fontWeight: 700, textAlign: 'right' }}>{story.title}</En>
        <span className="muted" style={{ fontSize: 12 }}>
          <En>{story.level}</En> · {ar.storyMeta(story.minutes, storyWordCount(story))}
        </span>
      </span>
      {p?.done ? (
        <span style={{ width: 30, height: 30, borderRadius: '50%', background: 'var(--successBg)', color: 'var(--success)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="check" size={16} stroke={2.5} label="✓" />
        </span>
      ) : inProgress ? (
        <span className="chip chip-sm chip-warn en">{`${Math.round(p.progress * 100)}%`}</span>
      ) : unlocked ? (
        <Icon name="chevronLeft" color="var(--muted)" />
      ) : (
        <Icon name="lock" color="var(--muted)" label={ar.locked} />
      )}
    </>
  );
  if (!unlocked)
    return (
      <div className="row-card" style={{ opacity: 0.55 }} title={ar.lockedHint} aria-disabled="true">
        {inner}
      </div>
    );
  return (
    <Link to={`/stories/${story.id}`} className="row-card" style={inProgress ? { borderColor: 'var(--accent)' } : undefined}>
      {inner}
    </Link>
  );
}
