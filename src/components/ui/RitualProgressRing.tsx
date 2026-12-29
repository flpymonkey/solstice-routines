import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useTheme } from '../../theme/ThemeContext';
import {
  MOTION,
  springBloom,
  USE_NATIVE_DRIVER,
  useReducedMotion,
} from '../../theme/motion';

export interface RitualProgressRingProps {
  /** Normalized completion value between 0 and 1 */
  progress: number;
  /** Outer diameter in pixels */
  size?: number;
  /** Stroke thickness of the progress ring */
  strokeWidth?: number;
  /** Adds a calm 8-second sinusoidal breathing halo for Guided Ritual timer mode */
  breathing?: boolean;
  /** Displays a luminous leading tip dot along the active arc */
  showGlowDot?: boolean;
  /** Enables tactile Duolingo-style spring overshoot + subtle pop when progress increases (keep false for 1s countdown ticks) */
  springOnChange?: boolean;
  /** Optional color overrides */
  trackColor?: string;
  fillColor?: string;
  /** Centered content (e.g. fraction count or countdown timer) */
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function RitualProgressRing({
  progress,
  size = 64,
  strokeWidth = 5,
  breathing = false,
  showGlowDot = false,
  springOnChange = false,
  trackColor,
  fillColor,
  children,
  style,
}: RitualProgressRingProps): React.ReactElement {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const rawId = useId();
  const uid = useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ''), [rawId]);
  const targetProgress = clamp01(progress);

  const animatedValue = useRef(new Animated.Value(targetProgress)).current;
  const prevTargetRef = useRef<number>(targetProgress);
  const [renderedProgress, setRenderedProgress] = useState<number>(targetProgress);

  const ringPopScale = useRef(new Animated.Value(1)).current;
  const breathAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const listenerId = animatedValue.addListener(({ value }) => {
      setRenderedProgress(clamp01(value));
    });

    const prevTarget = prevTargetRef.current;
    prevTargetRef.current = targetProgress;

    if (reducedMotion) {
      animatedValue.setValue(targetProgress);
      setRenderedProgress(targetProgress);
      return () => {
        animatedValue.removeListener(listenerId);
      };
    }

    const arcAnim = springOnChange
      ? Animated.spring(animatedValue, {
          toValue: targetProgress,
          ...springBloom,
          useNativeDriver: false,
        })
      : Animated.timing(animatedValue, {
          toValue: targetProgress,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        });

    arcAnim.start();

    let popAnim: Animated.CompositeAnimation | null = null;
    if (springOnChange && targetProgress > prevTarget + 0.005) {
      popAnim = Animated.sequence([
        Animated.spring(ringPopScale, {
          toValue: 1.045,
          ...springBloom,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(ringPopScale, {
          toValue: 1,
          ...MOTION.springs.gentle,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]);
      popAnim.start();
    }

    return () => {
      arcAnim.stop();
      popAnim?.stop();
      animatedValue.removeListener(listenerId);
    };
  }, [animatedValue, targetProgress, springOnChange, reducedMotion, ringPopScale]);

  useEffect(() => {
    if (!breathing || reducedMotion) {
      breathAnim.setValue(0.3);
      return;
    }

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathAnim, {
          toValue: 1,
          duration: MOTION.durations.breathInhale,
          easing: MOTION.easing.organic,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(breathAnim, {
          toValue: 0,
          duration: MOTION.durations.breathExhale,
          easing: MOTION.easing.organic,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loop.start();

    return () => {
      loop.stop();
    };
  }, [breathing, reducedMotion, breathAnim]);

  const resolvedTrack = trackColor ?? theme.colors.progressTrack;
  const resolvedFill = fillColor ?? theme.colors.progressFill;
  const gradId = `sol-ring-${theme.period}-${uid}`;

  const padding = showGlowDot ? Math.max(4, strokeWidth) : 2;
  const center = size / 2;
  const radius = Math.max(4, (size - strokeWidth - padding * 2) / 2);
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - renderedProgress);

  // Leading dot geometry (starting at 12 o'clock, moving clockwise)
  const angleRad = renderedProgress * Math.PI * 2 - Math.PI / 2;
  const dotX = center + radius * Math.cos(angleRad);
  const dotY = center + radius * Math.sin(angleRad);

  const haloScale = breathAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.88, 1.04],
  });

  const haloOpacity = breathAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.18, 0.38],
  });

  const innerHaloSize = Math.max(24, size - strokeWidth * 3.8);

  return (
    <Animated.View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          transform: [{ scale: ringPopScale }],
        },
        style,
      ]}
    >
      {breathing ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.breathingHalo,
            {
              width: innerHaloSize,
              height: innerHaloSize,
              borderRadius: innerHaloSize / 2,
              backgroundColor: theme.colors.accentGlow,
              opacity: haloOpacity,
              transform: [{ scale: haloScale }],
            },
          ]}
        />
      ) : null}

      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Defs>
          <LinearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={resolvedFill} />
            <Stop
              offset="100%"
              stopColor={
                fillColor
                  ? resolvedFill
                  : theme.period === 'evening'
                  ? theme.colors.accentWarm
                  : theme.colors.accentPrimary
              }
            />
          </LinearGradient>
        </Defs>

        {/* Subtle circular track */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          stroke={resolvedTrack}
          strokeWidth={strokeWidth}
          fill="none"
        />

        {/* Sweeping goal-gradient progress arc */}
        {renderedProgress > 0.002 ? (
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={`url(#${gradId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${circumference} ${circumference}`}
            strokeDashoffset={dashOffset}
            fill="none"
            transform={`rotate(-90 ${center} ${center})`}
          />
        ) : null}

        {/* Optional luminous leading glow tip (strictly between 0% and 100%) */}
        {showGlowDot && renderedProgress > 0.005 && renderedProgress < 0.999 ? (
          <>
            <Circle
              cx={dotX}
              cy={dotY}
              r={strokeWidth * 1.25}
              fill={resolvedFill}
              opacity={0.32}
            />
            <Circle
              cx={dotX}
              cy={dotY}
              r={strokeWidth * 0.58}
              fill={theme.colors.orbCore}
            />
          </>
        ) : null}
      </Svg>

      {children ? <View style={styles.centerContent}>{children}</View> : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  breathingHalo: {
    position: 'absolute',
  },
  centerContent: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
