import React, { useEffect, useRef } from 'react';
import {
  Animated,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  MOTION,
  springGentle,
  USE_NATIVE_DRIVER,
  useReducedMotion,
} from '../../theme/motion';

export interface StaggeredEntranceProps {
  /** Zero-based list index used to compute stagger delay */
  index?: number;
  /** Milliseconds between adjacent items (default 55ms) */
  staggerMs?: number;
  /** Maximum cap on stagger delay so lower items never feel sluggish (default 330ms) */
  maxDelayMs?: number;
  /** Initial vertical travel in px (default 14) */
  offsetY?: number;
  /** Replays the entrance smoothly whenever this key changes (e.g. activePeriod) */
  triggerKey?: string | number;
  /** Skip entrance animation */
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function StaggeredEntrance({
  index = 0,
  staggerMs = MOTION.durations.staggerStep,
  maxDelayMs = MOTION.durations.staggerMax,
  offsetY = 14,
  triggerKey,
  disabled = false,
  style,
  children,
}: StaggeredEntranceProps): React.ReactElement {
  const reducedMotion = useReducedMotion();
  const opacity = useRef(new Animated.Value(disabled ? 1 : 0)).current;
  const translateY = useRef(
    new Animated.Value(disabled || reducedMotion ? 0 : offsetY)
  ).current;
  const scale = useRef(
    new Animated.Value(disabled || reducedMotion ? 1 : 0.985)
  ).current;

  useEffect(() => {
    if (disabled) {
      opacity.setValue(1);
      translateY.setValue(0);
      scale.setValue(1);
      return;
    }

    if (reducedMotion) {
      opacity.setValue(0);
      translateY.setValue(0);
      scale.setValue(1);
      const fade = Animated.timing(opacity, {
        toValue: 1,
        duration: MOTION.durations.reducedFade,
        easing: MOTION.easing.calm,
        useNativeDriver: USE_NATIVE_DRIVER,
      });
      fade.start();
      return () => {
        fade.stop();
      };
    }

    const delay = Math.min(Math.max(0, index) * staggerMs, maxDelayMs);

    opacity.setValue(0);
    translateY.setValue(offsetY);
    scale.setValue(0.985);

    const entrance = Animated.sequence([
      Animated.delay(delay),
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: MOTION.durations.periodCrossfade,
          easing: MOTION.easing.calm,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          ...springGentle,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(scale, {
          toValue: 1,
          ...springGentle,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ]);

    entrance.start();

    return () => {
      entrance.stop();
    };
  }, [
    disabled,
    reducedMotion,
    index,
    staggerMs,
    maxDelayMs,
    offsetY,
    triggerKey,
    opacity,
    translateY,
    scale,
  ]);

  return (
    <Animated.View
      style={[
        {
          opacity,
          transform: [{ translateY }, { scale }],
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}
