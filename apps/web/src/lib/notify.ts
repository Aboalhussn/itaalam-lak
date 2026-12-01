import { dayKey, minutesOfDay, nextTimeOfDay, type AppState } from '@itaalam/core';
import ar from '@itaalam/i18n';

const KEY = 'itaalam.lastReminder';
let timer: number | undefined;

export async function askNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  return (await Notification.requestPermission()) === 'granted';
}

async function show() {
  const opts: NotificationOptions = { body: ar.reminderBody, icon: 'icons/icon-192.png', tag: 'daily-reminder', lang: 'ar', dir: 'rtl' };
  const reg = await navigator.serviceWorker?.getRegistration();
  if (reg) await reg.showNotification(ar.reminderTitle, opts);
  else new Notification(ar.reminderTitle, opts);
}

/**
 * Web reminders are best effort: browsers cannot wake a closed PWA without a push server,
 * so we remind while the app is open (or on the next launch after the chosen time).
 */
export function scheduleWebReminder(state: AppState) {
  window.clearTimeout(timer);
  if (!state.profile.reminderOn || !('Notification' in window) || Notification.permission !== 'granted') return;
  const now = Date.now();
  const today = dayKey(now);
  const done = state.session?.date === today && state.session.done;
  const [h = 7, m = 0] = state.profile.reminderTime.split(':').map(Number);
  let last: string | null = null;
  try {
    last = localStorage.getItem(KEY);
  } catch {
    /* storage blocked */
  }
  if (!done && last !== today && minutesOfDay(now) >= h * 60 + m) {
    try {
      localStorage.setItem(KEY, today);
    } catch {
      /* ignore */
    }
    void show();
  }
  const wait = Math.min(nextTimeOfDay(state.profile.reminderTime, now) - now, 2 ** 31 - 1);
  timer = window.setTimeout(() => scheduleWebReminder(state), wait + 1000);
}
