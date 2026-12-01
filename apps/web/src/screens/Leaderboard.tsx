import { useCallback, useEffect, useState } from 'react';
import ar from '@itaalam/i18n';
import { awardBadges, tierForDays, daysLeftInWeek, dayKey, fetchBoard, normalizeGroupCode, pendingSync, updateProfile, type BoardKind, type BoardRow } from '@itaalam/core';
import { useApp } from '../lib/store';
import { useOnline } from '../lib/hooks';
import { supabase, syncNow } from '../lib/sync';
import { En, ErrorState, Header, Mascot, TabBar } from '../components/ui';
import { Icon } from '../components/Icon';
import { StreakFlame } from '../components/StreakFlame';
import { Avatar } from '../components/Avatar';

function Empty({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div style={{ padding: '40px 32px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, textAlign: 'center' }}>
      <div style={{ width: 220, height: 220, borderRadius: '50%', background: 'var(--tint)', position: 'relative', overflow: 'hidden' }}>
        <Mascot flip style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', top: 18, height: 340 }} />
      </div>
      <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{title}</h2>
      <p className="muted" style={{ fontSize: 15, lineHeight: 1.7 }}>{text}</p>
      {children}
    </div>
  );
}

function JoinGroup() {
  const { update } = useApp();
  const [code, setCode] = useState('');
  const [err, setErr] = useState(false);
  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <input className="input en" dir="ltr" style={{ textAlign: 'center' }} value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="ITL-4821" aria-label={ar.groupCodeLabel} maxLength={8} aria-invalid={err} />
      {err && <p className="error-text">{ar.codeInvalid}</p>}
      <button className="btn btn-primary" onClick={() => {
        const g = normalizeGroupCode(code);
        if (!g) return setErr(true);
        update((s) => updateProfile(s, { groupCode: g }));
      }}>{ar.joinGroup}</button>
    </div>
  );
}

const PODIUM = { 1: { h: 100, color: 'var(--accent)', size: 56 }, 2: { h: 70, color: 'var(--podiumSilver)', size: 48 }, 3: { h: 50, color: 'var(--podiumBronze)', size: 48 } } as const;

export default function Leaderboard() {
  const { state, update } = useApp();
  const online = useOnline();
  const [tab, setTab] = useState<BoardKind>('week');
  const [rows, setRows] = useState<BoardRow[] | null>(null);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);
  const code = state.profile.groupCode;

  const load = useCallback(async () => {
    if (!supabase || !code) return;
    setError(false);
    if (!navigator.onLine) return;
    try {
      await syncNow(state, update);
      const r = await fetchBoard(tab, state, supabase, Date.now());
      setRows(r);
      const me = r.find((x) => x.me);
      if (tab === 'week' && me && r.length > 1) update((s) => awardBadges(s, Date.now(), me.rank).state);
    } catch {
      setError(true);
    }
  }, [code, tab]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setRows(null);
    void load();
  }, [load, online]);

  if (!supabase)
    return (
      <div className="screen has-tabs">
        <Header title={ar.leaderboard} />
        <Empty title={ar.notConnectedTitle} text={ar.notConnectedText} />
        <TabBar />
      </div>
    );
  if (!code)
    return (
      <div className="screen has-tabs">
        <Header title={ar.leaderboard} />
        <Empty title={ar.noGroupTitle} text={ar.noGroupText}><JoinGroup /></Empty>
        <TabBar />
      </div>
    );

  const pending = pendingSync(state, Date.now());
  const unit = (r: BoardRow) => (tab === 'streak' ? ar.days(r.xp) : <En>{`${r.xp} XP`}</En>);
  const top = (rows ?? []).slice(0, 3);
  const rest = (rows ?? []).slice(3);
  const order = [top[1], top[0], top[2]].filter(Boolean) as BoardRow[];
  const share = async () => {
    const text = `${ar.appName}: ${code}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(code);
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* cancelled */
    }
  };

  return (
    <div className="screen has-tabs">
      <div className="hero" style={{ borderRadius: '0 0 32px 32px', padding: '56px 20px 0', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h1 className="d" style={{ fontSize: 22, fontWeight: 800 }}>{ar.leaderboard}</h1>
            <p style={{ fontSize: 13, color: 'var(--onHeroMuted)' }}>{rows ? `${ar.groupMembers('مجموعتك', rows.length)}` : ' '}</p>
          </div>
          <button className="chip chip-hero" style={{ cursor: 'pointer', minHeight: 44 }} onClick={share} aria-label={ar.shareCode}>
            <Icon name="share" size={16} />
            <En>{copied ? ar.copied : code}</En>
          </button>
        </div>
        <div style={{ display: 'flex', background: 'var(--heroOverlaySoft)', borderRadius: 999, padding: 4 }} role="tablist">
          {(['week', 'all', 'streak'] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} className="chip" onClick={() => setTab(t)}
              style={{ flex: 1, justifyContent: 'center', cursor: 'pointer', background: tab === t ? 'var(--onHero)' : 'transparent', color: tab === t ? 'var(--hero)' : 'var(--onHero)' }}>
              {t === 'week' ? ar.thisWeek : t === 'all' ? ar.allTime : ar.streakTab}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, padding: '0 6px', minHeight: 170 }}>
          {rows === null && !error
            ? [70, 100, 50].map((h, i) => <div key={i} className="skeleton" style={{ flex: 1, height: h + 80, borderRadius: '14px 14px 0 0', opacity: 0.3 }} />)
            : order.map((r) => {
                const p = PODIUM[r.rank as 1 | 2 | 3];
                return (
                  <div key={r.deviceId} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                    {r.me && state.profile.photo ? (
                      <Avatar name={r.name} photo={state.profile.photo} size={p.size} style={{ border: `3px solid ${p.color}` }} />
                    ) : (
                      <span className="d" style={{ width: p.size, height: p.size, borderRadius: '50%', background: 'var(--onHero)', color: 'var(--onAccent)', border: `3px solid ${p.color}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 18 }} aria-hidden="true">
                        {r.name.charAt(0)}
                      </span>
                    )}
                    <span style={{ fontSize: 14, fontWeight: 600 }}>{r.me ? ar.you : r.name}</span>
                    <span style={{ fontSize: 12, color: 'var(--onHeroMuted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      {tab === 'streak' && <StreakFlame tier={tierForDays(r.xp)} size={16} />}
                      {unit(r)}
                    </span>
                    <div style={{ width: '100%', height: p.h, borderRadius: '14px 14px 0 0', background: p.color, display: 'flex', justifyContent: 'center', paddingTop: 8 }}>
                      <En style={{ fontSize: 20, fontWeight: 800, color: 'var(--onAccent)' }}>{String(r.rank)}</En>
                    </div>
                  </div>
                );
              })}
        </div>
      </div>
      <div style={{ padding: '16px 20px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {!online && <p style={{ background: 'var(--warnBg)', color: 'var(--warn)', borderRadius: 18, padding: '12px 14px', fontSize: 13 }}>{ar.lbOffline}</p>}
        {pending && pending.pending > 0 && <p className="muted" style={{ fontSize: 12 }}>{ar.pendingSync(pending.pending)}</p>}
        {error && <ErrorState onRetry={() => void load()} text={ar.lbError} />}
        {tab === 'week' && <p className="muted" style={{ fontSize: 13 }}>{ar.daysLeft(daysLeftInWeek(dayKey(Date.now())))}</p>}
        {tab === 'streak' && <p className="muted" style={{ fontSize: 13, lineHeight: 1.6 }}>{ar.streakBoardHint}</p>}
        {rest.map((r) => (
          <div key={r.deviceId} className="card" style={{ borderRadius: 18, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 12, ...(r.me ? { borderColor: 'var(--accent)', background: 'var(--warnBg)' } : {}) }}>
            <En style={{ width: 22, fontWeight: 800, color: 'var(--muted)' }}>{String(r.rank)}</En>
            {r.me && state.profile.photo ? <Avatar name={r.name} photo={state.profile.photo} size={40} /> : <span className="d" style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--field)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }} aria-hidden="true">{r.name.charAt(0)}</span>}
            <span style={{ flex: 1, fontSize: 15, fontWeight: 600 }}>{r.me ? `${r.name} (${ar.you})` : r.name}</span>
            <span style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
              {tab === 'streak' && <StreakFlame tier={tierForDays(r.xp)} size={22} label={ar.days(r.xp)} />}
              {unit(r)}
            </span>
          </div>
        ))}
        <p className="muted" style={{ fontSize: 12, lineHeight: 1.6 }}>{ar.lbPrivacy}</p>
      </div>
      <TabBar />
    </div>
  );
}
