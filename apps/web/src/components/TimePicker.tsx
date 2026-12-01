import { useState } from 'react';
import ar from '@itaalam/i18n';
import { Sheet } from './ui';

const HOURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MINUTES = [0, 15, 30, 45];

function split(hhmm: string) {
  const [h = 7, m = 0] = hhmm.split(':').map(Number);
  return { h12: h % 12 === 0 ? 12 : h % 12, m: MINUTES.includes(m) ? m : 0, pm: h >= 12 };
}

const tog = { height: 44, padding: '0 14px', minWidth: 52, justifyContent: 'center' } as const;

/** Any reminder time: hour, minutes and صباحاً / مساءً. */
export function TimePicker({ value, onClose, onPick }: { value: string; onClose: () => void; onPick: (hhmm: string) => void }) {
  const [v, setV] = useState(() => split(value));
  const save = () => {
    const h = (v.h12 % 12) + (v.pm ? 12 : 0);
    onPick(`${String(h).padStart(2, '0')}:${String(v.m).padStart(2, '0')}`);
    onClose();
  };
  return (
    <Sheet label={ar.reminderTimeRow} onClose={onClose}>
      <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{ar.reminderTimeRow}</h2>
      <div style={{ display: 'flex', gap: 8 }} role="group" aria-label={`${ar.morning} / ${ar.evening}`}>
        <button className="chip chip-toggle d" style={{ ...tog, flex: 1 }} aria-pressed={!v.pm} onClick={() => setV({ ...v, pm: false })}>{ar.morning}</button>
        <button className="chip chip-toggle d" style={{ ...tog, flex: 1 }} aria-pressed={v.pm} onClick={() => setV({ ...v, pm: true })}>{ar.evening}</button>
      </div>
      <span className="d" style={{ fontSize: 14, fontWeight: 600 }} id="tp-hour">{ar.hour}</span>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} role="group" aria-labelledby="tp-hour">
        {HOURS.map((h) => (
          <button key={h} className="chip chip-toggle en" style={tog} aria-pressed={v.h12 === h} onClick={() => setV({ ...v, h12: h })}>{h}</button>
        ))}
      </div>
      <span className="d" style={{ fontSize: 14, fontWeight: 600 }} id="tp-min">{ar.minute}</span>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} role="group" aria-labelledby="tp-min">
        {MINUTES.map((m) => (
          <button key={m} className="chip chip-toggle en" style={tog} aria-pressed={v.m === m} onClick={() => setV({ ...v, m })}>{`:${String(m).padStart(2, '0')}`}</button>
        ))}
      </div>
      <button className="btn btn-primary" onClick={save}>{ar.save}</button>
    </Sheet>
  );
}
