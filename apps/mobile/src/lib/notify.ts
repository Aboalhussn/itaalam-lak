import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import ar from '@itaalam/i18n';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

const ID = 'daily-reminder';

/** Schedule (or cancel) the daily local reminder at HH:MM. Returns false if permission is denied. */
export async function syncReminder(on: boolean, hhmm: string): Promise<boolean> {
  await Notifications.cancelScheduledNotificationAsync(ID).catch(() => {});
  if (!on) return true;
  let perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', { name: ar.morningReminder, importance: Notifications.AndroidImportance.DEFAULT });
  }
  const [hour = 7, minute = 0] = hhmm.split(':').map(Number);
  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: { title: ar.reminderTitle, body: ar.reminderBody },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: 'reminders' },
  });
  return true;
}
