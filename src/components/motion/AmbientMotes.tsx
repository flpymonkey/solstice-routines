import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import {
  USE_NATIVE_DRIVER,
  useReducedMotion,
} from '../../theme/motion';
import { getTheme, type TimePeriod } from '../../theme/tokens';

export interface AmbientMotesProps {
  /** Circadian period tint (defaults to active ThemeContext period) */
  period?: TimePeriod;
  /** Number of drifting motes (default 8, capped <= 14 for smooth 60fps mobile) */
  count?: number;
  /** Overall opacity multiplier (0..1, default 0.85) */
  intensity?: number;
  /** Pauses all loops cleanly when false (e.g. hidden modals) */
  active?: boolean;
  style?: StyleProp<ViewStyle>;
}

interface MoteSeed {
  id: string;
  leftPct: number;
  topPct: number;
  size: number;
  durationMs: number;
  delayMs: number;
  swayX: number;
  riseY: number;
  tone: 'warm' | 'sage' | 'orb';
}

const MOTE_SEEDS: readonly MoteSeed[] = [
  { id: 'm1', leftPct: 12, topPct: 76, size: 7, durationMs: 6800, delayMs: 0, swayX: 11, riseY: 88, tone: 'warm' },
  { id: 'm2', leftPct: 26, topPct: 84, size: 5, durationMs: 7900, delayMs: 900, swayX: -9, riseY: 96, tone: 'sage' },
  { id: 'm3', leftPct: 41, topPct: 72, size: 8, durationMs: 6400, delayMs: 1700, swayX: 12, riseY: 84, tone: 'orb' },
  { id: 'm4', leftPct: 58, topPct: 82, size: 6, durationMs: 8400, delayMs: 400, swayX: -12, riseY: 94, tone: 'warm' },
  { id: 'm5', leftPct: 73, topPct: 74, size: 5.5, durationMs: 7200, delayMs: 1400, swayX: 10, riseY: 86, tone: 'sage' },
  { id: 'm6', leftPct: 86, topPct: 80, size: 7.5, durationMs: 8800, delayMs: 2200, swayX: -10, riseY: 92, tone: 'warm' },
  { id: 'm7', leftPct: 19, topPct: 56, size: 5, durationMs: 7600, delayMs: 2700, swayX: 8, riseY: 74, tone: 'orb' },
  { id: 'm8', leftPct: 81, topPct: 58, size: 6, durationMs: 6900, delayMs: 1200, swayX: -11, riseY: 78, tone: 'orb' },
  { id: 'm9', leftPct: 48, topPct: 88, size: 5.5, durationMs: 8100, delayMs: 3100, swayX: 9, riseY: 98, tone: 'sage' },
  { id: 'm10', leftPct: 66, topPct: 62, size: 6.5, durationMs: 7400, delayMs: 650, swayX: -8, riseY: 80, tone: 'warm' },
  { id: 'm11', leftPct: 33, topPct: 66, size: 4.5, durationMs: 9000, delayMs: 1950, swayX: 10, riseY: 82, tone: 'warm' },
  { id: 'm12', leftPct: 91, topPct: 68, size: 5, durationMs: 7700, delayMs: 2500, swayX: -7, riseY: 76, tone: 'sage' },
];

function FloatingMote({
  seed,
  color,
  intensity,
  active,
}: {
  seed: MoteSeed;
  color: string;
  intensity: number;
  active: boolean;
}): React.ReactElement {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) {
      progress.setValue(0);
      return;
    }

    let cancelled = false;
    let loopAnim: Animated.CompositeAnimation | null = null;

    const timer = setTimeout(() => {
      if (cancelled) return;
      progress.setValue(0);
      loopAnim = Animated.loop(
        Animated.timing(progress, {
          toValue: 1,
          duration: seed.durationMs,
          easing: Easing.linear,
          useNativeDriver: USE_NATIVE_DRIVER,
        })
      );
      loopAnim.start();
    }, seed.delayMs);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      loopAnim?.stop();
    };
  }, [active, progress, seed.delayMs, seed.durationMs]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [28, -seed.riseY],
  });

  const translateX = progress.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: [0, seed.swayX, 0, -seed.swayX * 0.85, 0],
  });

  const scale = progress.interpolate({
    inputRange: [0, 0.2, 0.8, 1],
    outputRange: [0.55, 1, 0.92, 0.5],
  });

  // Boundary-invisible opacity curve so loop resets are completely seamless
  const opacity = progress.interpolate({
    inputRange: [0, 0.16, 0.55, 0.86, 1],
    outputRange: [0, 0.72 * intensity, 0.82 * intensity, 0.45 * intensity, 0],
  });

  return (
    <Animated.View
      style={[
        styles.mote,
        {
          left: `${seed.leftPct}%`,
          top: `${seed.topPct}%`,
          width: seed.size,
          height: seed.size,
          borderRadius: seed.size / 2,
          backgroundColor: color,
          opacity,
          transform: [{ translateY }, { translateX }, { scale }],
        },
      ]}
    />
  );
}

export function AmbientMotes({
  period,
  count = 8,
  intensity = 0.85,
  active = true,
  style,
}: AmbientMotesProps): React.ReactElement | null {
  const { theme: contextTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const theme = period ? getTheme(period) : contextTheme;

  if (reducedMotion || !active) {
    return null;
  }

  const safeCount = Math.max(1, Math.min(MOTE_SEEDS.length, Math.round(count)));
  const safeIntensity = Math.max(0, Math.min(1, intensity));
  const motes = MOTE_SEEDS.slice(0, safeCount);

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.container, style]}
    >
      {motes.map((seed) => {
        const color =
          seed.tone === 'warm'
            ? theme.colors.lanternGlow
            : seed.tone === 'sage'
            ? theme.colors.successBloom
            : theme.colors.orbCore;

        return (
          <FloatingMote
            key={seed.id}
            seed={seed}
            color={color}
            intensity={safeIntensity}
            active={active}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  mote: {
    position: 'absolute',
  },
});
