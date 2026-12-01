import type { AppState } from './models';
import { dayKey, weekId } from './date';
import { xpForWeek } from './gamification';

/** Supabase (free tier) via plain REST/RPC calls: no SDK needed. Without keys the board shows "not connected". */
export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export interface BoardRow {
  deviceId: string;
  name: string;
  xp: number;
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

/** Push this week's XP (idempotent, server keeps the max). Returns the updated state. */
export async function pushScore(state: AppState, c: SupabaseConfig, now: number, fetchImpl?: typeof fetch): Promise<AppState> {
  const p = pendingSync(state, now);
  if (!p || !state.profile.groupCode) return state;
  if (p.pending === 0 && state.sync.pushed[p.week] !== undefined) return state;
  await call(c, 'rpc/upsert_score', {
    method: 'POST',
    body: JSON.stringify({ p_group: state.profile.groupCode, p_device: state.profile.deviceId, p_name: state.profile.name, p_week: p.week, p_xp: p.xp }),
  }, fetchImpl);
  return { ...state, sync: { pushed: { ...state.sync.pushed, [p.week]: p.xp }, lastSyncAt: now } };
}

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
