import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, type AppStateStatus } from 'react-native';
import { useBrand } from '../brand';
import { useRoutines } from '../state/RoutineContext';
import { morningShieldBridge } from './morningShieldBridge';
import {
  DEFAULT_MORNING_SHIELD_SETTINGS,
  type MorningAppPickerProps,
  type MorningShieldSettings,
  type ShieldAuthorizationState,
  type ShieldSelectionSummary,
  hasSelectedApps,
} from './types';

export interface MorningShieldContextValue {
  isNativeSupported: boolean;
  authState: ShieldAuthorizationState;
  settings: MorningShieldSettings;
  isMorningCompleteToday: boolean;
  isCurrentlyLocked: boolean;
  statusMessage: string | null;
  pickerVisible: boolean;
  openAppPicker: () => Promise<void>;
  closeAppPicker: () => void;
  requestPermission: () => Promise<ShieldAuthorizationState>;
  setEnabled: (enabled: boolean) => Promise<void>;
  setLockStartTime: (hour: number, minute: number) => Promise<void>;
  emergencyUnlockToday: () => void;
  relockForMorning: () => void;
  dismissStatusMessage: () => void;
}

const MorningShieldContext = createContext<MorningShieldContextValue | null>(null);

function isInsideMorningLockWindow(
  settings: MorningShieldSettings,
  now: Date = new Date()
): boolean {
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const startMins = settings.lockStartHour * 60 + settings.lockStartMinute;
  const endMins = settings.unlockFallbackHour * 60;
  return currentMins >= startMins && currentMins < endMins;
}

