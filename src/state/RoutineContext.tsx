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
import * as Haptics from 'expo-haptics';
import type { User } from 'firebase/auth';
import { soundEngine } from '../audio';
import {
  createDefaultRoutines,
  getDefaultPeriodForTime,
  getLocalDateKey,
} from '../data/defaultRoutines';
import {
  isCloudSyncAvailable,
  loadUserCheckins,
  loadUserRoutines,
  saveAllUserRoutines,
  saveUserCheckin,
  saveUserRoutine,
  signInWithGoogle,
  signOutUser,
  subscribeAuthState,
} from '../firebase/client';
import {
  AmbientSoundKey,
  DailyCheckin,
  HabitItem,
  MoodKey,
  ROUTINE_PERIODS,
  RoutineConfig,
  RoutinePeriod,
} from '../types/routine';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

export interface AuthNotice {
  message: string;
  openUrl?: string;
  tone: 'info' | 'warning';
}

export interface NewHabitInput {
  id?: string;
  title: string;
  cue: string;
  durationMinutes: number;
  icon: HabitItem['icon'];
}

export type RoutineMetaPatch = Partial<
  Pick<RoutineConfig, 'title' | 'subtitle' | 'reminderTime' | 'ambientSound'>
>;

export type HabitPatch = Partial<Omit<HabitItem, 'id'>>;

export interface RemovedHabitResult {
  habit: HabitItem;
  index: number;
}

export interface RoutineContextValue {
  activePeriod: RoutinePeriod;
  setActivePeriod: (period: RoutinePeriod) => void;
  routines: Record<RoutinePeriod, RoutineConfig>;
  checkins: Record<string, DailyCheckin>;
  todayDateKey: string;
  todayCheckin: DailyCheckin;
  toggleHabitComplete: (period: RoutinePeriod, habitId: string) => void;
  completePeriodRitual: (
    period: RoutinePeriod,
    mood?: MoodKey | '',
    reflection?: string
  ) => void;
  updateTodayReflection: (mood?: MoodKey | '', reflection?: string) => void;
  updateRoutineMeta: (period: RoutinePeriod, patch: RoutineMetaPatch) => void;
  addHabit: (period: RoutinePeriod, habit: NewHabitInput) => HabitItem | null;
  updateHabit: (
    period: RoutinePeriod,
    habitId: string,
    patch: HabitPatch
  ) => void;
  removeHabit: (
    period: RoutinePeriod,
    habitId: string
  ) => RemovedHabitResult | null;
  restoreHabit: (
    period: RoutinePeriod,
    habit: HabitItem,
    index: number
  ) => void;
  reorderHabit: (
    period: RoutinePeriod,
    habitId: string,
    direction: 'up' | 'down'
  ) => void;
  resetRoutineToDefault: (period: RoutinePeriod) => void;
  user: User | null;
  cloudAvailable: boolean;
  syncStatus: SyncStatus;
  authNotice: AuthNotice | null;
  dismissAuthNotice: () => void;
  triggerSignInAndSync: () => Promise<void>;
  signOut: () => Promise<void>;
}

function createEmptyCheckin(dateKey: string): DailyCheckin {
  return {
    dateKey,
    completedHabitIds: [],
    completedPeriods: [],
    mood: '',
    reflection: '',
    updatedAt: new Date().toISOString(),
  };
}

function computeCompletedPeriods(
  completedHabitIds: string[],
  routines: Record<RoutinePeriod, RoutineConfig>
): RoutinePeriod[] {
  const completedSet = new Set(completedHabitIds);
  const done: RoutinePeriod[] = [];
  for (const period of ROUTINE_PERIODS) {
    const habits = routines[period].habits;
    if (habits.length > 0 && habits.every((habit) => completedSet.has(habit.id))) {
      done.push(period);
    }
  }
  return done;
}

function triggerHaptic(kind: 'light' | 'success'): void {
  if (Platform.OS === 'web') return;
  try {
    if (kind === 'success') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  } catch {
    // Gracefully ignore haptic errors on unsupported hardware
  }
}

function generateHabitId(period: RoutinePeriod): string {
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);
  return `${period}-${stamp}-${rand}`;
}

