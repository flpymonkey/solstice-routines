import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Platform,
  StyleSheet,
  View,
  type LayoutChangeEvent,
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
import { useArtPacks } from '../../purchases';
import { getTheme, type TimePeriod } from '../../theme/tokens';
import type { HabitIconKey } from './HabitIcon';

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
  /**
   * Scenes are painted for portrait (9:16). When the container is wider than that,
   * lock the sharp scene to full height in a centered portrait column and fill the
   * sides with a lightly blurred, full-bleed copy (default true).
   */
  portraitLock?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Native aspect ratio of the bespoke scene loops (540×960). */
const SCENE_ASPECT = 9 / 16;
const BACKDROP_BLUR_PX = 12;

interface HtmlVideoHandle {
  play?: () => Promise<void>;
  pause?: () => void;
  muted?: boolean;
  defaultMuted?: boolean;
  setAttribute?: (name: string, value: string) => void;
}

const SCRIM_RGB: Record<TimePeriod, { edge: string; mid: string }> = {
  morning: { edge: '255, 246, 238', mid: '253, 232, 215' },
  afternoon: { edge: '244, 249, 246', mid: '229, 242, 236' },
  evening: { edge: '14, 17, 34', mid: '20, 24, 46' },
};

const SCRIM_ALPHA: Record<
  ScrimStrength,
  {
    lightTheme: readonly [number, number, number, number];
    darkTheme: readonly [number, number, number, number];
  }
> = {
  light: {
    lightTheme: [0.28, 0.06, 0.04, 0.34],
    darkTheme: [0.36, 0.08, 0.08, 0.48],
  },
  medium: {
    lightTheme: [0.38, 0.14, 0.12, 0.44],
    darkTheme: [0.46, 0.18, 0.18, 0.56],
  },
  strong: {
    lightTheme: [0.58, 0.34, 0.34, 0.64],
    darkTheme: [0.64, 0.42, 0.42, 0.72],
  },
};

function WebLoopingVideo({
  src,
  poster,
  paused,
  onFailed,
  blurPx = 0,
}: {
  src: string;
  poster?: string;
  paused: boolean;
  onFailed: () => void;
  blurPx?: number;
}): React.ReactElement {
  const videoRef = useRef<HtmlVideoHandle | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(false);
  }, [src]);

  const ensurePlayback = (): void => {
    const el = videoRef.current;
    if (!el) return;
    el.defaultMuted = true;
    el.muted = true;
    el.setAttribute?.('muted', '');
    el.setAttribute?.('playsinline', '');
    el.setAttribute?.('webkit-playsinline', '');
    if (paused) {
      el.pause?.();
    } else {
      const result = el.play?.();
      if (result && typeof result.catch === 'function') {
        result.catch(() => {});
      }
    }
  };

  useEffect(() => {
    ensurePlayback();
  }, [paused, src]);

  return React.createElement('video', {
    ref: (node: HtmlVideoHandle | null) => {
      videoRef.current = node;
      if (node) {
        node.defaultMuted = true;
        node.muted = true;
        node.setAttribute?.('muted', '');
        node.setAttribute?.('playsinline', '');
        node.setAttribute?.('webkit-playsinline', '');
      }
    },
    src,
    poster,
    autoPlay: !paused,
    loop: true,
    muted: true,
    playsInline: true,
    preload: 'auto',
    'aria-hidden': true,
    onCanPlay: ensurePlayback,
    onLoadedData: () => {
      setReady(true);
      ensurePlayback();
    },
    onPlaying: () => {
      setReady(true);
    },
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
      opacity: ready ? 1 : 0,
      transition: 'opacity 280ms ease-out',
      ...(blurPx > 0
        ? { filter: `blur(${blurPx}px) saturate(1.05)`, transform: 'scale(1.08)' }
        : null),
    },
  });
}

