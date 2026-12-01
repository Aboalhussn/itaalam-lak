import type { AppState } from './models';
import { dayDiff, dayKey, weekId } from './date';
import { liveStreak } from './gamification';
import { xpForWeek } from './gamification';

/** Supabase (free tier) via plain REST/RPC calls: no SDK needed. Without keys the board shows "not connected". */
export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export type BoardKind = 'week' | 'all' | 'streak';

export interface BoardRow {
  deviceId: string;
  name: string;
  /** XP, or days in a row for the streak board. */
  xp: number;
  best?: number;
  me: boolean;
  rank: number;
}

export const isConfigured = (c: Partial<SupabaseConfig> | null | undefined): c is SupabaseConfig => !!c?.url && !!c?.anonKey;

function headers(c: SupabaseConfig) {
  return { apikey: c.anonKey, Authorization: `Bearer ${c.anonKey}`, 'Content-Type': 'application/json' };
}

async function call<T>(c: SupabaseConfig, path: string, init: RequestInit, fetchImpl: typeof fetch = fetch): Promise<T> {
  const res = await fetchImpl(`${c.url.replace(/\/$/, '')}/rest/v1/${path}`, { ...init, headers: { ...headers(c), ...(init.headers ?? {}) } });
  if (!res.ok) throw new Error(`supabase ${res.status}`);
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

/** XP earned this week that the server has not seen yet. */
export function pendingSync(state: AppState, now: number): { week: string; xp: number; pending: number } | null {
  if (!state.profile.groupCode) return null;
  const week = weekId(dayKey(now));
  const xp = xpForWeek(state.progress, week);
  const pushed = state.sync.pushed[week] ?? 0;
  return { week, xp, pending: Math.max(0, xp - pushed) };
}

/** Push this week's XP and the app-open streak (idempotent). Returns the updated state. */
export async function pushScore(state: AppState, c: SupabaseConfig, now: number, fetchImpl?: typeof fetch): Promise<AppState> {
  const p = pendingSync(state, now);
  if (!p || !state.profile.groupCode) return state;
  let sync = state.sync;
  if (p.pending > 0 || sync.pushed[p.week] === undefined) {
    await call(c, 'rpc/upsert_score', {
      method: 'POST',
      body: JSON.stringify({ p_group: state.profile.groupCode, p_device: state.profile.deviceId, p_name: state.profile.name, p_week: p.week, p_xp: p.xp }),
    }, fetchImpl);
    sync = { ...sync, pushed: { ...sync.pushed, [p.week]: p.xp }, lastSyncAt: now };
  }
  const os = state.progress.openStreak;
  const key = `${os.lastDay}:${os.current}`;
  if (os.lastDay && sync.streakPushed !== key) {
    await call(c, 'rpc/upsert_member', {
      method: 'POST',
      body: JSON.stringify({ p_group: state.profile.groupCode, p_device: state.profile.deviceId, p_name: state.profile.name, p_streak: os.current, p_best: os.best, p_last_day: os.lastDay }),
    }, fetchImpl);
    sync = { ...sync, streakPushed: key, lastSyncAt: now };
  }
  return sync === state.sync ? state : { ...state, sync };
}

/** Friends ranked by days in a row they opened the app (a lapsed streak counts as 0). */
export async function fetchStreakBoard(state: AppState, c: SupabaseConfig, now: number, fetchImpl?: typeof fetch): Promise<BoardRow[]> {
  const code = state.profile.groupCode;
  if (!code) return [];
  const today = dayKey(now);
  const rows = await call<{ device_id: string; name: string; streak: number; best_streak: number; last_day: string }[]>(
    c,
    `members?select=device_id,name,streak,best_streak,last_day&group_code=eq.${encodeURIComponent(code)}`,
    { method: 'GET' },
    fetchImpl,
  );
  return (rows ?? [])
    .map((r) => {
      const live = dayDiff(r.last_day, today) <= 1 ? r.streak : 0;
      return { deviceId: r.device_id, name: r.name, xp: live, best: r.best_streak, me: r.device_id === state.profile.deviceId, rank: 0 };
    })
    .sort((a, b) => b.xp - a.xp || (b.best ?? 0) - (a.best ?? 0) || a.name.localeCompare(b.name))
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

export function fetchBoard(kind: BoardKind, state: AppState, c: SupabaseConfig, now: number, fetchImpl?: typeof fetch): Promise<BoardRow[]> {
  if (kind === 'streak') return fetchStreakBoard(state, c, now, fetchImpl);
  return kind === 'week' ? fetchWeekBoard(state, c, now, fetchImpl) : fetchAllTimeBoard(state, c, fetchImpl);
}

/** My own app-open streak as shown today. */
export const myOpenStreak = (state: AppState, now: number) => liveStreak(state.progress.openStreak, dayKey(now));

function rank(rows: { device_id: string; name: string; xp: number }[], me: string): BoardRow[] {
  return rows
    .map((r) => ({ deviceId: r.device_id, name: r.name, xp: Number(r.xp), me: r.device_id === me, rank: 0 }))
    .sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name))
    .map((r, i) => ({ ...r, rank: i + 1 }));
}

export async function fetchWeekBoard(state: AppState, c: SupabaseConfig, now: number, fetchImpl?: typeof fetch): Promise<BoardRow[]> {
  const code = state.profile.groupCode;
  if (!code) return [];
  const week = weekId(dayKey(now));
  const rows = await call<{ device_id: string; name: string; xp: number }[]>(
    c,
    `scores?select=device_id,name,xp&group_code=eq.${encodeURIComponent(code)}&week=eq.${week}&order=xp.desc`,
    { method: 'GET' },
    fetchImpl,
  );
  return rank(rows ?? [], state.profile.deviceId);
}

export async function fetchAllTimeBoard(state: AppState, c: SupabaseConfig, fetchImpl?: typeof fetch): Promise<BoardRow[]> {
  const code = state.profile.groupCode;
  if (!code) return [];
  const rows = await call<{ device_id: string; name: string; xp: number }[]>(c, 'rpc/group_totals', { method: 'POST', body: JSON.stringify({ p_group: code }) }, fetchImpl);
  return rank(rows ?? [], state.profile.deviceId);
}

export async function leaveGroupRemote(state: AppState, c: SupabaseConfig, fetchImpl?: typeof fetch): Promise<void> {
  if (!state.profile.groupCode) return;
  await call(c, 'rpc/leave_group', { method: 'POST', body: JSON.stringify({ p_group: state.profile.groupCode, p_device: state.profile.deviceId }) }, fetchImpl);
}

export function leaveGroup(state: AppState): AppState {
  return { ...state, profile: { ...state.profile, groupCode: null }, sync: { pushed: {}, lastSyncAt: state.sync.lastSyncAt } };
}
