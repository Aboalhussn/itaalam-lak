import { Alert } from 'react-native';
import ar from '@itaalam/i18n';
import { storage } from './store';

const KEY = 'itaalam.lastCrash';
type Handler = (error: Error, isFatal?: boolean) => void;
interface ErrorUtilsT {
  getGlobalHandler(): Handler;
  setGlobalHandler(h: Handler): void;
}

/** Keep the last fatal JS error so it can be shown (and screenshotted) on the next launch. */
export function installCrashRecorder() {
  const EU = (globalThis as unknown as { ErrorUtils?: ErrorUtilsT }).ErrorUtils;
  if (!EU) return;
  const prev = EU.getGlobalHandler();
  EU.setGlobalHandler((error, isFatal) => {
    const text = `${new Date().toISOString()}\n${error?.name ?? 'Error'}: ${error?.message ?? String(error)}\n${(error?.stack ?? '').split('\n').slice(0, 6).join('\n')}`;
    void storage.set(KEY, text).finally(() => prev(error, isFatal));
  });
}

export async function showLastCrash() {
  const text = await storage.get(KEY).catch(() => null);
  if (!text) return;
  await storage.remove(KEY);
  Alert.alert(ar.lastCrash, text);
}
