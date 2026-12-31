import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, Platform, type AppStateStatus } from 'react-native';
import * as Haptics from 'expo-haptics';
import type { User } from 'firebase/auth';
import { soundEngine } from '../audio';
import { useBrand } from '../brand';
import {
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
  ScripturePassage,
} from '../types/routine';
import { readLocalJSON, writeLocalJSON } from './localStore';
import { computeStreak, type StreakSummary } from './streak';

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
  scripture?: ScripturePassage;
}

export type RoutineMetaPatch = Partial<
  Pick<RoutineConfig, 'title' | 'subtitle' | 'reminderTime' | 'ambientSound'>
>;

export type HabitPatch = Partial<Omit<HabitItem, 'id'>>;

export interface ToggleHabitOptions {
  silent?: boolean;
}

export interface RemovedHabitResult {
  habit: HabitItem;
  index: number;
  wasCompleted: boolean;
}

export interface RoutineContextValue {
  activePeriod: RoutinePeriod;
  currentRealPeriod: RoutinePeriod;
  setActivePeriod: (period: RoutinePeriod) => void;
  routines: Record<RoutinePeriod, RoutineConfig>;
  checkins: Record<string, DailyCheckin>;
  todayDateKey: string;
  todayCheckin: DailyCheckin;
  toggleHabitComplete: (
    period: RoutinePeriod,
    habitId: string,
    options?: ToggleHabitOptions
  ) => void;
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
    index: number,
    wasCompleted?: boolean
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
  retrySync: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Daily streak derived from check-in history (a day counts once any period is fully complete). */
  streak: StreakSummary;
  /** Full-screen celebration queued when a period was just completed for the first time today. */
  pendingCelebration: PeriodCelebration | null;
  dismissCelebration: () => void;
}

