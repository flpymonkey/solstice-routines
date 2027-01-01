import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { RoutinePeriod } from '../types/routine';
import type { ReminderBridge, ReminderPermission } from './types';

/**
 * iOS/Android reminders: locally scheduled notifications (no server). They fire
 * even when the app is closed. iOS starts with provisional (quiet) delivery.
 */

const ANDROID_CHANNEL = 'routine-reminders';
let channelReady = false;

// When the app is already open, don't interrupt with a banner.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android' || channelReady) return;
  try {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL, {
      name: 'Routine reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    channelReady = true;
  } catch {
    // ignore
  }
}

function mapStatus(res: Notifications.NotificationPermissionsStatus): ReminderPermission {
  if (res.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) {
    return 'provisional';
  }
  if (res.granted || res.status === 'granted') return 'granted';
  if (res.status === 'denied') return 'denied';
  return 'default';
}

function isPeriod(value: unknown): value is RoutinePeriod {
  return value === 'morning' || value === 'afternoon' || value === 'evening';
}

export const reminderBridge: ReminderBridge = {
  isSupported: () => true,

  getPermission: async () => {
    try {
      return mapStatus(await Notifications.getPermissionsAsync());
    } catch {
      return 'unsupported';
    }
  },

  requestPermission: async (options) => {
    try {
      const res = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowSound: true,
          allowBadge: false,
          allowProvisional: !!options?.provisional,
        },
      });
      return mapStatus(res);
    } catch {
      return 'unsupported';
    }
  },

  schedule: async (reminders) => {
    try {
      await ensureChannel();
      await Notifications.cancelAllScheduledNotificationsAsync();
      for (const reminder of reminders) {
        await Notifications.scheduleNotificationAsync({
          identifier: reminder.id,
          content: {
            title: reminder.title,
            body: reminder.body,
            sound: true,
            data: { period: reminder.period },
          },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: reminder.fireAt,
            ...(Platform.OS === 'android' ? { channelId: ANDROID_CHANNEL } : {}),
          },
        });
      }
    } catch {
      // Scheduling failures are non-fatal.
    }
  },

  cancelAll: async () => {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch {
      // ignore
    }
  },

  addTapListener: (listener) => {
    const handle = (response: Notifications.NotificationResponse | null): void => {
      const period = response?.notification.request.content.data?.period;
      if (isPeriod(period)) listener(period);
    };
    void Notifications.getLastNotificationResponseAsync()
      .then(handle)
      .catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(handle);
    return () => sub.remove();
  },
};
