import type { AppState } from './models';
import type { SupabaseConfig } from './leaderboard';
import { migrate } from './storage';

/**
 * Optional accounts: Supabase Auth (email + password) over plain REST, plus cloud copy of the whole AppState.
 * The app keeps working offline and without an account; signing in only adds backup + the same progress on web and phone.
 */
export interface Session {
  accessToken: string;
  refreshToken: string;
  expiresAt: number; // ms
  userId: string;
  email: string;
  name: string;
}

export const SESSION_KEY = 'itaalam.session.v1';

export type AuthErrorCode = 'invalid' | 'exists' | 'weak' | 'email' | 'confirm' | 'network' | 'rate' | 'unknown';
export class AuthError extends Error {
  constructor(public code: AuthErrorCode, message: string = code) {
    super(message);
  }
}

interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: { id: string; email: string; user_metadata?: { name?: string } };
}

function toSession(t: TokenResponse, now: number): Session {
  return {
    accessToken: t.access_token,
    refreshToken: t.refresh_token,
    expiresAt: now + t.expires_in * 1000,
    userId: t.user.id,
    email: t.user.email,
    name: t.user.user_metadata?.name ?? '',
  };
}

function mapError(status: number, body: { error_code?: string; code?: string | number; msg?: string; message?: string; error_description?: string; error?: string }): AuthError {
  const code = String(body.error_code ?? body.code ?? body.error ?? '');
  const msg = `${body.msg ?? body.message ?? body.error_description ?? ''}`.toLowerCase();
  if (status === 429 || code.includes('rate')) return new AuthError('rate');
  if (code === 'email_not_confirmed' || msg.includes('not confirmed')) return new AuthError('confirm');
  if (code === 'user_already_exists' || code === 'email_exists' || msg.includes('already registered')) return new AuthError('exists');
  if (code === 'weak_password' || msg.includes('password should')) return new AuthError('weak');
  if (code === 'validation_failed' || code === 'email_address_invalid' || msg.includes('email')) return msg.includes('invalid login') ? new AuthError('invalid') : new AuthError('email');
  if (code === 'invalid_credentials' || code === 'invalid_grant' || msg.includes('invalid login')) return new AuthError('invalid');
  return new AuthError('unknown', msg || code);
}