export interface PeriodCelebration {
  id: string;
  period: RoutinePeriod;
  dateKey: string;
  streak: number;
  previousStreak: number;
  isNewBest: boolean;
  /** True when this completion is what made today count toward the streak. */
  firstOfDay: boolean;
  completedPeriods: RoutinePeriod[];
  week: StreakSummary['week'];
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

function normalizeScripture(
  scripture?: ScripturePassage
): ScripturePassage | undefined {
  if (!scripture) return undefined;
  const reference = scripture.reference.trim().slice(0, 80);
  const text = scripture.text.trim().slice(0, 400);
  if (!reference || !text) return undefined;
  const translation = scripture.translation?.trim().slice(0, 24);
  return translation ? { reference, text, translation } : { reference, text };
}

export function RoutineProvider({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const brand = useBrand();
  const [todayDateKey, setTodayDateKey] = useState<string>(() =>
    getLocalDateKey()
  );
  const [currentRealPeriod, setCurrentRealPeriod] = useState<RoutinePeriod>(
    () => getDefaultPeriodForTime()
  );
  const [activePeriod, setActivePeriodState] = useState<RoutinePeriod>(() =>
    getDefaultPeriodForTime()
  );
  const [routines, setRoutines] = useState<Record<RoutinePeriod, RoutineConfig>>(
    () => brand.createDefaultRoutines()
  );
  const [checkins, setCheckins] = useState<Record<string, DailyCheckin>>(() => {
    const initialKey = getLocalDateKey();
    return { [initialKey]: createEmptyCheckin(initialKey) };
  });

  const [user, setUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [authNotice, setAuthNotice] = useState<AuthNotice | null>(null);

  const cloudAvailable = isCloudSyncAvailable();

  // Keep refs to latest state so async cloud sync & clock callbacks never capture stale snapshots.
  const todayDateKeyRef = useRef(todayDateKey);
  todayDateKeyRef.current = todayDateKey;
  const activePeriodRef = useRef(activePeriod);
  activePeriodRef.current = activePeriod;
  const routinesRef = useRef(routines);
  routinesRef.current = routines;
  const checkinsRef = useRef(checkins);
  checkinsRef.current = checkins;
  const userRef = useRef<User | null>(user);
  userRef.current = user;

  // Granular local-edit tracking so returning users never overwrite untouched cloud routines.
  const editedRoutinePeriodsRef = useRef<Set<RoutinePeriod>>(new Set());
  const hasLocalCheckinEditsRef = useRef<boolean>(false);

  // Monotonic hydration token prevents stale async auth loads from overwriting newer sessions.
  const hydrationTokenRef = useRef<number>(0);
  const skipNextAutoHydrateRef = useRef<boolean>(false);

  // Concurrent write tracking ensures a fast succeeding write never masks a failing sibling write.
  const pendingWritesRef = useRef<number>(0);
  const writeFailedRef = useRef<boolean>(false);

  const todayCheckin = useMemo<DailyCheckin>(
    () => checkins[todayDateKey] ?? createEmptyCheckin(todayDateKey),
    [checkins, todayDateKey]
  );

  // ── Streaks & period celebrations ────────────────────────────────────────
  const checkinsStorageKey = `${brand.meta.id}:checkins:v1`;
  const celebratedStorageKey = `${brand.meta.id}:celebrated:v1`;
  const celebratedRef = useRef<Set<string>>(new Set());
  const localHydratedRef = useRef<boolean>(false);
  const [pendingCelebration, setPendingCelebration] =
    useState<PeriodCelebration | null>(null);

  const dismissCelebration = useCallback(() => {
    setPendingCelebration(null);
  }, []);

  const streak = useMemo<StreakSummary>(
    () => computeStreak(checkins, todayDateKey),
    [checkins, todayDateKey]
  );

  // Hydrate locally persisted history once on mount (merging with any taps made meanwhile).
  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      readLocalJSON<Record<string, DailyCheckin>>(checkinsStorageKey),
      readLocalJSON<string[]>(celebratedStorageKey),
    ]).then(([stored, celebrated]) => {
      if (cancelled) return;
      if (Array.isArray(celebrated)) {
        for (const key of celebrated) celebratedRef.current.add(key);
      }
      if (stored && typeof stored === 'object') {
        const merged: Record<string, DailyCheckin> = { ...checkinsRef.current };
        for (const [key, saved] of Object.entries(stored)) {
          if (!saved || !Array.isArray(saved.completedHabitIds)) continue;
          const live = merged[key];
          if (!live) {
            merged[key] = {
              ...saved,
              completedPeriods: Array.isArray(saved.completedPeriods)
                ? saved.completedPeriods
                : [],
            };
            continue;
          }
          const ids = Array.from(
            new Set([...saved.completedHabitIds, ...live.completedHabitIds])
          );
          merged[key] = {
            ...saved,
            ...live,
            completedHabitIds: ids,
            completedPeriods:
              key === todayDateKeyRef.current
                ? computeCompletedPeriods(ids, routinesRef.current)
                : Array.from(
                    new Set([
                      ...(saved.completedPeriods ?? []),
                      ...live.completedPeriods,
                    ])
                  ),
            mood: live.mood || saved.mood || '',
            reflection: live.reflection || saved.reflection || '',
          };
        }
        checkinsRef.current = merged;
        setCheckins(merged);
      }
      localHydratedRef.current = true;
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checkinsStorageKey, celebratedStorageKey]);

  // Persist history locally (last ~400 days) whenever it changes.
  useEffect(() => {
    if (!localHydratedRef.current) return;
    const keys = Object.keys(checkins).sort().slice(-400);
    const trimmed: Record<string, DailyCheckin> = {};
    for (const key of keys) {
      const c = checkins[key];
      if (c.completedHabitIds.length > 0 || c.completedPeriods.length > 0 || c.mood || c.reflection) {
        trimmed[key] = c;
      }
    }
    void writeLocalJSON(checkinsStorageKey, trimmed);
  }, [checkins, checkinsStorageKey]);

  // Midnight rollover & real-time circadian period tracker.
  const refreshClock = useCallback(() => {
    const nextDateKey = getLocalDateKey();
    const nextRealPeriod = getDefaultPeriodForTime();

    setCurrentRealPeriod((prev) =>
      prev === nextRealPeriod ? prev : nextRealPeriod
    );

    if (nextDateKey !== todayDateKeyRef.current) {
      todayDateKeyRef.current = nextDateKey;
      setTodayDateKey(nextDateKey);
      setCheckins((prev) => {
        if (prev[nextDateKey]) return prev;
        const next = {
          ...prev,
          [nextDateKey]: createEmptyCheckin(nextDateKey),
        };
        checkinsRef.current = next;
        return next;
      });
    }
  }, []);

  useEffect(() => {
    const intervalId = setInterval(refreshClock, 60_000);

    const appStateSub = AppState.addEventListener(
      'change',
      (nextState: AppStateStatus) => {
        if (nextState === 'active') {
          refreshClock();
        }
      }
    );

    const handleVisibilityChange = (): void => {
      if (typeof document !== 'undefined' && !document.hidden) {
        refreshClock();
      }
    };

    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    return () => {
      clearInterval(intervalId);
      appStateSub.remove();
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        document.removeEventListener(
          'visibilitychange',
          handleVisibilityChange
        );
      }
    };
  }, [refreshClock]);

