import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import {
  Auth,
  GoogleAuthProvider,
  User,
  getAuth,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Firestore,
  collection,
  doc,
  getDocs,
  getFirestore,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { activeBrand } from '../brand';
import {
  AmbientSoundKey,
  DailyCheckin,
  FirestoreCheckinDoc,
  FirestoreRoutineDoc,
  HABIT_ICON_KEYS,
  HabitIconKey,
  HabitItem,
  MoodKey,
  ROUTINE_PERIODS,
  RoutineConfig,
  RoutinePeriod,
  ScripturePassage,
} from '../types/routine';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  };
}

export interface AuthSignInResult {
  user: User | null;
  status:
    | 'signed_in'
    | 'popup_blocked'
    | 'cancelled'
    | 'redirecting_localhost'
    | 'unavailable'
    | 'error';
  message?: string;
  openUrl?: string;
}

const VALID_PERIODS = new Set<string>(ROUTINE_PERIODS);
const VALID_SOUNDS = new Set<string>(['morning', 'afternoon', 'evening', 'off']);
const VALID_MOODS = new Set<string>([
  'calm',
  'energized',
  'grateful',
  'grounded',
  'rested',
  '',
]);
const VALID_ICONS = new Set<string>(HABIT_ICON_KEYS);

const CURRENT_APP_ID = activeBrand.meta.id;

function getRoutineDocId(uid: string, period: RoutinePeriod, appId: string = CURRENT_APP_ID): string {
  return appId === 'solstice' ? `${uid}_${period}` : `${uid}_${appId}_${period}`;
}

function getCheckinDocId(uid: string, dateKey: string, appId: string = CURRENT_APP_ID): string {
  return appId === 'solstice' ? `${uid}_${dateKey}` : `${uid}_${appId}_${dateKey}`;
}

function matchesCurrentApp(data: Record<string, unknown>, appId: string = CURRENT_APP_ID): boolean {
  const docAppId =
    typeof data.appId === 'string' && data.appId.trim().length > 0
      ? data.appId.trim()
      : 'solstice';
  return docAppId === appId;
}

const hasValidConfig = Boolean(
  firebaseConfig &&
    typeof firebaseConfig.apiKey === 'string' &&
    firebaseConfig.apiKey.length > 0 &&
    typeof firebaseConfig.projectId === 'string' &&
    firebaseConfig.projectId.length > 0
);

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (hasValidConfig) {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(app);
  const databaseId =
    typeof firebaseConfig.firestoreDatabaseId === 'string' &&
    firebaseConfig.firestoreDatabaseId.trim().length > 0
      ? firebaseConfig.firestoreDatabaseId.trim()
      : undefined;
  db = databaseId ? getFirestore(app, databaseId) : getFirestore(app);
}

export function isCloudSyncAvailable(): boolean {
  return Boolean(app && auth && db);
}

export function getFirebaseAuth(): Auth | null {
  return auth;
}

export function getFirebaseDb(): Firestore | null {
  return db;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData.map((provider) => ({
          providerId: provider.providerId,
          displayName: provider.displayName,
          email: provider.email,
          photoUrl: provider.photoURL,
        })) ?? [],
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function getBrowserUrl(): string | undefined {
  if (typeof window === 'undefined' || !window.location) {
    return undefined;
  }
  return window.location.href;
}

function isRunningInIframe(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export async function signInWithGoogle(): Promise<AuthSignInResult> {
  if (!auth) {
    return {
      user: null,
      status: 'unavailable',
      message: 'Cloud sync is not configured in this environment.',
    };
  }

  // Ensure web popup sign-in uses localhost rather than 127.0.0.1 for OAuth origin matching.
  if (typeof window !== 'undefined' && window.location?.hostname === '127.0.0.1') {
    const nextUrl = new URL(window.location.href);
    nextUrl.hostname = 'localhost';
    const targetUrl = nextUrl.toString();
    window.location.replace(targetUrl);
    return {
      user: null,
      status: 'redirecting_localhost',
      openUrl: targetUrl,
      message: 'Switching to localhost to finish sign-in.',
    };
  }

  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });

  try {
    const credential = await signInWithPopup(auth, provider);
    return {
      user: credential.user,
      status: 'signed_in',
    };
  } catch (err: unknown) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';

    if (
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request'
    ) {
      return {
        user: null,
        status: 'cancelled',
        message: 'Sign-in was cancelled.',
      };
    }

    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/operation-not-supported-in-this-environment' ||
      isRunningInIframe()
    ) {
      return {
        user: null,
        status: 'popup_blocked',
        openUrl: getBrowserUrl(),
        message: `Pop-up sign-in was blocked in this view. Open ${activeBrand.meta.name} in a full browser tab to sign in.`,
      };
    }

    return {
      user: null,
      status: 'error',
      openUrl: getBrowserUrl(),
      message:
        err instanceof Error
          ? err.message
          : 'Unable to sign in right now. Please try again.',
    };
  }
}

