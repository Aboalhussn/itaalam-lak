import type { AppState } from './models';
import { createInitialState } from './state';

/** Minimal async key-value storage. Web: Dexie (IndexedDB). Mobile: expo-sqlite. */
export interface Storage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export const STATE_KEY = 'itaalam.state.v1';

export class MemoryStorage implements Storage {
  private m = new Map<string, string>();
  async get(k: string) {
    return this.m.get(k) ?? null;
  }
  async set(k: string, v: string) {
    this.m.set(k, v);
  }
  async remove(k: string) {
    this.m.delete(k);
  }
}

/** Fill in fields added after a backup was written, so old files still load. */
export function migrate(raw: unknown, now: number): AppState {
  if (!raw || typeof raw !== 'object') throw new Error('invalid state');
  const r = raw as Partial<AppState>;
  if (!r.profile || typeof r.profile.deviceId !== 'string') throw new Error('invalid state');
  const base = createInitialState(now, r.profile.deviceId);
  return {
    ...base,
    ...r,
    version: 1,
    profile: { ...base.profile, ...r.profile },
    settings: { ...base.settings, ...(r.settings ?? {}) },
    cards: r.cards ?? {},
    custom: r.custom ?? {},
    progress: {
      ...base.progress,
      ...(r.progress ?? {}),
      streak: { ...base.progress.streak, ...(r.progress?.streak ?? {}) },
      openStreak: { ...base.progress.openStreak, ...(r.progress?.openStreak ?? {}) },
      quiz: { ...base.progress.quiz, ...(r.progress?.quiz ?? {}) },
      speech: { ...base.progress.speech, ...(r.progress?.speech ?? {}) },
      weekly: { ...base.progress.weekly, ...(r.progress?.weekly ?? {}) },
    },
    session: r.session ?? null,
    sync: { ...base.sync, ...(r.sync ?? {}) },
  };
}

export async function loadState(storage: Storage, now: number): Promise<AppState | null> {
  const raw = await storage.get(STATE_KEY);
  if (!raw) return null;
  try {
    return migrate(JSON.parse(raw), now);
  } catch {
    return null;
  }
}

export async function saveState(storage: Storage, state: AppState): Promise<void> {
  await storage.set(STATE_KEY, JSON.stringify(state));
}

export async function eraseState(storage: Storage): Promise<void> {
  await storage.remove(STATE_KEY);
}

export interface Backup {
  app: 'itaalam-lak';
  exportedAt: number;
  state: AppState;
}

export function exportBackup(state: AppState, now: number): string {
  const b: Backup = { app: 'itaalam-lak', exportedAt: now, state };
  return JSON.stringify(b, null, 2);
}

export function importBackup(json: string, now: number): AppState {
  const parsed = JSON.parse(json) as Partial<Backup>;
  if (parsed.app !== 'itaalam-lak' || !parsed.state) throw new Error('not an Itaalam Lak backup');
  return migrate(parsed.state, now);
}