  const runTrackedWrite = useCallback(
    async (
      ownerUid: string,
      writeOperation: () => Promise<void>
    ): Promise<boolean> => {
      pendingWritesRef.current += 1;
      setSyncStatus('syncing');

      try {
        await writeOperation();
        return true;
      } catch {
        if (userRef.current?.uid === ownerUid) {
          writeFailedRef.current = true;
        }
        return false;
      } finally {
        pendingWritesRef.current = Math.max(0, pendingWritesRef.current - 1);
        if (userRef.current?.uid === ownerUid && pendingWritesRef.current === 0) {
          setSyncStatus(writeFailedRef.current ? 'error' : 'synced');
        }
      }
    },
    []
  );

  const persistRoutineIfSignedIn = useCallback(
    (nextRoutine: RoutineConfig) => {
      const currentUser = userRef.current;
      if (!currentUser) return;
      void runTrackedWrite(currentUser.uid, () =>
        saveUserRoutine(currentUser.uid, nextRoutine)
      );
    },
    [runTrackedWrite]
  );

  const persistCheckinIfSignedIn = useCallback(
    (nextCheckin: DailyCheckin) => {
      const currentUser = userRef.current;
      if (!currentUser) return;
      void runTrackedWrite(currentUser.uid, () =>
        saveUserCheckin(currentUser.uid, nextCheckin)
      );
    },
    [runTrackedWrite]
  );

  // Hydrate cloud routines and check-ins whenever auth restores or changes a signed-in user.
  useEffect(() => {
    const unsubscribe = subscribeAuthState((nextUser) => {
      const token = ++hydrationTokenRef.current;
      setUser(nextUser);
      userRef.current = nextUser;

      if (!nextUser) {
        pendingWritesRef.current = 0;
        writeFailedRef.current = false;
        setSyncStatus('idle');
        return;
      }

      if (skipNextAutoHydrateRef.current) {
        skipNextAutoHydrateRef.current = false;
        return;
      }

      setSyncStatus('syncing');

      void Promise.all([
        loadUserRoutines(nextUser.uid),
        loadUserCheckins(nextUser.uid),
      ])
        .then(([remoteRoutines, remoteCheckins]) => {
          if (token !== hydrationTokenRef.current) return;

          const currentDateKey = todayDateKeyRef.current;

          // Merge routines per period: preserve any period edited locally before auth settled.
          const mergedRoutines: Record<RoutinePeriod, RoutineConfig> = {
            morning: editedRoutinePeriodsRef.current.has('morning')
              ? routinesRef.current.morning
              : remoteRoutines.morning ?? routinesRef.current.morning,
            afternoon: editedRoutinePeriodsRef.current.has('afternoon')
              ? routinesRef.current.afternoon
              : remoteRoutines.afternoon ?? routinesRef.current.afternoon,
            evening: editedRoutinePeriodsRef.current.has('evening')
              ? routinesRef.current.evening
              : remoteRoutines.evening ?? routinesRef.current.evening,
          };
          routinesRef.current = mergedRoutines;
          setRoutines(mergedRoutines);

          // Merge today's check-in so local check-offs made before auth settled are never lost.
          const localToday =
            checkinsRef.current[currentDateKey] ??
            createEmptyCheckin(currentDateKey);
          const remoteToday = remoteCheckins[currentDateKey];

          const mergedTodayIds = Array.from(
            new Set([
              ...(remoteToday?.completedHabitIds ?? []),
              ...localToday.completedHabitIds,
            ])
          );

          const mergedToday: DailyCheckin = {
            dateKey: currentDateKey,
            completedHabitIds: mergedTodayIds,
            completedPeriods: computeCompletedPeriods(
              mergedTodayIds,
              mergedRoutines
            ),
            mood: hasLocalCheckinEditsRef.current
              ? localToday.mood || remoteToday?.mood || ''
              : remoteToday?.mood || localToday.mood || '',
            reflection: hasLocalCheckinEditsRef.current
              ? localToday.reflection || remoteToday?.reflection || ''
              : remoteToday?.reflection || localToday.reflection || '',
            updatedAt:
              hasLocalCheckinEditsRef.current || !remoteToday
                ? new Date().toISOString()
                : remoteToday.updatedAt,
          };

          const mergedCheckins: Record<string, DailyCheckin> = {
            ...remoteCheckins,
            ...checkinsRef.current,
            [currentDateKey]: mergedToday,
          };
          checkinsRef.current = mergedCheckins;
          setCheckins(mergedCheckins);

          // Push back any pre-auth local edits so cloud stays consistent.
          const dirtyPeriods = Array.from(editedRoutinePeriodsRef.current);
          const shouldPushCheckin = hasLocalCheckinEditsRef.current;

          if (dirtyPeriods.length > 0 || shouldPushCheckin) {
            for (const period of dirtyPeriods) {
              persistRoutineIfSignedIn(mergedRoutines[period]);
            }
            if (shouldPushCheckin) {
              persistCheckinIfSignedIn(mergedToday);
            }
          } else if (pendingWritesRef.current === 0) {
            setSyncStatus(writeFailedRef.current ? 'error' : 'synced');
          }
        })
        .catch(() => {
          if (token !== hydrationTokenRef.current) return;
          setSyncStatus('error');
        });
    });

    return () => {
      hydrationTokenRef.current += 1;
      unsubscribe();
    };
  }, [persistCheckinIfSignedIn, persistRoutineIfSignedIn]);