export function MorningShieldProvider({
  children,
}: {
  children: React.ReactNode;
}): React.ReactElement {
  const brand = useBrand();
  const { todayDateKey, todayCheckin } = useRoutines();

  const brandId = brand.meta.id;
  const storageKey = `${brandId}:morning_shield_v1`;
  const selectionId = `${brandId}_morning_shield_selection`;
  const shieldId = `${brandId}_morning_shield_ui`;
  const activityName = `${brandId}_morning_lock`;

  const isNativeSupported = morningShieldBridge.isNativeSupported;

  const [authState, setAuthState] = useState<ShieldAuthorizationState>(() =>
    morningShieldBridge.getAuthorizationState()
  );
  const [settings, setSettings] = useState<MorningShieldSettings>(() => {
    const saved = morningShieldBridge.loadSettings(storageKey);
    const liveSummary = isNativeSupported
      ? morningShieldBridge.getSelectionSummary(selectionId)
      : saved?.selectionSummary ?? DEFAULT_MORNING_SHIELD_SETTINGS.selectionSummary;
    return {
      ...DEFAULT_MORNING_SHIELD_SETTINGS,
      ...(saved ?? {}),
      selectionSummary: hasSelectedApps(liveSummary)
        ? liveSummary
        : saved?.selectionSummary ?? DEFAULT_MORNING_SHIELD_SETTINGS.selectionSummary,
    };
  });
  const [isCurrentlyLocked, setIsCurrentlyLocked] = useState<boolean>(() =>
    morningShieldBridge.isShieldCurrentlyActive()
  );
  const [pickerVisible, setPickerVisible] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  const isMorningCompleteToday = todayCheckin.completedPeriods.includes('morning');

  const persistSettings = useCallback(
    (next: MorningShieldSettings) => {
      settingsRef.current = next;
      setSettings(next);
      morningShieldBridge.saveSettings(storageKey, next);
    },
    [storageKey]
  );

  const syncBrandShieldOverlay = useCallback(() => {
    if (!isNativeSupported) return;
    const morningColors = brand.themes.morning.colors;
    const copy = brand.copy.morningShield;
    morningShieldBridge.applyBrandShieldStyle(shieldId, {
      title: copy.shieldOverlayTitle,
      subtitle: copy.shieldOverlaySubtitle,
      primaryButtonLabel: copy.shieldOverlayPrimaryButton,
      iconSystemName: copy.shieldIconSystemName,
      accentHex: morningColors.accentPrimary,
      canvasHex: morningColors.bgCanvas,
      inkHex: morningColors.textPrimary,
      secondaryInkHex: morningColors.textSecondary,
    });
  }, [brand, isNativeSupported, shieldId]);

  const applyScheduleAndLockState = useCallback(
    async (
      nextSettings: MorningShieldSettings,
      morningDoneToday: boolean,
      dateKey: string
    ) => {
      if (!isNativeSupported) {
        setIsCurrentlyLocked(false);
        return;
      }

      const currentAuth = morningShieldBridge.getAuthorizationState();
      setAuthState(currentAuth);

      if (
        !nextSettings.enabled ||
        currentAuth !== 'approved' ||
        !hasSelectedApps(nextSettings.selectionSummary)
      ) {
        morningShieldBridge.stopDailyMorningLock(activityName);
        morningShieldBridge.releaseLockNow(selectionId);
        setIsCurrentlyLocked(false);
        return;
      }

      syncBrandShieldOverlay();

      try {
        await morningShieldBridge.scheduleDailyMorningLock({
          activityName,
          selectionId,
          shieldId,
          startHour: nextSettings.lockStartHour,
          startMinute: nextSettings.lockStartMinute,
          fallbackEndHour: nextSettings.unlockFallbackHour,
        });
      } catch {
        setStatusMessage(
          'Could not register the daily Screen Time schedule. Check iOS Screen Time permissions.'
        );
      }

      const unlockedForToday =
        morningDoneToday || nextSettings.unlockedDateKey === dateKey;

      if (unlockedForToday) {
        morningShieldBridge.releaseLockNow(selectionId);
        setIsCurrentlyLocked(false);
      } else if (isInsideMorningLockWindow(nextSettings)) {
        morningShieldBridge.engageLockNow(selectionId, shieldId);
        setIsCurrentlyLocked(true);
      } else {
        setIsCurrentlyLocked(morningShieldBridge.isShieldCurrentlyActive());
      }
    },
    [activityName, isNativeSupported, selectionId, shieldId, syncBrandShieldOverlay]
  );

  // Automatic unlock the instant the user completes their Morning routine today.
  useEffect(() => {
    const current = settingsRef.current;
    if (!current.enabled) return;

    if (isMorningCompleteToday && current.unlockedDateKey !== todayDateKey) {
      const updated: MorningShieldSettings = {
        ...current,
        unlockedDateKey: todayDateKey,
      };
      persistSettings(updated);
      if (isNativeSupported) {
        morningShieldBridge.releaseLockNow(selectionId);
      }
      setIsCurrentlyLocked(false);
      return;
    }

    if (isNativeSupported && authState === 'approved') {
      void applyScheduleAndLockState(current, isMorningCompleteToday, todayDateKey);
    }
  }, [
    isMorningCompleteToday,
    todayDateKey,
    authState,
    isNativeSupported,
    persistSettings,
    selectionId,
    applyScheduleAndLockState,
  ]);

  // Refresh live Screen Time authorization & shield state whenever returning to foreground.
  useEffect(() => {
    if (!isNativeSupported) return;
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state !== 'active') return;
      const latestAuth = morningShieldBridge.getAuthorizationState();
      setAuthState(latestAuth);
      const liveSummary = morningShieldBridge.getSelectionSummary(selectionId);
      const current = settingsRef.current;
      if (
        liveSummary.applicationCount !== current.selectionSummary.applicationCount ||
        liveSummary.categoryCount !== current.selectionSummary.categoryCount ||
        liveSummary.webDomainCount !== current.selectionSummary.webDomainCount
      ) {
        persistSettings({ ...current, selectionSummary: liveSummary });
      }
      setIsCurrentlyLocked(morningShieldBridge.isShieldCurrentlyActive());
    });
    return () => sub.remove();
  }, [isNativeSupported, persistSettings, selectionId]);

  const requestPermission = useCallback(async (): Promise<ShieldAuthorizationState> => {
    setStatusMessage(null);
    if (!isNativeSupported) {
      return 'unsupported';
    }
    const nextAuth = await morningShieldBridge.requestAuthorization();
    setAuthState(nextAuth);
    if (nextAuth === 'denied') {
      setStatusMessage(
        'Screen Time access was denied. You can enable it anytime in iOS Settings > Screen Time.'
      );
    } else if (nextAuth === 'approved') {
      syncBrandShieldOverlay();
    }
    return nextAuth;
  }, [isNativeSupported, syncBrandShieldOverlay]);

  const openAppPicker = useCallback(async () => {
    setStatusMessage(null);
    if (!isNativeSupported) return;
    let currentAuth = morningShieldBridge.getAuthorizationState();
    setAuthState(currentAuth);
    if (currentAuth !== 'approved') {
      currentAuth = await requestPermission();
      if (currentAuth !== 'approved') {
        return;
      }
    }
    setPickerVisible(true);
  }, [isNativeSupported, requestPermission]);

  const closeAppPicker = useCallback(() => {
    setPickerVisible(false);
  }, []);

  const handleNativeSelectionChange = useCallback(
    (summary: ShieldSelectionSummary) => {
      const updated: MorningShieldSettings = {
        ...settingsRef.current,
        selectionSummary: summary,
      };
      persistSettings(updated);
      if (updated.enabled) {
        void applyScheduleAndLockState(updated, isMorningCompleteToday, todayDateKey);
      }
    },
    [applyScheduleAndLockState, isMorningCompleteToday, persistSettings, todayDateKey]
  );

  const setEnabled = useCallback(
    async (enabled: boolean) => {
      setStatusMessage(null);
      if (!enabled) {
        const updated: MorningShieldSettings = {
          ...settingsRef.current,
          enabled: false,
        };
        persistSettings(updated);
        morningShieldBridge.stopDailyMorningLock(activityName);
        morningShieldBridge.releaseLockNow(selectionId);
        setIsCurrentlyLocked(false);
        return;
      }

      if (isNativeSupported) {
        let currentAuth = morningShieldBridge.getAuthorizationState();
        setAuthState(currentAuth);
        if (currentAuth !== 'approved') {
          currentAuth = await requestPermission();
          if (currentAuth !== 'approved') {
            return;
          }
        }
      }

      const updated: MorningShieldSettings = {
        ...settingsRef.current,
        enabled: true,
        // If morning is already done today, mark unlocked for today so it starts cleanly tomorrow.
        unlockedDateKey: isMorningCompleteToday
          ? todayDateKey
          : settingsRef.current.unlockedDateKey === todayDateKey
            ? todayDateKey
            : null,
      };
      persistSettings(updated);

      if (isNativeSupported) {
        if (!hasSelectedApps(updated.selectionSummary)) {
          setPickerVisible(true);
        } else {
          await applyScheduleAndLockState(
            updated,
            isMorningCompleteToday,
            todayDateKey
          );
        }
      }
    },
    [
      activityName,
      applyScheduleAndLockState,
      isMorningCompleteToday,
      isNativeSupported,
      persistSettings,
      requestPermission,
      selectionId,
      todayDateKey,
    ]
  );

  const setLockStartTime = useCallback(
    async (hour: number, minute: number) => {
      const updated: MorningShieldSettings = {
        ...settingsRef.current,
        lockStartHour: hour,
        lockStartMinute: minute,
      };
      persistSettings(updated);
      if (updated.enabled && isNativeSupported) {
        await applyScheduleAndLockState(
          updated,
          isMorningCompleteToday,
          todayDateKey
        );
      }
    },
    [applyScheduleAndLockState, isMorningCompleteToday, isNativeSupported, persistSettings, todayDateKey]
  );

  const emergencyUnlockToday = useCallback(() => {
    const updated: MorningShieldSettings = {
      ...settingsRef.current,
      unlockedDateKey: todayDateKey,
    };
    persistSettings(updated);
    morningShieldBridge.releaseLockNow(selectionId);
    setIsCurrentlyLocked(false);
  }, [persistSettings, selectionId, todayDateKey]);

  const relockForMorning = useCallback(() => {
    if (!isNativeSupported || !hasSelectedApps(settingsRef.current.selectionSummary)) {
      return;
    }
    const updated: MorningShieldSettings = {
      ...settingsRef.current,
      enabled: true,
      unlockedDateKey: null,
    };
    persistSettings(updated);
    syncBrandShieldOverlay();
    morningShieldBridge.engageLockNow(selectionId, shieldId);
    setIsCurrentlyLocked(true);
  }, [isNativeSupported, persistSettings, selectionId, shieldId, syncBrandShieldOverlay]);

  const dismissStatusMessage = useCallback(() => {
    setStatusMessage(null);
  }, []);

  const value = useMemo<MorningShieldContextValue>(
    () => ({
      isNativeSupported,
      authState,
      settings,
      isMorningCompleteToday,
      isCurrentlyLocked,
      statusMessage,
      pickerVisible,
      openAppPicker,
      closeAppPicker,
      requestPermission,
      setEnabled,
      setLockStartTime,
      emergencyUnlockToday,
      relockForMorning,
      dismissStatusMessage,
    }),
    [
      isNativeSupported,
      authState,
      settings,
      isMorningCompleteToday,
      isCurrentlyLocked,
      statusMessage,
      pickerVisible,
      openAppPicker,
      closeAppPicker,
      requestPermission,
      setEnabled,
      setLockStartTime,
      emergencyUnlockToday,
      relockForMorning,
      dismissStatusMessage,
    ]
  );

  const NativePicker: React.ComponentType<MorningAppPickerProps> =
    morningShieldBridge.NativeAppPicker;

  return (
    <MorningShieldContext.Provider value={value}>
      {children}
      <NativePicker
        visible={pickerVisible}
        selectionId={selectionId}
        headerText={brand.copy.morningShield.toggleTitle}
        footerText={brand.copy.morningShield.toggleDescription}
        onSelectionChange={handleNativeSelectionChange}
        onDismiss={closeAppPicker}
      />
    </MorningShieldContext.Provider>
  );
}

export function useMorningShield(): MorningShieldContextValue {
  const ctx = useContext(MorningShieldContext);
  if (!ctx) {
    throw new Error('useMorningShield must be used within a MorningShieldProvider');
  }
  return ctx;
}