export async function signOutUser(): Promise<void> {
  if (!auth) return;
  await signOut(auth);
}

export function subscribeAuthState(
  callback: (user: User | null) => void
): () => void {
  if (!auth) {
    callback(null);
    return () => undefined;
  }
  return onAuthStateChanged(auth, callback);
}

function sanitizeReminderTime(value: string): string {
  const trimmed = value.trim();
  if (/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(trimmed)) {
    return trimmed;
  }
  return '07:15';
}

function sanitizeScripture(value: unknown): ScripturePassage | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const raw = value as Record<string, unknown>;
  const reference =
    typeof raw.reference === 'string' ? raw.reference.trim().slice(0, 80) : '';
  const text =
    typeof raw.text === 'string' ? raw.text.trim().slice(0, 400) : '';
  if (!reference || !text) return undefined;
  const translation =
    typeof raw.translation === 'string' && raw.translation.trim().length > 0
      ? raw.translation.trim().slice(0, 24)
      : undefined;
  return translation ? { reference, text, translation } : { reference, text };
}

function sanitizeHabit(habit: HabitItem, index: number): HabitItem {
  const fallbackIcon = activeBrand.iconKeys[0] ?? 'sparkle';
  const icon: HabitIconKey = VALID_ICONS.has(habit.icon)
    ? habit.icon
    : fallbackIcon;
  const duration = Number.isFinite(habit.durationMinutes)
    ? Math.max(1, Math.min(60, Math.round(habit.durationMinutes)))
    : 3;
  const scripture = sanitizeScripture(habit.scripture);

  const sanitized: HabitItem = {
    id: (habit.id || `habit-${index + 1}`).slice(0, 64),
    title: (habit.title || 'Mindful pause').trim().slice(0, 80),
    cue: (habit.cue || '').trim().slice(0, 140),
    durationMinutes: duration,
    icon,
  };
  if (scripture) {
    sanitized.scripture = scripture;
  }
  return sanitized;
}

function normalizeRoutineDoc(
  data: Record<string, unknown>
): RoutineConfig | null {
  if (!matchesCurrentApp(data)) {
    return null;
  }

  const period = String(data.period ?? '');
  if (!VALID_PERIODS.has(period)) {
    return null;
  }

  const rawHabits = Array.isArray(data.habits) ? data.habits : [];
  const habits: HabitItem[] = rawHabits
    .slice(0, 25)
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) =>
      sanitizeHabit(
        {
          id: String(item.id ?? `habit-${idx + 1}`),
          title: String(item.title ?? 'Mindful pause'),
          cue: String(item.cue ?? ''),
          durationMinutes: Number(item.durationMinutes ?? 3),
          icon: String(item.icon ?? 'sparkle') as HabitIconKey,
          scripture: sanitizeScripture(item.scripture),
        },
        idx
      )
    );

  const rawAmbient = String(data.ambientSound ?? period);
  const ambientSound: AmbientSoundKey = VALID_SOUNDS.has(rawAmbient)
    ? (rawAmbient as AmbientSoundKey)
    : (period as AmbientSoundKey);

  const routineScripture = sanitizeScripture(data.scripture);

  const normalized: RoutineConfig = {
    period: period as RoutinePeriod,
    title: String(data.title ?? 'Daily Ritual').slice(0, 80),
    subtitle: String(data.subtitle ?? '').slice(0, 140),
    reminderTime: sanitizeReminderTime(String(data.reminderTime ?? '07:15')),
    ambientSound,
    habits,
    updatedAt: String(data.updatedAt ?? new Date().toISOString()).slice(0, 40),
  };
  if (routineScripture) {
    normalized.scripture = routineScripture;
  }
  return normalized;
}

