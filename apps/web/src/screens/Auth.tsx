import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { AuthError } from '@itaalam/core';
import { useAccount, takeAuthRedirect } from '../lib/account';
import { useApp } from '../lib/store';
import { Foot, Header, Mascot } from '../components/ui';
import { Icon } from '../components/Icon';

function PasswordField({ value, onChange, label, autoComplete, hint }: { value: string; onChange: (v: string) => void; label: string; autoComplete: string; hint?: string }) {
  const [show, setShow] = useState(false);
  return (
    <label className="label">
      <span className="d">{label}</span>
      <span style={{ position: 'relative', display: 'block' }}>
        <input className="input en" dir="ltr" type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} autoComplete={autoComplete} minLength={6} style={{ paddingLeft: 52, textAlign: 'right' }} />
        <button type="button" className="ib" aria-label={ar.showPassword} aria-pressed={show} onClick={() => setShow(!show)} style={{ position: 'absolute', left: 6, top: 6, background: 'transparent', color: 'var(--muted)' }}>
          <Icon name={show ? 'eyeOff' : 'eye'} size={20} />
        </button>
      </span>
      {hint && <span className="muted" style={{ fontSize: 12 }}>{hint}</span>}
    </label>
  );
}

type Mode = 'login' | 'signup' | 'forgot';

export default function Auth() {
  const { state } = useApp();
  const account = useAccount();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'signup' ? 'signup' : 'login');
  const [name, setName] = useState(state.profile.name);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(params.get('confirmed') ? ar.confirmed : null);

  useEffect(() => {
    takeAuthRedirect(); // a confirmed sign-up: just ask them to log in
  }, []);

  // Signed in with finished onboarding → Home; a brand-new learner → straight to the placement test.
  const go = (onboarded: boolean) => nav(onboarded ? '/home' : '/placement', { replace: true });
  const switchMode = (m: Mode) => {
    setMode(m);
    setError(null);
    setInfo(null);
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      if (mode === 'login') go(await account.login(email, password));
      else if (mode === 'signup') {
        const r = await account.register(name, email, password);
        if (r === 'confirm') {
          setInfo(ar.confirmEmail);
          setMode('login');
        } else go(state.profile.onboarded);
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

  const title = mode === 'signup' ? ar.createAccount : mode === 'forgot' ? ar.forgot : ar.welcomeBack;
  const sub = mode === 'signup' ? ar.createAccountSub : mode === 'forgot' ? ar.forgotSub : ar.welcomeBackSub;
  return (
    <form className="screen has-foot2" onSubmit={submit} noValidate>
      <div className="hero" style={{ borderRadius: '0 0 36px 36px', height: 280, position: 'relative', overflow: 'hidden', flex: 'none' }}>
        <div style={{ position: 'absolute', width: 220, height: 220, borderRadius: '50%', background: 'var(--accent)', left: -50, top: 90 }} />
        <Mascot style={{ position: 'absolute', left: 26, bottom: -70, height: 300 }} />
        <Link className="ib" to={back} aria-label={ar.back} style={{ position: 'absolute', right: 20, top: 52, background: 'var(--heroOverlaySoft)', color: 'var(--onHero)' }}>
          <Icon name="back" />
        </Link>
        <div style={{ position: 'absolute', right: 24, top: 116, width: 190, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h1 className="d" style={{ fontSize: 26, fontWeight: 800, lineHeight: 1.3 }}>{title}</h1>
          <p style={{ fontSize: 14, lineHeight: 1.7, color: 'var(--onHeroMuted)' }}>{sub}</p>
        </div>
      </div>

      <div className="body" style={{ gap: 16, paddingTop: 20 }}>
        {mode !== 'forgot' && (
          <div className="card" style={{ display: 'flex', borderRadius: 999, padding: 4 }} role="tablist">
            {(['login', 'signup'] as const).map((m) => (
              <button key={m} type="button" role="tab" aria-selected={mode === m} className="chip" onClick={() => switchMode(m)}
                style={{ flex: 1, justifyContent: 'center', cursor: 'pointer', minHeight: 44, background: mode === m ? 'var(--primary)' : 'transparent', color: mode === m ? 'var(--onPrimary)' : 'var(--text)' }}>
                {m === 'login' ? ar.login : ar.signup}
              </button>
            ))}
          </div>
        )}
        {mode === 'signup' && (
          <label className="label">
            <span className="d">{ar.yourName}</span>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" maxLength={30} placeholder={ar.namePlaceholder} />
          </label>
        )}
        <label className="label">
          <span className="d">{ar.email}</span>
          <input className="input en" dir="ltr" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" placeholder="name@example.com" style={{ textAlign: 'right' }} />
        </label>
        {mode !== 'forgot' && (
          <PasswordField label={ar.password} value={password} onChange={setPassword} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} hint={mode === 'signup' ? ar.passwordHint : undefined} />
        )}
        {mode === 'login' && (
          <button type="button" className="link-btn" style={{ alignSelf: 'flex-start', padding: '0 4px', fontSize: 13 }} onClick={() => switchMode('forgot')}>{ar.forgot}</button>
        )}
        {error && <p className="error-text" role="alert" style={{ background: 'var(--alertBg)', borderRadius: 16, padding: '10px 14px' }}>{error}</p>}
        {info && <p role="status" style={{ background: 'var(--successBg)', color: 'var(--success)', borderRadius: 16, padding: '10px 14px', fontSize: 14, lineHeight: 1.6 }}>{info}</p>}
      </div>
      <Foot>
        <button className="btn btn-primary" type="submit" disabled={busy || !email || (mode !== 'forgot' && !password)}>
          {busy ? ar.loading : mode === 'login' ? ar.loginBtn : mode === 'signup' ? ar.signupBtn : ar.sendReset}
        </button>
        {mode === 'forgot' ? (
          <button type="button" className="btn btn-ghost" onClick={() => switchMode('login')}>{ar.login}</button>
        ) : !state.profile.onboarded ? (
          <Link className="btn btn-ghost" to="/placement">{ar.orContinue}</Link>
        ) : null}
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
        <PasswordField label={ar.newPassword} value={password} onChange={setPassword} autoComplete="new-password" hint={ar.passwordHint} />
        {msg && <p role="status" style={{ color: msg.ok ? 'var(--success)' : 'var(--alert)', fontSize: 14 }}>{msg.text}</p>}
      </div>
      <Foot>
        {msg?.ok ? <Link className="btn btn-primary" to="/auth">{ar.loginBtn}</Link> : <button className="btn btn-primary" type="submit" disabled={!token || password.length < 6}>{ar.savePassword}</button>}
      </Foot>
    </form>
  );
}
