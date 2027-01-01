import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { soundEngine, useSoundEngine } from '../audio';
import { CircadianHorizon } from '../components/art';
import { PeriodCelebrationOverlay } from '../components/celebration/PeriodCelebrationOverlay';
import {
  AmbientMotes,
  CrossFadeView,
  SparkleBurst,
  StaggeredEntrance,
} from '../components/motion';
import {
  CalmButton,
  GlassCard,
  HabitCard,
  RitualProgressRing,
} from '../components/ui';
import { useBrand } from '../brand';
import { useReminders } from '../reminders';
import { useMorningShield } from '../shield';
import { useRoutines } from '../state/RoutineContext';
import {
  fontFamily,
  radii,
  spacing,
  triggerHaptic,
  typography,
  useTheme,
} from '../theme';
import { ROUTINE_PERIODS, type RoutinePeriod } from '../types/routine';
import { CustomizeRoutineModal } from './CustomizeRoutineModal';
import { GuidedRitualScreen } from './GuidedRitualScreen';
import { RhythmSheet } from './RhythmSheet';
import { SettingsSheet } from './SettingsSheet';
import { SoundscapeSheet } from './SoundscapeSheet';

function openExternalUrl(url: string): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  void Linking.openURL(url);
}

function SoundWaveGlyph({
  color,
  active,
}: {
  color: string;
  active: boolean;
}): React.ReactElement {
  return (
    <Svg width={15} height={15} viewBox="0 0 18 18" fill="none">
      <Path
        d="M2.5 9.5C3.9 6.8 5.4 6.8 6.8 9.5C8.2 12.2 9.8 12.2 11.2 9.5C12.6 6.8 14.1 6.8 15.5 9.5"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
        opacity={active ? 1 : 0.72}
      />
    </Svg>
  );
}

function StreakFlameGlyph({ color }: { color: string }): React.ReactElement {
  return (
    <Svg width={12} height={14} viewBox="0 0 12 14">
      <Path
        d="M6 0.8C7.4 2.9 10.6 5.2 10.6 8.6C10.6 11.3 8.6 13.2 6 13.2C3.4 13.2 1.4 11.3 1.4 8.6C1.4 6.9 2.3 5.6 3.3 4.7C3.4 6 4 6.9 4.9 7.2C4.6 4.9 5.1 2.6 6 0.8Z"
        fill={color}
      />
    </Svg>
  );
}

