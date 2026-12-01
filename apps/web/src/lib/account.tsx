import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AuthError,
  SESSION_KEY,
  freshSession,
  requestPasswordReset,
  signIn,
  signOut,
  signUp,
  syncProgress,
  updatePassword,
  type Session,
  type AppState as AppStateT,
} from '@itaalam/core';
import { storage, useApp } from './store';
import { supabase } from './sync';

type Status = 'idle' | 'syncing' | 'synced' | 'error';
interface AccountCtx {
  available: boolean;
  session: Session | null;
  status: Status;
  /** Resolves to whether the (possibly downloaded) progress has finished onboarding. */
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string) => Promise<'ok' | 'confirm'>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  setNewPassword: (token: string, password: string) => Promise<void>;
  syncNow: () => Promise<void>;
}
const Ctx = createContext<AccountCtx | null>(null);

/** Where Supabase email links (confirm, reset) send the learner back to. */
export const redirectUrl = () => `${window.location.origin}${import.meta.env.BASE_URL}`;

export function AccountProvider({ children }: { children: ReactNode }) {
  const { state, replace, update } = useApp();
  const [session, setSession] = useState<Session | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const stateRef = useRef(state);
  stateRef.current = state;
  const busy = useRef(false);

  const save = useCallback(async (s: Session | null) => {
    setSession(s);
    if (s) await storage.set(SESSION_KEY, JSON.stringify(s));
    else await storage.remove(SESSION_KEY);
  }, []);

  useEffect(() => {
    void storage.get(SESSION_KEY).then((raw) => raw && setSession(JSON.parse(raw) as Session));
  }, []);

  const run = useCallback(
    async (s: Session, mode: 'login' | 'signup' | 'auto'): Promise<AppStateT | null> => {
      if (!supabase || busy.current) return null;
      busy.current = true;
      setStatus('syncing');
      try {
        const fresh = await freshSession(supabase, s, Date.now());
        if (fresh !== s) await save(fresh);
        const r = await syncProgress(supabase, fresh, stateRef.current, mode, Date.now());
        if (r.pulled) replace(r.state);
        else update(() => r.state, false);
        setStatus('synced');
        return r.state;
      } catch (e) {
        setStatus('error');
        if (e instanceof AuthError && e.code === 'invalid') await save(null);
      } finally {
        busy.current = false;
      }
      return null;
    },
    [replace, update, save],
  );

  // Background sync: after changes settle, on launch and when back online.
  useEffect(() => {
    if (!session || !navigator.onLine) return;
    const t = window.setTimeout(() => void run(session, 'auto'), 4000);
    return () => window.clearTimeout(t);
  }, [session, state.updatedAt, run]);
  useEffect(() => {
    const on = () => session && void run(session, 'auto');
    window.addEventListener('online', on);
    return () => window.removeEventListener('online', on);
  }, [session, run]);

  const value = useMemo<AccountCtx>(
    () => ({
      available: !!supabase,
      session,
      status,
      login: async (email, password) => {
        if (!supabase) throw new AuthError('unknown');
        const s = await signIn(supabase, email, password, Date.now());
        await save(s);
        const synced = await run(s, 'login');
        return (synced ?? stateRef.current).profile.onboarded;
      },
      register: async (name, email, password) => {
        if (!supabase) throw new AuthError('unknown');
        const s = await signUp(supabase, email, password, name, Date.now(), undefined, redirectUrl());
        if (!s) return 'confirm';
        await save(s);
        await run(s, 'signup');
        return 'ok';
      },
      logout: async () => {
        if (supabase && session) await signOut(supabase, session);
        await save(null);
        setStatus('idle');
      },
      resetPassword: async (email) => {
        if (!supabase) throw new AuthError('unknown');
        await requestPasswordReset(supabase, email, undefined, redirectUrl());
      },
      setNewPassword: async (token, password) => {
        if (!supabase) throw new AuthError('unknown');
        await updatePassword(supabase, token, password);
      },
      syncNow: async () => {
        if (session) await run(session, 'auto');
      },
    }),
    [session, status, run, save],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAccount() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAccount outside provider');
  return c;
}

/**
 * Supabase email links come back as `#access_token=…&type=recovery|signup`, which would clash with the hash router.
 * Move them aside before the router starts.
 */
export function captureAuthRedirect() {
  const h = window.location.hash;
  if (!h.includes('access_token=')) return;
  const p = new URLSearchParams(h.slice(1));
  try {
    sessionStorage.setItem('itaalam.authRedirect', JSON.stringify(Object.fromEntries(p.entries())));
  } catch {
    /* ignore */
  }
  window.location.hash = p.get('type') === 'recovery' ? '#/reset-password' : '#/auth?confirmed=1';
}

export function takeAuthRedirect(): Record<string, string> | null {
  try {
    const raw = sessionStorage.getItem('itaalam.authRedirect');
    sessionStorage.removeItem('itaalam.authRedirect');
    return raw ? (JSON.parse(raw) as Record<string, string>) : null;
  } catch {
    return null;
  }
}
