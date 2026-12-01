import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createInitialState, loadState, saveState, type AppState, type Catalog } from '@itaalam/core';
import { catalog } from '@itaalam/content';
import { DexieStorage } from './storage';
import { applyThemePref } from './theme';

export const storage = new DexieStorage();

interface Ctx {
  state: AppState;
  catalog: Catalog;
  /** Apply a change. `touch` (default) marks the state as changed for cloud sync. */
  update: (f: (s: AppState) => AppState, touch?: boolean) => void;
  replace: (s: AppState) => void;
}

const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const saving = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    loadState(storage, Date.now())
      .then((s) => setState(s ?? createInitialState(Date.now())))
      .catch((e: Error) => {
        setError(e);
        setState(createInitialState(Date.now()));
      });
  }, []);

  useEffect(() => {
    if (!state) return;
    applyThemePref(state.settings.theme);
    // Save every change right away (writes are serialised) so progress survives a reload mid-lesson.
    saving.current = saving.current.then(() => saveState(storage, state)).catch((e) => console.warn('save failed', e));
  }, [state]);

  // Flush on tab hide so progress is saved after every step.
  useEffect(() => {
    const flush = () => state && void saveState(storage, state);
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flush);
    };
  }, [state]);

  const update = useCallback(
    (f: (s: AppState) => AppState, touch = true) =>
      setState((s) => {
        if (!s) return s;
        const n = f(s);
        return n === s || !touch ? n : { ...n, updatedAt: Date.now() };
      }),
    [],
  );
  const replace = useCallback((s: AppState) => setState(s), []);
  const value = useMemo(() => (state ? { state, catalog, update, replace } : null), [state, update, replace]);
  if (error) console.warn('state load failed', error);
  if (!value) return <>{fallback}</>;
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp(): Ctx {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp outside provider');
  return c;
}