  const setActivePeriod = useCallback((period: RoutinePeriod) => {
    activePeriodRef.current = period;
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
    (
      period: RoutinePeriod,
      habitId: string,
      options?: ToggleHabitOptions
    ) => {
      hasLocalCheckinEditsRef.current = true;
      const dateKey = todayDateKeyRef.current;
      const currentRoutines = routinesRef.current;
      const currentToday =
        checkinsRef.current[dateKey] ?? createEmptyCheckin(dateKey);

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

      if (!options?.silent) {
        if (!exists) {
          if (justCompletedPeriod) {
            void soundEngine.playSfx('ritual_complete');
            triggerHaptic('success');
          } else {
            void soundEngine.playSfx('habit_complete');
            triggerHaptic('light');
          }
        } else {
          void soundEngine.playSfx('tap_wood');
          triggerHaptic('light');
        }
      }

      const nextCheckin: DailyCheckin = {
        ...currentToday,
        completedHabitIds: nextCompletedHabitIds,
        completedPeriods: nextCompletedPeriods,
        updatedAt: new Date().toISOString(),
      };

      setCheckins((prev) => {
        const next = { ...prev, [dateKey]: nextCheckin };
        checkinsRef.current = next;
        return next;
      });

      persistCheckinIfSignedIn(nextCheckin);

      if (justCompletedPeriod) {
        const celebrationKey = `${dateKey}:${period}`;
        if (!celebratedRef.current.has(celebrationKey)) {
          celebratedRef.current.add(celebrationKey);
          const keep = Array.from(celebratedRef.current).slice(-60);
          celebratedRef.current = new Set(keep);
          void writeLocalJSON(celebratedStorageKey, keep);

          const before = computeStreak(
            { ...checkinsRef.current, [dateKey]: currentToday },
            dateKey
          );
          const after = computeStreak(checkinsRef.current, dateKey);
          setPendingCelebration({
            id: `${celebrationKey}:${Date.now()}`,
            period,
            dateKey,
            streak: after.current,
            previousStreak: before.todayCounted ? after.current : before.current,
            isNewBest: after.current > 1 && after.current > before.best,
            firstOfDay: !before.todayCounted,
            completedPeriods: nextCompletedPeriods,
            week: after.week,
          });
        }
      }
    },
    [persistCheckinIfSignedIn, celebratedStorageKey]
  );

  const completePeriodRitual = useCallback(
    (_period: RoutinePeriod, mood?: MoodKey | '', reflection?: string) => {
      hasLocalCheckinEditsRef.current = true;
      const dateKey = todayDateKeyRef.current;
      const currentRoutines = routinesRef.current;
      const currentToday =
        checkinsRef.current[dateKey] ?? createEmptyCheckin(dateKey);

      const nextCompletedPeriods = computeCompletedPeriods(
        currentToday.completedHabitIds,
        currentRoutines
      );

      const nextCheckin: DailyCheckin = {
        ...currentToday,
        completedPeriods: nextCompletedPeriods,
        mood: mood !== undefined ? mood : currentToday.mood ?? '',
        reflection:
          reflection !== undefined
            ? reflection.trim().slice(0, 300)
            : currentToday.reflection ?? '',
        updatedAt: new Date().toISOString(),
      };

      setCheckins((prev) => {
        const next = { ...prev, [dateKey]: nextCheckin };
        checkinsRef.current = next;
        return next;
      });

      persistCheckinIfSignedIn(nextCheckin);
    },
    [persistCheckinIfSignedIn]
  );

  const updateTodayReflection = useCallback(
    (mood?: MoodKey | '', reflection?: string) => {
      hasLocalCheckinEditsRef.current = true;
      const dateKey = todayDateKeyRef.current;
      const currentToday =
        checkinsRef.current[dateKey] ?? createEmptyCheckin(dateKey);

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
        const next = { ...prev, [dateKey]: nextCheckin };
        checkinsRef.current = next;
        return next;
      });

      persistCheckinIfSignedIn(nextCheckin);
    },
    [persistCheckinIfSignedIn]
  );

  const applyRoutineUpdate = useCallback(
    (
      period: RoutinePeriod,
      updater: (routine: RoutineConfig) => RoutineConfig,
      checkinOptions?: {
        pruneHabitIds?: string[];
        addCompletedHabitId?: string;
      }
    ) => {
      editedRoutinePeriodsRef.current.add(period);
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

      // Reconcile today's check-in (prune orphaned IDs, optionally restore completion, recompute periods).
      const dateKey = todayDateKeyRef.current;
      const currentToday =
        checkinsRef.current[dateKey] ?? createEmptyCheckin(dateKey);

      let nextCompletedIds = currentToday.completedHabitIds;
      if (checkinOptions?.pruneHabitIds && checkinOptions.pruneHabitIds.length > 0) {
        const pruneSet = new Set(checkinOptions.pruneHabitIds);
        nextCompletedIds = nextCompletedIds.filter((id) => !pruneSet.has(id));
      }
      if (
        checkinOptions?.addCompletedHabitId &&
        !nextCompletedIds.includes(checkinOptions.addCompletedHabitId)
      ) {
        nextCompletedIds = [
          ...nextCompletedIds,
          checkinOptions.addCompletedHabitId,
        ];
      }

      const nextCompletedPeriods = computeCompletedPeriods(
        nextCompletedIds,
        nextRoutines
      );

      const idsChanged =
        nextCompletedIds.length !== currentToday.completedHabitIds.length ||
        nextCompletedIds.some(
          (id, idx) => id !== currentToday.completedHabitIds[idx]
        );
      const periodsChanged =
        nextCompletedPeriods.join(',') !==
        currentToday.completedPeriods.join(',');

      if (idsChanged || periodsChanged) {
        hasLocalCheckinEditsRef.current = true;
        const nextCheckin: DailyCheckin = {
          ...currentToday,
          completedHabitIds: nextCompletedIds,
          completedPeriods: nextCompletedPeriods,
          updatedAt: new Date().toISOString(),
        };
        setCheckins((prev) => {
          const next = { ...prev, [dateKey]: nextCheckin };
          checkinsRef.current = next;
          return next;
        });
        persistCheckinIfSignedIn(nextCheckin);
      }

      persistRoutineIfSignedIn(updated);
    },
    [persistCheckinIfSignedIn, persistRoutineIfSignedIn]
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

      if (patch.ambientSound !== undefined && period === activePeriodRef.current) {
        const nextSound: AmbientSoundKey = patch.ambientSound;
        if (nextSound === 'off') {
          void soundEngine.setAmbient(period, false);
        } else if (soundEngine.getState().ambientActive) {
          void soundEngine.setAmbientPeriod(nextSound);
        }
      }
    },
    [applyRoutineUpdate]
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

      const normalizedScripture = normalizeScripture(input.scripture);
      const newHabit: HabitItem = {
        id: input.id ?? generateHabitId(period),
        title: trimmedTitle,
        cue: input.cue.trim().slice(0, 140),
        durationMinutes: Math.max(
          1,
          Math.min(60, Math.round(input.durationMinutes || 3))
        ),
        icon: input.icon,
        ...(normalizedScripture ? { scripture: normalizedScripture } : {}),
      };

      applyRoutineUpdate(period, (routine) => ({
        ...routine,
        habits: [...routine.habits, newHabit],
      }));

      void soundEngine.playSfx('tap_wood');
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
          const nextScripture =
            'scripture' in patch
              ? normalizeScripture(patch.scripture)
              : habit.scripture;
          const nextHabit: HabitItem = {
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
          if (nextScripture) {
            nextHabit.scripture = nextScripture;
          } else {
            delete nextHabit.scripture;
          }
          return nextHabit;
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
      const dateKey = todayDateKeyRef.current;
      const currentToday =
        checkinsRef.current[dateKey] ?? createEmptyCheckin(dateKey);
      const wasCompleted = currentToday.completedHabitIds.includes(habitId);

      applyRoutineUpdate(
        period,
        (routine) => ({
          ...routine,
          habits: routine.habits.filter((item) => item.id !== habitId),
        }),
        { pruneHabitIds: [habitId] }
      );

      void soundEngine.playSfx('tap_wood');
      return { habit: removed, index, wasCompleted };
    },
    [applyRoutineUpdate]
  );

  const restoreHabit = useCallback(
    (
      period: RoutinePeriod,
      habit: HabitItem,
      index: number,
      wasCompleted: boolean = false
    ) => {
      applyRoutineUpdate(
        period,
        (routine) => {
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
        },
        wasCompleted ? { addCompletedHabitId: habit.id } : undefined
      );

      void soundEngine.playSfx('tap_wood');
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
      const previousHabitIds = routinesRef.current[period].habits.map(
        (h) => h.id
      );
      const defaults = brand.createDefaultRoutines()[period];
      const defaultIdSet = new Set(defaults.habits.map((h) => h.id));
      const orphanedIds = previousHabitIds.filter(
        (id) => !defaultIdSet.has(id)
      );

      applyRoutineUpdate(
        period,
        () => defaults,
        orphanedIds.length > 0 ? { pruneHabitIds: orphanedIds } : undefined
      );

      if (period === activePeriodRef.current && soundEngine.getState().ambientActive) {
        if (defaults.ambientSound === 'off') {
          void soundEngine.setAmbient(period, false);
        } else {
          void soundEngine.setAmbient(defaults.ambientSound, true);
        }
      }

      void soundEngine.playSfx('tap_wood');
    },
    [applyRoutineUpdate, brand]
  );

  const dismissAuthNotice = useCallback(() => {
    setAuthNotice(null);
  }, []);

  const retrySync = useCallback(async () => {
    const activeUser = userRef.current;
    if (!activeUser) return;

    setAuthNotice(null);
    writeFailedRef.current = false;
    const dateKey = todayDateKeyRef.current;
    const latestToday =
      checkinsRef.current[dateKey] ?? createEmptyCheckin(dateKey);

    const ok = await runTrackedWrite(activeUser.uid, async () => {
      await Promise.all([
        saveAllUserRoutines(activeUser.uid, routinesRef.current),
        saveUserCheckin(activeUser.uid, latestToday),
      ]);
    });

    if (ok) {
      editedRoutinePeriodsRef.current.clear();
      hasLocalCheckinEditsRef.current = false;
    } else {
      setAuthNotice({
        message: 'Could not complete sync right now. Please try again shortly.',
        tone: 'warning',
      });
    }
  }, [runTrackedWrite]);

  const triggerSignInAndSync = useCallback(async () => {
    setAuthNotice(null);
    void soundEngine.playSfx('tap_wood');

    if (userRef.current) {
      await retrySync();
      return;
    }

    skipNextAutoHydrateRef.current = true;
    const result = await signInWithGoogle();

    if (result.status === 'signed_in' && result.user) {
      const signedInUser = result.user;
      const token = ++hydrationTokenRef.current;
      setUser(signedInUser);
      userRef.current = signedInUser;
      writeFailedRef.current = false;
      setSyncStatus('syncing');

      try {
        const [remoteRoutines, remoteCheckins] = await Promise.all([
          loadUserRoutines(signedInUser.uid),
          loadUserCheckins(signedInUser.uid),
        ]);

        if (token !== hydrationTokenRef.current) return;

        const dateKey = todayDateKeyRef.current;
        const localToday =
          checkinsRef.current[dateKey] ?? createEmptyCheckin(dateKey);
        const remoteToday = remoteCheckins[dateKey];

        // Merge routines per period: keep local only for periods explicitly customized in this session.
        const finalRoutines: Record<RoutinePeriod, RoutineConfig> = {
          morning: editedRoutinePeriodsRef.current.has('morning')
            ? routinesRef.current.morning
            : remoteRoutines.morning ?? routinesRef.current.morning,
          afternoon: editedRoutinePeriodsRef.current.has('afternoon')
            ? routinesRef.current.afternoon
            : remoteRoutines.afternoon ?? routinesRef.current.afternoon,
          evening: editedRoutinePeriodsRef.current.has('evening')
            ? routinesRef.current.evening
            : remoteRoutines.evening ?? routinesRef.current.evening,
        };

        const mergedTodayIds = Array.from(
          new Set([
            ...(remoteToday?.completedHabitIds ?? []),
            ...localToday.completedHabitIds,
          ])
        );

        const finalTodayCheckin: DailyCheckin = {
          dateKey,
          completedHabitIds: mergedTodayIds,
          completedPeriods: computeCompletedPeriods(
            mergedTodayIds,
            finalRoutines
          ),
          mood: hasLocalCheckinEditsRef.current
            ? localToday.mood || remoteToday?.mood || ''
            : remoteToday?.mood || localToday.mood || '',
          reflection: hasLocalCheckinEditsRef.current
            ? localToday.reflection || remoteToday?.reflection || ''
            : remoteToday?.reflection || localToday.reflection || '',
          updatedAt: new Date().toISOString(),
        };

        routinesRef.current = finalRoutines;
        setRoutines(finalRoutines);

        const mergedCheckins: Record<string, DailyCheckin> = {
          ...remoteCheckins,
          ...checkinsRef.current,
          [dateKey]: finalTodayCheckin,
        };
        checkinsRef.current = mergedCheckins;
        setCheckins(mergedCheckins);

        const saved = await runTrackedWrite(signedInUser.uid, async () => {
          await Promise.all([
            saveAllUserRoutines(signedInUser.uid, finalRoutines),
            saveUserCheckin(signedInUser.uid, finalTodayCheckin),
          ]);
        });

        if (saved) {
          editedRoutinePeriodsRef.current.clear();
          hasLocalCheckinEditsRef.current = false;
          void soundEngine.playSfx('habit_complete');
        } else {
          setAuthNotice({
            message:
              'Signed in, though your routines could not sync yet. Tap Sync again shortly.',
            tone: 'warning',
          });
        }
      } catch {
        if (token !== hydrationTokenRef.current) return;
        writeFailedRef.current = true;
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
          `Pop-up sign-in was blocked. Open ${brand.meta.name} in a full browser window to sign in.`,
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
  }, [brand.meta.name, retrySync, runTrackedWrite]);

  const signOut = useCallback(async () => {
    void soundEngine.playSfx('tap_wood');
    hydrationTokenRef.current += 1;
    pendingWritesRef.current = 0;
    writeFailedRef.current = false;

    let signOutError: unknown = null;
    try {
      await signOutUser();
    } catch (err) {
      signOutError = err;
    }

    const freshDateKey = getLocalDateKey();
    const freshRoutines = brand.createDefaultRoutines();
    const freshCheckins: Record<string, DailyCheckin> = {
      [freshDateKey]: createEmptyCheckin(freshDateKey),
    };

    todayDateKeyRef.current = freshDateKey;
    setTodayDateKey(freshDateKey);

    routinesRef.current = freshRoutines;
    setRoutines(freshRoutines);

    checkinsRef.current = freshCheckins;
    setCheckins(freshCheckins);

    editedRoutinePeriodsRef.current.clear();
    hasLocalCheckinEditsRef.current = false;

    userRef.current = null;
    setUser(null);
    setSyncStatus('idle');
    setAuthNotice(
      signOutError
        ? {
            message:
              'Cleared your local session, though sign-out could not reach the network.',
            tone: 'warning',
          }
        : null
    );
  }, [brand]);

  const value = useMemo<RoutineContextValue>(
    () => ({
      activePeriod,
      currentRealPeriod,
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
      retrySync,
      signOut,
      streak,
      pendingCelebration,
      dismissCelebration,
    }),
    [
      streak,
      pendingCelebration,
      dismissCelebration,
      activePeriod,
      currentRealPeriod,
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
      retrySync,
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
