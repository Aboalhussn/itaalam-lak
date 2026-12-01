import { isConfigured, pushScore, type AppState, type SupabaseConfig } from '@itaalam/core';

/** Supabase keys come from the build env; without them the leaderboard shows "not connected". */
export const supabase: SupabaseConfig | null = (() => {
  const c = { url: import.meta.env.VITE_SUPABASE_URL as string | undefined, anonKey: import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined };
  return isConfigured(c) ? c : null;
})();

/** Push queued weekly XP when online. Failures are silent: the queue is retried later. */
export async function syncNow(state: AppState, apply: (f: (s: AppState) => AppState, touch?: boolean) => void) {
  if (!supabase || !state.profile.groupCode || !navigator.onLine) return;
  try {
    const next = await pushScore(state, supabase, Date.now());
    if (next !== state) apply((s) => ({ ...s, sync: next.sync }), false);
  } catch {
    /* stays queued */
  }
}
