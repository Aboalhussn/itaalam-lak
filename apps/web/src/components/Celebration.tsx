import { useEffect } from 'react';
import ar from '@itaalam/i18n';
import type { FlameTier } from '@itaalam/core';
import { StreakFlame } from './StreakFlame';

/** Full-screen tier-up moment: the old flame grows into the new one, then the lesson summary continues. */
export function Celebration({ from, to, days, onDone }: { from: FlameTier; to: FlameTier; days: number; onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 3200);
    return () => window.clearTimeout(t);
  }, [onDone]);
  return (
    <div className="celebrate" role="alertdialog" aria-live="assertive" aria-label={ar.tierUp(days)} onClick={onDone}>
      <div className="stage">
        <StreakFlame className="old" tier={from} size={200} animate={false} />
        <StreakFlame className="new" tier={to} size={200} />
      </div>
      <h2 className="d" style={{ fontSize: 26, fontWeight: 800, lineHeight: 1.4 }}>{ar.tierUp(days)}</h2>
      <button className="btn btn-accent" style={{ maxWidth: 320 }} onClick={onDone} autoFocus>
        {ar.continue}
      </button>
    </div>
  );
}
