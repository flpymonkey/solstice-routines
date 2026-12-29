import React from 'react';
import { Platform } from 'react-native';
import * as DeviceActivity from 'react-native-device-activity';
import type {
  MorningAppPickerProps,
  MorningShieldBridge,
  MorningShieldSettings,
  NativeShieldStyle,
  ShieldAuthorizationState,
  ShieldSelectionSummary,
} from './types';

const EMPTY_SELECTION: ShieldSelectionSummary = {
  applicationCount: 0,
  categoryCount: 0,
  webDomainCount: 0,
};

function parseHexColor(hex: string): { red: number; green: number; blue: number; alpha: number } {
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length !== 6) {
    return { red: 185, green: 92, blue: 62, alpha: 1 };
  }
  const num = parseInt(cleaned, 16);
  if (Number.isNaN(num)) {
    return { red: 185, green: 92, blue: 62, alpha: 1 };
  }
  return {
    red: (num >> 16) & 255,
    green: (num >> 8) & 255,
    blue: num & 255,
    alpha: 1,
  };
}

function isScreenTimeAvailable(): boolean {
  if (Platform.OS !== 'ios') return false;
  try {
    return Boolean(DeviceActivity.isAvailable());
  } catch {
    return false;
  }
}

function mapAuthStatus(status: number | undefined): ShieldAuthorizationState {
  if (status === DeviceActivity.AuthorizationStatus.approved) return 'approved';
  if (status === DeviceActivity.AuthorizationStatus.denied) return 'denied';
  return 'not_determined';
}

function NativeIosAppPicker({
  visible,
  selectionId,
  headerText,
  footerText,
  onSelectionChange,
  onDismiss,
}: MorningAppPickerProps): React.ReactElement | null {
  if (!visible || !isScreenTimeAvailable()) {
    return null;
  }

  const SheetPicker = DeviceActivity.DeviceActivitySelectionSheetViewPersisted;
  return React.createElement(SheetPicker, {
    style: { width: 1, height: 1, position: 'absolute', opacity: 0 },
    familyActivitySelectionId: selectionId,
    includeEntireCategory: true,
    headerText: headerText ?? null,
    footerText: footerText ?? null,
    onSelectionChange: (event) => {
      const meta = event.nativeEvent;
      onSelectionChange({
        applicationCount: meta.applicationCount ?? 0,
        categoryCount: meta.categoryCount ?? 0,
        webDomainCount: meta.webDomainCount ?? 0,
      });
    },
    onDismissRequest: () => {
      onDismiss();
    },
  });
}

/**
 * Native iOS Screen Time bridge backed by Apple's FamilyControls,
 * ManagedSettings, and DeviceActivity frameworks via react-native-device-activity.
 *
 * Gracefully degrades when run on Android, iOS Simulator, or Expo Go where
 * Screen Time extensions are unavailable.
 */
