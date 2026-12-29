import React, { useEffect, useId, useMemo, useRef } from 'react';
import {
  Animated,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { useTheme } from '../../theme/ThemeContext';
import {
  MOTION,
  USE_NATIVE_DRIVER,
  useReducedMotion,
} from '../../theme/motion';
import { getTheme, type TimePeriod } from '../../theme/tokens';

export type BreathPhase = 'inhale' | 'exhale';

export interface BreathingLotusOrbProps {
  /** Overall square diameter in pixels (default 228, frames a 200px RitualProgressRing) */
  size?: number;
  /** Optional circadian period override (defaults to active ThemeContext period) */
  period?: TimePeriod;
  /** Smoothly eases lotus to a calm resting pose when paused */
  paused?: boolean;
  /** Alias for !paused (false pauses cleanly when modal hidden) */
  active?: boolean;
  /** Inhale duration in ms (default 4000ms) */
  inhaleMs?: number;
  /** Exhale duration in ms (default 6000ms — calming 4-6 parasympathetic breath) */
  exhaleMs?: number;
  /** Fires in exact lockstep at each inhale / exhale inflection */
  onPhaseChange?: (phase: BreathPhase) => void;
  style?: StyleProp<ViewStyle>;
}

const OUTER_PETAL_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const;
const INNER_PETAL_ANGLES = [0, 60, 120, 180, 240, 300] as const;

export function BreathingLotusOrb({
  size = 228,
  period,
  paused = false,
  active = true,
  inhaleMs = MOTION.durations.breathInhale,
  exhaleMs = MOTION.durations.breathExhale,
  onPhaseChange,
  style,
}: BreathingLotusOrbProps): React.ReactElement {
  const { theme: contextTheme } = useTheme();
  const theme = period ? getTheme(period) : contextTheme;
  const reducedMotion = useReducedMotion();
  const rawId = useId();
  const uid = useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ''), [rawId]);

  const breath = useRef(new Animated.Value(0.35)).current;
  const phaseCallbackRef = useRef(onPhaseChange);
  phaseCallbackRef.current = onPhaseChange;

  const isRunning = !paused && active;

  useEffect(() => {
    if (!isRunning) {
      const settle = Animated.timing(breath, {
        toValue: 0.35,
        duration: 450,
        easing: MOTION.easing.calm,
        useNativeDriver: USE_NATIVE_DRIVER,
      });
      settle.start();
      return () => {
        settle.stop();
      };
    }

    let cancelled = false;
    let currentAnim: Animated.CompositeAnimation | null = null;

    const runInhale = (): void => {
      if (cancelled) return;
      phaseCallbackRef.current?.('inhale');
      currentAnim = Animated.timing(breath, {
        toValue: 1,
        duration: inhaleMs,
        easing: MOTION.easing.organic,
        useNativeDriver: USE_NATIVE_DRIVER,
      });
      currentAnim.start(({ finished }) => {
        if (finished && !cancelled) {
          runExhale();
        }
      });
    };

    const runExhale = (): void => {
      if (cancelled) return;
      phaseCallbackRef.current?.('exhale');
      currentAnim = Animated.timing(breath, {
        toValue: 0,
        duration: exhaleMs,
        easing: MOTION.easing.organic,
        useNativeDriver: USE_NATIVE_DRIVER,
      });
      currentAnim.start(({ finished }) => {
        if (finished && !cancelled) {
          runInhale();
        }
      });
    };

    breath.setValue(0);
    runInhale();

    return () => {
      cancelled = true;
      currentAnim?.stop();
    };
  }, [isRunning, inhaleMs, exhaleMs, breath]);

  // Unique gradient IDs scoped to instance + period
  const ids = {
    halo: `sol-lotus-halo-${theme.period}-${uid}`,
    outer: `sol-lotus-outer-${theme.period}-${uid}`,
    inner: `sol-lotus-inner-${theme.period}-${uid}`,
    core: `sol-lotus-core-${theme.period}-${uid}`,
  };

  const palette =
    theme.period === 'evening'
      ? {
          halo: '#E4B974',
          outerTop: '#A6D6BE',
          outerBottom: '#4E7D78',
          innerTop: '#F8DFAB',
          innerBottom: '#C9984C',
          core: '#FAF3DF',
        }
      : theme.period === 'afternoon'
      ? {
          halo: '#F6DB98',
          outerTop: '#9ACBB3',
          outerBottom: '#3D7A5E',
          innerTop: '#F7DC94',
          innerBottom: '#D4943A',
          core: '#FFFDF0',
        }
      : {
          halo: '#FAD6A5',
          outerTop: '#F6C0A2',
          outerBottom: '#C96244',
          innerTop: '#FBE1B4',
          innerBottom: '#DF8B4C',
          core: '#FFF9EC',
        };

  // Layer A: Outer radial mist
  const haloScale = reducedMotion
    ? 1
    : breath.interpolate({
        inputRange: [0, 1],
        outputRange: [0.88, 1.12],
      });

  const haloOpacity = breath.interpolate({
    inputRange: [0, 1],
    outputRange: [0.22, 0.46],
  });

  // Layer B: 8 outer translucent organic lotus petals
  const outerScale = reducedMotion
    ? 0.94
    : breath.interpolate({
        inputRange: [0, 1],
        outputRange: [0.82, 1.06],
      });

  const outerRotate = reducedMotion
    ? '0deg'
    : breath.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '10deg'],
      });

  const outerOpacity = breath.interpolate({
    inputRange: [0, 1],
    outputRange: [0.24, 0.44],
  });

  // Layer C: 6 inner warm golden petals with lagged organic response
  const innerScale = reducedMotion
    ? 0.9
    : breath.interpolate({
        inputRange: [0, 0.22, 1],
        outputRange: [0.78, 0.84, 1.03],
      });

  const innerRotate = reducedMotion
    ? '0deg'
    : breath.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '-8deg'],
      });

  const innerOpacity = breath.interpolate({
    inputRange: [0, 1],
    outputRange: [0.28, 0.52],
  });

  return (
    <View
      pointerEvents="none"
      style={[styles.container, { width: size, height: size }, style]}
    >
      {/* Layer A: Concentric halo mist */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: haloOpacity,
            transform: [{ scale: haloScale }],
          },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 220 220">
          <Defs>
            <RadialGradient id={ids.halo} cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={palette.core} stopOpacity={0.75} />
              <Stop offset="52%" stopColor={palette.halo} stopOpacity={0.42} />
              <Stop offset="100%" stopColor={palette.halo} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={110} cy={110} r={106} fill={`url(#${ids.halo})`} />
        </Svg>
      </Animated.View>

      {/* Layer B: 8 outer translucent organic lotus petals */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: outerOpacity,
            transform: [{ scale: outerScale }, { rotate: outerRotate }],
          },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 220 220">
          <Defs>
            <LinearGradient id={ids.outer} x1="50%" y1="0%" x2="50%" y2="100%">
              <Stop offset="0%" stopColor={palette.outerTop} stopOpacity={0.9} />
              <Stop offset="100%" stopColor={palette.outerBottom} stopOpacity={0.35} />
            </LinearGradient>
          </Defs>
          <G>
            {OUTER_PETAL_ANGLES.map((angle) => (
              <Path
                key={`outer-${angle}`}
                d="M 110 18 C 129 44, 132 76, 110 105 C 88 76, 91 44, 110 18 Z"
                fill={`url(#${ids.outer})`}
                transform={`rotate(${angle} 110 110)`}
              />
            ))}
          </G>
        </Svg>
      </Animated.View>

      {/* Layer C: 6 inner golden petals & luminous core halo */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: innerOpacity,
            transform: [{ scale: innerScale }, { rotate: innerRotate }],
          },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 220 220">
          <Defs>
            <LinearGradient id={ids.inner} x1="50%" y1="0%" x2="50%" y2="100%">
              <Stop offset="0%" stopColor={palette.innerTop} stopOpacity={0.92} />
              <Stop offset="100%" stopColor={palette.innerBottom} stopOpacity={0.32} />
            </LinearGradient>
            <RadialGradient id={ids.core} cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={palette.core} stopOpacity={0.78} />
              <Stop offset="100%" stopColor={palette.halo} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <G>
            {INNER_PETAL_ANGLES.map((angle) => (
              <Path
                key={`inner-${angle}`}
                d="M 110 38 C 125 58, 126 84, 110 106 C 94 84, 95 58, 110 38 Z"
                fill={`url(#${ids.inner})`}
                transform={`rotate(${angle} 110 110)`}
              />
            ))}
          </G>
          <Circle cx={110} cy={110} r={54} fill={`url(#${ids.core})`} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