async function auth<T>(c: SupabaseConfig, path: string, body: unknown, f: typeof fetch = fetch, token?: string, method = 'POST'): Promise<T> {
  let res: Response;
  try {
    res = await f(`${c.url.replace(/\/$/, '')}/auth/v1/${path}`, {
      method,
      headers: { apikey: c.anonKey, 'Content-Type': 'application/json', Authorization: `Bearer ${token ?? c.anonKey}` },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new AuthError('network');
  }
  const text = await res.text();
  const json = text ? JSON.parse(text) : {};
  if (!res.ok) throw mapError(res.status, json);
  return json as T;
}

export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());

/** Sign up. Returns a session, or null when Supabase requires email confirmation first. */
export async function signUp(c: SupabaseConfig, email: string, password: string, name: string, now: number, f?: typeof fetch, redirectTo?: string): Promise<Session | null> {
  if (!validEmail(email)) throw new AuthError('email');
  if (password.length < 6) throw new AuthError('weak');
  const path = redirectTo ? `signup?redirect_to=${encodeURIComponent(redirectTo)}` : 'signup';
  const r = await auth<Partial<TokenResponse> & { id?: string; identities?: unknown[] }>(c, path, { email: email.trim(), password, data: { name: name.trim() } }, f);
  if (r.access_token && r.user) return toSession(r as TokenResponse, now);
  // Supabase hides "already registered" behind an empty identities list.
  if (Array.isArray(r.identities) && r.identities.length === 0) throw new AuthError('exists');
  return null;
}

export async function signIn(c: SupabaseConfig, email: string, password: string, now: number, f?: typeof fetch): Promise<Session> {
  if (!validEmail(email)) throw new AuthError('email');
  return toSession(await auth<TokenResponse>(c, 'token?grant_type=password', { email: email.trim(), password }, f), now);
}

export async function refreshSession(c: SupabaseConfig, s: Session, now: number, f?: typeof fetch): Promise<Session> {
  const r = await auth<TokenResponse>(c, 'token?grant_type=refresh_token', { refresh_token: s.refreshToken }, f);
  return { ...toSession(r, now), name: s.name || r.user.user_metadata?.name || '' };
}

/** A session that is valid for at least another minute (refreshing if needed). */
export async function freshSession(c: SupabaseConfig, s: Session, now: number, f?: typeof fetch): Promise<Session> {
  return s.expiresAt - now > 60_000 ? s : refreshSession(c, s, now, f);
}

export async function requestPasswordReset(c: SupabaseConfig, email: string, f?: typeof fetch, redirectTo?: string): Promise<void> {
  if (!validEmail(email)) throw new AuthError('email');
  const path = redirectTo ? `recover?redirect_to=${encodeURIComponent(redirectTo)}` : 'recover';
  await auth(c, path, { email: email.trim() }, f);
}

/** Set a new password with the access token from the recovery link. */
export async function updatePassword(c: SupabaseConfig, accessToken: string, password: string, f?: typeof fetch): Promise<void> {
  if (password.length < 6) throw new AuthError('weak');
  await auth(c, 'user', { password }, f, accessToken, 'PUT');
}

export async function signOut(c: SupabaseConfig, s: Session, f?: typeof fetch): Promise<void> {
  try {
    await auth(c, 'logout', undefined, f, s.accessToken);
  } catch {
    /* local sign-out still happens */
  }
}

/* ---------- Cloud progress ---------- */
interface RemoteRow {
  state: AppState;
  updated_at: number;
}

async function rest<T>(c: SupabaseConfig, s: Session, path: string, init: RequestInit, f: typeof fetch = fetch): Promise<T> {
  let res: Response;
  try {
    res = await f(`${c.url.replace(/\/$/, '')}/rest/v1/${path}`, {
      ...init,
      headers: { apikey: c.anonKey, Authorization: `Bearer ${s.accessToken}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
    });
  } catch {
    throw new AuthError('network');
  }
  if (res.status === 401) throw new AuthError('invalid');
  if (!res.ok) throw new AuthError('unknown', `rest ${res.status}`);
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

export async function pullProgress(c: SupabaseConfig, s: Session, now: number, f?: typeof fetch): Promise<{ state: AppState; updatedAt: number } | null> {
  const rows = await rest<RemoteRow[]>(c, s, `progress?select=state,updated_at&user_id=eq.${s.userId}`, { method: 'GET' }, f);
  const row = rows?.[0];
  return row ? { state: migrate(row.state, now), updatedAt: Number(row.updated_at) } : null;
}

export async function pushProgress(c: SupabaseConfig, s: Session, state: AppState, f?: typeof fetch): Promise<void> {
  // The in-progress lesson is device-local.
  const body = { user_id: s.userId, state: { ...state, session: null }, updated_at: state.updatedAt ?? 0, device: 'app' };
  await rest(c, s, 'progress?on_conflict=user_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(body) }, f);
}

/** The account owns the identity: leaderboard rows and lesson seeds use the user id from now on. */
export function adoptAccount(state: AppState, s: Session): AppState {
  return { ...state, profile: { ...state.profile, deviceId: s.userId, name: state.profile.name || s.name }, cloud: { syncedAt: state.cloud?.syncedAt ?? 0 } };
}

/**
 * Two-way sync.
 * - `mode: 'login'`: the account's copy wins if it exists (you get your progress on a new device); otherwise upload.
 * - `mode: 'signup'`: upload this device's progress.
 * - `mode: 'auto'`: newest change wins (by updatedAt), then upload if this device has unsynced changes.
 */
export async function syncProgress(
  c: SupabaseConfig,
  s: Session,
  local: AppState,
  mode: 'login' | 'signup' | 'auto',
  now: number,
  f?: typeof fetch,
): Promise<{ state: AppState; pulled: boolean }> {
  const remote = mode === 'signup' ? null : await pullProgress(c, s, now, f);
  const syncedAt = local.cloud?.syncedAt ?? 0;
  const localUpdated = local.updatedAt ?? 0;
  if (remote && (mode === 'login' || (remote.updatedAt > syncedAt && remote.updatedAt > localUpdated))) {
    const keepSession = local.session && local.session.date === remote.state.session?.date ? local.session : null;
    const merged = adoptAccount({ ...remote.state, session: keepSession, updatedAt: remote.updatedAt }, s);
    return { state: { ...merged, cloud: { syncedAt: remote.updatedAt } }, pulled: true };
  }
  const mine = adoptAccount(local, s);
  const stamp = mine.updatedAt ?? now;
  if (!remote || localUpdated > syncedAt || mode === 'signup') {
    await pushProgress(c, s, { ...mine, updatedAt: stamp }, f);
    return { state: { ...mine, updatedAt: stamp, cloud: { syncedAt: stamp } }, pulled: false };
  }
  return { state: mine, pulled: false };
}