export const morningShieldBridge: MorningShieldBridge = {
  get isNativeSupported(): boolean {
    return isScreenTimeAvailable();
  },

  getAuthorizationState(): ShieldAuthorizationState {
    if (!isScreenTimeAvailable()) return 'unsupported';
    try {
      return mapAuthStatus(DeviceActivity.getAuthorizationStatus());
    } catch {
      return 'unsupported';
    }
  },

  async requestAuthorization(): Promise<ShieldAuthorizationState> {
    if (!isScreenTimeAvailable()) return 'unsupported';
    try {
      await DeviceActivity.requestAuthorization('individual');
      // Apple's authorizationStatus occasionally lags right after sheet dismiss.
      const immediate = DeviceActivity.getAuthorizationStatus();
      if (immediate !== DeviceActivity.AuthorizationStatus.notDetermined) {
        return mapAuthStatus(immediate);
      }
      const polled = await DeviceActivity.pollAuthorizationStatus({
        pollIntervalMs: 250,
        maxAttempts: 12,
      });
      return mapAuthStatus(polled);
    } catch {
      return this.getAuthorizationState();
    }
  },

  loadSettings(storageKey: string): MorningShieldSettings | null {
    if (!isScreenTimeAvailable()) return null;
    try {
      const raw = DeviceActivity.userDefaultsGet<string>(storageKey);
      if (!raw || typeof raw !== 'string') return null;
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
  },

  saveSettings(storageKey: string, settings: MorningShieldSettings): void {
    if (!isScreenTimeAvailable()) return;
    try {
      DeviceActivity.userDefaultsSet(storageKey, JSON.stringify(settings));
    } catch {
      // Gracefully ignore UserDefaults errors.
    }
  },

  getSelectionSummary(selectionId: string): ShieldSelectionSummary {
    if (!isScreenTimeAvailable()) return EMPTY_SELECTION;
    try {
      const meta = DeviceActivity.activitySelectionMetadata({
        activitySelectionId: selectionId,
      });
      if (!meta) return EMPTY_SELECTION;
      return {
        applicationCount: meta.applicationCount ?? 0,
        categoryCount: meta.categoryCount ?? 0,
        webDomainCount: meta.webDomainCount ?? 0,
      };
    } catch {
      return EMPTY_SELECTION;
    }
  },

  isShieldCurrentlyActive(): boolean {
    if (!isScreenTimeAvailable()) return false;
    try {
      return Boolean(DeviceActivity.isShieldActive());
    } catch {
      return false;
    }
  },

  applyBrandShieldStyle(shieldId: string, style: NativeShieldStyle): void {
    if (!isScreenTimeAvailable()) return;
    try {
      const shieldConfig: DeviceActivity.ShieldConfiguration = {
        title: style.title,
        subtitle: style.subtitle,
        primaryButtonLabel: style.primaryButtonLabel,
        iconSystemName: style.iconSystemName,
        backgroundBlurStyle: DeviceActivity.UIBlurEffectStyle.systemMaterialLight,
        backgroundColor: parseHexColor(style.canvasHex),
        titleColor: parseHexColor(style.inkHex),
        subtitleColor: parseHexColor(style.secondaryInkHex),
        iconTint: parseHexColor(style.accentHex),
        primaryButtonBackgroundColor: parseHexColor(style.accentHex),
        primaryButtonLabelColor: { red: 255, green: 253, blue: 248, alpha: 1 },
      };

      const shieldActions: DeviceActivity.ShieldActions = {
        primary: {
          behavior: 'close',
        },
      };

      DeviceActivity.updateShieldWithId(shieldConfig, shieldActions, shieldId);
      DeviceActivity.updateShield(shieldConfig, shieldActions);
    } catch {
      // Ignore shield customization failures on older iOS minor versions.
    }
  },

  async scheduleDailyMorningLock({
    activityName,
    selectionId,
    shieldId,
    startHour,
    startMinute,
    fallbackEndHour,
  }): Promise<void> {
    if (!isScreenTimeAvailable()) return;

    DeviceActivity.configureActions({
      activityName,
      callbackName: 'intervalDidStart',
      actions: [
        {
          type: 'blockSelection',
          familyActivitySelectionId: selectionId,
          shieldId,
        },
      ],
    });

    DeviceActivity.configureActions({
      activityName,
      callbackName: 'intervalDidEnd',
      actions: [
        {
          type: 'unblockSelection',
          familyActivitySelectionId: selectionId,
        },
      ],
    });

    await DeviceActivity.startMonitoring(
      activityName,
      {
        intervalStart: { hour: startHour, minute: startMinute },
        intervalEnd: { hour: fallbackEndHour, minute: 0 },
        repeats: true,
      },
      []
    );
  },

  stopDailyMorningLock(activityName: string): void {
    if (!isScreenTimeAvailable()) return;
    try {
      DeviceActivity.stopMonitoring([activityName]);
    } catch {
      // Ignore if monitor wasn't active.
    }
  },

  engageLockNow(selectionId: string, shieldId: string): void {
    if (!isScreenTimeAvailable()) return;
    try {
      DeviceActivity.useShieldWithId(shieldId);
      DeviceActivity.blockSelection({ activitySelectionId: selectionId });
    } catch {
      // Ignore transient ManagedSettings errors.
    }
  },

  releaseLockNow(selectionId: string): void {
    if (!isScreenTimeAvailable()) return;
    try {
      DeviceActivity.unblockSelection({ activitySelectionId: selectionId });
    } catch {
      try {
        DeviceActivity.resetBlocks();
      } catch {
        // Ignore cleanup errors.
      }
    }
  },

  NativeAppPicker: NativeIosAppPicker,
};
