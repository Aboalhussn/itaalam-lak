import { Fragment, useEffect, type CSSProperties, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { Icon, type IconName } from './Icon';
import mascot from '@assets/mascot.png';
import mascotFlip from '@assets/mascot-flip.png';
import { useSfxOnMount } from '../lib/sfx';

/** English inside Arabic UI: LTR-isolated. */
export function En({ children, className = '', style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <span className={`en ${className}`} lang="en" dir="ltr" style={style}>
      {children}
    </span>
  );
}

/** Arabic text that may contain English words: Latin runs are isolated LTR. */
export function Bidi({ text }: { text: string }) {
  const parts = text.split(/([A-Za-z][A-Za-z0-9'’\-.,/ ]*[A-Za-z0-9.']|[A-Za-z])/g);
  return (
    <>
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <span key={i} className="en" lang="en" dir="ltr">
            {p}
          </span>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

/** `*bold*` and `[mark]` inline markup from content. */
export function Rich({ text, boldColor }: { text: string; boldColor?: string }) {
  const parts = text.split(/(\*[^*]+\*|\[[^\]]+\])/g);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith('*') && p.endsWith('*')) return <b key={i} style={boldColor ? { color: boldColor } : undefined}>{p.slice(1, -1)}</b>;
        if (p.startsWith('[') && p.endsWith(']')) return <span key={i} className="mark">{p.slice(1, -1)}</span>;
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}

/** Wrap whole-word occurrences of `word` in <b>. */
export function BoldWord({ text, word }: { text: string; word: string }) {
  const esc = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(\\b${esc}\\b)`, 'i'));
  return <>{parts.map((p, i) => (i % 2 === 1 ? <b key={i}>{p}</b> : <Fragment key={i}>{p}</Fragment>))}</>;
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100);
  return (
    <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={label}>
      <div style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Lesson top bar: close + progress + label. */
export function TopBar({ to = '/home', progress, label, onClose }: { to?: string; progress: number; label: ReactNode; onClose?: () => void }) {
  return (
    <div className="topbar">
      <Link className="ib ib-card" to={to} aria-label={ar.close} onClick={onClose}>
        <Icon name="close" />
      </Link>
      <ProgressBar value={progress} />
      <span className="topbar-label">{label}</span>
    </div>
  );
}

export function Header({ title, back, right }: { title: ReactNode; back?: string | (() => void); right?: ReactNode }) {
  return (
    <div className="header">
      {back === undefined ? (
        <span className="spacer44" />
      ) : typeof back === 'string' ? (
        <Link className="ib ib-card" to={back} aria-label={ar.back}>
          <Icon name="back" />
        </Link>
      ) : (
        <button className="ib ib-card" onClick={back} aria-label={ar.back}>
          <Icon name="back" />
        </button>
      )}
      <h1 className="d">{title}</h1>
      {right ?? <span className="spacer44" />}
    </div>
  );
}

export function Foot({ children }: { children: ReactNode }) {
  return <div className="foot">{children}</div>;
}

export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong';
export function Option({
  children,
  state,
  onClick,
  disabled,
  lang,
}: {
  children: ReactNode;
  state: OptionState;
  onClick?: () => void;
  disabled?: boolean;
  lang: 'en' | 'ar';
}) {
  const cls = state === 'correct' ? 'option is-correct' : state === 'wrong' ? 'option is-wrong' : 'option';
  return (
    <button className={cls} aria-pressed={state === 'selected'} onClick={onClick} disabled={disabled}>
      {lang === 'en' ? <En>{children}</En> : <span className="d">{children}</span>}
      {state === 'correct' && <Icon name="check" stroke={2.5} />}
      {state === 'wrong' && <Icon name="close" stroke={2.5} />}
    </button>
  );
}

export function Mascot({ flip, alt = '', style }: { flip?: boolean; alt?: string; style?: CSSProperties }) {
  return <img src={flip ? mascotFlip : mascot} alt={alt} style={style} draggable={false} />;
}

const TABS: { to: string; key: keyof typeof ar.nav; icon: IconName }[] = [
  { to: '/home', key: 'home', icon: 'home' },
  { to: '/path', key: 'path', icon: 'path' },
  { to: '/stories', key: 'stories', icon: 'book' },
  { to: '/notebook', key: 'notebook', icon: 'notebook' },
  { to: '/leaderboard', key: 'leaderboard', icon: 'trophy' },
  { to: '/profile', key: 'profile', icon: 'user' },
];

export function TabBar() {
  return (
    <nav className="tabbar" aria-label={ar.navLabel}>
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} className="tab">
          <span className="pill">
            <Icon name={t.icon} size={21} />
          </span>
          {ar.nav[t.key]}
        </NavLink>
      ))}
    </nav>
  );
}

/** Correct / wrong bottom panel used by quiz-like steps. */
export function Feedback({ ok, title, extra, children, onNext, nextLabel = ar.next }: {
  ok: boolean;
  title: string;
  extra?: ReactNode;
  children?: ReactNode;
  onNext: () => void;
  nextLabel?: string;
}) {
  useSfxOnMount(ok ? 'correct' : 'wrong');
  return (
    <div className={`feedback ${ok ? 'ok' : 'bad'}`} role="status" aria-live="polite">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span className="dot">
          <Icon name={ok ? 'check' : 'close'} size={20} stroke={3} />
        </span>
        <p className="d" style={{ flex: 1, fontSize: 18, fontWeight: 700 }}>
          {title}
        </p>
        {extra}
      </div>
      {children}
      <button className={`btn ${ok ? 'btn-success' : 'btn-alert'}`} onClick={onNext} autoFocus>
        {nextLabel}
      </button>
    </div>
  );
}

export function Sheet({ onClose, children, card, label, scrim = true }: { onClose: () => void; children: ReactNode; card?: boolean; label: string; scrim?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <>
      <div className="scrim" onClick={onClose} aria-hidden="true" style={scrim ? undefined : { background: 'transparent' }} />
      <div className={`sheet ${card ? 'card-bg' : ''}`} role="dialog" aria-modal="true" aria-label={label}>
        <span className="grabber" aria-hidden="true" />
        {children}
      </div>
    </>
  );
}

export function SmallChip({ children, tone = 'tint' }: { children: ReactNode; tone?: 'tint' | 'accent' | 'warn' | 'field' }) {
  return <span className={`chip chip-sm chip-${tone}`}>{children}</span>;
}

export function Loading() {
  return (
    <div className="app" aria-busy="true" aria-label={ar.loading}>
      <div className="body" style={{ paddingTop: 56 }}>
        <div className="skeleton" style={{ height: 180, borderRadius: 32 }} />
        <div className="skeleton" style={{ height: 300 }} />
        <div className="skeleton" style={{ height: 64 }} />
      </div>
    </div>
  );
}

export function ErrorState({ onRetry, text }: { onRetry: () => void; text?: string }) {
  return (
    <div style={{ padding: '40px 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, textAlign: 'center' }}>
      <span style={{ width: 96, height: 96, borderRadius: 32, background: 'var(--alertBg)', color: 'var(--alert)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="refresh" size={40} />
      </span>
      <h2 className="d" style={{ fontSize: 20, fontWeight: 700 }}>{ar.errorTitle}</h2>
      {text && <p className="muted" style={{ fontSize: 15, lineHeight: 1.7 }}>{text}</p>}
      <button className="btn btn-primary" onClick={onRetry}>{ar.retry}</button>
    </div>
  );
}
