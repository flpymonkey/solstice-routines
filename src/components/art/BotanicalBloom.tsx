import React, { useEffect, useId, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import { useTheme } from '../../theme/ThemeContext';
import {
  MOTION,
  springBloom,
  USE_NATIVE_DRIVER,
  useReducedMotion,
} from '../../theme/motion';
import { getTheme, type TimePeriod } from '../../theme/tokens';

export interface BotanicalBloomProps {
  /** Overall square size in pixels */
  size?: number;
  /** Optional override period (defaults to active ThemeContext period) */
  period?: TimePeriod;
  /** Animate 3-beat celebratory unfurl + serene ambient glow */
  animated?: boolean;
  style?: StyleProp<ViewStyle>;
}

const OUTER_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const;
const INNER_ANGLES = [22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5] as const;

export function BotanicalBloom({
  size = 184,
  period,
  animated = true,
  style,
}: BotanicalBloomProps): React.ReactElement {
  const { theme: contextTheme } = useTheme();
  const theme = period ? getTheme(period) : contextTheme;
  const reducedMotion = useReducedMotion();
  const rawId = useId();
  const uid = useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ''), [rawId]);

  const shouldAnimate = animated && !reducedMotion;

  // 3-beat unfurl values: Beat 1 (bud/halo) -> Beat 2 (outer petals) -> Beat 3 (inner crown & pollen)
  const haloEntrance = useRef(new Animated.Value(shouldAnimate ? 0 : 1)).current;
  const outerScale = useRef(new Animated.Value(shouldAnimate ? 0.5 : 1)).current;
  const outerOpacity = useRef(new Animated.Value(shouldAnimate ? 0 : 1)).current;
  const innerScale = useRef(new Animated.Value(shouldAnimate ? 0.44 : 1)).current;
  const innerOpacity = useRef(new Animated.Value(shouldAnimate ? 0 : 1)).current;
  const innerTwist = useRef(new Animated.Value(shouldAnimate ? 0 : 1)).current;

  const ambientPulse = useRef(new Animated.Value(0.5)).current;
  const slowSpin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!shouldAnimate) {
      haloEntrance.setValue(1);
      outerScale.setValue(1);
      outerOpacity.setValue(1);
      innerScale.setValue(1);
      innerOpacity.setValue(1);
      innerTwist.setValue(1);
      ambientPulse.setValue(0.5);
      slowSpin.setValue(0);
      return;
    }

    haloEntrance.setValue(0);
    outerScale.setValue(0.5);
    outerOpacity.setValue(0);
    innerScale.setValue(0.44);
    innerOpacity.setValue(0);
    innerTwist.setValue(0);

    // Beat 1 (0ms): Warm luminous bud/halo swells
    const beat1 = Animated.timing(haloEntrance, {
      toValue: 1,
      duration: 420,
      easing: MOTION.easing.calm,
      useNativeDriver: USE_NATIVE_DRIVER,
    });

    // Beat 2 (45ms): Outer 8 sage petals unfurl with springBloom
    const beat2 = Animated.sequence([
      Animated.delay(45),
      Animated.parallel([
        Animated.spring(outerScale, {
          toValue: 1,
          ...springBloom,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(outerOpacity, {
          toValue: 1,
          duration: 380,
          easing: MOTION.easing.calm,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ]);

    // Beat 3 (135ms): Inner 8 golden crown petals & core bloom with subtle counter-twist settle
    const beat3 = Animated.sequence([
      Animated.delay(135),
      Animated.parallel([
        Animated.spring(innerScale, {
          toValue: 1,
          ...springBloom,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(innerTwist, {
          toValue: 1,
          ...springBloom,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(innerOpacity, {
          toValue: 1,
          duration: 380,
          easing: MOTION.easing.calm,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ]);

    const entrance = Animated.parallel([beat1, beat2, beat3]);

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(ambientPulse, {
          toValue: 1,
          duration: 3200,
          easing: MOTION.easing.organic,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(ambientPulse, {
          toValue: 0,
          duration: 3200,
          easing: MOTION.easing.organic,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const spinLoop = Animated.loop(
      Animated.timing(slowSpin, {
        toValue: 1,
        duration: 46000,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE_DRIVER,
      })
    );

    entrance.start();
    pulseLoop.start();
    spinLoop.start();

    return () => {
      entrance.stop();
      pulseLoop.stop();
      spinLoop.stop();
    };
  }, [
    shouldAnimate,
    haloEntrance,
    outerScale,
    outerOpacity,
    innerScale,
    innerOpacity,
    innerTwist,
    ambientPulse,
    slowSpin,
  ]);

  const haloEntranceScale = haloEntrance.interpolate({
    inputRange: [0, 1],
    outputRange: [0.6, 1],
  });

  const haloPulseScale = ambientPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1.07],
  });

  const haloOpacity = Animated.multiply(
    haloEntrance,
    ambientPulse.interpolate({
      inputRange: [0, 1],
      outputRange: [0.66, 1],
    })
  );

  const petalRotate = slowSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const innerRotate = innerTwist.interpolate({
    inputRange: [0, 1],
    outputRange: ['-14deg', '0deg'],
  });

  const ids = {
    halo: `sol-bloom-halo-${theme.period}-${uid}`,
    outerPetal: `sol-bloom-outer-${theme.period}-${uid}`,
    innerPetal: `sol-bloom-inner-${theme.period}-${uid}`,
    core: `sol-bloom-core-${theme.period}-${uid}`,
  };

  // Curated golden-and-sage circadian celebration palette
  const palette =
    theme.period === 'evening'
      ? {
          haloInner: '#F2C679',
          outerTop: '#9FD3B8',
          outerBottom: '#5D987D',
          innerTop: '#F8DFAB',
          innerBottom: '#D9A452',
          coreTop: '#FFF8E4',
          coreBottom: '#E4B974',
          mote: '#F8DFAB',
        }
      : theme.period === 'afternoon'
      ? {
          haloInner: '#F7DC94',
          outerTop: '#8FC4AA',
          outerBottom: '#3D7A5E',
          innerTop: '#F7D78C',
          innerBottom: '#D4943A',
          coreTop: '#FFFDF2',
          coreBottom: '#E8B85B',
          mote: '#D4943A',
        }
      : {
          haloInner: '#FAD9A6',
          outerTop: '#8DC1A7',
          outerBottom: '#4A8569',
          innerTop: '#F9D6A4',
          innerBottom: '#D97B56',
          coreTop: '#FFFDF5',
          coreBottom: '#E7A45C',
          mote: '#DF8B4C',
        };

  return (
    <View style={[styles.container, { width: size, height: size }, style]}>
      {/* Beat 1: Warm breathing ambient aura */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: haloOpacity,
            transform: [{ scale: haloEntranceScale }, { scale: haloPulseScale }],
          },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Defs>
            <RadialGradient id={ids.halo} cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={palette.haloInner} stopOpacity={0.5} />
              <Stop offset="55%" stopColor={palette.haloInner} stopOpacity={0.19} />
              <Stop offset="100%" stopColor={palette.haloInner} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={100} cy={100} r={96} fill={`url(#${ids.halo})`} />
        </Svg>
      </Animated.View>

      {/* Beat 2: Gently rotating outer sage botanical petals + floating golden pollen */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: outerOpacity,
            transform: [{ scale: outerScale }, { rotate: petalRotate }],
          },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Defs>
            <LinearGradient id={ids.outerPetal} x1="50%" y1="0%" x2="50%" y2="100%">
              <Stop offset="0%" stopColor={palette.outerTop} stopOpacity={0.92} />
              <Stop offset="100%" stopColor={palette.outerBottom} stopOpacity={0.78} />
            </LinearGradient>
          </Defs>

          <G>
            {OUTER_ANGLES.map((angle) => (
              <Path
                key={`outer-${angle}`}
                d="M 100 34 C 114 54, 115 78, 100 96 C 85 78, 86 54, 100 34 Z"
                fill={`url(#${ids.outerPetal})`}
                opacity={0.78}
                transform={`rotate(${angle} 100 100)`}
              />
            ))}
          </G>

          {/* Subtle golden firefly pollen motes */}
          <Circle cx={34} cy={56} r={2.6} fill={palette.mote} opacity={0.78} />
          <Circle cx={166} cy={50} r={2.2} fill={palette.mote} opacity={0.72} />
          <Circle cx={172} cy={136} r={2.5} fill={palette.mote} opacity={0.68} />
          <Circle cx={32} cy={144} r={2} fill={palette.mote} opacity={0.68} />
          <Circle cx={100} cy={18} r={2.4} fill={palette.mote} opacity={0.84} />
          <Circle cx={146} cy={176} r={1.9} fill={palette.mote} opacity={0.64} />
        </Svg>
      </Animated.View>

      {/* Beat 3: Crisp inner golden lotus crown & sunlit seed core */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: innerOpacity,
            transform: [{ scale: innerScale }, { rotate: innerRotate }],
          },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 200 200">
          <Defs>
            <LinearGradient id={ids.innerPetal} x1="50%" y1="0%" x2="50%" y2="100%">
              <Stop offset="0%" stopColor={palette.innerTop} stopOpacity={0.96} />
              <Stop offset="100%" stopColor={palette.innerBottom} stopOpacity={0.88} />
            </LinearGradient>
            <RadialGradient id={ids.core} cx="42%" cy="38%" r="60%">
              <Stop offset="0%" stopColor={palette.coreTop} />
              <Stop offset="100%" stopColor={palette.coreBottom} />
            </RadialGradient>
          </Defs>

          <G>
            {INNER_ANGLES.map((angle) => (
              <Path
                key={`inner-${angle}`}
                d="M 100 52 C 110 66, 110 84, 100 97 C 90 84, 90 66, 100 52 Z"
                fill={`url(#${ids.innerPetal})`}
                opacity={0.92}
                transform={`rotate(${angle} 100 100)`}
              />
            ))}
          </G>

          {/* Subtle golden halo ring & luminous core */}
          <Circle
            cx={100}
            cy={100}
            r={23}
            fill={palette.coreTop}
            opacity={0.34}
          />
          <Circle cx={100} cy={100} r={16.5} fill={`url(#${ids.core})`} />
          <Ellipse
            cx={95}
            cy={94}
            rx={5.5}
            ry={3.2}
            transform="rotate(-24 95 94)"
            fill="#FFFFFF"
            opacity={0.64}
          />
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
