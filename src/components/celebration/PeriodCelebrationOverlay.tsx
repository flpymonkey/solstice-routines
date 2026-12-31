import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Defs, G, Path, RadialGradient, Stop } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBrand } from '../../brand';
import { useArtPacks } from '../../purchases';
import type { PeriodCelebration } from '../../state/RoutineContext';
import {
  USE_NATIVE_DRIVER,
  fontFamily,
  triggerHaptic,
  typography,
  useReducedMotion,
} from '../../theme';
import type { RoutinePeriod } from '../../types/routine';

export interface PeriodCelebrationOverlayProps {
  celebration: PeriodCelebration | null;
  /** When false the overlay waits (e.g. while the guided ritual is still open). */
  ready: boolean;
  onDismiss: () => void;
}

const PERIOD_ORDER: readonly RoutinePeriod[] = ['morning', 'afternoon', 'evening'];
const WEEKDAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

// Deterministic pseudo-random so particle layouts are stable between renders.
function seeded(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function weekdayLetter(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  return WEEKDAY_LETTERS[new Date(y, m - 1, d, 12).getDay()] ?? '';
}

/* ───────────────────────────── Sunburst rays ───────────────────────────── */

function SunburstRays({ size, color }: { size: number; color: string }): React.ReactElement {
  const rays = 18;
  const r = size / 2;
  const paths: string[] = [];
  for (let i = 0; i < rays; i += 1) {
    const a0 = (i / rays) * Math.PI * 2;
    const a1 = a0 + (Math.PI * 2) / rays / 2.4;
    paths.push(
      `M ${r} ${r} L ${r + Math.cos(a0) * r} ${r + Math.sin(a0) * r} L ${
        r + Math.cos(a1) * r
      } ${r + Math.sin(a1) * r} Z`
    );
  }
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Defs>
        <RadialGradient id="rayFade" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor={color} stopOpacity={0.55} />
          <Stop offset="60%" stopColor={color} stopOpacity={0.16} />
          <Stop offset="100%" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <G>
        {paths.map((d, i) => (
          <Path key={i} d={d} fill="url(#rayFade)" />
        ))}
      </G>
    </Svg>
  );
}

/* ───────────────────────────── Glowing emblem ──────────────────────────── */

function StreakEmblem({
  size,
  core,
  halo,
  warm,
}: {
  size: number;
  core: string;
  halo: string;
  warm: string;
}): React.ReactElement {
  const c = size / 2;
  // A soft, rounded flame-sun silhouette.
  const flame = `M ${c} ${c - size * 0.3}
    C ${c + size * 0.13} ${c - size * 0.14}, ${c + size * 0.24} ${c - size * 0.04}, ${c + size * 0.22} ${c + size * 0.1}
    C ${c + size * 0.2} ${c + size * 0.24}, ${c + size * 0.1} ${c + size * 0.3}, ${c} ${c + size * 0.3}
    C ${c - size * 0.1} ${c + size * 0.3}, ${c - size * 0.2} ${c + size * 0.24}, ${c - size * 0.22} ${c + size * 0.1}
    C ${c - size * 0.24} ${c - size * 0.02}, ${c - size * 0.14} ${c - size * 0.08}, ${c - size * 0.08} ${c - size * 0.16}
    C ${c - size * 0.06} ${c - size * 0.06}, ${c - size * 0.02} ${c - size * 0.04}, ${c + size * 0.01} ${c - size * 0.06}
    C ${c - size * 0.02} ${c - size * 0.16}, ${c - size * 0.01} ${c - size * 0.24}, ${c} ${c - size * 0.3} Z`;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Defs>
        <RadialGradient id="emblemGlow" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor={core} stopOpacity={1} />
          <Stop offset="45%" stopColor={halo} stopOpacity={0.85} />
          <Stop offset="100%" stopColor={halo} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="flameFill" cx="50%" cy="68%" r="60%">
          <Stop offset="0%" stopColor="#FFFDF4" stopOpacity={1} />
          <Stop offset="55%" stopColor={core} stopOpacity={1} />
          <Stop offset="100%" stopColor={warm} stopOpacity={1} />
        </RadialGradient>
      </Defs>
      <Circle cx={c} cy={c} r={c} fill="url(#emblemGlow)" />
      <Path d={flame} fill="url(#flameFill)" opacity={0.96} />
    </Svg>
  );
}

