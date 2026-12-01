import { AppState as RNAppState, Platform } from 'react-native';
import * as TaskManager from 'expo-task-manager';
import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import { getAppIconName, setAlternateAppIcon, supportsAlternateIcons } from 'expo-alternate-app-icons';
import ar from '@itaalam/i18n';
import { dayKey, daysAway, iconState, loadState, sunsetWarningAt, type AppState, type IconState } from '@itaalam/core';
import { SqliteStorage } from './storage';

/**
 * Android app icon that follows days away (assets/brand/icon-states).
 * `sunrise` is the default launcher icon; sunset / moon / sleep are activity-alias icons from
 * expo-alternate-app-icons (names are PascalCased by its config plugin).
 *
 * Switching an alias makes Android restart the activity, so we only switch:
 *  - when the app goes to the background (AppState 'background'), and
 *  - from a WorkManager task (expo-background-task) about every 12 h.
 * Never while the app is in the foreground.
 */
const ALIAS: Record<IconState, string | null> = { sunrise: null, sunset: 'Sunset', moon: 'Moon', sleep: 'Sleep' };
export const ICON_TASK = 'itaalam-app-icon';
const SUNSET_ID = 'sunset-warning';

export function desiredIcon(state: AppState, now = Date.now()): IconState {
  if (!state.settings.dynamicIcon) return 'sunrise';
  return iconState(daysAway(state.progress, dayKey(now)));
}

/** Switch the launcher icon if it differs. Never while the app is on screen (Android would close it). */
export async function syncAppIcon(state: AppState, now = Date.now()): Promise<IconState | null> {
  if (Platform.OS !== 'android' || !supportsAlternateIcons) return null;
  if (RNAppState.currentState === 'active') return null;
  const want = desiredIcon(state, now);
  const current = getAppIconName(); // null = default (sunrise)
  if ((current ?? null) === ALIAS[want]) return null;
  await setAlternateAppIcon(ALIAS[want]);
  return want;
}

/** One local notification on the evening before the icon turns to sunset (day 1 with no lesson). */
export async function scheduleSunsetWarning(state: AppState, now = Date.now()) {
  await Notifications.cancelScheduledNotificationAsync(SUNSET_ID).catch(() => {});
  if (!state.profile.onboarded || !state.profile.reminderOn) return;
  const at = sunsetWarningAt(state.progress, now);
  if (!at) return;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;
  await Notifications.scheduleNotificationAsync({
    identifier: SUNSET_ID,
    content: { title: ar.reminderTitle, body: ar.sunsetWarning },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(at), channelId: 'reminders' },
  });
}

/** Everything that should happen when the app leaves the foreground. */
export async function onBackground(state: AppState) {
  await Promise.allSettled([syncAppIcon(state), scheduleSunsetWarning(state)]);
}

/**
 * Android also reports 'background' while a system window is on top of the app (permission prompt,
 * file picker, share sheet, speech dialog). Switching the icon then would close the app under the user,
 * so wait until the app has really been left for a while; coming back cancels it.
 */
export const ICON_SWITCH_DELAY_MS = 60_000;
let pending: ReturnType<typeof setTimeout> | null = null;
export function scheduleIconSync(getState: () => AppState) {
  cancelIconSync();
  void scheduleSunsetWarning(getState()).catch(() => {});
  pending = setTimeout(() => {
    pending = null;
    if (RNAppState.currentState !== 'active') void syncAppIcon(getState()).catch(() => {});
  }, ICON_SWITCH_DELAY_MS);
}
export function cancelIconSync() {
  if (pending) clearTimeout(pending);
  pending = null;
}

// WorkManager job: runs headless, so it reads the saved state itself. If the OS skips runs,
// the next background transition of the app does the same work.
TaskManager.defineTask(ICON_TASK, async () => {
  try {
    const state = await loadState(new SqliteStorage(), Date.now());
    // WorkManager can run this while the app is open (e.g. right after it is registered): only the
    // notification is refreshed then; the icon waits for the app to be left.
    if (state) await onBackground(state);
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function registerIconTask() {
  if (Platform.OS !== 'android') return;
  const status = await BackgroundTask.getStatusAsync();
  if (status === BackgroundTask.BackgroundTaskStatus.Restricted) return;
  if (!(await TaskManager.isTaskRegisteredAsync(ICON_TASK))) {
    await BackgroundTask.registerTaskAsync(ICON_TASK, { minimumInterval: 12 * 60 });
  }
}
