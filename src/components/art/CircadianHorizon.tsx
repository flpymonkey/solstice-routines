import React, { useEffect, useId, useMemo, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import {
  springGentle,
  USE_NATIVE_DRIVER,
  useReducedMotion,
} from '../../theme/motion';
import { getTheme, type TimePeriod } from '../../theme/tokens';

export interface CircadianHorizonProps {
  /** Circadian world to illustrate */
  period: TimePeriod;
  /** 'banner' frames a header hero; 'backdrop' spans full-screen behind Guided Mode or desktop canvas */
  variant?: 'banner' | 'backdrop';
  /** Routine completion progress (0..1) smoothly lifts & brightens celestial glow */
  progress?: number;
  /** Height in pixels when used in banner mode (ignored if style sets flex/height) */
  height?: number;
  /** Softly blends the bottom edge into the active theme's bgCanvas */
  showBottomFade?: boolean;
  /** Disable subtle ambient animations if desired */
  animated?: boolean;
  style?: StyleProp<ViewStyle>;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function CircadianHorizon({
  period,
  variant = 'banner',
  progress = 0,
  height = 290,
  showBottomFade = false,
  animated = true,
  style,
}: CircadianHorizonProps): React.ReactElement {
  const rawId = useId();
  const uid = useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ''), [rawId]);
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const theme = getTheme(period);
  const clampedProgress = clamp01(progress);
  const shouldAnimate = animated && !reducedMotion;

  // 5 lean ambient loops + 1 spring progress lift (all transform/opacity on USE_NATIVE_DRIVER)
  const cloudFarDrift = useRef(new Animated.Value(0)).current;
  const cloudNearDrift = useRef(new Animated.Value(0)).current;
  const phaseA = useRef(new Animated.Value(0)).current;
  const phaseB = useRef(new Animated.Value(0.5)).current;
  const ambientDrift = useRef(new Animated.Value(0)).current;
  const progressLift = useRef(new Animated.Value(clampedProgress)).current;

  useEffect(() => {
    if (reducedMotion) {
      progressLift.setValue(clampedProgress);
      return;
    }

    const anim = Animated.spring(progressLift, {
      toValue: clampedProgress,
      ...springGentle,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    anim.start();
    return () => {
      anim.stop();
    };
  }, [clampedProgress, progressLift, reducedMotion]);

  useEffect(() => {
    if (!shouldAnimate) {
      cloudFarDrift.setValue(0.5);
      cloudNearDrift.setValue(0.5);
      phaseA.setValue(0.5);
      phaseB.setValue(0.5);
      ambientDrift.setValue(0.5);
      return;
    }

    const farLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(cloudFarDrift, {
          toValue: 1,
          duration: 22000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(cloudFarDrift, {
          toValue: 0,
          duration: 22000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const nearLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(cloudNearDrift, {
          toValue: 1,
          duration: 14500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(cloudNearDrift, {
          toValue: 0,
          duration: 14500,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const phaseADuration =
      period === 'evening' ? 3000 : period === 'afternoon' ? 3400 : 4600;
    const phaseALoop = Animated.loop(
      Animated.sequence([
        Animated.timing(phaseA, {
          toValue: 1,
          duration: phaseADuration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(phaseA, {
          toValue: 0,
          duration: phaseADuration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const phaseBDuration =
      period === 'evening' ? 4300 : period === 'afternoon' ? 4600 : 6200;
    const phaseBLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(phaseB, {
          toValue: 0,
          duration: phaseBDuration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(phaseB, {
          toValue: 1,
          duration: phaseBDuration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    const accentDuration =
      period === 'morning' ? 11000 : period === 'afternoon' ? 5400 : 5200;
    const accentLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(ambientDrift, {
          toValue: 1,
          duration: accentDuration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(ambientDrift, {
          toValue: 0,
          duration: accentDuration,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );

    farLoop.start();
    nearLoop.start();
    phaseALoop.start();
    phaseBLoop.start();
    accentLoop.start();

    return () => {
      farLoop.stop();
      nearLoop.stop();
      phaseALoop.stop();
      phaseBLoop.stop();
      accentLoop.stop();
    };
  }, [shouldAnimate, period, cloudFarDrift, cloudNearDrift, phaseA, phaseB, ambientDrift]);

  const isBackdrop = variant === 'backdrop';
  const isPortraitBackdrop = isBackdrop && winWidth < winHeight * 0.95;

  const vw = 420;
  const vh = isPortraitBackdrop ? 760 : isBackdrop ? 310 : 300;
  const hillOffset = isPortraitBackdrop ? 458 : isBackdrop ? 10 : 16;

  // Base celestial anchor positions (smooth lift applied via Animated.View transform)
  const orbX = period === 'morning' ? 112 : period === 'afternoon' ? 302 : 292;
  const orbY =
    period === 'morning'
      ? isPortraitBackdrop
        ? 186
        : 166
      : period === 'afternoon'
      ? isPortraitBackdrop
        ? 150
        : 94
      : isPortraitBackdrop
      ? 162
      : 104;

  const haloBoost = 0.72 + clampedProgress * 0.24;

  // Smooth animated celestial vertical lift (0 -> -14px)
  const celestialTranslateY = progressLift.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -14],
  });

  // Counter-phase parallax cloud drift
  const farCloudTranslateX = cloudFarDrift.interpolate({
    inputRange: [0, 1],
    outputRange: [-10, 10],
  });
  const nearCloudTranslateX = cloudNearDrift.interpolate({
    inputRange: [0, 1],
    outputRange: [15, -15],
  });

  // Phased shimmering opacities
  const phaseAOpacity = phaseA.interpolate({
    inputRange: [0, 1],
    outputRange: [
      period === 'evening' ? 0.28 : Math.max(0.45, haloBoost - 0.22),
      period === 'evening' ? 0.94 : Math.min(1, haloBoost + 0.08),
    ],
  });
  const phaseBOpacity = phaseB.interpolate({
    inputRange: [0, 1],
    outputRange: [
      period === 'evening' ? 0.22 : 0.14,
      period === 'evening' ? 0.88 : 0.68,
    ],
  });

  // Morning soaring birds
  const birdTranslateX = ambientDrift.interpolate({
    inputRange: [0, 1],
    outputRange: [-8, 10],
  });
  const birdTranslateY = ambientDrift.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, -3.5, 0],
  });

  // Afternoon botanical fern breeze
  const fernTranslateX = ambientDrift.interpolate({
    inputRange: [0, 1],
    outputRange: [-1.8, 2.0],
  });

  // Evening drifting valley fireflies
  const fireflyTranslateY = ambientDrift.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, -6.5, 0],
  });
  const fireflyTranslateX = ambientDrift.interpolate({
    inputRange: [0, 1],
    outputRange: [-2.8, 2.8],
  });
  const fireflyOpacity = phaseA.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35 + clampedProgress * 0.22, 0.92 + clampedProgress * 0.08],
  });

  // Unique SVG IDs scoped to instance + period so Web DOM never collides
  const ids = {
    sky: `sol-sky-${period}-${uid}`,
    horizonGlow: `sol-hglow-${period}-${uid}`,
    orbHalo: `sol-ohalo-${period}-${uid}`,
    heroVeil: `sol-hveil-${period}-${uid}`,
    hillFar: `sol-hfar-${period}-${uid}`,
    hillMid: `sol-hmid-${period}-${uid}`,
    hillNear: `sol-hnear-${period}-${uid}`,
    bottomFade: `sol-bfade-${period}-${uid}`,
  };

  const hillGradEnd =
    period === 'morning'
      ? { far: '#D8927E', mid: '#AE6560', near: '#6E3B42' }
      : period === 'afternoon'
      ? { far: '#8BB8A3', mid: '#5D8E78', near: '#355A4B' }
      : { far: '#2A2648', mid: '#1B1A36', near: '#111326' };

  const containerStyle: StyleProp<ViewStyle> = isBackdrop
    ? [StyleSheet.absoluteFill, styles.container, style]
    : [styles.container, { height }, style];

  return (
    <View style={containerStyle} pointerEvents="none">
      {/* Layer 0: Base sky gradient & subtle static stars */}
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${vw} ${vh}`}
        preserveAspectRatio="xMidYMax slice"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <LinearGradient id={ids.sky} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={theme.colors.skyTop} />
            <Stop offset="56%" stopColor={theme.colors.skyMid} />
            <Stop offset="100%" stopColor={theme.colors.skyHorizon} />
          </LinearGradient>

          <RadialGradient id={ids.horizonGlow} cx="50%" cy="62%" rx="65%" ry="46%">
            <Stop
              offset="0%"
              stopColor={
                period === 'evening'
                  ? '#6E5A94'
                  : period === 'afternoon'
                  ? '#FFF6D6'
                  : '#FFD6AE'
              }
              stopOpacity={period === 'evening' ? 0.34 : 0.44}
            />
            <Stop offset="100%" stopColor={theme.colors.skyHorizon} stopOpacity={0} />
          </RadialGradient>
        </Defs>

        <Rect x={0} y={0} width={vw} height={vh} fill={`url(#${ids.sky})`} />
        <Ellipse
          cx={orbX}
          cy={orbY + 18}
          rx={210}
          ry={isPortraitBackdrop ? 210 : 120}
          fill={`url(#${ids.horizonGlow})`}
        />

        {/* Evening soft background star dust */}
        {period === 'evening' ? (
          <G>
            <Circle cx={52} cy={46} r={1.4} fill={theme.colors.starFill} opacity={0.78} />
            <Circle cx={94} cy={82} r={1.1} fill={theme.colors.starFill} opacity={0.62} />
            <Circle cx={154} cy={40} r={1.6} fill={theme.colors.starFill} opacity={0.84} />
            <Circle cx={212} cy={68} r={1.2} fill={theme.colors.starFill} opacity={0.68} />
            <Circle cx={246} cy={44} r={1.4} fill={theme.colors.starFill} opacity={0.76} />
            <Circle cx={352} cy={128} r={1.3} fill={theme.colors.starFill} opacity={0.68} />
            <Circle cx={74} cy={134} r={1.1} fill={theme.colors.starFill} opacity={0.5} />
            <Circle cx={186} cy={118} r={1.3} fill={theme.colors.starFill} opacity={0.62} />
            {isPortraitBackdrop ? (
              <G>
                <Circle cx={64} cy={260} r={1.3} fill={theme.colors.starFill} opacity={0.5} />
                <Circle cx={352} cy={290} r={1.5} fill={theme.colors.starFill} opacity={0.55} />
                <Circle cx={136} cy={340} r={1.1} fill={theme.colors.starFill} opacity={0.42} />
                <Circle cx={284} cy={380} r={1.2} fill={theme.colors.starFill} opacity={0.4} />
              </G>
            ) : null}
          </G>
        ) : null}
      </Svg>

      {/* Layer 1: Progress-reactive lifted Celestial Orb (Sun / Crescent Moon) */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ translateY: celestialTranslateY }] },
        ]}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${vw} ${vh}`}
          preserveAspectRatio="xMidYMax slice"
        >
          <Defs>
            <RadialGradient id={ids.orbHalo} cx="50%" cy="50%" r="50%">
              <Stop
                offset="0%"
                stopColor={theme.colors.orbCore}
                stopOpacity={period === 'evening' ? 0.48 : 0.72}
              />
              <Stop
                offset="48%"
                stopColor={
                  period === 'evening'
                    ? '#E8D9B2'
                    : period === 'afternoon'
                    ? '#FFEEBA'
                    : '#FFE0B2'
                }
                stopOpacity={period === 'evening' ? 0.22 : 0.38}
              />
              <Stop offset="100%" stopColor={theme.colors.orbCore} stopOpacity={0} />
            </RadialGradient>
          </Defs>

          {period === 'morning' ? (
            <G>
              <Circle
                cx={orbX}
                cy={orbY}
                r={70 + clampedProgress * 10}
                fill={`url(#${ids.orbHalo})`}
                opacity={haloBoost}
              />
              <Circle
                cx={orbX}
                cy={orbY}
                r={42}
                fill={theme.colors.orbHalo}
                opacity={0.46 + clampedProgress * 0.14}
              />
              <Circle cx={orbX} cy={orbY} r={26} fill={theme.colors.orbCore} />
            </G>
          ) : null}

          {period === 'afternoon' ? (
            <G>
              <Circle
                cx={orbX}
                cy={orbY}
                r={68 + clampedProgress * 10}
                fill={`url(#${ids.orbHalo})`}
                opacity={haloBoost}
              />
              <Circle
                cx={orbX}
                cy={orbY}
                r={37}
                fill={theme.colors.orbHalo}
                opacity={0.5 + clampedProgress * 0.14}
              />
              <Circle cx={orbX} cy={orbY} r={22} fill={theme.colors.orbCore} />
            </G>
          ) : null}

          {period === 'evening' ? (
            <G>
              <Circle
                cx={orbX}
                cy={orbY}
                r={66 + clampedProgress * 10}
                fill={`url(#${ids.orbHalo})`}
                opacity={haloBoost}
              />
              <Circle
                cx={orbX}
                cy={orbY}
                r={33}
                fill={theme.colors.orbHalo}
                opacity={0.38 + clampedProgress * 0.16}
              />
              <Path
                d={`M ${orbX + 7} ${orbY - 20} A 21 21 0 1 0 ${orbX + 18} ${orbY + 13} A 16.5 16.5 0 1 1 ${orbX + 7} ${orbY - 20} Z`}
                fill={theme.colors.orbCore}
              />
            </G>
          ) : null}
        </Svg>
      </Animated.View>

      {/* Layer 1b: Phased Living Atmosphere A (Morning sunbeam set A / Afternoon sun aura / Evening star cluster A) */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: phaseAOpacity,
            transform: [{ translateY: period === 'evening' ? 0 : celestialTranslateY }],
          },
        ]}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${vw} ${vh}`}
          preserveAspectRatio="xMidYMax slice"
        >
          {period === 'morning' ? (
            <G>
              <Circle cx={orbX} cy={orbY} r={54} fill={theme.colors.orbHaloOuter} />
              {/* Soft cardinal warm sun rays */}
              <Line x1={orbX} y1={orbY - 34} x2={orbX} y2={orbY - 58} stroke={theme.colors.orbCore} strokeWidth={2.2} strokeLinecap="round" opacity={0.32} />
              <Line x1={orbX + 34} y1={orbY} x2={orbX + 58} y2={orbY} stroke={theme.colors.orbCore} strokeWidth={2.2} strokeLinecap="round" opacity={0.28} />
              <Line x1={orbX - 34} y1={orbY} x2={orbX - 58} y2={orbY} stroke={theme.colors.orbCore} strokeWidth={2.2} strokeLinecap="round" opacity={0.28} />
              <Line x1={orbX + 24} y1={orbY - 24} x2={orbX + 44} y2={orbY - 44} stroke={theme.colors.orbCore} strokeWidth={1.8} strokeLinecap="round" opacity={0.25} />
            </G>
          ) : null}

          {period === 'afternoon' ? (
            <G>
              <Circle cx={orbX} cy={orbY} r={52} fill={theme.colors.orbHaloOuter} />
              <Line x1={orbX} y1={orbY - 29} x2={orbX} y2={orbY - 48} stroke={theme.colors.orbCore} strokeWidth={2} strokeLinecap="round" opacity={0.3} />
              <Line x1={orbX} y1={orbY + 29} x2={orbX} y2={orbY + 48} stroke={theme.colors.orbCore} strokeWidth={2} strokeLinecap="round" opacity={0.24} />
              <Line x1={orbX - 29} y1={orbY} x2={orbX - 48} y2={orbY} stroke={theme.colors.orbCore} strokeWidth={2} strokeLinecap="round" opacity={0.28} />
              <Line x1={orbX + 29} y1={orbY} x2={orbX + 48} y2={orbY} stroke={theme.colors.orbCore} strokeWidth={2} strokeLinecap="round" opacity={0.28} />
            </G>
          ) : null}

          {period === 'evening' ? (
            <G>
              {/* Star Cluster A */}
              <Path
                d="M 118 54 L 120 59 L 125 61 L 120 63 L 118 68 L 116 63 L 111 61 L 116 59 Z"
                fill={theme.colors.orbCore}
                opacity={0.9}
              />
              <Path
                d="M 346 134 L 347.3 137.2 L 350.5 138.5 L 347.3 139.8 L 346 143 L 344.7 139.8 L 341.5 138.5 L 344.7 137.2 Z"
                fill={theme.colors.lanternGlow}
                opacity={0.86}
              />
              <Circle cx={orbX} cy={orbY} r={45} fill={theme.colors.orbHaloOuter} />
            </G>
          ) : null}
        </Svg>
      </Animated.View>

      {/* Layer 1c: Phased Living Atmosphere B (Alternating sunbeams / Evening star cluster B) */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: phaseBOpacity,
            transform: [{ translateY: period === 'evening' ? 0 : celestialTranslateY }],
          },
        ]}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${vw} ${vh}`}
          preserveAspectRatio="xMidYMax slice"
        >
          {period === 'morning' ? (
            <G>
              <Line x1={orbX - 24} y1={orbY - 24} x2={orbX - 44} y2={orbY - 44} stroke={theme.colors.orbCore} strokeWidth={1.8} strokeLinecap="round" opacity={0.34} />
              <Line x1={orbX + 14} y1={orbY - 31} x2={orbX + 24} y2={orbY - 52} stroke={theme.colors.orbCore} strokeWidth={1.6} strokeLinecap="round" opacity={0.28} />
              <Line x1={orbX - 14} y1={orbY - 31} x2={orbX - 24} y2={orbY - 52} stroke={theme.colors.orbCore} strokeWidth={1.6} strokeLinecap="round" opacity={0.28} />
            </G>
          ) : null}

          {period === 'afternoon' ? (
            <G>
              <Line x1={orbX - 21} y1={orbY - 21} x2={orbX - 36} y2={orbY - 36} stroke={theme.colors.orbCore} strokeWidth={1.8} strokeLinecap="round" opacity={0.3} />
              <Line x1={orbX + 21} y1={orbY - 21} x2={orbX + 36} y2={orbY - 36} stroke={theme.colors.orbCore} strokeWidth={1.8} strokeLinecap="round" opacity={0.3} />
              <Line x1={orbX - 21} y1={orbY + 21} x2={orbX - 36} y2={orbY + 36} stroke={theme.colors.orbCore} strokeWidth={1.8} strokeLinecap="round" opacity={0.26} />
              <Line x1={orbX + 21} y1={orbY + 21} x2={orbX + 36} y2={orbY + 36} stroke={theme.colors.orbCore} strokeWidth={1.8} strokeLinecap="round" opacity={0.26} />
            </G>
          ) : null}

          {period === 'evening' ? (
            <G>
              {/* Star Cluster B (offset twinkle phase) */}
              <Path
                d="M 232 92 L 233.6 96 L 237.6 97.6 L 233.6 99.2 L 232 103.2 L 230.4 99.2 L 226.4 97.6 L 230.4 96 Z"
                fill={theme.colors.orbCore}
                opacity={0.88}
              />
              <Path
                d="M 66 96 L 67.2 99.2 L 70.4 100.4 L 67.2 101.6 L 66 104.8 L 64.8 101.6 L 61.6 100.4 L 64.8 99.2 Z"
                fill={theme.colors.lanternGlow}
                opacity={0.78}
              />
              <Circle cx={178} cy={52} r={1.8} fill={theme.colors.orbCore} opacity={0.85} />
            </G>
          ) : null}
        </Svg>
      </Animated.View>

      {/* Morning gently soaring dawn birds */}
      {period === 'morning' ? (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              transform: [
                { translateX: birdTranslateX },
                { translateY: birdTranslateY },
              ],
            },
          ]}
        >
          <Svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${vw} ${vh}`}
            preserveAspectRatio="xMidYMax slice"
          >
            <Path
              d="M 270 104 Q 275 99 280 104 Q 285 99 290 104"
              stroke={theme.colors.hillNear}
              strokeWidth={1.35}
              strokeLinecap="round"
              fill="none"
              opacity={0.4}
            />
            <Path
              d="M 294 118 Q 298 114 302 118 Q 306 114 310 118"
              stroke={theme.colors.hillNear}
              strokeWidth={1.15}
              strokeLinecap="round"
              fill="none"
              opacity={0.32}
            />
          </Svg>
        </Animated.View>
      ) : null}

      {/* Layer 2a: Far wispy clouds (slow parallax drift) */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ translateX: farCloudTranslateX }] },
        ]}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${vw} ${vh}`}
          preserveAspectRatio="xMidYMax slice"
        >
          {period === 'morning' ? (
            <G>
              <Path
                d="M 28 124 H 96 C 102 124 106 119 104 114 C 102 110 97 108 92 110 C 88 102 77 98 67 102 C 60 99 51 102 48 109 C 39 108 30 113 28 120 Z"
                fill={theme.colors.cloudFill}
                opacity={0.54}
              />
              <Ellipse
                cx={356}
                cy={142}
                rx={44}
                ry={8}
                fill={theme.colors.cloudFill}
                opacity={0.44}
              />
            </G>
          ) : null}

          {period === 'afternoon' ? (
            <Path
              d="M 232 136 H 302 C 308 136 312 131 310 126 C 308 121 301 120 296 122 C 292 114 281 110 272 114 C 265 111 255 114 252 121 C 243 120 233 125 232 132 Z"
              fill={theme.colors.cloudFill}
              opacity={0.68}
            />
          ) : null}

          {period === 'evening' ? (
            <Ellipse
              cx={292}
              cy={152}
              rx={52}
              ry={8}
              fill={theme.colors.cloudFill}
              opacity={0.72}
            />
          ) : null}
        </Svg>
      </Animated.View>

      {/* Layer 2b: Near fuller clouds (counter-phase parallax depth) */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ translateX: nearCloudTranslateX }] },
        ]}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${vw} ${vh}`}
          preserveAspectRatio="xMidYMax slice"
        >
          {period === 'morning' ? (
            <Path
              d="M 196 96 H 266 C 274 96 278 90 276 84 C 274 78 267 76 261 78 C 258 68 246 62 234 66 C 226 62 215 66 211 74 C 201 73 192 79 192 88 C 192 93 194 96 196 96 Z"
              fill={theme.colors.cloudFill}
              opacity={0.72}
            />
          ) : null}

          {period === 'afternoon' ? (
            <Path
              d="M 52 92 H 146 C 154 92 159 85 156 78 C 153 71 144 69 137 72 C 132 58 116 52 102 58 C 92 52 77 57 72 68 C 60 67 50 74 49 84 C 49 89 50 92 52 92 Z"
              fill={theme.colors.cloudFill}
              opacity={0.86}
            />
          ) : null}

          {period === 'evening' ? (
            <G>
              <Ellipse cx={106} cy={114} rx={58} ry={9} fill={theme.colors.cloudFill} />
              <Ellipse cx={138} cy={108} rx={36} ry={7} fill={theme.colors.cloudFill} />
            </G>
          ) : null}
        </Svg>
      </Animated.View>

      {/* Layers 3, 4, 5: Painterly rolling hills, meadow river, & banner legibility veil */}
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${vw} ${vh}`}
        preserveAspectRatio="xMidYMax slice"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <LinearGradient id={ids.heroVeil} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop
              offset="0%"
              stopColor={theme.colors.skyTop}
              stopOpacity={period === 'evening' ? 0.38 : 0.4}
            />
            <Stop
              offset="52%"
              stopColor={
                period === 'evening'
                  ? '#1A1F3D'
                  : period === 'afternoon'
                  ? '#F4FAF7'
                  : '#FFF6ED'
              }
              stopOpacity={period === 'evening' ? 0.36 : 0.58}
            />
            <Stop
              offset="80%"
              stopColor={
                period === 'evening'
                  ? '#1A1F3D'
                  : period === 'afternoon'
                  ? '#F4FAF7'
                  : '#FFF6ED'
              }
              stopOpacity={period === 'evening' ? 0.14 : 0.24}
            />
            <Stop offset="100%" stopColor={theme.colors.skyHorizon} stopOpacity={0} />
          </LinearGradient>

          <LinearGradient id={ids.hillFar} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={theme.colors.hillFar} />
            <Stop offset="100%" stopColor={hillGradEnd.far} />
          </LinearGradient>

          <LinearGradient id={ids.hillMid} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={theme.colors.hillMid} />
            <Stop offset="100%" stopColor={hillGradEnd.mid} />
          </LinearGradient>

          <LinearGradient id={ids.hillNear} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={theme.colors.hillNear} />
            <Stop offset="100%" stopColor={hillGradEnd.near} />
          </LinearGradient>

          {showBottomFade ? (
            <LinearGradient id={ids.bottomFade} x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor={theme.colors.bgCanvas} stopOpacity={0} />
              <Stop offset="62%" stopColor={theme.colors.bgCanvas} stopOpacity={0.55} />
              <Stop offset="100%" stopColor={theme.colors.bgCanvas} stopOpacity={1} />
            </LinearGradient>
          ) : null}
        </Defs>

        <G transform={`translate(0, ${hillOffset})`}>
          {/* Layer 3: Far rolling ridge */}
          <Path
            d="M -10 186 C 66 160, 148 164, 218 184 C 288 204, 354 168, 430 180 L 430 330 L -10 330 Z"
            fill={`url(#${ids.hillFar})`}
          />

          {/* Layer 4: Mid overlapping hills */}
          <Path
            d="M -10 216 C 74 228, 148 190, 238 200 C 320 210, 372 230, 430 206 L 430 330 L -10 330 Z"
            fill={`url(#${ids.hillMid})`}
          />

          {/* Afternoon serene winding river ribbon */}
          {period === 'afternoon' ? (
            <Path
              d="M 226 202 C 204 218, 244 230, 206 248 C 174 263, 152 280, 166 314 L 194 314 C 184 286, 202 268, 228 252 C 260 232, 224 216, 240 203 Z"
              fill={theme.colors.waterRibbon}
              opacity={0.78}
            />
          ) : null}

          {/* Layer 5: Grounding foreground slope */}
          <Path
            d="M -10 250 C 82 232, 178 266, 276 246 C 340 234, 386 240, 430 252 L 430 330 L -10 330 Z"
            fill={`url(#${ids.hillNear})`}
          />
        </G>

        {/* Subtle sky-to-horizon contrast veil in banner mode */}
        {!isBackdrop ? (
          <Rect x={0} y={0} width={vw} height={210} fill={`url(#${ids.heroVeil})`} />
        ) : null}

        {showBottomFade ? (
          <Rect
            x={0}
            y={vh - 64}
            width={vw}
            height={66}
            fill={`url(#${ids.bottomFade})`}
          />
        ) : null}
      </Svg>

      {/* Afternoon shimmering sunlit river light glints */}
      {period === 'afternoon' ? (
        <Animated.View style={[StyleSheet.absoluteFill, { opacity: phaseBOpacity }]}>
          <Svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${vw} ${vh}`}
            preserveAspectRatio="xMidYMax slice"
          >
            <G transform={`translate(0, ${hillOffset})`}>
              <Ellipse cx={224} cy={222} rx={9} ry={1.8} fill="#FFFDF4" opacity={0.82} />
              <Ellipse cx={202} cy={246} rx={11} ry={2.0} fill="#FFFDF4" opacity={0.72} />
              <Ellipse cx={182} cy={272} rx={8} ry={1.7} fill="#FFFDF4" opacity={0.68} />
            </G>
          </Svg>
        </Animated.View>
      ) : null}

      {/* Evening drifting warm valley fireflies / hillside lanterns */}
      {period === 'evening' ? (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              opacity: fireflyOpacity,
              transform: [
                { translateX: fireflyTranslateX },
                { translateY: fireflyTranslateY },
              ],
            },
          ]}
        >
          <Svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${vw} ${vh}`}
            preserveAspectRatio="xMidYMax slice"
          >
            <G transform={`translate(0, ${hillOffset})`}>
              <Circle cx={92} cy={236} r={6} fill={theme.colors.lanternGlow} opacity={0.22 + clampedProgress * 0.22} />
              <Circle cx={92} cy={236} r={2.1} fill={theme.colors.lanternGlow} />

              <Circle cx={176} cy={222} r={6.5} fill={theme.colors.lanternGlow} opacity={0.2 + clampedProgress * 0.24} />
              <Circle cx={176} cy={222} r={2.3} fill={theme.colors.lanternGlow} />

              <Circle cx={276} cy={238} r={5.5} fill={theme.colors.lanternGlow} opacity={0.22 + clampedProgress * 0.24} />
              <Circle cx={276} cy={238} r={2} fill={theme.colors.lanternGlow} />

              <Circle cx={348} cy={226} r={5} fill={theme.colors.lanternGlow} opacity={0.18 + clampedProgress * 0.22} />
              <Circle cx={348} cy={226} r={1.8} fill={theme.colors.lanternGlow} />
            </G>
          </Svg>
        </Animated.View>
      ) : null}

      {/* Foreground gently swaying botanical fern & reed silhouettes */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          period === 'afternoon' || period === 'morning'
            ? { transform: [{ translateX: fernTranslateX }] }
            : undefined,
        ]}
      >
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${vw} ${vh}`}
          preserveAspectRatio="xMidYMax slice"
        >
          <G
            transform={`translate(0, ${hillOffset})`}
            opacity={period === 'evening' ? 0.72 : 0.62}
          >
            <Path
              d="M 24 312 Q 30 278 44 256"
              stroke={theme.colors.botanicalAccent}
              strokeWidth={1.8}
              strokeLinecap="round"
              fill="none"
            />
            <Ellipse
              cx={34}
              cy={272}
              rx={7}
              ry={3}
              transform="rotate(-32 34 272)"
              fill={theme.colors.botanicalAccent}
            />
            <Ellipse
              cx={42}
              cy={262}
              rx={6}
              ry={2.6}
              transform="rotate(-48 42 262)"
              fill={theme.colors.botanicalAccent}
            />
            <Ellipse
              cx={26}
              cy={282}
              rx={7}
              ry={2.8}
              transform="rotate(24 26 282)"
              fill={theme.colors.botanicalAccent}
            />
            <Path
              d="M 14 312 Q 16 288 8 272"
              stroke={theme.colors.botanicalAccent}
              strokeWidth={1.5}
              strokeLinecap="round"
              fill="none"
            />

            <Path
              d="M 392 312 Q 384 278 370 260"
              stroke={theme.colors.botanicalAccent}
              strokeWidth={1.8}
              strokeLinecap="round"
              fill="none"
            />
            <Ellipse
              cx={380}
              cy={274}
              rx={7}
              ry={3}
              transform="rotate(34 380 274)"
              fill={theme.colors.botanicalAccent}
            />
            <Ellipse
              cx={372}
              cy={264}
              rx={6}
              ry={2.6}
              transform="rotate(46 372 264)"
              fill={theme.colors.botanicalAccent}
            />
            <Ellipse
              cx={390}
              cy={285}
              rx={7}
              ry={2.8}
              transform="rotate(-24 390 285)"
              fill={theme.colors.botanicalAccent}
            />
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
  },
});
