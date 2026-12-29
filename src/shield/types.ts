import type React from 'react';

export type ShieldAuthorizationState =
  | 'unsupported'
  | 'not_determined'
  | 'denied'
  | 'approved';

export interface ShieldSelectionSummary {
  applicationCount: number;
  categoryCount: number;
  webDomainCount: number;
}

export interface MorningShieldSettings {
  enabled: boolean;
  /** Hour (0-23) when the daily morning app lock automatically starts. Default: 5 (5:00 AM). */
  lockStartHour: number;
  /** Minute (0-59) when the daily morning app lock automatically starts. Default: 0. */
  lockStartMinute: number;
  /** Safety fallback hour (0-23) when iOS automatically lifts the morning lock if not finished. Default: 12 (12:00 PM). */
  unlockFallbackHour: number;
  /** Local calendar date key (YYYY-MM-DD) when the morning routine already unlocked apps for today. */
  unlockedDateKey: string | null;
  selectionSummary: ShieldSelectionSummary;
}

export interface NativeShieldStyle {
  title: string;
  subtitle: string;
  primaryButtonLabel: string;
  iconSystemName: string;
  accentHex: string;
  canvasHex: string;
  inkHex: string;
  secondaryInkHex: string;
}

export interface MorningAppPickerProps {
  visible: boolean;
  selectionId: string;
  headerText?: string;
  footerText?: string;
  onSelectionChange: (summary: ShieldSelectionSummary) => void;
  onDismiss: () => void;
}

export interface MorningShieldBridge {
  readonly isNativeSupported: boolean;
  getAuthorizationState: () => ShieldAuthorizationState;
  requestAuthorization: () => Promise<ShieldAuthorizationState>;
  loadSettings: (storageKey: string) => MorningShieldSettings | null;
  saveSettings: (storageKey: string, settings: MorningShieldSettings) => void;
  getSelectionSummary: (selectionId: string) => ShieldSelectionSummary;
  isShieldCurrentlyActive: () => boolean;
  applyBrandShieldStyle: (shieldId: string, style: NativeShieldStyle) => void;
  scheduleDailyMorningLock: (params: {
    activityName: string;
    selectionId: string;
    shieldId: string;
    startHour: number;
    startMinute: number;
    fallbackEndHour: number;
  }) => Promise<void>;
  stopDailyMorningLock: (activityName: string) => void;
  engageLockNow: (selectionId: string, shieldId: string) => void;
  releaseLockNow: (selectionId: string) => void;
  NativeAppPicker: React.ComponentType<MorningAppPickerProps>;
}

export const DEFAULT_MORNING_SHIELD_SETTINGS: MorningShieldSettings = {
  enabled: false,
  lockStartHour: 5,
  lockStartMinute: 0,
  unlockFallbackHour: 12,
  unlockedDateKey: null,
  selectionSummary: {
    applicationCount: 0,
    categoryCount: 0,
    webDomainCount: 0,
  },
};

export function hasSelectedApps(summary: ShieldSelectionSummary): boolean {
  return (
    summary.applicationCount > 0 ||
    summary.categoryCount > 0 ||
    summary.webDomainCount > 0
  );
}

export function formatSelectionSummary(summary: ShieldSelectionSummary): string {
  const parts: string[] = [];
  if (summary.applicationCount > 0) {
    parts.push(
      `${summary.applicationCount} ${summary.applicationCount === 1 ? 'app' : 'apps'}`
    );
  }
  if (summary.categoryCount > 0) {
    parts.push(
      `${summary.categoryCount} ${summary.categoryCount === 1 ? 'category' : 'categories'}`
    );
  }
  if (summary.webDomainCount > 0) {
    parts.push(
      `${summary.webDomainCount} ${summary.webDomainCount === 1 ? 'site' : 'sites'}`
    );
  }
  return parts.length > 0 ? parts.join(' · ') : 'No apps selected yet';
}

export function formatClockLabel(hour: number, minute: number): string {
  const h = ((hour % 24) + 24) % 24;
  const m = Math.max(0, Math.min(59, minute));
  const suffix = h >= 12 ? 'PM' : 'AM';
  const displayHour = h % 12 === 0 ? 12 : h % 12;
  return `${displayHour}:${String(m).padStart(2, '0')} ${suffix}`;
}
