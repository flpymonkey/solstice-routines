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

export interface CrossFadeViewProps {
  /** Triggers a serene fade + micro-drift transition whenever this key changes */
  transitionKey: string | number;
  /** Vertical drift in px (default 6) */
  offsetY?: number;
  /** Opacity fade duration in ms (default 280) */
  duration?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function CrossFadeView({
  transitionKey,
  offsetY = 6,
  duration = MOTION.durations.periodCrossfade,
  style,
  children,
}: CrossFadeViewProps): React.ReactElement {
  const reducedMotion = useReducedMotion();
  const opacity = useRef(new Animated.Value(1)).current;
  const translateY = useRef(new Animated.Value(0)).current;
  const prevKey = useRef<string | number>(transitionKey);

  useEffect(() => {
    if (prevKey.current === transitionKey) {
      return;
    }
    prevKey.current = transitionKey;

    if (reducedMotion) {
      opacity.setValue(0.35);
      translateY.setValue(0);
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

    opacity.setValue(0);
    translateY.setValue(offsetY);

    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        easing: MOTION.easing.calm,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        ...springGentle,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);

    anim.start();

    return () => {
      anim.stop();
    };
  }, [transitionKey, offsetY, duration, reducedMotion, opacity, translateY]);

  return (
    <Animated.View
      style={[
        {
          opacity,
          transform: [{ translateY }],
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}