function normalizeCheckinDoc(
  data: Record<string, unknown>
): DailyCheckin | null {
  if (!matchesCurrentApp(data)) {
    return null;
  }

  const dateKey = String(data.dateKey ?? '');
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(dateKey)) {
    return null;
  }

  const completedHabitIds = Array.isArray(data.completedHabitIds)
    ? data.completedHabitIds
        .filter((id): id is string => typeof id === 'string')
        .slice(0, 100)
    : [];

  const completedPeriods = Array.isArray(data.completedPeriods)
    ? (data.completedPeriods.filter(
        (p): p is RoutinePeriod =>
          typeof p === 'string' && VALID_PERIODS.has(p)
      ) as RoutinePeriod[]).slice(0, 3)
    : [];

  const rawMood = typeof data.mood === 'string' ? data.mood : '';
  const mood: MoodKey | '' = VALID_MOODS.has(rawMood)
    ? (rawMood as MoodKey | '')
    : '';

  const reflection =
    typeof data.reflection === 'string' ? data.reflection.slice(0, 300) : '';

  return {
    dateKey,
    completedHabitIds,
    completedPeriods,
    mood,
    reflection,
    updatedAt: String(data.updatedAt ?? new Date().toISOString()).slice(0, 40),
  };
}

export async function loadUserRoutines(
  uid: string
): Promise<Partial<Record<RoutinePeriod, RoutineConfig>>> {
  if (!db) return {};
  const path = 'routines';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid));
    const snapshot = await getDocs(q);
    const result: Partial<Record<RoutinePeriod, RoutineConfig>> = {};
    snapshot.forEach((docSnap) => {
      const normalized = normalizeRoutineDoc(
        docSnap.data() as Record<string, unknown>
      );
      if (normalized) {
        result[normalized.period] = normalized;
      }
    });
    return result;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveUserRoutine(
  uid: string,
  routine: RoutineConfig
): Promise<void> {
  if (!db) return;
  const docId = getRoutineDocId(uid, routine.period);
  const path = `routines/${docId}`;
  const ambientSound: AmbientSoundKey = VALID_SOUNDS.has(routine.ambientSound)
    ? routine.ambientSound
    : routine.period;

  const routineScripture = sanitizeScripture(routine.scripture);
  const payload: FirestoreRoutineDoc = {
    ownerId: uid,
    appId: CURRENT_APP_ID,
    period: routine.period,
    title: routine.title.trim().slice(0, 80) || 'Daily Ritual',
    subtitle: (routine.subtitle || '').trim().slice(0, 140),
    reminderTime: sanitizeReminderTime(routine.reminderTime),
    ambientSound,
    habits: routine.habits.slice(0, 25).map(sanitizeHabit),
    updatedAt: new Date().toISOString(),
  };
  if (routineScripture) {
    payload.scripture = routineScripture;
  }

  try {
    await setDoc(doc(db, 'routines', docId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveAllUserRoutines(
  uid: string,
  routines: Record<RoutinePeriod, RoutineConfig>
): Promise<void> {
  await Promise.all(
    ROUTINE_PERIODS.map((period) => saveUserRoutine(uid, routines[period]))
  );
}

export async function loadUserCheckins(
  uid: string
): Promise<Record<string, DailyCheckin>> {
  if (!db) return {};
  const path = 'checkins';
  try {
    const q = query(collection(db, path), where('ownerId', '==', uid));
    const snapshot = await getDocs(q);
    const result: Record<string, DailyCheckin> = {};
    snapshot.forEach((docSnap) => {
      const normalized = normalizeCheckinDoc(
        docSnap.data() as Record<string, unknown>
      );
      if (normalized) {
        result[normalized.dateKey] = normalized;
      }
    });
    return result;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveUserCheckin(
  uid: string,
  checkin: DailyCheckin
): Promise<void> {
  if (!db) return;
  const docId = getCheckinDocId(uid, checkin.dateKey);
  const path = `checkins/${docId}`;

  const completedHabitIds = Array.from(new Set(checkin.completedHabitIds)).slice(
    0,
    100
  );
  const completedPeriods = Array.from(
    new Set(
      checkin.completedPeriods.filter((p) => VALID_PERIODS.has(p))
    )
  ).slice(0, 3);
  const mood: MoodKey | '' =
    checkin.mood && VALID_MOODS.has(checkin.mood) ? checkin.mood : '';
  const reflection = (checkin.reflection ?? '').trim().slice(0, 300);

  const payload: FirestoreCheckinDoc = {
    ownerId: uid,
    appId: CURRENT_APP_ID,
    dateKey: checkin.dateKey,
    completedHabitIds,
    completedPeriods,
    mood,
    reflection,
    updatedAt: new Date().toISOString(),
  };

  try {
    await setDoc(doc(db, 'checkins', docId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