function LanternStarGlyph({ color }: { color: string }): React.ReactElement {
  return (
    <Svg width={14} height={14} viewBox="0 0 18 18" fill="none">
      <Path
        d="M9 2.2L10.7 7.3L15.8 9L10.7 10.7L9 15.8L7.3 10.7L2.2 9L7.3 7.3L9 2.2Z"
        fill={color}
        fillOpacity={0.22}
        stroke={color}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function SettingsGearGlyph({ color }: { color: string }): React.ReactElement {
  return (
    <Svg width={15} height={15} viewBox="0 0 20 20" fill="none">
      <Circle
        cx={10}
        cy={10}
        r={2.8}
        stroke={color}
        strokeWidth={1.6}
      />
      <Path
        d="M10 3.2V5.1M10 14.9V16.8M3.2 10H5.1M14.9 10H16.8M5.2 5.2L6.6 6.6M13.4 13.4L14.8 14.8M14.8 5.2L13.4 6.6M6.6 13.4L5.2 14.8"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function TodayScreen(): React.ReactElement {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const brand = useBrand();
  const { theme } = useTheme();
  const audio = useSoundEngine();
  const morningShield = useMorningShield();
  const {
    activePeriod,
    currentRealPeriod,
    setActivePeriod,
    routines,
    checkins,
    todayDateKey,
    todayCheckin,
    toggleHabitComplete,
    user,
    cloudAvailable,
    syncStatus,
    authNotice,
    triggerSignInAndSync,
    retrySync,
    signOut,
    streak,
    pendingCelebration,
    dismissCelebration,
  } = useRoutines();

  const { promptFromGesture } = useReminders();
  const [guidedVisible, setGuidedVisible] = useState<boolean>(false);
  const [guidedStartIndex, setGuidedStartIndex] = useState<number>(0);
  const [customizeVisible, setCustomizeVisible] = useState<boolean>(false);
  const [soundVisible, setSoundVisible] = useState<boolean>(false);
  const [rhythmVisible, setRhythmVisible] = useState<boolean>(false);
  const [settingsVisible, setSettingsVisible] = useState<boolean>(false);

  const isWideViewport = width >= 600;
  const isUltraNarrow = width < 350;
  const routine = routines[activePeriod];
  const habits = routine.habits;

  const completedSet = useMemo(
    () => new Set(todayCheckin.completedHabitIds),
    [todayCheckin.completedHabitIds]
  );

  const completedCount = useMemo(
    () => habits.filter((h) => completedSet.has(h.id)).length,
    [habits, completedSet]
  );

  const totalCount = habits.length;
  const periodProgress = totalCount > 0 ? completedCount / totalCount : 0;

  const totalMinutes = useMemo(
    () => habits.reduce((sum, h) => sum + h.durationMinutes, 0),
    [habits]
  );

  const remainingMinutes = useMemo(
    () =>
      habits
        .filter((h) => !completedSet.has(h.id))
        .reduce((sum, h) => sum + h.durationMinutes, 0),
    [habits, completedSet]
  );

  const completedPeriodsMap = useMemo(
    () => ({
      morning: todayCheckin.completedPeriods.includes('morning'),
      afternoon: todayCheckin.completedPeriods.includes('afternoon'),
      evening: todayCheckin.completedPeriods.includes('evening'),
    }),
    [todayCheckin.completedPeriods]
  );

  const [ringBurstKey, setRingBurstKey] = useState<number>(0);
  const prevCompletionRef = useRef<{ period: RoutinePeriod; done: boolean }>({
    period: activePeriod,
    done: totalCount > 0 && completedCount === totalCount,
  });

  useEffect(() => {
    const isNowComplete = totalCount > 0 && completedCount === totalCount;
    const prev = prevCompletionRef.current;
    if (prev.period === activePeriod && !prev.done && isNowComplete) {
      setRingBurstKey((k) => k + 1);
    }
    prevCompletionRef.current = { period: activePeriod, done: isNowComplete };
  }, [activePeriod, completedCount, totalCount]);

  // Let the check-off micro-animation land, then open the full-screen celebration
  // (deferred until the guided ritual has closed so the two never stack).
  const [celebrationReady, setCelebrationReady] = useState<boolean>(false);
  useEffect(() => {
    if (!pendingCelebration || guidedVisible) {
      setCelebrationReady(false);
      return;
    }
    const id = setTimeout(() => setCelebrationReady(true), 650);
    return () => clearTimeout(id);
  }, [pendingCelebration, guidedVisible]);

  const primaryCtaLabel = useMemo(() => {
    if (totalCount === 0) return brand.copy.emptyRoutineAction;
    const copy = brand.copy.periodCtaLabels[activePeriod];
    if (completedCount === 0) return copy.begin;
    if (completedCount < totalCount) return copy.continue;
    return copy.replay;
  }, [activePeriod, brand.copy, completedCount, totalCount]);

  const summaryMicrocopy = useMemo(() => {
    const singular = brand.copy.stepsNounSingular;
    const plural = brand.copy.stepsNounPlural;
    if (totalCount === 0) {
      return brand.copy.emptyRoutineSummary;
    }
    if (completedCount === totalCount) {
      return `Complete · ${totalMinutes} min well spent`;
    }
    if (completedCount === 0) {
      return `${totalCount} gentle ${
        totalCount === 1 ? singular : plural
      } · ${totalMinutes} min`;
    }
    const left = totalCount - completedCount;
    return `${left} ${
      left === 1 ? singular : plural
    } left · ~${remainingMinutes} min`;
  }, [
    brand.copy.emptyRoutineSummary,
    brand.copy.stepsNounPlural,
    brand.copy.stepsNounSingular,
    completedCount,
    remainingMinutes,
    totalCount,
    totalMinutes,
  ]);

  const dailyVerse = useMemo(() => {
    if (!brand.features.dailyAnchorVerse || !brand.getDailyVerse) {
      return null;
    }
    return brand.getDailyVerse(todayDateKey, activePeriod);
  }, [brand, todayDateKey, activePeriod]);

  const handleLaunchGuided = (explicitIndex?: number): void => {
    if (habits.length === 0) {
      setCustomizeVisible(true);
      return;
    }

    let startIdx = 0;
    if (typeof explicitIndex === 'number') {
      startIdx = explicitIndex;
    } else {
      const firstUnfinished = habits.findIndex((h) => !completedSet.has(h.id));
      startIdx = firstUnfinished >= 0 ? firstUnfinished : 0;
    }

    promptFromGesture();
    setGuidedStartIndex(startIdx);
    void soundEngine.playSfx('ritual_start');
    setGuidedVisible(true);
  };

  const userDisplayName =
    user?.displayName?.trim() ||
    user?.email?.split('@')[0] ||
    'Signed in';

  const heroHeight = 236 + (insets.top > 0 ? Math.min(insets.top, 44) : 12);

  const mainContent = (
    <View style={styles.sanctuaryInner}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 28, 36) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Illustrated Circadian Hero */}
        <View style={[styles.heroWrap, { height: heroHeight }]}>
          <CircadianHorizon
            period={activePeriod}
            variant="banner"
            height={heroHeight}
            progress={periodProgress}
            style={StyleSheet.absoluteFillObject}
          />

          <View
            style={[
              styles.heroOverlay,
              { paddingTop: Math.max(insets.top + 10, 18) },
            ]}
          >
            {/* Top Utility Bar */}
            <View style={styles.utilityRow}>
              <View style={styles.wordmarkWrap}>
                <Svg width={10} height={10} viewBox="0 0 10 10">
                  <Circle cx={5} cy={5} r={4.5} fill={theme.colors.accentPrimary} />
                </Svg>
                <Text
                  style={[
                    typography.labelMedium,
                    styles.wordmarkText,
                    { color: theme.colors.textOnHorizon },
                  ]}
                >
                  {brand.meta.name}
                </Text>
              </View>

              <View style={styles.utilityActions}>
                <Pressable
                  onPress={() => {
                    void soundEngine.playSfx('tap_wood');
                    setSoundVisible(true);
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Open soundscape settings"
                  style={({ pressed }) => [
                    styles.frostedPill,
                    {
                      backgroundColor: audio.ambientActive
                        ? theme.colors.accentSoft
                        : theme.colors.surfaceGlass,
                      borderColor: audio.ambientActive
                        ? theme.colors.accentPrimary
                        : theme.colors.borderSubtle,
                      opacity: pressed ? 0.86 : 1,
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                    },
                  ]}
                >
                  <SoundWaveGlyph
                    color={
                      audio.ambientActive
                        ? theme.colors.accentPrimary
                        : theme.colors.textPrimary
                    }
                    active={audio.ambientActive}
                  />
                  <Text
                    style={[
                      typography.caption,
                      {
                        color: audio.ambientActive
                          ? theme.colors.accentPrimary
                          : theme.colors.textPrimary,
                        fontWeight: '600',
                      },
                    ]}
                  >
                    {audio.ambientActive ? 'Playing' : brand.copy.soundButton}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    void soundEngine.playSfx('tap_wood');
                    setRhythmVisible(true);
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${brand.copy.rhythmSheetTitle.toLowerCase()} overview${streak.current > 0 ? `, ${streak.current} day streak` : ''}`}
                  style={({ pressed }) => [
                    styles.frostedPill,
                    {
                      backgroundColor: theme.colors.surfaceGlass,
                      borderColor: theme.colors.borderSubtle,
                      opacity: pressed ? 0.86 : 1,
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                    },
                  ]}
                >
                  {streak.current > 0 ? (
                    <StreakFlameGlyph
                      color={
                        streak.todayCounted
                          ? theme.colors.accentWarm
                          : theme.colors.textMuted
                      }
                    />
                  ) : (
                    <LanternStarGlyph color={theme.colors.accentPrimary} />
                  )}
                  <Text
                    style={[
                      typography.caption,
                      { color: theme.colors.textPrimary, fontWeight: '600' },
                    ]}
                  >
                    {streak.current > 0
                      ? `${brand.copy.rhythmButton} · ${streak.current}`
                      : brand.copy.rhythmButton}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    void soundEngine.playSfx('tap_wood');
                    setSettingsVisible(true);
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Open settings"
                  style={({ pressed }) => [
                    styles.frostedCircleButton,
                    {
                      backgroundColor: morningShield.settings.enabled
                        ? theme.colors.accentSoft
                        : theme.colors.surfaceGlass,
                      borderColor: morningShield.settings.enabled
                        ? theme.colors.accentPrimary
                        : theme.colors.borderSubtle,
                      opacity: pressed ? 0.86 : 1,
                      transform: [{ scale: pressed ? 0.96 : 1 }],
                    },
                  ]}
                >
                  <SettingsGearGlyph
                    color={
                      morningShield.settings.enabled
                        ? theme.colors.accentPrimary
                        : theme.colors.textPrimary
                    }
                  />
                </Pressable>
              </View>
            </View>

            {/* Editorial Greeting Block with Page-Turn Cross-Dissolve */}
            <CrossFadeView
              transitionKey={activePeriod}
              offsetY={8}
              style={styles.greetingBlock}
            >
              <Text
                numberOfLines={2}
                style={[
                  typography.displayHero,
                  styles.greetingHeadline,
                  { color: theme.colors.textOnHorizon },
                ]}
              >
                {brand.copy.periodGreetings[activePeriod]}
              </Text>
              <Text
                numberOfLines={2}
                style={[
                  typography.bodyRegular,
                  styles.greetingSubtitle,
                  { color: theme.colors.textOnHorizonSubtle },
                ]}
              >
                {routine.subtitle}
              </Text>
            </CrossFadeView>
          </View>
        </View>

        {/* Main Content Column */}
        <View style={styles.bodyColumn}>
          {/* Hero Ritual Summary Card overlapping horizon seam cleanly */}
          <GlassCard
            variant="solid"
            padding={spacing.cardPadding}
            radius={radii.card}
            style={styles.summaryCard}
          >
            <View style={styles.summaryTopRow}>
              <View style={styles.heroRingAnchor}>
                <RitualProgressRing
                  progress={periodProgress}
                  size={78}
                  strokeWidth={6}
                  springOnChange
                  showGlowDot={periodProgress > 0 && periodProgress < 1}
                  fillColor={
                    periodProgress >= 1
                      ? theme.colors.successBloom
                      : theme.colors.progressFill
                  }
                >
                  <View style={styles.ringLabelWrap}>
                    <Text
                      style={[
                        typography.bodyStrong,
                        styles.tabularText,
                        { color: theme.colors.textPrimary },
                      ]}
                    >
                      {completedCount}/{totalCount}
                    </Text>
                    <Text
                      style={[
                        typography.caption,
                        { color: theme.colors.textMuted, fontSize: 10 },
                      ]}
                    >
                      done
                    </Text>
                  </View>
                </RitualProgressRing>
                <SparkleBurst burstKey={ringBurstKey} size={108} />
              </View>

              <View style={styles.summaryInfo}>
                <Text
                  numberOfLines={1}
                  style={[
                    typography.titleMedium,
                    { color: theme.colors.textPrimary },
                  ]}
                >
                  {routine.title}
                </Text>
                <Text
                  style={[
                    typography.bodyRegular,
                    { color: theme.colors.textSecondary, marginTop: 3 },
                  ]}
                >
                  {summaryMicrocopy}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.summaryActions,
                isUltraNarrow && styles.summaryActionsNarrow,
              ]}
            >
              <CalmButton
                label={primaryCtaLabel}
                onPress={() => handleLaunchGuided()}
                variant="primary"
                size="md"
                fullWidth={totalCount === 0 || isUltraNarrow}
                style={totalCount > 0 && !isUltraNarrow ? styles.beginButton : undefined}
              />
              {totalCount > 0 ? (
                <CalmButton
                  label={brand.copy.customizeButton}
                  onPress={() => {
                    void soundEngine.playSfx('tap_wood');
                    setCustomizeVisible(true);
                  }}
                  variant="secondary"
                  size="md"
                  fullWidth={isUltraNarrow}
                />
              ) : null}
            </View>
          </GlassCard>

          {/* Quiet Daily Anchor Verse Ribbon (only rendered for Scripture-enabled brands) */}
          {dailyVerse ? (
            <View
              style={[
                styles.dailyVerseCard,
                {
                  backgroundColor: theme.colors.surfaceCard,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
            >
              <View
                style={[
                  styles.dailyVerseAccent,
                  { backgroundColor: theme.colors.accentPrimary },
                ]}
              />
              <CrossFadeView
                transitionKey={`${activePeriod}-${dailyVerse.reference}`}
                offsetY={5}
                style={styles.dailyVerseBody}
              >
                <Text
                  style={[
                    typography.caption,
                    styles.dailyVerseLabel,
                    { color: theme.colors.accentPrimary },
                  ]}
                >
                  {(brand.copy.dailyVerseLabel ?? 'Verse for this hour').toUpperCase()}
                </Text>
                <Text
                  style={[
                    styles.dailyVerseText,
                    { color: theme.colors.textPrimary },
                  ]}
                >
                  “{dailyVerse.text}”
                </Text>
                <Text
                  style={[
                    typography.caption,
                    styles.dailyVerseRef,
                    { color: theme.colors.textMuted },
                  ]}
                >
                  {dailyVerse.translation
                    ? `${dailyVerse.reference} · ${dailyVerse.translation}`
                    : dailyVerse.reference}
                </Text>
              </CrossFadeView>
            </View>
          ) : null}

          {/* Habit Checklist Section */}
          <View style={styles.stepsHeader}>
            <Text
              style={[
                typography.caption,
                styles.sectionLabel,
                { color: theme.colors.textMuted },
              ]}
            >
              {`TODAY'S ${brand.copy.stepsNounPlural.toUpperCase()}`}
            </Text>
            <Text
              style={[
                typography.caption,
                { color: theme.colors.textMuted },
              ]}
            >
              {totalCount > 0 ? 'Tap circle to check off' : 'Empty routine'}
            </Text>
          </View>

          {habits.length > 0 ? (
            <View style={styles.habitList}>
              {habits.map((habit, index) => (
                <StaggeredEntrance
                  key={habit.id}
                  index={index}
                  triggerKey={activePeriod}
                >
                  <HabitCard
                    title={habit.title}
                    cue={habit.cue}
                    durationMinutes={habit.durationMinutes}
                    icon={habit.icon}
                    scripture={habit.scripture}
                    completed={completedSet.has(habit.id)}
                    onToggleComplete={() => {
                      promptFromGesture();
                      toggleHabitComplete(activePeriod, habit.id);
                    }}
                    onPress={() => handleLaunchGuided(index)}
                  />
                </StaggeredEntrance>
              ))}
            </View>
          ) : (
            <GlassCard
              variant="solid"
              padding={spacing.xl}
              radius={radii.card}
              style={styles.emptyCard}
            >
              <Text
                style={[
                  typography.titleMedium,
                  { color: theme.colors.textPrimary, textAlign: 'center' },
                ]}
              >
                A quiet blank canvas
              </Text>
              <Text
                style={[
                  typography.bodyRegular,
                  {
                    color: theme.colors.textSecondary,
                    textAlign: 'center',
                    marginTop: 6,
                    marginBottom: spacing.lg,
                  },
                ]}
              >
                Add a few calm, repeatable habits to anchor this time of day.
              </Text>
              <CalmButton
                label="Add your first gentle step"
                onPress={() => {
                  void soundEngine.playSfx('tap_wood');
                  setCustomizeVisible(true);
                }}
                variant="primary"
                size="md"
              />
            </GlassCard>
          )}

          {/* Quiet Bottom Cloud Sync Strip */}
          {cloudAvailable ? (
            <GlassCard
              variant="subtle"
              padding={spacing.lg}
              radius={radii.md}
              elevated={false}
              style={styles.syncStrip}
            >
              {user ? (
                <View style={styles.signedOutWrap}>
                  <View style={styles.signedInRow}>
                    <View style={styles.syncedIdentity}>
                      <View
                        style={[
                          styles.syncDot,
                          {
                            backgroundColor:
                              syncStatus === 'error'
                                ? theme.colors.dangerText
                                : theme.colors.successBloom,
                          },
                        ]}
                      />
                      <Text
                        numberOfLines={1}
                        style={[
                          typography.labelMedium,
                          {
                            color:
                              syncStatus === 'error'
                                ? theme.colors.dangerText
                                : theme.colors.textPrimary,
                            flexShrink: 1,
                          },
                        ]}
                      >
                        {syncStatus === 'error'
                          ? 'Sync issue'
                          : syncStatus === 'syncing'
                          ? `Syncing · ${userDisplayName}`
                          : `Synced · ${userDisplayName}`}
                      </Text>
                    </View>

                    <View style={styles.signedInActions}>
                      {syncStatus === 'error' ? (
                        <Pressable
                          onPress={() => void retrySync()}
                          hitSlop={8}
                          accessibilityRole="button"
                          accessibilityLabel="Retry cloud sync"
                          style={({ pressed }) => ({
                            opacity: pressed ? 0.65 : 1,
                          })}
                        >
                          <Text
                            style={[
                              typography.caption,
                              {
                                color: theme.colors.accentPrimary,
                                fontWeight: '600',
                              },
                            ]}
                          >
                            Retry
                          </Text>
                        </Pressable>
                      ) : null}
                      <Pressable
                        onPress={() => void signOut()}
                        hitSlop={8}
                        accessibilityRole="button"
                        style={({ pressed }) => ({
                          opacity: pressed ? 0.65 : 1,
                        })}
                      >
                        <Text
                          style={[
                            typography.caption,
                            {
                              color: theme.colors.textSecondary,
                              fontWeight: '600',
                            },
                          ]}
                        >
                          Sign out
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  {authNotice ? (
                    <View style={styles.noticeRow}>
                      <Text
                        style={[
                          typography.caption,
                          { color: theme.colors.textSecondary },
                        ]}
                      >
                        {authNotice.message}
                      </Text>
                      {authNotice.openUrl ? (
                        <Pressable
                          onPress={() => openExternalUrl(authNotice.openUrl!)}
                          accessibilityRole="button"
                          style={styles.openLinkBtn}
                        >
                          <Text
                            style={[
                              typography.labelMedium,
                              { color: theme.colors.accentPrimary },
                            ]}
                          >
                            Open in Browser to Sign In →
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              ) : (
                <View style={styles.signedOutWrap}>
                  <View style={styles.signedOutRow}>
                    <Text
                      style={[
                        typography.bodyRegular,
                        {
                          color: theme.colors.textSecondary,
                          flex: 1,
                          fontSize: 14,
                        },
                      ]}
                    >
                      {brand.copy.syncSignInPrompt}
                    </Text>
                    <CalmButton
                      label="Sign in with Google"
                      onPress={() => void triggerSignInAndSync()}
                      variant="secondary"
                      size="sm"
                    />
                  </View>

                  {authNotice ? (
                    <View style={styles.noticeRow}>
                      <Text
                        style={[
                          typography.caption,
                          { color: theme.colors.textSecondary },
                        ]}
                      >
                        {authNotice.message}
                      </Text>
                      {authNotice.openUrl ? (
                        <Pressable
                          onPress={() => openExternalUrl(authNotice.openUrl!)}
                          accessibilityRole="button"
                          style={styles.openLinkBtn}
                        >
                          <Text
                            style={[
                              typography.labelMedium,
                              { color: theme.colors.accentPrimary },
                            ]}
                          >
                            Open in Browser to Sign In →
                          </Text>
                        </Pressable>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              )}
            </GlassCard>
          ) : null}
          {/* Minimal Inline Footer Time-of-Day Switcher */}
          <View style={styles.footerSwitcherWrap}>
            <View
              accessibilityRole="tablist"
              style={[
                styles.minimalFooterPill,
                {
                  backgroundColor: theme.colors.surfaceCardSubtle,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
            >
              {ROUTINE_PERIODS.map((period) => {
                const isActive = activePeriod === period;
                const isDone = completedPeriodsMap[period];
                const isNow = currentRealPeriod === period;
                return (
                  <Pressable
                    key={period}
                    onPress={() => {
                      if (period === activePeriod) return;
                      triggerHaptic('soft');
                      setActivePeriod(period);
                    }}
                    hitSlop={6}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: isActive }}
                    aria-selected={isActive}
                    accessibilityLabel={`${brand.copy.periodLabels[period]} routine${
                      isNow ? ', current time of day' : ''
                    }${isDone ? ', complete' : ''}`}
                    style={({ pressed }) => [
                      styles.minimalTabItem,
                      isActive
                        ? { backgroundColor: theme.colors.surfaceCard }
                        : undefined,
                      {
                        opacity: pressed ? 0.72 : 1,
                        transform: [{ scale: pressed ? 0.97 : 1 }],
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.caption,
                        styles.minimalTabText,
                        {
                          color: isActive
                            ? theme.colors.textPrimary
                            : theme.colors.textMuted,
                          fontWeight: isActive ? '600' : '500',
                        },
                      ]}
                    >
                      {brand.copy.periodLabels[period]}
                    </Text>
                    {isDone ? (
                      <View
                        style={[
                          styles.minimalDot,
                          { backgroundColor: theme.colors.successBloom },
                        ]}
                      />
                    ) : isNow && !isActive ? (
                      <View
                        style={[
                          styles.minimalDot,
                          {
                            backgroundColor: theme.colors.accentPrimary,
                            opacity: 0.45,
                          },
                        ]}
                      />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.bgCanvas }]}>
      {isWideViewport ? (
        <View style={styles.webSanctuaryOuter}>
          {/* 100% Full-Bleed Living Circadian Sky Backdrop */}
          <CircadianHorizon
            period={activePeriod}
            variant="backdrop"
            progress={periodProgress}
            style={StyleSheet.absoluteFillObject}
          />
          {/* Soft atmospheric scrim for gentle depth behind the centered sanctuary */}
          <LinearGradient
            pointerEvents="none"
            colors={
              theme.isDark
                ? ['rgba(12, 16, 36, 0.16)', 'rgba(12, 16, 36, 0.34)']
                : ['rgba(251, 246, 239, 0.12)', 'rgba(251, 246, 239, 0.28)']
            }
            locations={[0, 1]}
            style={StyleSheet.absoluteFillObject}
          />
          <AmbientMotes
            period={activePeriod}
            count={6}
            intensity={0.45}
            active={!guidedVisible}
            style={StyleSheet.absoluteFillObject}
          />
          <View
            style={[
              styles.webSanctuaryColumn,
              {
                backgroundColor: theme.colors.bgCanvas,
                borderColor: theme.colors.borderSubtle,
              },
              theme.shadows.floating,
            ]}
          >
            {mainContent}
          </View>
        </View>
      ) : (
        mainContent
      )}

      {/* Contextual Surfaces */}
      <GuidedRitualScreen
        visible={guidedVisible}
        period={activePeriod}
        initialStepIndex={guidedStartIndex}
        onClose={() => setGuidedVisible(false)}
      />

      <CustomizeRoutineModal
        visible={customizeVisible}
        onClose={() => setCustomizeVisible(false)}
      />

      <SoundscapeSheet
        visible={soundVisible}
        onClose={() => setSoundVisible(false)}
      />

      <RhythmSheet
        visible={rhythmVisible}
        onClose={() => setRhythmVisible(false)}
      />

      <SettingsSheet
        visible={settingsVisible}
        onClose={() => setSettingsVisible(false)}
      />

      <PeriodCelebrationOverlay
        celebration={pendingCelebration}
        ready={celebrationReady}
        onDismiss={dismissCelebration}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  webSanctuaryOuter: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    position: 'relative',
    overflow: 'hidden',
  },
  webSanctuaryColumn: {
    flex: 1,
    width: '100%',
    maxWidth: 480,
    borderRadius: 28,
    borderWidth: 1,
    overflow: 'hidden',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  heroWrap: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  heroOverlay: {
    flex: 1,
    paddingHorizontal: spacing.screenPadding,
    paddingBottom: 36,
    justifyContent: 'space-between',
  },
  utilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  wordmarkWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  wordmarkText: {
    letterSpacing: 0.6,
    fontSize: 15,
  },
  frostedCircleButton: {
    width: 34,
    height: 34,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  utilityActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  frostedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  greetingBlock: {
    gap: 4,
    alignItems: 'flex-start',
  },
  greetingHeadline: {
    fontSize: 27,
    lineHeight: 33,
  },
  greetingSubtitle: {
    maxWidth: 340,
  },
  sanctuaryInner: {
    flex: 1,
    position: 'relative',
  },
  bodyColumn: {
    paddingHorizontal: spacing.screenPadding,
  },
  summaryCard: {
    marginTop: -24,
    gap: spacing.lg,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  heroRingAnchor: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringLabelWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabularText: {
    fontVariant: ['tabular-nums'],
  },
  summaryInfo: {
    flex: 1,
  },
  summaryActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  summaryActionsNarrow: {
    flexDirection: 'column',
    alignItems: 'stretch',
  },
  beginButton: {
    flex: 1,
  },
  dailyVerseCard: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'stretch',
    borderRadius: radii.md,
    borderWidth: 1,
    paddingVertical: 12,
    paddingRight: spacing.lg,
    paddingLeft: 12,
    gap: 12,
  },
  dailyVerseAccent: {
    width: 3,
    borderRadius: 99,
    opacity: 0.78,
  },
  dailyVerseBody: {
    flex: 1,
    gap: 4,
  },
  dailyVerseLabel: {
    fontSize: 10,
    letterSpacing: 1.1,
    fontWeight: '600',
  },
  dailyVerseText: {
    fontFamily: fontFamily.serif,
    fontStyle: 'italic',
    fontSize: 14.5,
    lineHeight: 21,
  },
  dailyVerseRef: {
    fontSize: 11,
    letterSpacing: 0.25,
    marginTop: 1,
  },
  stepsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  sectionLabel: {
    letterSpacing: 1.1,
  },
  habitList: {
    gap: 10,
  },
  emptyCard: {
    alignItems: 'center',
  },
  syncStrip: {
    marginTop: spacing.xl,
  },
  signedInRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  signedInActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  syncedIdentity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  syncDot: {
    width: 8,
    height: 8,
    borderRadius: 99,
  },
  signedOutWrap: {
    gap: spacing.sm,
  },
  signedOutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  noticeRow: {
    paddingTop: 6,
    gap: 6,
  },
  openLinkBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 2,
  },
  footerSwitcherWrap: {
    alignItems: 'center',
    marginTop: spacing.xl,
    paddingTop: spacing.xs,
  },
  minimalFooterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 5,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  minimalTabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  minimalTabText: {
    fontSize: 12,
    letterSpacing: 0.2,
  },
  minimalDot: {
    width: 5,
    height: 5,
    borderRadius: 99,
  },
});
