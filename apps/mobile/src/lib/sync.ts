import * as Network from 'expo-network';
import { isConfigured, pushScore, type AppState, type SupabaseConfig } from '@itaalam/core';

export const supabase: SupabaseConfig | null = (() => {
  const c = { url: process.env.EXPO_PUBLIC_SUPABASE_URL, anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY };
  return isConfigured(c) ? c : null;
})();

/** Push queued weekly XP when online; on failure it stays queued for next time. */
export async function syncNow(state: AppState, apply: (f: (s: AppState) => AppState, touch?: boolean) => void) {
  if (!supabase || !state.profile.groupCode) return;
  try {
    const net = await Network.getNetworkStateAsync();
    if (net.isConnected === false) return;
    const next = await pushScore(state, supabase, Date.now());
    if (next !== state) apply((s) => ({ ...s, sync: next.sync }), false);
  } catch {
    /* queued */
  }
}