const RoutineContext = createContext<RoutineContextValue | null>(null);

export function RoutineProvider({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const todayDateKey = useMemo(() => getLocalDateKey(), []);

  const [activePeriod, setActivePeriodState] = useState<RoutinePeriod>(() =>
    getDefaultPeriodForTime()
  );
  const [routines, setRoutines] = useState<Record<RoutinePeriod, RoutineConfig>>(
    () => createDefaultRoutines()
  );
  const [checkins, setCheckins] = useState<Record<string, DailyCheckin>>(() => ({
    [todayDateKey]: createEmptyCheckin(todayDateKey),
  }));

  const [user, setUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [authNotice, setAuthNotice] = useState<AuthNotice | null>(null);

  const cloudAvailable = isCloudSyncAvailable();

  // Keep refs to latest state so async cloud sync callbacks never capture stale snapshots.
  const routinesRef = useRef(routines);
  routinesRef.current = routines;
  const checkinsRef = useRef(checkins);
  checkinsRef.current = checkins;
  const userRef = useRef<User | null>(user);
  userRef.current = user;
  const hasLocalEditsRef = useRef(false);
  const skipNextAutoHydrateRef = useRef(false);

  const todayCheckin = useMemo<DailyCheckin>(
    () => checkins[todayDateKey] ?? createEmptyCheckin(todayDateKey),
    [checkins, todayDateKey]
  );

  const persistRoutineIfSignedIn = useCallback(
    (nextRoutine: RoutineConfig) => {
      const currentUser = userRef.current;
      if (!currentUser) return;
      setSyncStatus('syncing');
      void saveUserRoutine(currentUser.uid, nextRoutine)
        .then(() => {
          setSyncStatus('synced');
        })
        .catch(() => {
          setSyncStatus('error');
        });
    },
    []
  );

  const persistCheckinIfSignedIn = useCallback(
    (nextCheckin: DailyCheckin) => {
      const currentUser = userRef.current;
      if (!currentUser) return;
      setSyncStatus('syncing');
      void saveUserCheckin(currentUser.uid, nextCheckin)
        .then(() => {
          setSyncStatus('synced');
        })
        .catch(() => {
          setSyncStatus('error');
        });
    },
    []
  );

  // Hydrate cloud routines and check-ins whenever Firebase Auth restores or changes a signed-in user.
  useEffect(() => {
    const unsubscribe = subscribeAuthState((nextUser) => {
      setUser(nextUser);
      userRef.current = nextUser;

      if (!nextUser) {
        setSyncStatus('idle');
        return;
      }

      if (skipNextAutoHydrateRef.current) {
        skipNextAutoHydrateRef.current = false;
        return;
      }

      let cancelled = false;
      setSyncStatus('syncing');

      void Promise.all([
        loadUserRoutines(nextUser.uid),
        loadUserCheckins(nextUser.uid),
      ])
        .then(([remoteRoutines, remoteCheckins]) => {
          if (cancelled) return;

          setRoutines((prev) => {
            const merged: Record<RoutinePeriod, RoutineConfig> = { ...prev };
            for (const period of ROUTINE_PERIODS) {
              const remote = remoteRoutines[period];
              if (remote) {
                merged[period] = remote;
              }
            }
            routinesRef.current = merged;
            return merged;
          });

          setCheckins((prev) => {
            const merged: Record<string, DailyCheckin> = {
              ...prev,
              ...remoteCheckins,
            };
            if (!merged[todayDateKey]) {
              merged[todayDateKey] = createEmptyCheckin(todayDateKey);
            }
            checkinsRef.current = merged;
            return merged;
          });

          setSyncStatus('synced');
        })
        .catch(() => {
          if (!cancelled) {
            setSyncStatus('error');
          }
        });

      return () => {
        cancelled = true;
      };
    });

    return unsubscribe;
  }, [todayDateKey]);

  const setActivePeriod = useCallback((period: RoutinePeriod) => {
    setActivePeriodState(period);
    void soundEngine.playSfx('tap_wood');

    const audioState = soundEngine.getState();
    if (audioState.ambientActive) {
      const preferred = routinesRef.current[period].ambientSound;
      if (preferred === 'off') {
        void soundEngine.setAmbient(period, false);
      } else {
        void soundEngine.setAmbientPeriod(preferred);
      }
    }
  }, []);

  const toggleHabitComplete = useCallback(
    (period: RoutinePeriod, habitId: string) => {
      hasLocalEditsRef.current = true;
      const currentRoutines = routinesRef.current;
      const currentToday =
        checkinsRef.current[todayDateKey] ?? createEmptyCheckin(todayDateKey);

      const exists = currentToday.completedHabitIds.includes(habitId);
      const nextCompletedHabitIds = exists
        ? currentToday.completedHabitIds.filter((id) => id !== habitId)
        : [...currentToday.completedHabitIds, habitId];

      const prevPeriods = currentToday.completedPeriods;
      const nextCompletedPeriods = computeCompletedPeriods(
        nextCompletedHabitIds,
        currentRoutines
      );

      const justCompletedPeriod =
        !exists &&
        !prevPeriods.includes(period) &&
        nextCompletedPeriods.includes(period);

      if (!exists) {
        if (justCompletedPeriod) {
          void soundEngine.playSfx('ritual_complete');
          triggerHaptic('success');
        } else {
          void soundEngine.playSfx('habit_complete');
          triggerHaptic('light');
        }
      } else {
        void soundEngine.playSfx('gentle_undo');
        triggerHaptic('light');
      }

      const nextCheckin: DailyCheckin = {
        ...currentToday,
        completedHabitIds: nextCompletedHabitIds,
        completedPeriods: nextCompletedPeriods,
        updatedAt: new Date().toISOString(),
      };

      setCheckins((prev) => {
        const next = { ...prev, [todayDateKey]: nextCheckin };
        checkinsRef.current = next;
        return next;
      });

      persistCheckinIfSignedIn(nextCheckin);
    },
    [persistCheckinIfSignedIn, todayDateKey]
  );

  const completePeriodRitual = useCallback(
    (period: RoutinePeriod, mood?: MoodKey | '', reflection?: string) => {
      hasLocalEditsRef.current = true;
      const currentRoutines = routinesRef.current;
      const currentToday =
        checkinsRef.current[todayDateKey] ?? createEmptyCheckin(todayDateKey);

      const periodHabitIds = currentRoutines[period].habits.map((h) => h.id);
      const mergedHabitIds = Array.from(
        new Set([...currentToday.completedHabitIds, ...periodHabitIds])
      );

      const computedPeriods = computeCompletedPeriods(
        mergedHabitIds,
        currentRoutines
      );
      const mergedPeriods = Array.from(new Set([...computedPeriods, period]));

      const nextCheckin: DailyCheckin = {
        ...currentToday,
        completedHabitIds: mergedHabitIds,
        completedPeriods: mergedPeriods,
        mood: mood !== undefined ? mood : currentToday.mood ?? '',
        reflection:
          reflection !== undefined
            ? reflection.trim().slice(0, 300)
            : currentToday.reflection ?? '',
        updatedAt: new Date().toISOString(),
      };

      triggerHaptic('success');

      setCheckins((prev) => {
        const next = { ...prev, [todayDateKey]: nextCheckin };
        checkinsRef.current = next;
        return next;
      });

      persistCheckinIfSignedIn(nextCheckin);
    },
    [persistCheckinIfSignedIn, todayDateKey]
  );

  const updateTodayReflection = useCallback(
    (mood?: MoodKey | '', reflection?: string) => {
      hasLocalEditsRef.current = true;
      const currentToday =
        checkinsRef.current[todayDateKey] ?? createEmptyCheckin(todayDateKey);

      const nextCheckin: DailyCheckin = {
        ...currentToday,
        mood: mood !== undefined ? mood : currentToday.mood ?? '',
        reflection:
          reflection !== undefined
            ? reflection.trim().slice(0, 300)
            : currentToday.reflection ?? '',
        updatedAt: new Date().toISOString(),
      };

      setCheckins((prev) => {
        const next = { ...prev, [todayDateKey]: nextCheckin };
        checkinsRef.current = next;
        return next;
      });

      persistCheckinIfSignedIn(nextCheckin);
    },
    [persistCheckinIfSignedIn, todayDateKey]
  );

  const applyRoutineUpdate = useCallback(
    (
      period: RoutinePeriod,
      updater: (routine: RoutineConfig) => RoutineConfig
    ) => {
      hasLocalEditsRef.current = true;
      const current = routinesRef.current[period];
      const updated: RoutineConfig = {
        ...updater(current),
        period,
        updatedAt: new Date().toISOString(),
      };

      const nextRoutines: Record<RoutinePeriod, RoutineConfig> = {
        ...routinesRef.current,
        [period]: updated,
      };

      routinesRef.current = nextRoutines;
      setRoutines(nextRoutines);

      // Keep today's completedPeriods consistent if habits changed.
      const currentToday =
        checkinsRef.current[todayDateKey] ?? createEmptyCheckin(todayDateKey);
      const nextCompletedPeriods = computeCompletedPeriods(
        currentToday.completedHabitIds,
        nextRoutines
      );
      if (
        nextCompletedPeriods.join(',') !==
        currentToday.completedPeriods.join(',')
      ) {
        const nextCheckin: DailyCheckin = {
          ...currentToday,
          completedPeriods: nextCompletedPeriods,
          updatedAt: new Date().toISOString(),
        };
        setCheckins((prev) => {
          const next = { ...prev, [todayDateKey]: nextCheckin };
          checkinsRef.current = next;
          return next;
        });
        persistCheckinIfSignedIn(nextCheckin);
      }

      persistRoutineIfSignedIn(updated);
    },
    [persistCheckinIfSignedIn, persistRoutineIfSignedIn, todayDateKey]
  );

  const updateRoutineMeta = useCallback(
    (period: RoutinePeriod, patch: RoutineMetaPatch) => {
      applyRoutineUpdate(period, (routine) => ({
        ...routine,
        title:
          patch.title !== undefined
            ? patch.title.slice(0, 80)
            : routine.title,
        subtitle:
          patch.subtitle !== undefined
            ? patch.subtitle.slice(0, 140)
            : routine.subtitle,
        reminderTime:
          patch.reminderTime !== undefined
            ? patch.reminderTime
            : routine.reminderTime,
        ambientSound:
          patch.ambientSound !== undefined
            ? patch.ambientSound
            : routine.ambientSound,
      }));

      if (patch.ambientSound !== undefined && period === activePeriod) {
        const nextSound: AmbientSoundKey = patch.ambientSound;
        if (nextSound === 'off') {
          void soundEngine.setAmbient(period, false);
        } else if (soundEngine.getState().ambientActive) {
          void soundEngine.setAmbientPeriod(nextSound);
        }
      }
    },
    [activePeriod, applyRoutineUpdate]
  );

  const addHabit = useCallback(
    (period: RoutinePeriod, input: NewHabitInput): HabitItem | null => {
      const existing = routinesRef.current[period].habits;
      if (existing.length >= 25) {
        return null;
      }

      const trimmedTitle = input.title.trim().slice(0, 80);
      if (!trimmedTitle) {
        return null;
      }

      const newHabit: HabitItem = {
        id: input.id ?? generateHabitId(period),
        title: trimmedTitle,
        cue: input.cue.trim().slice(0, 140),
        durationMinutes: Math.max(
          1,
          Math.min(60, Math.round(input.durationMinutes || 3))
        ),
        icon: input.icon,
      };

      applyRoutineUpdate(period, (routine) => ({
        ...routine,
        habits: [...routine.habits, newHabit],
      }));

      triggerHaptic('light');
      return newHabit;
    },
    [applyRoutineUpdate]
  );

  const updateHabit = useCallback(
    (period: RoutinePeriod, habitId: string, patch: HabitPatch) => {
      applyRoutineUpdate(period, (routine) => ({
        ...routine,
        habits: routine.habits.map((habit) => {
          if (habit.id !== habitId) return habit;
          return {
            ...habit,
            title:
              patch.title !== undefined
                ? patch.title.trim().slice(0, 80) || habit.title
                : habit.title,
            cue:
              patch.cue !== undefined
                ? patch.cue.trim().slice(0, 140)
                : habit.cue,
            durationMinutes:
              patch.durationMinutes !== undefined
                ? Math.max(1, Math.min(60, Math.round(patch.durationMinutes)))
                : habit.durationMinutes,
            icon: patch.icon !== undefined ? patch.icon : habit.icon,
          };
        }),
      }));

      void soundEngine.playSfx('tap_wood');
    },
    [applyRoutineUpdate]
  );

  const removeHabit = useCallback(
    (period: RoutinePeriod, habitId: string): RemovedHabitResult | null => {
      const currentHabits = routinesRef.current[period].habits;
      const index = currentHabits.findIndex((item) => item.id === habitId);
      if (index === -1) return null;

      const removed = currentHabits[index];

      applyRoutineUpdate(period, (routine) => ({
        ...routine,
        habits: routine.habits.filter((item) => item.id !== habitId),
      }));

      return { habit: removed, index };
    },
    [applyRoutineUpdate]
  );

  const restoreHabit = useCallback(
    (period: RoutinePeriod, habit: HabitItem, index: number) => {
      applyRoutineUpdate(period, (routine) => {
        if (routine.habits.some((h) => h.id === habit.id)) {
          return routine;
        }
        const nextHabits = [...routine.habits];
        const safeIndex = Math.max(0, Math.min(index, nextHabits.length));
        nextHabits.splice(safeIndex, 0, habit);
        return {
          ...routine,
          habits: nextHabits.slice(0, 25),
        };
      });
    },
    [applyRoutineUpdate]
  );

  const reorderHabit = useCallback(
    (period: RoutinePeriod, habitId: string, direction: 'up' | 'down') => {
      applyRoutineUpdate(period, (routine) => {
        const list = [...routine.habits];
        const idx = list.findIndex((item) => item.id === habitId);
        if (idx === -1) return routine;
        const target = direction === 'up' ? idx - 1 : idx + 1;
        if (target < 0 || target >= list.length) return routine;
        const temp = list[idx];
        list[idx] = list[target];
        list[target] = temp;
        return { ...routine, habits: list };
      });

      void soundEngine.playSfx('tap_wood');
      triggerHaptic('light');
    },
    [applyRoutineUpdate]
  );

  const resetRoutineToDefault = useCallback(
    (period: RoutinePeriod) => {
      const defaults = createDefaultRoutines()[period];
      applyRoutineUpdate(period, () => defaults);
      void soundEngine.playSfx('gentle_undo');
    },
    [applyRoutineUpdate]
  );

  const dismissAuthNotice = useCallback(() => {
    setAuthNotice(null);
  }, []);

  const triggerSignInAndSync = useCallback(async () => {
    setAuthNotice(null);
    void soundEngine.playSfx('tap_wood');

    const activeUser = userRef.current;
    if (activeUser) {
      setSyncStatus('syncing');
      try {
        const latestToday =
          checkinsRef.current[todayDateKey] ?? createEmptyCheckin(todayDateKey);
        await Promise.all([
          saveAllUserRoutines(activeUser.uid, routinesRef.current),
          saveUserCheckin(activeUser.uid, latestToday),
        ]);
        setSyncStatus('synced');
      } catch {
        setSyncStatus('error');
        setAuthNotice({
          message: 'Could not complete sync right now. Please try again shortly.',
          tone: 'warning',
        });
      }
      return;
    }

    skipNextAutoHydrateRef.current = true;
    const result = await signInWithGoogle();

    if (result.status === 'signed_in' && result.user) {
      const signedInUser = result.user;
      setUser(signedInUser);
      userRef.current = signedInUser;
      setSyncStatus('syncing');

      try {
        const [remoteRoutines, remoteCheckins] = await Promise.all([
          loadUserRoutines(signedInUser.uid),
          loadUserCheckins(signedInUser.uid),
        ]);

        const hasRemoteRoutines = Object.keys(remoteRoutines).length > 0;
        const localToday =
          checkinsRef.current[todayDateKey] ?? createEmptyCheckin(todayDateKey);
        const remoteToday = remoteCheckins[todayDateKey];

        // If the user hasn't customized locally and has existing saved routines, restore them.
        const finalRoutines: Record<RoutinePeriod, RoutineConfig> =
          !hasLocalEditsRef.current && hasRemoteRoutines
            ? {
                morning: remoteRoutines.morning ?? routinesRef.current.morning,
                afternoon:
                  remoteRoutines.afternoon ?? routinesRef.current.afternoon,
                evening: remoteRoutines.evening ?? routinesRef.current.evening,
              }
            : routinesRef.current;

        const mergedTodayIds = Array.from(
          new Set([
            ...(remoteToday?.completedHabitIds ?? []),
            ...localToday.completedHabitIds,
          ])
        );
        const mergedTodayPeriods = Array.from(
          new Set([
            ...computeCompletedPeriods(mergedTodayIds, finalRoutines),
            ...(remoteToday?.completedPeriods ?? []),
            ...localToday.completedPeriods,
          ])
        );

        const finalTodayCheckin: DailyCheckin = {
          dateKey: todayDateKey,
          completedHabitIds: mergedTodayIds,
          completedPeriods: mergedTodayPeriods,
          mood: localToday.mood || remoteToday?.mood || '',
          reflection: localToday.reflection || remoteToday?.reflection || '',
          updatedAt: new Date().toISOString(),
        };

        routinesRef.current = finalRoutines;
        setRoutines(finalRoutines);

        const mergedCheckins: Record<string, DailyCheckin> = {
          ...remoteCheckins,
          ...checkinsRef.current,
          [todayDateKey]: finalTodayCheckin,
        };
        checkinsRef.current = mergedCheckins;
        setCheckins(mergedCheckins);

        await Promise.all([
          saveAllUserRoutines(signedInUser.uid, finalRoutines),
          saveUserCheckin(signedInUser.uid, finalTodayCheckin),
        ]);

        setSyncStatus('synced');
        void soundEngine.playSfx('habit_complete');
      } catch {
        setSyncStatus('error');
        setAuthNotice({
          message:
            'Signed in, though your routines could not sync yet. Tap Sync again shortly.',
          tone: 'warning',
        });
      }
      return;
    }

    skipNextAutoHydrateRef.current = false;

    if (result.status === 'popup_blocked' || result.status === 'error') {
      setAuthNotice({
        message:
          result.message ??
          'Pop-up sign-in was blocked. Open Solstice in a full browser window to sign in.',
        openUrl: result.openUrl,
        tone: 'warning',
      });
    } else if (result.status === 'unavailable') {
      setAuthNotice({
        message:
          result.message ??
          'Cloud sync is unavailable in this preview session.',
        tone: 'info',
      });
    }
  }, [todayDateKey]);

  const signOut = useCallback(async () => {
    void soundEngine.playSfx('tap_wood');
    await signOutUser();
    setUser(null);
    userRef.current = null;
    setSyncStatus('idle');
    setAuthNotice(null);
  }, []);

  const value = useMemo<RoutineContextValue>(
    () => ({
      activePeriod,
      setActivePeriod,
      routines,
      checkins,
      todayDateKey,
      todayCheckin,
      toggleHabitComplete,
      completePeriodRitual,
      updateTodayReflection,
      updateRoutineMeta,
      addHabit,
      updateHabit,
      removeHabit,
      restoreHabit,
      reorderHabit,
      resetRoutineToDefault,
      user,
      cloudAvailable,
      syncStatus,
      authNotice,
      dismissAuthNotice,
      triggerSignInAndSync,
      signOut,
    }),
    [
      activePeriod,
      setActivePeriod,
      routines,
      checkins,
      todayDateKey,
      todayCheckin,
      toggleHabitComplete,
      completePeriodRitual,
      updateTodayReflection,
      updateRoutineMeta,
      addHabit,
      updateHabit,
      removeHabit,
      restoreHabit,
      reorderHabit,
      resetRoutineToDefault,
      user,
      cloudAvailable,
      syncStatus,
      authNotice,
      dismissAuthNotice,
      triggerSignInAndSync,
      signOut,
    ]
  );

  return (
    <RoutineContext.Provider value={value}>{children}</RoutineContext.Provider>
  );
}

export function useRoutines(): RoutineContextValue {
  const ctx = useContext(RoutineContext);
  if (!ctx) {
    throw new Error('useRoutines must be used within a RoutineProvider');
  }
  return ctx;
}
