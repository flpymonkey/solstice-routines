import type { RoutinePeriod } from '../types/routine';
import type {
  ReminderBridge,
  ReminderPermission,
  ScheduledReminder,
} from './types';

/**
 * Web reminders: browser Notification API + in-tab timers. Fires while the tab is
 * open (including background/minimised). A fully closed tab cannot be woken
 * without a push server.
 */

interface BrowserNotification {
  onclick: ((this: unknown, ev: unknown) => void) | null;
  close: () => void;
}

interface BrowserNotificationCtor {
  new (title: string, options?: { body?: string; icon?: string; tag?: string }): BrowserNotification;
  permission: 'default' | 'denied' | 'granted';
  requestPermission: () => Promise<'default' | 'denied' | 'granted'>;
}

function getCtor(): BrowserNotificationCtor | null {
  const g = globalThis as { Notification?: BrowserNotificationCtor };
  return typeof g.Notification === 'function' ? g.Notification : null;
}

const FIRED_KEY = 'reminders:fired:v1';
const MAX_LATE_MS = 30 * 60 * 1000;
const HORIZON_MS = 26 * 60 * 60 * 1000;

let timers: Array<ReturnType<typeof setTimeout>> = [];
const tapListeners = new Set<(period: RoutinePeriod) => void>();

function readFired(): string[] {
  try {
    const raw = globalThis.localStorage?.getItem(FIRED_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function markFired(id: string): void {
  try {
    const next = [...readFired().filter((x) => x !== id), id].slice(-40);
    globalThis.localStorage?.setItem(FIRED_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

function clearTimers(): void {
  timers.forEach((t) => clearTimeout(t));
  timers = [];
}

function mapPermission(p: 'default' | 'denied' | 'granted'): ReminderPermission {
  return p;
}

function fire(reminder: ScheduledReminder, isStillDue: (r: ScheduledReminder) => boolean): void {
  const Ctor = getCtor();
  if (!Ctor || Ctor.permission !== 'granted') return;
  if (Date.now() - reminder.fireAt.getTime() > MAX_LATE_MS) return;
  if (!isStillDue(reminder)) return;
  const scopedId = `${globalThis.location?.host ?? ''}:${reminder.id}`;
  if (readFired().includes(scopedId)) return;
  markFired(scopedId);
  try {
    const n = new Ctor(reminder.title, {
      body: reminder.body,
      icon: '/favicon.ico',
      tag: scopedId,
    });
    n.onclick = () => {
      try {
        (globalThis as { focus?: () => void }).focus?.();
      } catch {
        // ignore
      }
      tapListeners.forEach((listener) => listener(reminder.period));
      n.close();
    };
  } catch {
    // Some browsers (e.g. Android Chrome) only allow notifications via a service worker.
  }
}

export const reminderBridge: ReminderBridge = {
  isSupported: () => getCtor() !== null,

  getPermission: async () => {
    const Ctor = getCtor();
    return Ctor ? mapPermission(Ctor.permission) : 'unsupported';
  },

  requestPermission: (): Promise<ReminderPermission> => {
    const Ctor = getCtor();
    if (!Ctor) return Promise.resolve('unsupported');
    if (Ctor.permission !== 'default') return Promise.resolve(mapPermission(Ctor.permission));
    // Called synchronously inside the user's tap so browsers accept the prompt.
    try {
      return Ctor.requestPermission()
        .then(mapPermission)
        .catch(() => mapPermission(Ctor.permission));
    } catch {
      return Promise.resolve(mapPermission(Ctor.permission));
    }
  },

  schedule: async (reminders, isStillDue) => {
    clearTimers();
    const now = Date.now();
    for (const reminder of reminders) {
      const delay = reminder.fireAt.getTime() - now;
      if (delay < 0 || delay > HORIZON_MS) continue;
      timers.push(setTimeout(() => fire(reminder, isStillDue), delay));
    }
  },

  cancelAll: async () => {
    clearTimers();
  },

  addTapListener: (listener) => {
    tapListeners.add(listener);
    return () => {
      tapListeners.delete(listener);
    };
  },
};