/* ─────────────────────────────── Particles ─────────────────────────────── */

interface Burst {
  dx: number;
  dy: number;
  rot: number;
  size: number;
  color: string;
  delay: number;
  round: boolean;
}

function ConfettiBurst({
  progress,
  bursts,
}: {
  progress: Animated.Value;
  bursts: Burst[];
}): React.ReactElement {
  return (
    <View pointerEvents="none" style={styles.burstAnchor}>
      {bursts.map((b, i) => {
        const start = Math.min(0.3, b.delay);
        const tx = progress.interpolate({
          inputRange: [0, start, 1],
          outputRange: [0, 0, b.dx],
        });
        // Arc outward then drift down with gentle gravity.
        const ty = progress.interpolate({
          inputRange: [0, start, start + (1 - start) * 0.45, 1],
          outputRange: [0, 0, b.dy, b.dy + 160],
        });
        const opacity = progress.interpolate({
          inputRange: [0, start, start + 0.05, 0.75, 1],
          outputRange: [0, 0, 1, 0.9, 0],
        });
        const rotate = progress.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', `${b.rot}deg`],
        });
        return (
          <Animated.View
            key={i}
            style={[
              {
                position: 'absolute',
                width: b.size,
                height: b.round ? b.size : b.size * 0.46,
                borderRadius: b.round ? b.size : 2,
                backgroundColor: b.color,
                opacity,
                transform: [{ translateX: tx }, { translateY: ty }, { rotate }],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

function RisingMote({
  x,
  height,
  size,
  color,
  duration,
  delay,
  sway,
  active,
}: {
  x: number;
  height: number;
  size: number;
  color: string;
  duration: number;
  delay: number;
  sway: number;
  active: boolean;
}): React.ReactElement {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) return;
    t.setValue(0);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(t, {
          toValue: 1,
          duration,
          easing: Easing.linear,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [active, delay, duration, t]);

  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [height + 20, -40] });
  const translateX = t.interpolate({
    inputRange: [0, 0.25, 0.5, 0.75, 1],
    outputRange: [0, sway, 0, -sway, 0],
  });
  const opacity = t.interpolate({
    inputRange: [0, 0.12, 0.8, 1],
    outputRange: [0, 0.95, 0.6, 0],
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: x,
        top: 0,
        width: size,
        height: size,
        borderRadius: size,
        backgroundColor: color,
        opacity,
        shadowColor: color,
        shadowOpacity: 0.9,
        shadowRadius: size,
        transform: [{ translateY }, { translateX }],
      }}
    />
  );
}

/* ───────────────────────────── Count-up number ─────────────────────────── */

function useCountUp(from: number, to: number, start: boolean, durationMs: number): number {
  const [value, setValue] = useState<number>(from);
  useEffect(() => {
    if (!start) {
      setValue(from);
      return;
    }
    if (to <= from) {
      setValue(to);
      return;
    }
    let raf: ReturnType<typeof requestAnimationFrame> | null = null;
    const t0 = Date.now();
    const tick = (): void => {
      const p = Math.min(1, (Date.now() - t0) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(from + (to - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      if (raf !== null) cancelAnimationFrame(raf);
    };
  }, [from, to, start, durationMs]);
  return value;
}

/* ──────────────────────────────── Overlay ──────────────────────────────── */

export function PeriodCelebrationOverlay({
  celebration,
  ready,
  onDismiss,
}: PeriodCelebrationOverlayProps): React.ReactElement | null {
  const brand = useBrand();
  const { effectiveThemes } = useArtPacks();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();

  const visible = !!celebration && ready;
  const period: RoutinePeriod = celebration?.period ?? 'morning';
  const theme = effectiveThemes[period] ?? brand.themes[period];
  const c = theme.colors;
  const copy = brand.copy.streak;

  // Animated drivers
  const backdrop = useRef(new Animated.Value(0)).current;
  const raysScale = useRef(new Animated.Value(0.4)).current;
  const raysSpin = useRef(new Animated.Value(0)).current;
  const emblemScale = useRef(new Animated.Value(0)).current;
  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;
  const ring3 = useRef(new Animated.Value(0)).current;
  const confetti = useRef(new Animated.Value(0)).current;
  const numberPop = useRef(new Animated.Value(1)).current;
  const textIn = useRef(new Animated.Value(0)).current;
  const detailsIn = useRef(new Animated.Value(0)).current;
  const ctaIn = useRef(new Animated.Value(0)).current;
  const todayDot = useRef(new Animated.Value(0)).current;
  const exit = useRef(new Animated.Value(1)).current;

  const [countStart, setCountStart] = useState<boolean>(false);
  const closingRef = useRef<boolean>(false);

  const fromCount = celebration ? Math.max(0, celebration.previousStreak) : 0;
  const toCount = celebration?.streak ?? 0;
  const shownCount = useCountUp(fromCount, toCount, countStart, 900);

  const emblemSize = Math.min(220, width * 0.52);
  const raysSize = Math.max(width, height) * 1.35;

  const bursts = useMemo<Burst[]>(() => {
    const palette = [c.accentWarm, c.successBloom, c.orbCore, c.accentPrimary, c.starFill, '#FFFFFF'];
    const list: Burst[] = [];
    const n = reducedMotion ? 0 : 34;
    for (let i = 0; i < n; i += 1) {
      const angle = (i / n) * Math.PI * 2 + seeded(i, 1) * 0.5;
      const dist = 110 + seeded(i, 2) * Math.min(width * 0.45, 190);
      list.push({
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist - 40,
        rot: (seeded(i, 3) - 0.5) * 720,
        size: 6 + seeded(i, 4) * 8,
        color: palette[i % palette.length],
        delay: seeded(i, 5) * 0.12,
        round: seeded(i, 6) > 0.55,
      });
    }
    return list;
  }, [c, reducedMotion, width]);

  const motes = useMemo(() => {
    const palette = [c.orbCore, c.accentWarm, c.starFill, c.successBloom];
    const n = reducedMotion ? 0 : 22;
    return Array.from({ length: n }, (_, i) => ({
      x: seeded(i, 7) * width,
      size: 3 + seeded(i, 8) * 5,
      color: palette[i % palette.length],
      duration: 5200 + seeded(i, 9) * 4200,
      delay: seeded(i, 10) * 3000,
      sway: 8 + seeded(i, 11) * 22,
    }));
  }, [c, reducedMotion, width]);

  // Choreography
  useEffect(() => {
    if (!visible) return;
    closingRef.current = false;
    const all = [
      backdrop, raysScale, emblemScale, ring1, ring2, ring3, confetti,
      textIn, detailsIn, ctaIn, todayDot,
    ];
    all.forEach((v) => v.setValue(0));
    raysScale.setValue(0.4);
    numberPop.setValue(1);
    exit.setValue(1);
    setCountStart(false);

    triggerHaptic('celebrate');

    if (reducedMotion) {
      [backdrop, emblemScale, textIn, detailsIn, ctaIn, todayDot, raysScale].forEach((v) =>
        v.setValue(1)
      );
      setCountStart(true);
      return;
    }

    const spin = Animated.loop(
      Animated.timing(raysSpin, {
        toValue: 1,
        duration: 48000,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE_DRIVER,
      })
    );
    spin.start();

    const ring = (v: Animated.Value, delay: number): Animated.CompositeAnimation =>
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, {
          toValue: 1,
          duration: 1400,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]);

    const seq = Animated.parallel([
      Animated.timing(backdrop, {
        toValue: 1,
        duration: 520,
        easing: Easing.out(Easing.quad),
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.sequence([
        Animated.delay(180),
        Animated.parallel([
          Animated.spring(emblemScale, {
            toValue: 1,
            stiffness: 170,
            damping: 11,
            mass: 1,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(raysScale, {
            toValue: 1,
            duration: 1600,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          ring(ring1, 0),
          ring(ring2, 220),
          ring(ring3, 440),
          Animated.timing(confetti, {
            toValue: 1,
            duration: 2600,
            easing: Easing.out(Easing.quad),
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(520),
        Animated.spring(textIn, {
          toValue: 1,
          stiffness: 160,
          damping: 20,
          mass: 1,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.sequence([
        Animated.delay(900),
        Animated.spring(detailsIn, {
          toValue: 1,
          stiffness: 150,
          damping: 20,
          mass: 1,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.sequence([
        Animated.delay(1500),
        Animated.spring(todayDot, {
          toValue: 1,
          stiffness: 240,
          damping: 10,
          mass: 0.9,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.sequence([
        Animated.delay(1700),
        Animated.timing(ctaIn, {
          toValue: 1,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ]);
    seq.start();

    const countTimer = setTimeout(() => setCountStart(true), 650);
    const popTimer = setTimeout(() => {
      triggerHaptic('medium');
      Animated.sequence([
        Animated.timing(numberPop, {
          toValue: 1.22,
          duration: 140,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.spring(numberPop, {
          toValue: 1,
          stiffness: 220,
          damping: 9,
          mass: 0.9,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]).start();
    }, 1580);

    return () => {
      spin.stop();
      seq.stop();
      clearTimeout(countTimer);
      clearTimeout(popTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, celebration?.id, reducedMotion]);

  const handleDismiss = (): void => {
    if (closingRef.current) return;
    closingRef.current = true;
    triggerHaptic('soft');
    Animated.timing(exit, {
      toValue: 0,
      duration: reducedMotion ? 120 : 340,
      easing: Easing.in(Easing.quad),
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start(() => onDismiss());
  };

  if (!celebration) return null;

  const fullDay = PERIOD_ORDER.every((p) => celebration.completedPeriods.includes(p));
  const title = fullDay ? copy.fullDayTitle : copy.periodCompleteTitles[period];
  const line = !celebration.firstOfDay
    ? copy.keptLine
    : celebration.streak <= 1
      ? copy.beginLine
      : copy.extendedLine.replace('{n}', String(celebration.streak));
  const verse = copy.verses?.[period];
  const unit = celebration.streak === 1 ? copy.unitSingular : copy.unitPlural;

  const spinDeg = raysSpin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const ringStyle = (v: Animated.Value): object => ({
    opacity: v.interpolate({ inputRange: [0, 0.1, 1], outputRange: [0, 0.7, 0] }),
    transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.35, 2.6] }) }],
  });
  const rise = (v: Animated.Value, dist = 18): object => ({
    opacity: v,
    transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [dist, 0] }) }],
  });

  const ink = c.textOnHorizon;
  const inkSoft = c.textOnHorizonSubtle;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleDismiss}
    >
      <Animated.View
        style={[StyleSheet.absoluteFill, { opacity: Animated.multiply(backdrop, exit) }]}
        accessibilityViewIsModal
      >
        <LinearGradient
          colors={[c.skyTop, c.skyMid, c.skyHorizon, c.hillNear]}
          locations={[0, 0.42, 0.78, 1]}
          style={StyleSheet.absoluteFill}
        />

        {/* Slowly turning sunburst */}
        <View pointerEvents="none" style={styles.centerLayer}>
          <Animated.View
            style={{
              position: 'absolute',
              top: height * 0.36 - raysSize / 2,
              left: width / 2 - raysSize / 2,
              width: raysSize,
              height: raysSize,
              opacity: 0.9,
              transform: [{ scale: raysScale }, { rotate: spinDeg }],
            }}
          >
            <SunburstRays size={raysSize} color={c.orbHalo} />
          </Animated.View>
        </View>

        {/* Rising light motes */}
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {motes.map((m, i) => (
            <RisingMote key={i} {...m} height={height} active={visible} />
          ))}
        </View>

        <View
          style={[
            styles.content,
            {
              paddingTop: Math.max(insets.top + 24, 40),
              paddingBottom: Math.max(insets.bottom + 20, 28),
            },
          ]}
        >
          {/* Emblem + rings + confetti */}
          <View style={[styles.emblemZone, { height: emblemSize + 40 }]}>
            {[ring1, ring2, ring3].map((r, i) => (
              <Animated.View
                key={i}
                pointerEvents="none"
                style={[
                  styles.ring,
                  {
                    width: emblemSize * 0.7,
                    height: emblemSize * 0.7,
                    borderRadius: emblemSize,
                    borderColor: i === 1 ? c.accentWarm : c.orbCore,
                  },
                  ringStyle(r),
                ]}
              />
            ))}
            <ConfettiBurst progress={confetti} bursts={bursts} />
            <Animated.View
              style={{
                transform: [
                  { scale: emblemScale },
                  {
                    rotate: emblemScale.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['-25deg', '0deg'],
                    }),
                  },
                ],
              }}
            >
              <StreakEmblem
                size={emblemSize}
                core={c.orbCore}
                halo={c.orbHalo}
                warm={c.accentWarm}
              />
            </Animated.View>
          </View>

          {/* Streak number */}
          <Animated.View style={[styles.numberBlock, rise(textIn, 24)]}>
            <Animated.Text
              accessibilityLabel={`${celebration.streak} ${unit}`}
              style={[
                styles.bigNumber,
                {
                  color: ink,
                  textShadowColor: c.orbHalo,
                  transform: [{ scale: numberPop }],
                },
              ]}
            >
              {shownCount}
            </Animated.Text>
            <Text style={[styles.unit, { color: inkSoft }]}>{unit.toUpperCase()}</Text>
            {celebration.isNewBest ? (
              <Animated.View
                style={[
                  styles.bestPill,
                  { backgroundColor: c.surfaceGlassStrong, borderColor: c.accentWarm },
                  { opacity: todayDot, transform: [{ scale: todayDot }] },
                ]}
              >
                <Text style={[typography.caption, { color: c.textPrimary, fontWeight: '700' }]}>
                  ✦ {copy.newBestLabel}
                </Text>
              </Animated.View>
            ) : null}
          </Animated.View>

          {/* Headline & message */}
          <Animated.View style={[styles.textBlock, rise(detailsIn)]}>
            <Text style={[styles.title, { color: ink }]}>{title}</Text>
            <Text style={[styles.line, { color: inkSoft }]}>{line}</Text>
            {verse ? (
              <View style={[styles.verseCard, { backgroundColor: c.surfaceGlass, borderColor: c.borderSubtle }]}>
                <Text style={[styles.verseText, { color: c.textPrimary }]}>“{verse.text}”</Text>
                <Text style={[styles.verseRef, { color: c.textSecondary }]}>
                  {verse.reference}
                  {verse.translation ? ` · ${verse.translation}` : ''}
                </Text>
              </View>
            ) : null}
          </Animated.View>

          {/* Week strip + period trio */}
          <Animated.View
            style={[
              styles.weekCard,
              { backgroundColor: c.surfaceGlass, borderColor: c.borderSubtle },
              rise(detailsIn, 26),
            ]}
          >
            <View style={styles.weekRow}>
              {celebration.week.map((d) => {
                const filled = d.counted;
                const dot = (
                  <View
                    style={[
                      styles.dayDot,
                      filled
                        ? { backgroundColor: c.accentWarm, borderColor: c.accentWarm }
                        : { backgroundColor: 'transparent', borderColor: c.borderStrong },
                    ]}
                  >
                    {filled ? <Text style={[styles.dayCheck, { color: c.textOnAccent }]}>✓</Text> : null}
                  </View>
                );
                return (
                  <View key={d.dateKey} style={styles.dayCol}>
                    <Text
                      style={[
                        styles.dayLetter,
                        { color: d.isToday ? c.textPrimary : c.textMuted, fontWeight: d.isToday ? '700' : '500' },
                      ]}
                    >
                      {weekdayLetter(d.dateKey)}
                    </Text>
                    {d.isToday ? (
                      <Animated.View
                        style={{
                          transform: [
                            {
                              scale: todayDot.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0.4, 1],
                              }),
                            },
                          ],
                        }}
                      >
                        {dot}
                      </Animated.View>
                    ) : (
                      dot
                    )}
                  </View>
                );
              })}
            </View>
            <View style={styles.periodRow}>
              {PERIOD_ORDER.map((p) => {
                const done = celebration.completedPeriods.includes(p);
                const isThis = p === period;
                return (
                  <View
                    key={p}
                    style={[
                      styles.periodChip,
                      {
                        backgroundColor: done ? c.successSoft : 'transparent',
                        borderColor: isThis ? c.accentWarm : c.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.caption,
                        { color: done ? c.textPrimary : c.textMuted, fontWeight: done ? '700' : '500' },
                      ]}
                    >
                      {done ? '● ' : '○ '}
                      {brand.copy.periodLabels[p]}
                    </Text>
                  </View>
                );
              })}
            </View>
          </Animated.View>

          <View style={{ flex: 1, minHeight: 8 }} />

          <Animated.View style={[styles.ctaWrap, rise(ctaIn, 12)]}>
            <Pressable
              onPress={handleDismiss}
              accessibilityRole="button"
              accessibilityLabel={copy.continueCta}
              style={({ pressed }) => [
                styles.cta,
                {
                  backgroundColor: c.accentPrimary,
                  opacity: pressed ? 0.9 : 1,
                  transform: [{ scale: pressed ? 0.98 : 1 }],
                },
                theme.shadows.cta,
              ]}
            >
              <Text style={[typography.bodyStrong, { color: c.textOnAccent }]}>
                {copy.continueCta}
              </Text>
            </Pressable>
          </Animated.View>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  centerLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 24,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  emblemZone: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    borderWidth: 2,
  },
  burstAnchor: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 0,
    height: 0,
  },
  numberBlock: {
    alignItems: 'center',
    marginTop: -6,
  },
  bigNumber: {
    fontFamily: fontFamily.serif,
    fontSize: 84,
    lineHeight: 92,
    fontWeight: '700',
    letterSpacing: -2,
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 18,
  },
  unit: {
    fontFamily: fontFamily.sans,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2.4,
    marginTop: -2,
  },
  bestPill: {
    marginTop: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  textBlock: {
    alignItems: 'center',
    marginTop: 14,
    width: '100%',
  },
  title: {
    ...typography.displayHero,
    fontSize: 28,
    lineHeight: 34,
    textAlign: 'center',
  },
  line: {
    ...typography.bodyRegular,
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 340,
  },
  verseCard: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    maxWidth: 360,
  },
  verseText: {
    fontFamily: fontFamily.serif,
    fontStyle: 'italic',
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
  },
  verseRef: {
    ...typography.caption,
    textAlign: 'center',
    marginTop: 6,
    fontWeight: '600',
  },
  weekCard: {
    marginTop: 18,
    width: '100%',
    maxWidth: 380,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dayCol: {
    alignItems: 'center',
    width: 36,
  },
  dayLetter: {
    fontSize: 11,
    marginBottom: 6,
    letterSpacing: 0.6,
  },
  dayDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCheck: {
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 16,
  },
  periodRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: 12,
    flexWrap: 'wrap',
  },
  periodChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  ctaWrap: {
    width: '100%',
    maxWidth: 380,
  },
  cta: {
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