export function TaskSceneBackdrop({
  sceneKey,
  period,
  paused = false,
  active = true,
  scrimStrength = 'light',
  portraitLock = true,
  style,
}: TaskSceneBackdropProps): React.ReactElement {
  const [layout, setLayout] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const handleLayout = (e: LayoutChangeEvent): void => {
    const { width: w, height: h } = e.nativeEvent.layout;
    setLayout((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
  };
  // Portrait column width when the container is wider than the scene's 9:16 frame.
  const columnWidth =
    portraitLock && layout.h > 0 && layout.w / layout.h > SCENE_ASPECT * 1.12
      ? Math.round(layout.h * SCENE_ASPECT)
      : 0;
  const isLocked = columnWidth > 0;
  const theme = getTheme(period);
  const reducedMotion = useReducedMotion();
  const { activePackId, getEffectiveSceneMedia } = useArtPacks();

  const [previousKey, setPreviousKey] = useState<HabitIconKey | null>(null);
  const [videoFailedKey, setVideoFailedKey] = useState<HabitIconKey | null>(null);
  const currentKeyRef = useRef<HabitIconKey>(sceneKey);
  const fadeOpacity = useRef(new Animated.Value(1)).current;

  // Clear transient playback failure whenever the backdrop reactivates, changes scene, or switches art pack
  useEffect(() => {
    if (active) {
      setVideoFailedKey(null);
    }
  }, [active, sceneKey, activePackId]);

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

  const currentMedia = useMemo(
    () => getEffectiveSceneMedia(sceneKey),
    [getEffectiveSceneMedia, sceneKey]
  );
  const previousMedia = useMemo(
    () => (previousKey ? getEffectiveSceneMedia(previousKey) : null),
    [getEffectiveSceneMedia, previousKey]
  );

  const shouldRenderVideo =
    active && !reducedMotion && videoFailedKey !== sceneKey;

  const scrimColors = useMemo<[string, string, string, string]>(() => {
    const rgb = SCRIM_RGB[period];
    const [topA, upperMidA, lowerMidA, botA] = theme.isDark
      ? SCRIM_ALPHA[scrimStrength].darkTheme
      : SCRIM_ALPHA[scrimStrength].lightTheme;
    return [
      `rgba(${rgb.edge}, ${topA})`,
      `rgba(${rgb.mid}, ${upperMidA})`,
      `rgba(${rgb.mid}, ${lowerMidA})`,
      `rgba(${rgb.edge}, ${botA})`,
    ];
  }, [period, scrimStrength, theme.isDark]);

  const blendEdge = theme.isDark ? 'rgba(14, 17, 34, 0.35)' : 'rgba(253, 240, 228, 0.28)';

  return (
    <View
      pointerEvents="none"
      onLayout={handleLayout}
      style={[
        StyleSheet.absoluteFill,
        styles.container,
        { backgroundColor: theme.colors.bgCanvas },
        style,
      ]}
    >
      {isLocked ? (
        /* Wide screens: lightly blurred full-bleed ambience behind the sharp portrait scene */
        <View style={StyleSheet.absoluteFill}>
          <Image
            source={currentMedia.posterSource}
            resizeMode="cover"
            blurRadius={BACKDROP_BLUR_PX}
            style={[StyleSheet.absoluteFill, styles.blurScale]}
          />
          {shouldRenderVideo && Platform.OS === 'web' && currentMedia.webVideoUri ? (
            <WebLoopingVideo
              key={`blur-${sceneKey}`}
              src={currentMedia.webVideoUri}
              poster={currentMedia.webPosterUri}
              paused={paused}
              blurPx={BACKDROP_BLUR_PX}
              onFailed={() => {}}
            />
          ) : null}
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: theme.isDark
                  ? 'rgba(10, 12, 28, 0.16)'
                  : 'rgba(255, 250, 244, 0.1)',
              },
            ]}
          />
        </View>
      ) : null}

      <View
        style={
          isLocked
            ? [styles.portraitColumn, { width: columnWidth, marginLeft: -columnWidth / 2 }]
            : StyleSheet.absoluteFill
        }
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
                posterStyle={styles.nativePoster}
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

        {/* Feather the column's side edges into the blurred ambience */}
        {isLocked ? (
          <>
            <LinearGradient
              colors={[blendEdge, 'rgba(0,0,0,0)']}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={[styles.edgeFade, { left: 0 }]}
            />
            <LinearGradient
              colors={['rgba(0,0,0,0)', blendEdge]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={[styles.edgeFade, { right: 0 }]}
            />
          </>
        ) : null}
      </View>

      {/* Delicate circadian readability glaze */}
      <LinearGradient
        colors={scrimColors}
        locations={[0, 0.28, 0.72, 1]}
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
  blurScale: {
    transform: [{ scale: 1.08 }],
  },
  portraitColumn: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '50%',
    overflow: 'hidden',
  },
  edgeFade: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 96,
  },
  nativePoster: {
    resizeMode: 'cover',
    width: '100%',
    height: '100%',
  },
});
