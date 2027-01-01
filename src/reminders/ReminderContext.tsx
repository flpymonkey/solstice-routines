import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';
import { useBrand } from '../brand';
import { useRoutines } from '../state/RoutineContext';
import { readLocalJSON, writeLocalJSON } from '../state/localStore';
import type { RoutinePeriod } from '../types/routine';
import { buildReminderPlan } from './plan';
import { reminderBridge } from './reminderBridge';
import {
  DEFAULT_REMINDER_PREFS,
  type ReminderPermission,
  type ReminderPrefs,
  type ScheduledReminder,
} from './types';

export interface ReminderContextValue {
  prefs: ReminderPrefs;
  permission: ReminderPermission;
  supported: boolean;
  /** Reminders will actually be delivered (enabled + permission). */
  active: boolean;
  setEnabled: (enabled: boolean) => void;
  togglePeriod: (period: RoutinePeriod) => void;
  /**
   * Call from a user tap (check-off, Begin, Settings). On web this shows the
   * browser prompt once; afterwards it's a no-op so we never nag.
   */
  promptFromGesture: (force?: boolean) => void;
}

const ReminderContext = createContext<ReminderContextValue | null>(null);

export function ReminderProvider({ children }: { children: React.ReactNode }): React.ReactElement {
  const brand = useBrand();
  const {
    routines,
    todayDateKey,
    todayCheckin,
    streak,
    pendingCelebration,
    setActivePeriod,
  } = useRoutines();

  const storageKey = `${brand.meta.id}:reminders:v1`;
  const [prefs, setPrefs] = useState<ReminderPrefs>(DEFAULT_REMINDER_PREFS);
  const [hydrated, setHydrated] = useState<boolean>(false);
  const [permission, setPermission] = useState<ReminderPermission>('default');
  const supported = reminderBridge.isSupported();

  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const permissionRef = useRef(permission);
  permissionRef.current = permission;
  const todayRef = useRef({ todayDateKey, completed: todayCheckin.completedPeriods });
  todayRef.current = { todayDateKey, completed: todayCheckin.completedPeriods };

  const updatePrefs = useCallback(
    (updater: (prev: ReminderPrefs) => ReminderPrefs) => {
      setPrefs((prev) => {
        const next = updater(prev);
        void writeLocalJSON(storageKey, next);
        return next;
      });
    },
    [storageKey]
  );

  // Hydrate prefs + current permission; on iOS quietly opt into provisional delivery.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const stored = await readLocalJSON<Partial<ReminderPrefs>>(storageKey);
      const merged: ReminderPrefs = {
        ...DEFAULT_REMINDER_PREFS,
        ...(stored ?? {}),
        periods: { ...DEFAULT_REMINDER_PREFS.periods, ...(stored?.periods ?? {}) },
      };
      let perm = await reminderBridge.getPermission();
      if (Platform.OS !== 'web' && merged.enabled && perm === 'default') {
        perm = await reminderBridge.requestPermission({ provisional: true });
      }
      if (cancelled) return;
      setPrefs(merged);
      setPermission(perm);
      setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  // Tapping a reminder opens the app on that routine.
  useEffect(() => reminderBridge.addTapListener((period) => setActivePeriod(period)), [setActivePeriod]);

  const active =
    prefs.enabled && (permission === 'granted' || permission === 'provisional');

  // (Re)build the schedule whenever anything that affects it changes.
  useEffect(() => {
    if (!hydrated) return;
    const id = setTimeout(() => {
      if (!active) {
        void reminderBridge.cancelAll();
        return;
      }
      const plan = buildReminderPlan({
        routines,
        todayDateKey,
        todayCheckin,
        prefs,
        streak: streak.current,
        copy: brand.copy.reminders,
        stepsNounSingular: brand.copy.stepsNounSingular,
        stepsNounPlural: brand.copy.stepsNounPlural,
      });
      const isStillDue = (r: ScheduledReminder): boolean => {
        const p = prefsRef.current;
        if (!p.enabled || !p.periods[r.period]) return false;
        const t = todayRef.current;
        return !(r.dateKey === t.todayDateKey && t.completed.includes(r.period));
      };
      void reminderBridge.schedule(plan, isStillDue);
    }, 700);
    return () => clearTimeout(id);
    // todayCheckin.completedHabitIds affects remaining-step copy for today.
  }, [
    hydrated,
    active,
    prefs,
    routines,
    todayDateKey,
    todayCheckin,
    streak.current,
    brand,
  ]);

  // iOS: after the first celebration is dismissed, offer full banners + sound once.
  const hadCelebrationRef = useRef<boolean>(false);
  useEffect(() => {
    if (pendingCelebration) {
      hadCelebrationRef.current = true;
      return;
    }
    if (!hadCelebrationRef.current) return;
    hadCelebrationRef.current = false;
    if (
      Platform.OS === 'web' ||
      permissionRef.current !== 'provisional' ||
      prefsRef.current.fullPromptOffered ||
      !prefsRef.current.enabled
    ) {
      return;
    }
    updatePrefs((prev) => ({ ...prev, fullPromptOffered: true }));
    const id = setTimeout(() => {
      void reminderBridge.requestPermission({ provisional: false }).then(setPermission);
    }, 900);
    return () => clearTimeout(id);
  }, [pendingCelebration, updatePrefs]);

  const promptFromGesture = useCallback(
    (force = false) => {
      if (!supported) return;
      const p = prefsRef.current;
      if (!p.enabled) return;
      if (permissionRef.current !== 'default') return;
      if (Platform.OS === 'web') {
        if (p.webPrompted && !force) return;
        // Must run synchronously inside the tap handler.
        const request = reminderBridge.requestPermission();
        updatePrefs((prev) => ({ ...prev, webPrompted: true }));
        void request.then(setPermission);
      } else {
        void reminderBridge.requestPermission({ provisional: false }).then(setPermission);
      }
    },
    [supported, updatePrefs]
  );

  const setEnabled = useCallback(
    (enabled: boolean) => {
      updatePrefs((prev) => ({ ...prev, enabled }));
      if (enabled && permissionRef.current === 'default') {
        // Toggle is itself a user gesture.
        prefsRef.current = { ...prefsRef.current, enabled: true };
        promptFromGesture(true);
      }
    },
    [promptFromGesture, updatePrefs]
  );

  const togglePeriod = useCallback(
    (period: RoutinePeriod) => {
      updatePrefs((prev) => ({
        ...prev,
        periods: { ...prev.periods, [period]: !prev.periods[period] },
      }));
    },
    [updatePrefs]
  );

  const value = useMemo<ReminderContextValue>(
    () => ({
      prefs,
      permission,
      supported,
      active,
      setEnabled,
      togglePeriod,
      promptFromGesture,
    }),
    [prefs, permission, supported, active, setEnabled, togglePeriod, promptFromGesture]
  );

  return <ReminderContext.Provider value={value}>{children}</ReminderContext.Provider>;
}

export function useReminders(): ReminderContextValue {
  const ctx = useContext(ReminderContext);
  if (!ctx) throw new Error('useReminders must be used within a ReminderProvider');
  return ctx;
}
