import type React from 'react';
import type {
  MorningAppPickerProps,
  MorningShieldBridge,
  MorningShieldSettings,
  ShieldSelectionSummary,
} from './types';

const EMPTY_SELECTION: ShieldSelectionSummary = {
  applicationCount: 0,
  categoryCount: 0,
  webDomainCount: 0,
};

function NullAppPicker(_props: MorningAppPickerProps): React.ReactElement | null {
  return null;
}

function readLocalSettings(storageKey: string): MorningShieldSettings | null {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<MorningShieldSettings>;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      enabled: Boolean(parsed.enabled),
      lockStartHour:
        typeof parsed.lockStartHour === 'number' ? parsed.lockStartHour : 5,
      lockStartMinute:
        typeof parsed.lockStartMinute === 'number' ? parsed.lockStartMinute : 0,
      unlockFallbackHour:
        typeof parsed.unlockFallbackHour === 'number'
          ? parsed.unlockFallbackHour
          : 12,
      unlockedDateKey:
        typeof parsed.unlockedDateKey === 'string'
          ? parsed.unlockedDateKey
          : null,
      selectionSummary: parsed.selectionSummary ?? EMPTY_SELECTION,
    };
  } catch {
    return null;
  }
}

function writeLocalSettings(
  storageKey: string,
  settings: MorningShieldSettings
): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or private-browsing errors.
  }
}

/**
 * Web bridge: zero native Screen Time imports so web bundles stay lean.
 * Persists user preference cleanly in localStorage while reporting
 * isNativeSupported = false so Settings displays honest iOS mobile guidance.
 */
export const morningShieldBridge: MorningShieldBridge = {
  isNativeSupported: false,
  getAuthorizationState: () => 'unsupported',
  requestAuthorization: async () => 'unsupported',
  loadSettings: readLocalSettings,
  saveSettings: writeLocalSettings,
  getSelectionSummary: () => EMPTY_SELECTION,
  isShieldCurrentlyActive: () => false,
  applyBrandShieldStyle: () => {},
  scheduleDailyMorningLock: async () => {},
  stopDailyMorningLock: () => {},
  engageLockNow: () => {},
  releaseLockNow: () => {},
  NativeAppPicker: NullAppPicker,
};
