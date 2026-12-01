import { useState } from 'react';
import { Link } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { LEVELS, updateProfile } from '@itaalam/core';
import { useApp } from '../lib/store';
import { Foot, Mascot } from '../components/ui';

export default function PlacementResult() {
  const { state, update } = useApp();
  const [editing, setEditing] = useState(false);
  const { level, placementCorrect, placementTotal } = state.profile;
  return (
    <div className="screen has-foot">
      <div className="hero" style={{ borderRadius: '0 0 36px 36px', height: 360, position: 'relative', overflow: 'hidden', flex: 'none' }}>
        <Mascot style={{ position: 'absolute', left: 30, bottom: -60, height: 320 }} />
        <div style={{ position: 'absolute', right: 24, top: 80, width: 190, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <p style={{ fontSize: 15, color: 'var(--onHeroMuted)' }}>{ar.resultLead}</p>
          <p className="en" style={{ fontSize: 72, fontWeight: 800, lineHeight: 1, color: 'var(--accent)' }}>
            {level}
          </p>
          {placementTotal > 0 && <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--onHeroMuted)' }}>{ar.resultScore(placementCorrect, placementTotal)}</p>}
        </div>
      </div>
      <div className="body" style={{ paddingTop: 24 }}>
        {editing && <p className="d" style={{ fontSize: 14, fontWeight: 600, textAlign: 'center' }}>{ar.pickLevel}</p>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8, direction: 'ltr' }} role={editing ? 'radiogroup' : undefined}>
          {LEVELS.map((l) => {
            const on = l === level;
            const style = {
              borderRadius: 18,
              direction: 'rtl' as const,
              padding: '12px 6px',
              textAlign: 'center' as const,
              background: on ? 'var(--accent)' : 'var(--card)',
              border: `1.5px solid ${on ? 'var(--accent)' : 'var(--line)'}`,
              color: on ? 'var(--onAccent)' : 'var(--muted)',
              cursor: editing ? 'pointer' : 'default',
            };
            const inner = (
              <>
                <p className="en" style={{ fontSize: 20, fontWeight: 800 }}>{l}</p>
                <p style={{ fontSize: 12 }}>{ar.levelNames[l]}</p>
              </>
            );
            return editing ? (
              <button key={l} style={style} aria-pressed={on} onClick={() => update((s) => updateProfile(s, { level: l }))}>
                {inner}
              </button>
            ) : (
              <div key={l} style={style}>
                {inner}
              </div>
            );
          })}
        </div>
        <div className="card" style={{ borderRadius: 22, padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h3 className="d" style={{ fontSize: 15, fontWeight: 700 }}>{ar.focusTitle}</h3>
          <p className="muted" style={{ fontSize: 14, lineHeight: 1.75 }}>{ar.focusText[level]}</p>
        </div>
        {!editing && (
          <p className="muted" style={{ fontSize: 13, textAlign: 'center' }}>
            {ar.resultWrong}{' '}
            <button onClick={() => setEditing(true)} style={{ background: 'none', border: 0, color: 'var(--link)', fontWeight: 600, cursor: 'pointer', textDecoration: 'underline', padding: 4 }}>
              {ar.changeLevel}
            </button>
          </p>
        )}
      </div>
      <Foot>
        <Link className="btn btn-primary" to="/join">
          {ar.continue}
        </Link>
      </Foot>
    </div>
  );
}
