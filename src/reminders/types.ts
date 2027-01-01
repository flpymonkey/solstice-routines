import type { RoutinePeriod } from '../types/routine';

export type ReminderPermission =
  | 'granted'
  | 'provisional'
  | 'denied'
  | 'default'
  | 'unsupported';

export interface ScheduledReminder {
  /** `${dateKey}:${period}` */
  id: string;
  dateKey: string;
  period: RoutinePeriod;
  fireAt: Date;
  title: string;
  body: string;
}

export interface ReminderPrefs {
  enabled: boolean;
  periods: Record<RoutinePeriod, boolean>;
  /** Browser permission prompt has been shown once (never nag). */
  webPrompted: boolean;
  /** iOS full (banner + sound) prompt offered once after provisional delivery. */
  fullPromptOffered: boolean;
}

export const DEFAULT_REMINDER_PREFS: ReminderPrefs = {
  enabled: true,
  periods: { morning: true, afternoon: true, evening: true },
  webPrompted: false,
  fullPromptOffered: false,
};

export interface ReminderBridge {
  isSupported: () => boolean;
  getPermission: () => Promise<ReminderPermission>;
  /**
   * On web this MUST be called synchronously from a user gesture handler.
   * `provisional` requests quiet iOS delivery without showing a prompt.
   */
  requestPermission: (options?: { provisional?: boolean }) => Promise<ReminderPermission>;
  /** Replace every scheduled reminder with this list. */
  schedule: (
    reminders: ScheduledReminder[],
    isStillDue: (reminder: ScheduledReminder) => boolean
  ) => Promise<void>;
  cancelAll: () => Promise<void>;
  /** Called with the routine period when the user taps a reminder. */
  addTapListener: (listener: (period: RoutinePeriod) => void) => () => void;
}
