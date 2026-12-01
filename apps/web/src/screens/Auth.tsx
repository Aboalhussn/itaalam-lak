import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { AuthError } from '@itaalam/core';
import { useAccount, takeAuthRedirect } from '../lib/account';
import { useApp } from '../lib/store';
import { Foot, Header, Mascot } from '../components/ui';
import { Icon } from '../components/Icon';

function PasswordField({ value, onChange, label, autoComplete }: { value: string; onChange: (v: string) => void; label: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <label className="label">
      <span className="d">{label}</span>
      <span style={{ position: 'relative', display: 'block' }}>
        <input className="input en" dir="ltr" type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} minLength={6} style={{ paddingLeft: 52, textAlign: 'right' }} />
        <button type="button" className="ib" aria-label={ar.showPassword} aria-pressed={show} onClick={() => setShow(!show)} style={{ position: 'absolute', left: 6, top: 6, background: 'transparent', color: 'var(--muted)' }}>
          <Icon name={show ? 'eyeOff' : 'eye'} size={18} />
        </button>
      </span>
    </label>
  );
}

export default function Auth() {
  const { state } = useApp();
  const account = useAccount();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>(params.get('mode') === 'signup' ? 'signup' : 'login');
  const [name, setName] = useState(state.profile.name);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(params.get('confirmed') ? ar.confirmed : null);

  useEffect(() => {
    takeAuthRedirect(); // a confirmed sign-up: just ask them to log in
  }, []);

  const done = () => nav(state.profile.onboarded ? '/home' : '/', { replace: true });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      if (mode === 'login') {
        await account.login(email, password);
        done();
      } else if (mode === 'signup') {
        const r = await account.register(name, email, password);
        if (r === 'confirm') {
          setInfo(ar.confirmEmail);
          setMode('login');
        } else done();
      } else {
        await account.resetPassword(email);
        setInfo(ar.resetSent);
      }
    } catch (err) {
      setError(ar.authErrors[err instanceof AuthError ? err.code : 'unknown'] ?? ar.authErrors.unknown!);
    } finally {
      setBusy(false);
    }
  };

  const back = state.profile.onboarded ? '/settings' : '/';
  if (!account.available)
    return (
      <div className="screen">
        <Header title={ar.account} back={back} />
        <div style={{ padding: '40px 32px', textAlign: 'center' }}>
          <p className="muted" style={{ fontSize: 15, lineHeight: 1.7 }}>{ar.accountNotConnected}</p>
        </div>
      </div>
    );

  return (
    <form className="screen has-foot2" onSubmit={submit} noValidate>
      <Header title={mode === 'signup' ? ar.signup : mode === 'forgot' ? ar.forgot : ar.login} back={back} />
      <div className="body" style={{ gap: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 84, height: 84, borderRadius: '50%', background: 'var(--tint)', position: 'relative', overflow: 'hidden', flex: 'none' }}>
            <Mascot flip style={{ position: 'absolute', left: '50%', transform: 'translateX(-50%)', top: 8, height: 140 }} />
          </div>
          <p className="muted" style={{ fontSize: 14, lineHeight: 1.7 }}>{ar.accountWhy}</p>
        </div>
        {mode !== 'forgot' && (
          <div className="card" style={{ display: 'flex', borderRadius: 999, padding: 4 }} role="tablist">
            {(['login', 'signup'] as const).map((m) => (
              <button key={m} type="button" role="tab" aria-selected={mode === m} className="chip" onClick={() => { setMode(m); setError(null); }}
                style={{ flex: 1, justifyContent: 'center', cursor: 'pointer', minHeight: 44, background: mode === m ? 'var(--primary)' : 'transparent', color: mode === m ? 'var(--onPrimary)' : 'var(--text)' }}>
                {m === 'login' ? ar.login : ar.signup}
              </button>
            ))}
          </div>
        )}
        {mode === 'signup' && (
          <label className="label">
            <span className="d">{ar.yourName}</span>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" maxLength={30} />
          </label>
        )}
        <label className="label">
          <span className="d">{ar.email}</span>
          <input className="input en" dir="ltr" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="name@example.com" style={{ textAlign: 'right' }} />
        </label>
        {mode !== 'forgot' && <PasswordField label={ar.password} value={password} onChange={setPassword} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />}
        {mode === 'signup' && <p className="muted" style={{ fontSize: 13, marginTop: -10 }}>{ar.passwordHint}</p>}
        {error && <p className="error-text" role="alert">{error}</p>}
        {info && <p role="status" style={{ background: 'var(--successBg)', color: 'var(--success)', borderRadius: 18, padding: '12px 14px', fontSize: 14, lineHeight: 1.6 }}>{info}</p>}
        {mode === 'login' && <button type="button" className="link-btn" onClick={() => { setMode('forgot'); setError(null); }}>{ar.forgot}</button>}
        {mode === 'forgot' && <button type="button" className="link-btn" onClick={() => setMode('login')}>{ar.login}</button>}
      </div>
      <Foot>
        <button className="btn btn-primary" type="submit" disabled={busy || !email || (mode !== 'forgot' && !password)}>
          {busy ? ar.loading : mode === 'login' ? ar.loginBtn : mode === 'signup' ? ar.signupBtn : ar.sendReset}
        </button>
        {!state.profile.onboarded && <Link className="btn btn-ghost" to="/">{ar.back}</Link>}
      </Foot>
    </form>
  );
}

export function ResetPassword() {
  const account = useAccount();
  const [token] = useState(() => takeAuthRedirect()?.access_token ?? null);
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(token ? null : { ok: false, text: ar.authErrors.unknown! });
  return (
    <form className="screen has-foot" onSubmit={async (e) => {
      e.preventDefault();
      if (!token) return;
      try {
        await account.setNewPassword(token, password);
        setMsg({ ok: true, text: ar.passwordSaved });
      } catch (err) {
        setMsg({ ok: false, text: ar.authErrors[err instanceof AuthError ? err.code : 'unknown'] ?? '' });
      }
    }}>
      <Header title={ar.newPassword} back="/auth" />
      <div className="body">
        <PasswordField label={ar.newPassword} value={password} onChange={setPassword} autoComplete="new-password" />
        <p className="muted" style={{ fontSize: 13 }}>{ar.passwordHint}</p>
        {msg && <p role="status" style={{ color: msg.ok ? 'var(--success)' : 'var(--alert)', fontSize: 14 }}>{msg.text}</p>}
      </div>
      <Foot>
        {msg?.ok ? <Link className="btn btn-primary" to="/auth">{ar.loginBtn}</Link> : <button className="btn btn-primary" type="submit" disabled={!token || password.length < 6}>{ar.savePassword}</button>}
      </Foot>
    </form>
  );
}
