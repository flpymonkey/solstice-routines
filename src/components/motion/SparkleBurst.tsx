import React, { useEffect, useRef } from 'react';
import {
  Animated,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../../theme/ThemeContext';
import {
  MOTION,
  USE_NATIVE_DRIVER,
  useReducedMotion,
} from '../../theme/motion';

export interface SparkleBurstProps {
  /** Incrementing counter that fires a fresh burst on each change > 0 */
  burstKey?: number;
  /** Optional alias: incrementing counter or boolean edge (false -> true fires burst) */
  trigger?: number | boolean;
  /** Diameter of the burst overlay centered on its anchor (default 84) */
  size?: number;
  /** Primary 4-point star sparkle color (defaults to circadian accentWarm) */
  primaryColor?: string;
  /** Secondary botanical droplet color (defaults to circadian successBloom) */
  secondaryColor?: string;
  style?: StyleProp<ViewStyle>;
}

interface ParticleSpec {
  id: string;
  dx: number;
  dy: number;
  kind: 'star' | 'dot';
  spinDeg: number;
  peakScale: number;
  size: number;
}

const PARTICLES: readonly ParticleSpec[] = [
  // 4 cardinal golden 4-point sparkles
  { id: 'n', dx: 0, dy: -34, kind: 'star', spinDeg: 24, peakScale: 1.15, size: 11 },
  { id: 'e', dx: 35, dy: -2, kind: 'star', spinDeg: -22, peakScale: 1.1, size: 10 },
  { id: 's', dx: 1, dy: 33, kind: 'star', spinDeg: 20, peakScale: 1.05, size: 10 },
  { id: 'w', dx: -34, dy: 1, kind: 'star', spinDeg: -26, peakScale: 1.12, size: 11 },
  // 4 diagonal sage/terracotta botanical droplets
  { id: 'ne', dx: 22, dy: -23, kind: 'dot', spinDeg: 18, peakScale: 1.0, size: 6.5 },
  { id: 'se', dx: 23, dy: 21, kind: 'dot', spinDeg: -16, peakScale: 0.95, size: 6 },
  { id: 'sw', dx: -22, dy: 22, kind: 'dot', spinDeg: 20, peakScale: 1.0, size: 6.5 },
  { id: 'nw', dx: -23, dy: -21, kind: 'dot', spinDeg: -18, peakScale: 0.95, size: 6 },
];

export function SparkleBurst({
  burstKey,
  trigger,
  size = 84,
  primaryColor,
  secondaryColor,
  style,
}: SparkleBurstProps): React.ReactElement {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const activeSignal = burstKey !== undefined ? burstKey : trigger;
  const prevSignal = useRef<number | boolean | undefined>(activeSignal);

  useEffect(() => {
    const prev = prevSignal.current;
    prevSignal.current = activeSignal;

    if (reducedMotion) {
      progress.setValue(0);
      return;
    }

    const shouldFire =
      typeof activeSignal === 'number'
        ? activeSignal > 0 && activeSignal !== prev
        : typeof activeSignal === 'boolean'
        ? activeSignal && !prev
        : false;

    if (!shouldFire) {
      return;
    }

    progress.setValue(0);
    const anim = Animated.timing(progress, {
      toValue: 1,
      duration: MOTION.durations.sparkleFlight,
      easing: MOTION.easing.calm,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    anim.start();

    return () => {
      anim.stop();
    };
  }, [activeSignal, progress, reducedMotion]);

  if (reducedMotion) {
    return <View pointerEvents="none" style={[styles.empty, style]} />;
  }

  const starColor = primaryColor ?? theme.colors.accentWarm;
  const dotColor = secondaryColor ?? theme.colors.successBloom;
  const scaleRatio = size / 84;

  const ringScale = progress.interpolate({
    inputRange: [0, 0.72, 1],
    outputRange: [0.35, 1.38, 1.55],
  });

  const ringOpacity = progress.interpolate({
    inputRange: [0, 0.14, 0.75, 1],
    outputRange: [0, 0.68, 0.14, 0],
  });

  return (
    <View
      pointerEvents="none"
      style={[
        styles.container,
        {
          width: size,
          height: size,
        },
        style,
      ]}
    >
      {/* Expanding soft radial shimmer ring */}
      <Animated.View
        style={[
          styles.shimmerRing,
          {
            width: size * 0.52,
            height: size * 0.52,
            borderRadius: (size * 0.52) / 2,
            borderColor: starColor,
            opacity: ringOpacity,
            transform: [{ scale: ringScale }],
          },
        ]}
      />

      {/* 8 radiating botanical sparkle motes */}
      {PARTICLES.map((particle) => {
        const tx = progress.interpolate({
          inputRange: [0, 0.65, 1],
          outputRange: [
            0,
            particle.dx * scaleRatio * 0.88,
            particle.dx * scaleRatio,
          ],
        });
        const ty = progress.interpolate({
          inputRange: [0, 0.65, 1],
          outputRange: [
            0,
            particle.dy * scaleRatio * 0.88,
            particle.dy * scaleRatio,
          ],
        });
        const particleScale = progress.interpolate({
          inputRange: [0, 0.24, 0.75, 1],
          outputRange: [0.01, particle.peakScale, 0.72, 0.18],
        });
        const particleOpacity = progress.interpolate({
          inputRange: [0, 0.12, 0.68, 1],
          outputRange: [0, 1, 0.76, 0],
        });
        const particleRotate = progress.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', `${particle.spinDeg}deg`],
        });

        return (
          <Animated.View
            key={particle.id}
            style={[
              styles.particle,
              {
                opacity: particleOpacity,
                transform: [
                  { translateX: tx },
                  { translateY: ty },
                  { scale: particleScale },
                  { rotate: particleRotate },
                ],
              },
            ]}
          >
            {particle.kind === 'star' ? (
              <Svg width={particle.size} height={particle.size} viewBox="0 0 12 12">
                <Path
                  d="M6 0.5L7.4 4.6L11.5 6L7.4 7.4L6 11.5L4.6 7.4L0.5 6L4.6 4.6L6 0.5Z"
                  fill={starColor}
                />
              </Svg>
            ) : (
              <Svg width={particle.size} height={particle.size} viewBox="0 0 8 8">
                <Circle cx={4} cy={4} r={3.2} fill={dotColor} />
              </Svg>
            )}
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    width: 0,
    height: 0,
  },
  container: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  shimmerRing: {
    position: 'absolute',
    borderWidth: 1.75,
  },
  particle: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
