import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { ResizeMode, Video } from 'expo-av';
import { LinearGradient } from 'expo-linear-gradient';
import {
  MOTION,
  USE_NATIVE_DRIVER,
  useReducedMotion,
} from '../../theme/motion';
import { getTheme, type TimePeriod } from '../../theme/tokens';
import type { HabitIconKey } from './HabitIcon';
import { getSceneMedia } from './sceneRegistry';

export type ScrimStrength = 'light' | 'medium' | 'strong';

export interface TaskSceneBackdropProps {
  /** One of the 12 bespoke animated task scenes */
  sceneKey: HabitIconKey;
  /** Active circadian period for harmonious readability scrim & base tone */
  period: TimePeriod;
  /** Smoothly pauses or resumes looping video playback */
  paused?: boolean;
  /** Mounts/plays video only when visible/active; pauses cleanly when hidden */
  active?: boolean;
  /** Tuned circadian glaze opacity over the living artwork (default 'medium') */
  scrimStrength?: ScrimStrength;
  style?: StyleProp<ViewStyle>;
}

interface HtmlVideoHandle {
  play?: () => Promise<void>;
  pause?: () => void;
  muted?: boolean;
}

const SCRIM_RGB: Record<TimePeriod, { edge: string; mid: string }> = {
  morning: { edge: '255, 246, 238', mid: '253, 232, 215' },
  afternoon: { edge: '244, 249, 246', mid: '229, 242, 236' },
  evening: { edge: '16, 19, 38', mid: '26, 29, 54' },
};

const SCRIM_ALPHA: Record<
  ScrimStrength,
  { lightTheme: readonly [number, number, number]; darkTheme: readonly [number, number, number] }
> = {
  light: {
    lightTheme: [0.24, 0.14, 0.28],
    darkTheme: [0.34, 0.2, 0.4],
  },
  medium: {
    lightTheme: [0.44, 0.24, 0.52],
    darkTheme: [0.54, 0.32, 0.62],
  },
  strong: {
    lightTheme: [0.64, 0.44, 0.72],
    darkTheme: [0.7, 0.5, 0.78],
  },
};

function WebLoopingVideo({
  src,
  poster,
  paused,
  onFailed,
}: {
  src: string;
  poster?: string;
  paused: boolean;
  onFailed: () => void;
}): React.ReactElement {
  const videoRef = useRef<HtmlVideoHandle | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = true;
    if (paused) {
      el.pause?.();
    } else {
      const result = el.play?.();
      if (result && typeof result.catch === 'function') {
        result.catch(() => {});
      }
    }
  }, [paused, src]);

  return React.createElement('video', {
    ref: videoRef,
    src,
    poster,
    autoPlay: !paused,
    loop: true,
    muted: true,
    playsInline: true,
    preload: 'auto',
    'aria-hidden': true,
    onError: onFailed,
    style: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      width: '100%',
      height: '100%',
      objectFit: 'cover',
      pointerEvents: 'none',
    },
  });
}

export function TaskSceneBackdrop({
  sceneKey,
  period,
  paused = false,
  active = true,
  scrimStrength = 'medium',
  style,
}: TaskSceneBackdropProps): React.ReactElement {
  const theme = getTheme(period);
  const reducedMotion = useReducedMotion();

  const [previousKey, setPreviousKey] = useState<HabitIconKey | null>(null);
  const [videoFailedKey, setVideoFailedKey] = useState<HabitIconKey | null>(null);
  const currentKeyRef = useRef<HabitIconKey>(sceneKey);
  const fadeOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (currentKeyRef.current === sceneKey) {
      return;
    }

    const outgoing = currentKeyRef.current;
    currentKeyRef.current = sceneKey;
    setPreviousKey(outgoing);
    fadeOpacity.setValue(0);

    const anim = Animated.timing(fadeOpacity, {
      toValue: 1,
      duration: reducedMotion ? MOTION.durations.reducedFade : 420,
      easing: MOTION.easing.calm,
      useNativeDriver: USE_NATIVE_DRIVER,
    });

    anim.start(({ finished }) => {
      if (finished) {
        setPreviousKey(null);
      }
    });

    return () => {
      anim.stop();
    };
  }, [sceneKey, reducedMotion, fadeOpacity]);

  const currentMedia = useMemo(() => getSceneMedia(sceneKey), [sceneKey]);
  const previousMedia = useMemo(
    () => (previousKey ? getSceneMedia(previousKey) : null),
    [previousKey]
  );

  const shouldRenderVideo =
    active && !reducedMotion && videoFailedKey !== sceneKey;

  const scrimColors = useMemo<[string, string, string]>(() => {
    const rgb = SCRIM_RGB[period];
    const [topA, midA, botA] = theme.isDark
      ? SCRIM_ALPHA[scrimStrength].darkTheme
      : SCRIM_ALPHA[scrimStrength].lightTheme;
    return [
      `rgba(${rgb.edge}, ${topA})`,
      `rgba(${rgb.mid}, ${midA})`,
      `rgba(${rgb.edge}, ${botA})`,
    ];
  }, [period, scrimStrength, theme.isDark]);

  return (
    <View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        styles.container,
        { backgroundColor: theme.colors.bgCanvas },
        style,
      ]}
    >
      {/* Outgoing scene poster underlay for zero-flash cross-fade */}
      {previousMedia ? (
        <Image
          source={previousMedia.posterSource}
          resizeMode="cover"
          style={StyleSheet.absoluteFill}
        />
      ) : null}

      {/* Incoming / active living scene layer */}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: fadeOpacity }]}>
        {/* Instant Frame-0 WebP poster */}
        <Image
          source={currentMedia.posterSource}
          resizeMode="cover"
          style={StyleSheet.absoluteFill}
        />

        {/* Seamless 8s looping 2.5D animated video */}
        {shouldRenderVideo ? (
          Platform.OS === 'web' && currentMedia.webVideoUri ? (
            <WebLoopingVideo
              key={sceneKey}
              src={currentMedia.webVideoUri}
              poster={currentMedia.webPosterUri}
              paused={paused}
              onFailed={() => setVideoFailedKey(sceneKey)}
            />
          ) : Platform.OS !== 'web' ? (
            <Video
              key={sceneKey}
              source={currentMedia.videoSource}
              posterSource={currentMedia.posterSource}
              usePoster
              isLooping
              isMuted
              shouldPlay={!paused}
              resizeMode={ResizeMode.COVER}
              style={StyleSheet.absoluteFill}
              onError={() => setVideoFailedKey(sceneKey)}
            />
          ) : null
        ) : null}
      </Animated.View>

      {/* Delicate circadian readability glaze */}
      <LinearGradient
        colors={scrimColors}
        locations={[0, 0.48, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
});
