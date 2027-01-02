import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const KEY = 'memora.reminder.v1';
const ID = 'daily-photo';

/** The hour of the daily reminder, or null when it is off. */
export async function getReminder(): Promise<number | null> {
  const saved = await AsyncStorage.getItem(KEY);
  return saved ? Number(saved) : null;
}

/** Sets one reminder a day on this phone. Throws if notifications are not allowed. */
export async function setReminder(hour: number | null): Promise<void> {
  // Loaded only when used, because Expo Go on Android complains as soon as it is imported.
  const Notifications = await import('expo-notifications');
  if (hour === null) {
    await Notifications.cancelScheduledNotificationAsync(ID);
    await AsyncStorage.removeItem(KEY);
    return;
  }

  // Android only shows its permission question once a channel exists.
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ID, {
      name: 'Daily reminder',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const { granted } = await Notifications.requestPermissionsAsync();
  if (!granted) throw new Error('Allow notifications for Memora in your phone settings first.');

  await Notifications.scheduleNotificationAsync({
    identifier: ID,
    content: { title: 'Your photo for today', body: 'Add one to your circle when you have a moment.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute: 0, channelId: ID },
  });
  await AsyncStorage.setItem(KEY, String(hour));
}
