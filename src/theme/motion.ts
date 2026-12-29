import { useEffect, useState } from 'react';
import { AccessibilityInfo, Easing, Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export const USE_NATIVE_DRIVER: boolean = Platform.OS !== 'web';

export interface SpringSpec {
  stiffness: number;
  damping: number;
  mass: number;
}

/** Crisp, immediate physical press/release with zero wobble (buttons, chips, pills) */
export const springTactile: SpringSpec = {
  stiffness: 360,
  damping: 24,
  mass: 0.85,
};

/** Unhurried, silky glide with calm deceleration (cascades, sheets, cross-fades) */
export const springGentle: SpringSpec = {
  stiffness: 180,
  damping: 22,
  mass: 1.0,
};

/** Joyful micro-overshoot (~6–8%) that settles softly (check-off pop, blooms, progress ring) */
export const springBloom: SpringSpec = {
  stiffness: 220,
  damping: 14,
  mass: 0.95,
};

/** Confident, clean lateral slide without sluggishness (segmented tabs, indicator pills) */
export const springSnappy: SpringSpec = {
  stiffness: 260,
  damping: 24,
  mass: 0.9,
};

export const MOTION = {
  springs: {
    tactile: springTactile,
    gentle: springGentle,
    bloom: springBloom,
    snappy: springSnappy,
  },
  durations: {
    staggerStep: 55,
    staggerMax: 330,
    checkDraw: 240,
    rippleExpand: 440,
    sparkleFlight: 580,
    periodCrossfade: 280,
    breathInhale: 4000,
    breathExhale: 6000,
    reducedFade: 140,
  },
  easing: {
    calm: Easing.out(Easing.cubic),
    organic: Easing.inOut(Easing.sin),
    decelerate: Easing.out(Easing.quad),
  },
} as const;

export type HapticKind =
  | 'light'
  | 'medium'
  | 'success'
  | 'tap'
  | 'check'
  | 'celebrate'
  | 'soft';

/**
 * Safely triggers tactile iOS/Android haptics via expo-haptics.
 * No-ops gracefully on Web and swallows unsupported-device errors.
 */
export function triggerHaptic(kind: HapticKind): void {
  if (Platform.OS === 'web') {
    return;
  }

  try {
    switch (kind) {
      case 'soft':
        void Haptics.selectionAsync().catch(() => {});
        break;
      case 'light':
      case 'tap':
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        break;
      case 'medium':
      case 'check':
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
        break;
      case 'success':
      case 'celebrate':
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
          () => {}
        );
        break;
    }
  } catch {
    // Gracefully ignore haptic errors on simulators or unsupported hardware
  }
}

interface WebMediaQueryList {
  matches: boolean;
  addEventListener?: (type: 'change', listener: (ev: { matches: boolean }) => void) => void;
  removeEventListener?: (type: 'change', listener: (ev: { matches: boolean }) => void) => void;
}

function getWebReducedMotionQuery(): WebMediaQueryList | null {
  if (Platform.OS !== 'web') return null;
  const g = globalThis as {
    window?: {
      matchMedia?: (query: string) => WebMediaQueryList;
    };
  };
  if (typeof g.window?.matchMedia !== 'function') {
    return null;
  }
  return g.window.matchMedia('(prefers-reduced-motion: reduce)');
}

/**
 * Cross-platform Reduced Motion hook respecting:
 * - iOS / Android: AccessibilityInfo.isReduceMotionEnabled()
 * - Web: window.matchMedia('(prefers-reduced-motion: reduce)')
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    const mq = getWebReducedMotionQuery();
    return Boolean(mq?.matches);
  });

  useEffect(() => {
    if (Platform.OS === 'web') {
      const mq = getWebReducedMotionQuery();
      if (!mq) return;

      setReduced(Boolean(mq.matches));
      const handleChange = (event: { matches: boolean }): void => {
        setReduced(Boolean(event.matches));
      };
      mq.addEventListener?.('change', handleChange);
      return () => {
        mq.removeEventListener?.('change', handleChange);
      };
    }

    let isMounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (isMounted) {
          setReduced(Boolean(enabled));
        }
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        if (isMounted) {
          setReduced(Boolean(enabled));
        }
      }
    );

    return () => {
      isMounted = false;
      subscription?.remove();
    };
  }, []);

  return reduced;
}
