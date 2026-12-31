import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Tiny JSON key/value helper over AsyncStorage (localStorage on web).
 * All failures are swallowed so persistence never blocks the UI.
 */
export async function readLocalJSON<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function writeLocalJSON(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota / unavailable storage errors.
  }
}
