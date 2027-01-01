import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Line, Path } from 'react-native-svg';
import { soundEngine, useSoundEngine } from '../audio';
import { useBrand } from '../brand';
import {
  BotanicalBloom,
  BreathingLotusOrb,
  CircadianHorizon,
  HabitIcon,
  TaskSceneBackdrop,
  getSceneDescriptor,
  type BreathPhase,
} from '../components/art';
import { AmbientMotes, CrossFadeView } from '../components/motion';
import { CalmButton, GlassCard, RitualProgressRing } from '../components/ui';
import { useArtPacks } from '../purchases';
import { useRoutines } from '../state/RoutineContext';
import {
  MOTION,
  USE_NATIVE_DRIVER,
  fontFamily,
  radii,
  spacing,
  triggerHaptic,
  typography,
  useReducedMotion,
} from '../theme';
import type { MoodKey, RoutinePeriod } from '../types/routine';

export interface GuidedRitualScreenProps {
  visible: boolean;
  period: RoutinePeriod;
  initialStepIndex?: number;
  onClose: () => void;
}

function formatTime(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function CloseGlyph({ color }: { color: string }): React.ReactElement {
  return (
    <Svg width={18} height={18} viewBox="0 0 20 20" fill="none">
      <Line
        x1={5}
        y1={5}
        x2={15}
        y2={15}
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
      />
      <Line
        x1={15}
        y1={5}
        x2={5}
        y2={15}
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function SoundGlyph({
  color,
  active,
}: {
  color: string;
  active: boolean;
}): React.ReactElement {
  return (
    <Svg width={17} height={17} viewBox="0 0 20 20" fill="none">
      <Path
        d="M3.5 10.5C4.8 8 6.4 8 7.7 10.5C9 13 10.6 13 11.9 10.5C13.2 8 14.8 8 16.5 10.5"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        opacity={active ? 1 : 0.45}
      />
      {!active ? (
        <Line
          x1={4}
          y1={15.5}
          x2={16}
          y2={4.5}
          stroke={color}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      ) : null}
    </Svg>
  );
}

export function GuidedRitualScreen({
  visible,
  period,
  initialStepIndex = 0,
  onClose,
}: GuidedRitualScreenProps): React.ReactElement {
  const insets = useSafeAreaInsets();
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();
  // Keep guided content inside the portrait scene column on wide screens.
  const portraitColumnWidth = Math.round(viewportHeight * (9 / 16));
  const contentMaxWidth =
    viewportWidth > portraitColumnWidth * 1.12
      ? Math.max(360, Math.min(460, portraitColumnWidth))
      : 460;
  const isCompactHeight = viewportHeight < 700;
  const brand = useBrand();
  const { effectiveThemes, getEffectiveScene } = useArtPacks();
  const theme = effectiveThemes[period] ?? brand.themes[period];
  const reducedMotion = useReducedMotion();
  const audio = useSoundEngine();
  const {
    routines,
    todayCheckin,
    toggleHabitComplete,
    updateTodayReflection,
  } = useRoutines();

  const routine = routines[period];
  const habits = routine.habits;

  const [stepIndex, setStepIndex] = useState<number>(0);
  const [totalSeconds, setTotalSeconds] = useState<number>(180);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(180);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [breathPhase, setBreathPhase] = useState<BreathPhase>('inhale');
  const [replayAll, setReplayAll] = useState<boolean>(false);
  const [isCelebration, setIsCelebration] = useState<boolean>(false);
  const [selectedMood, setSelectedMood] = useState<MoodKey | ''>('');
  const [reflection, setReflection] = useState<string>('');

  const timerZeroNotifiedRef = useRef<boolean>(false);
  const breathTextOpacity = useRef(new Animated.Value(1)).current;

  const findNextUnfinishedIndex = useCallback(
    (fromIndex: number, completedIds: readonly string[], isReplay: boolean): number => {
      if (isReplay) {
        return fromIndex + 1 < habits.length ? fromIndex + 1 : -1;
      }
      for (let i = fromIndex + 1; i < habits.length; i += 1) {
        if (!completedIds.includes(habits[i].id)) {
          return i;
        }
      }
      return -1;
    },
    [habits]
  );

  const enterCelebration = useCallback((playSound = true) => {
    setIsCelebration(true);
    triggerHaptic('celebrate');
    if (playSound) {
      void soundEngine.playSfx('ritual_complete');
    }
  }, []);

  // Initialize guided ritual whenever modal becomes visible.
  useEffect(() => {
    if (!visible) return;

    const allAlreadyDone =
      habits.length > 0 &&
      habits.every((h) => todayCheckin.completedHabitIds.includes(h.id));
    setReplayAll(allAlreadyDone);

    const safeIndex = Math.max(
      0,
      Math.min(initialStepIndex, Math.max(0, habits.length - 1))
    );
    const firstHabit = habits[safeIndex];
    const initialDuration = Math.max(60, (firstHabit?.durationMinutes ?? 3) * 60);

    setStepIndex(safeIndex);
    setTotalSeconds(initialDuration);
    setRemainingSeconds(initialDuration);
    setIsPaused(false);
    setBreathPhase('inhale');
    setSelectedMood(todayCheckin.mood ?? '');
    setReflection(todayCheckin.reflection ?? '');
    timerZeroNotifiedRef.current = false;

    if (habits.length === 0) {
      onClose();
    } else {
      setIsCelebration(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, period, initialStepIndex]);

  // Clamp stepIndex safely if habits shrink while modal is open.
  useEffect(() => {
    if (!visible || isCelebration) return;
    if (habits.length === 0) {
      onClose();
      return;
    }
    if (stepIndex >= habits.length) {
      const clampedIndex = habits.length - 1;
      const clampedHabit = habits[clampedIndex];
      const durationSec = Math.max(60, clampedHabit.durationMinutes * 60);
      setStepIndex(clampedIndex);
      setTotalSeconds(durationSec);
      setRemainingSeconds(durationSec);
      setIsPaused(false);
      setBreathPhase('inhale');
      timerZeroNotifiedRef.current = false;
    }
  }, [visible, isCelebration, habits, stepIndex, onClose]);

  // Softly cross-dissolve the breath cue whenever BreathingLotusOrb shifts phase.
  useEffect(() => {
    if (!visible || isCelebration || isPaused) {
      breathTextOpacity.setValue(1);
      return;
    }

    if (reducedMotion) {
      breathTextOpacity.setValue(1);
      return;
    }

    breathTextOpacity.setValue(0.38);
    const fade = Animated.timing(breathTextOpacity, {
      toValue: 1,
      duration: 620,
      easing: MOTION.easing.calm,
      useNativeDriver: USE_NATIVE_DRIVER,
    });
    fade.start();

    return () => {
      fade.stop();
    };
  }, [breathPhase, visible, isCelebration, isPaused, reducedMotion, breathTextOpacity]);

  const currentHabit = habits[stepIndex];
  const currentScene = useMemo(() => {
    if (!currentHabit) return null;
    return getEffectiveScene(currentHabit.icon);
  }, [getEffectiveScene, currentHabit]);

  const completedInPeriodCount = useMemo(
    () =>
      habits.filter((h) => todayCheckin.completedHabitIds.includes(h.id))
        .length,
    [habits, todayCheckin.completedHabitIds]
  );

  const isTimerFinished = remainingSeconds <= 0;

  // Reset countdown cleanly when advancing to a different step.
  const loadStep = useCallback(
    (nextIndex: number): void => {
      const next = habits[nextIndex];
      if (!next) {
        enterCelebration(true);
        return;
      }
      const durationSec = Math.max(60, next.durationMinutes * 60);
      setStepIndex(nextIndex);
      setTotalSeconds(durationSec);
      setRemainingSeconds(durationSec);
      setIsPaused(false);
      setBreathPhase('inhale');
      timerZeroNotifiedRef.current = false;
    },
    [habits, enterCelebration]
  );

  // Live 1-second countdown interval — stops cleanly once remainingSeconds reaches 0.
  useEffect(() => {
    if (!visible || isCelebration || isPaused || !currentHabit || isTimerFinished) {
      return;
    }

    const id = setInterval(() => {
      setRemainingSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(id);
  }, [visible, isCelebration, isPaused, currentHabit, isTimerFinished]);

  // Play gentle completion chime once when timer reaches 00:00 (outside state updater).
  useEffect(() => {
    if (
      visible &&
      !isCelebration &&
      currentHabit &&
      remainingSeconds === 0 &&
      !timerZeroNotifiedRef.current
    ) {
      timerZeroNotifiedRef.current = true;
      void soundEngine.playSfx('habit_complete');
    }
  }, [visible, isCelebration, currentHabit, remainingSeconds]);

  const timerProgress = useMemo(() => {
    if (totalSeconds <= 0) return 1;
    return Math.max(
      0,
      Math.min(1, (totalSeconds - remainingSeconds) / totalSeconds)
    );
  }, [remainingSeconds, totalSeconds]);

  const overallStepProgress = useMemo(() => {
    if (isCelebration) {
      return habits.length > 0 ? completedInPeriodCount / habits.length : 1;
    }
    if (habits.length === 0) return 1;
    return (stepIndex + timerProgress) / habits.length;
  }, [habits.length, isCelebration, completedInPeriodCount, stepIndex, timerProgress]);

  const handleToggleAmbient = (): void => {
    void soundEngine.playSfx('tap_wood');
    if (audio.ambientActive) {
      void soundEngine.setAmbient(audio.ambientPeriod, false);
    } else {
      const targetPeriod =
        routine.ambientSound === 'off' ? period : routine.ambientSound;
      void soundEngine.setAmbient(targetPeriod, true);
    }
  };

  const handleTogglePauseOrRestart = (): void => {
    if (isTimerFinished && currentHabit) {
      const durationSec = Math.max(60, currentHabit.durationMinutes * 60);
      void soundEngine.playSfx('tap_wood');
      triggerHaptic('soft');
      setTotalSeconds(durationSec);
      setRemainingSeconds(durationSec);
      setIsPaused(false);
      setBreathPhase('inhale');
      timerZeroNotifiedRef.current = false;
      return;
    }
    void soundEngine.playSfx(!isPaused ? 'gentle_undo' : 'tap_wood');
    triggerHaptic('soft');
    setIsPaused((prev) => !prev);
  };

  const handleCompleteStep = (): void => {
    if (!currentHabit) {
      onClose();
      return;
    }

    const alreadyDone = todayCheckin.completedHabitIds.includes(currentHabit.id);
    if (!alreadyDone) {
      toggleHabitComplete(period, currentHabit.id, { silent: true });
    }

    const nextCompletedIds = alreadyDone
      ? todayCheckin.completedHabitIds
      : [...todayCheckin.completedHabitIds, currentHabit.id];

    const nextIndex = findNextUnfinishedIndex(stepIndex, nextCompletedIds, replayAll);
    if (nextIndex !== -1) {
      void soundEngine.playSfx('step_transition');
      triggerHaptic('soft');
      loadStep(nextIndex);
    } else {
      enterCelebration(true);
    }
  };

  const handleSkipStep = (): void => {
    void soundEngine.playSfx('gentle_undo');
    triggerHaptic('soft');
    const nextIndex = findNextUnfinishedIndex(
      stepIndex,
      todayCheckin.completedHabitIds,
      replayAll
    );
    if (nextIndex !== -1) {
      loadStep(nextIndex);
      return;
    }

    if (completedInPeriodCount === 0) {
      onClose();
      return;
    }

    enterCelebration(true);
  };

  const handleSelectMood = (moodKey: MoodKey): void => {
    const nextMood: MoodKey | '' = selectedMood === moodKey ? '' : moodKey;
    void soundEngine.playSfx('tap_wood');
    triggerHaptic('soft');
    setSelectedMood(nextMood);
    updateTodayReflection(nextMood, reflection);
  };

  const handleDismiss = (): void => {
    if (isCelebration) {
      updateTodayReflection(selectedMood, reflection);
    }
    void soundEngine.playSfx('tap_wood');
    onClose();
  };

  const handleFinishCelebration = (): void => {
    updateTodayReflection(selectedMood, reflection);
    void soundEngine.playSfx('tap_wood');
    onClose();
  };

  const nextStepIndex = useMemo(
    () =>
      findNextUnfinishedIndex(
        stepIndex,
        todayCheckin.completedHabitIds,
        replayAll
      ),
    [findNextUnfinishedIndex, stepIndex, todayCheckin.completedHabitIds, replayAll]
  );
  const isLastStep = nextStepIndex === -1;

  const isPartialCelebration =
    habits.length > 0 && completedInPeriodCount < habits.length;
  const celebrationHeadline = isPartialCelebration
    ? `${brand.copy.partialCelebrationHeadline} · ${completedInPeriodCount} of ${habits.length}`
    : brand.copy.celebrationHeadlines[period];
  const celebrationSubtitle = isPartialCelebration
    ? brand.copy.partialCelebrationSubtitle
    : brand.copy.celebrationSubtitles[period];

  const lotusSize = isCompactHeight ? 158 : 186;
  const ringSize = isCompactHeight ? 140 : 162;
  const mistDiscSize = isCompactHeight ? 126 : 146;
  const ringWrapSize = isCompactHeight ? 162 : 190;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      presentationStyle="fullScreen"
      onRequestClose={handleDismiss}
    >
      <View
        style={[
          styles.root,
          { backgroundColor: theme.colors.skyTop },
        ]}
      >
        {/* Living painterly task scene on active steps; luminous circadian sky on Celebration */}
        {!isCelebration && currentHabit ? (
          <TaskSceneBackdrop
            sceneKey={currentHabit.icon}
            period={period}
            paused={isPaused}
            active={visible && !isCelebration}
            scrimStrength="light"
            style={StyleSheet.absoluteFillObject}
          />
        ) : (
          <>
            <CircadianHorizon
              period={period}
              variant="backdrop"
              progress={overallStepProgress}
              style={StyleSheet.absoluteFillObject}
            />
            {isCelebration ? (
              <AmbientMotes
                period={period}
                count={10}
                intensity={0.95}
                active={visible && isCelebration}
                style={StyleSheet.absoluteFillObject}
              />
            ) : null}
          </>
        )}

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View
            style={[
              styles.contentFrame,
              {
                maxWidth: contentMaxWidth,
                paddingTop: Math.max(insets.top + 12, 22),
                paddingBottom: Math.max(insets.bottom + 16, 22),
              },
            ]}
          >
            {/* Top Minimal Navigation Bar */}
            <View
              style={[
                styles.topBar,
                isCompactHeight && { marginBottom: spacing.sm },
              ]}
            >
              <Pressable
                onPress={handleDismiss}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Exit guided ritual"
                style={({ pressed }) => [
                  styles.topPillButton,
                  {
                    backgroundColor: theme.isDark
                      ? 'rgba(18, 22, 42, 0.44)'
                      : 'rgba(255, 250, 245, 0.54)',
                    borderColor: theme.colors.borderSubtle,
                    opacity: pressed ? 0.86 : 1,
                    transform: [{ scale: pressed ? 0.96 : 1 }],
                  },
                ]}
              >
                <CloseGlyph color={theme.colors.textPrimary} />
              </Pressable>

              {/* Dewdrop step progress dots — reflects honest completion only */}
              <View style={styles.dewdropRow}>
                {habits.map((habit, idx) => {
                  const isActive = !isCelebration && idx === stepIndex;
                  const isDone = todayCheckin.completedHabitIds.includes(
                    habit.id
                  );

                  return (
                    <View
                      key={habit.id}
                      style={[
                        styles.dewdropDot,
                        {
                          width: isActive ? 24 : 8,
                          backgroundColor: isActive
                            ? theme.colors.accentPrimary
                            : isDone
                            ? theme.colors.progressFill
                            : theme.isDark
                            ? 'rgba(245, 241, 232, 0.34)'
                            : 'rgba(46, 31, 39, 0.24)',
                          borderWidth: 0,
                        },
                      ]}
                    />
                  );
                })}
              </View>

              <Pressable
                onPress={handleToggleAmbient}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={
                  audio.ambientActive
                    ? 'Mute ambient soundscape'
                    : 'Play ambient soundscape'
                }
                style={({ pressed }) => [
                  styles.soundPillButton,
                  {
                    backgroundColor: audio.ambientActive
                      ? theme.colors.accentSoft
                      : theme.isDark
                      ? 'rgba(18, 22, 42, 0.44)'
                      : 'rgba(255, 250, 245, 0.54)',
                    borderColor: audio.ambientActive
                      ? theme.colors.accentPrimary
                      : theme.colors.borderSubtle,
                    opacity: pressed ? 0.82 : 1,
                  },
                ]}
              >
                <SoundGlyph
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
                    },
                  ]}
                >
                  {audio.ambientActive ? 'On' : 'Sound'}
                </Text>
              </Pressable>
            </View>

            {/* Open Canvas Layout (Celebration uses subtle GlassCard; Active Step floats transparently over living painting) */}
            {isCelebration ? (
              <ScrollView
                contentContainerStyle={styles.scrollCenter}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <GlassCard
                  variant="strong"
                  radius={28}
                  padding={spacing.xl}
                  style={styles.focusCard}
                >
                  <View style={styles.bloomWrap}>
                    <BotanicalBloom size={164} period={period} />
                  </View>

                  <Text
                    style={[
                      typography.displayHero,
                      styles.centeredText,
                      { color: theme.colors.textPrimary, fontSize: 27, lineHeight: 33 },
                    ]}
                  >
                    {celebrationHeadline}
                  </Text>

                  <Text
                    style={[
                      typography.bodyRegular,
                      styles.centeredText,
                      {
                        color: theme.colors.textSecondary,
                        marginTop: spacing.sm,
                      },
                    ]}
                  >
                    {celebrationSubtitle}
                  </Text>

                  <Text
                    style={[
                      typography.caption,
                      styles.moodPrompt,
                      { color: theme.colors.textMuted },
                    ]}
                  >
                    {brand.copy.moodPrompt.toUpperCase()}
                  </Text>

                  <View style={styles.moodRow}>
                    {brand.copy.moodOptions.map((option) => {
                      const active = selectedMood === option.key;
                      return (
                        <Pressable
                          key={option.key}
                          onPress={() => handleSelectMood(option.key)}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          style={({ pressed }) => [
                            styles.moodChip,
                            {
                              backgroundColor: active
                                ? theme.colors.accentPrimary
                                : theme.colors.surfaceCardSubtle,
                              borderColor: active
                                ? theme.colors.accentPrimary
                                : theme.colors.borderSubtle,
                              opacity: pressed ? 0.88 : 1,
                              transform: [{ scale: pressed ? 0.97 : 1 }],
                            },
                          ]}
                        >
                          <Text
                            style={[
                              typography.labelMedium,
                              {
                                color: active
                                  ? theme.colors.textOnAccent
                                  : theme.colors.textPrimary,
                              },
                            ]}
                          >
                            {option.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <Text
                    style={[
                      typography.caption,
                      styles.reflectionLabel,
                      { color: theme.colors.textMuted },
                    ]}
                  >
                    {brand.copy.reflectionLabel}
                  </Text>
                  <TextInput
                    value={reflection}
                    onChangeText={setReflection}
                    placeholder={brand.copy.reflectionPlaceholder}
                    placeholderTextColor={theme.colors.textMuted}
                    accessibilityLabel={brand.copy.reflectionLabel}
                    maxLength={300}
                    style={[
                      styles.reflectionInput,
                      typography.bodyRegular,
                      {
                        color: theme.colors.textPrimary,
                        backgroundColor: theme.colors.surfaceCardSubtle,
                        borderColor: theme.colors.borderSubtle,
                      },
                    ]}
                  />

                  <CalmButton
                    label={
                      reflection.trim().length > 0
                        ? brand.copy.saveReflectionCta
                        : brand.copy.returnHomeCta
                    }
                    onPress={handleFinishCelebration}
                    variant="primary"
                    size="lg"
                    fullWidth
                    style={{ marginTop: spacing.lg }}
                  />
                </GlassCard>
              </ScrollView>
            ) : currentHabit ? (
              <View style={styles.openCanvasLayout}>
                {/* Upper Editorial Corridor: Title + Whisper Cue + Ethereal Breathing Timer */}
                <View style={styles.upperCorridor}>
                  <View
                    style={[
                      styles.sceneEyebrowPill,
                      {
                        backgroundColor: theme.isDark
                          ? 'rgba(18, 22, 42, 0.42)'
                          : 'rgba(255, 250, 245, 0.56)',
                        borderColor: theme.colors.borderSubtle,
                      },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        typography.caption,
                        styles.stepBadge,
                        { color: theme.colors.accentPrimary },
                      ]}
                    >
                      {`Step ${stepIndex + 1} of ${habits.length} · ${
                        currentScene?.title ?? routine.title
                      }`}
                    </Text>
                  </View>

                  <CrossFadeView
                    transitionKey={currentHabit.id}
                    offsetY={8}
                    style={[
                      styles.stepCopyWrap,
                      styles.textMistBackdrop,
                      {
                        backgroundColor: theme.isDark
                          ? 'rgba(14, 17, 34, 0.38)'
                          : 'rgba(255, 250, 245, 0.48)',
                        shadowColor: theme.isDark ? '#0B0E1E' : '#FFF8F1',
                      },
                    ]}
                  >
                    <Text
                      numberOfLines={2}
                      style={[
                        typography.displayHero,
                        styles.centeredText,
                        styles.canvasTitle,
                        isCompactHeight && { fontSize: 23, lineHeight: 28 },
                        {
                          color: theme.colors.textPrimary,
                          textShadowColor: theme.isDark
                            ? 'rgba(8, 10, 22, 0.85)'
                            : 'rgba(255, 250, 245, 0.95)',
                        },
                      ]}
                    >
                      {currentHabit.title}
                    </Text>

                    {currentHabit.cue ? (
                      <Text
                        numberOfLines={3}
                        style={[
                          typography.bodyRegular,
                          styles.centeredText,
                          styles.canvasCue,
                          {
                            color: theme.colors.textPrimary,
                            textShadowColor: theme.isDark
                              ? 'rgba(8, 10, 22, 0.80)'
                              : 'rgba(255, 250, 245, 0.95)',
                          },
                        ]}
                      >
                        {currentHabit.cue}
                      </Text>
                    ) : null}

                    {brand.features.scripture && currentHabit.scripture ? (
                      <View style={styles.scriptureSlot}>
                        <Text
                          numberOfLines={3}
                          style={[
                            styles.centeredText,
                            styles.scriptureVerseText,
                            isCompactHeight && { fontSize: 13, lineHeight: 18 },
                            {
                              color: theme.colors.textPrimary,
                              textShadowColor: theme.isDark
                                ? 'rgba(8, 10, 22, 0.88)'
                                : 'rgba(255, 250, 245, 0.96)',
                            },
                          ]}
                        >
                          “{currentHabit.scripture.text}”
                        </Text>
                        <Text
                          numberOfLines={1}
                          style={[
                            typography.caption,
                            styles.centeredText,
                            styles.scriptureVerseRef,
                            {
                              color: theme.colors.accentPrimary,
                              textShadowColor: theme.isDark
                                ? 'rgba(8, 10, 22, 0.85)'
                                : 'rgba(255, 250, 245, 0.96)',
                            },
                          ]}
                        >
                          {`— ${currentHabit.scripture.reference}`}
                        </Text>
                      </View>
                    ) : null}
                  </CrossFadeView>

                  {/* Ethereal Translucent Breathing Orb — Painting Glows Right Around & Through It */}
                  <View
                    style={[
                      styles.ringWrap,
                      {
                        width: ringWrapSize,
                        height: ringWrapSize,
                        marginTop: isCompactHeight ? spacing.sm : spacing.md,
                      },
                    ]}
                  >
                    <BreathingLotusOrb
                      size={lotusSize}
                      period={period}
                      paused={isPaused || isTimerFinished}
                      active={visible && !isCelebration}
                      onPhaseChange={setBreathPhase}
                      style={styles.lotusOrb}
                    />

                    <View
                      style={[
                        styles.ringMistDisc,
                        {
                          width: mistDiscSize,
                          height: mistDiscSize,
                          borderRadius: mistDiscSize / 2,
                          backgroundColor: theme.isDark
                            ? 'rgba(14, 17, 34, 0.48)'
                            : 'rgba(255, 250, 245, 0.50)',
                          shadowColor: theme.isDark ? '#0B0E1E' : '#FFF8F1',
                        },
                      ]}
                    />

                    <RitualProgressRing
                      key={currentHabit.id}
                      progress={timerProgress}
                      size={ringSize}
                      strokeWidth={6}
                      breathing={false}
                      showGlowDot={timerProgress > 0 && timerProgress < 1}
                    >
                      <View style={styles.ringCenterContent}>
                        <HabitIcon
                          name={currentHabit.icon}
                          size={isCompactHeight ? 20 : 22}
                          color={theme.colors.accentPrimary}
                        />
                        <Text
                          style={[
                            typography.displayTimer,
                            styles.compactTimerDigits,
                            isCompactHeight && { fontSize: 30, lineHeight: 35 },
                            {
                              color: theme.colors.textPrimary,
                              textShadowColor: theme.isDark
                                ? 'rgba(10, 12, 24, 0.55)'
                                : 'rgba(255, 250, 245, 0.75)',
                            },
                          ]}
                        >
                          {formatTime(remainingSeconds)}
                        </Text>
                        <Animated.Text
                          style={[
                            typography.caption,
                            {
                              color: theme.colors.textPrimary,
                              opacity: breathTextOpacity,
                              fontSize: 11,
                              marginTop: 1,
                            },
                          ]}
                        >
                          {isTimerFinished
                            ? 'Ready when you are'
                            : isPaused
                            ? 'Paused'
                            : breathPhase === 'inhale'
                            ? 'Inhale gently...'
                            : 'Exhale softly...'}
                        </Animated.Text>
                      </View>
                    </RitualProgressRing>
                  </View>
                </View>

                {/* Open Art Window: Keeps Lower-Third Grounded Focal Painting 100% Unobstructed */}
                <View
                  style={[
                    styles.artWindowSpacer,
                    isCompactHeight && { minHeight: 12 },
                  ]}
                  pointerEvents="none"
                />

                {/* Minimalist Floating Bottom Control Dock */}
                <View style={styles.bottomControlDock}>
                  <CalmButton
                    label={
                      isLastStep
                        ? brand.copy.completeFinalStepCta
                        : brand.copy.completeStepCta
                    }
                    onPress={handleCompleteStep}
                    variant="primary"
                    size="md"
                    fullWidth
                  />

                  <View style={styles.secondaryDock}>
                    <Pressable
                      onPress={handleTogglePauseOrRestart}
                      hitSlop={8}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.secondaryPill,
                        {
                          backgroundColor: theme.isDark
                            ? 'rgba(18, 22, 42, 0.56)'
                            : 'rgba(255, 250, 245, 0.68)',
                          borderColor: theme.colors.borderSubtle,
                          opacity: pressed ? 0.86 : 1,
                          transform: [{ scale: pressed ? 0.97 : 1 }],
                        },
                      ]}
                    >
                      <Text
                        style={[
                          typography.labelMedium,
                          { color: theme.colors.textPrimary },
                        ]}
                      >
                        {isTimerFinished
                          ? 'Restart'
                          : isPaused
                          ? 'Resume'
                          : 'Pause'}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={handleSkipStep}
                      hitSlop={8}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.secondaryPill,
                        {
                          backgroundColor: theme.isDark
                            ? 'rgba(18, 22, 42, 0.56)'
                            : 'rgba(255, 250, 245, 0.68)',
                          borderColor: theme.colors.borderSubtle,
                          opacity: pressed ? 0.86 : 1,
                          transform: [{ scale: pressed ? 0.97 : 1 }],
                        },
                      ]}
                    >
                      <Text
                        style={[
                          typography.labelMedium,
                          { color: theme.colors.textPrimary },
                        ]}
                      >
                        {brand.copy.skipStepCta}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ) : null}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  contentFrame: {
    flex: 1,
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    paddingHorizontal: spacing.screenPadding,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  topPillButton: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dewdropRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  dewdropDot: {
    height: 8,
    borderRadius: radii.pill,
  },
  soundPillButton: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  scrollCenter: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: spacing.lg,
  },
  focusCard: {
    width: '100%',
    alignItems: 'center',
  },
  openCanvasLayout: {
    flex: 1,
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  upperCorridor: {
    width: '100%',
    alignItems: 'center',
    paddingTop: spacing.xs,
  },
  sceneEyebrowPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
    marginBottom: spacing.sm,
    ...(Platform.OS === 'web'
      ? ({ backdropFilter: 'blur(10px)' } as Record<string, string>)
      : {}),
  },
  stepBadge: {
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
  },
  stepCopyWrap: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
  },
  textMistBackdrop: {
    borderRadius: radii.card,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 22,
    ...(Platform.OS === 'web'
      ? ({ backdropFilter: 'blur(8px)' } as Record<string, string>)
      : {}),
  },
  canvasTitle: {
    fontSize: 27,
    lineHeight: 33,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 12,
  },
  canvasCue: {
    marginTop: 6,
    maxWidth: 320,
    opacity: 0.94,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 10,
  },
  scriptureSlot: {
    marginTop: 9,
    paddingTop: 7,
    maxWidth: 332,
    alignItems: 'center',
    gap: 3,
  },
  scriptureVerseText: {
    fontFamily: fontFamily.serif,
    fontStyle: 'italic',
    fontSize: 14,
    lineHeight: 20,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 12,
  },
  scriptureVerseRef: {
    fontSize: 11,
    letterSpacing: 0.4,
    fontWeight: '600',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  ringWrap: {
    width: 190,
    height: 190,
    marginTop: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  lotusOrb: {
    position: 'absolute',
  },
  ringMistDisc: {
    position: 'absolute',
    width: 146,
    height: 146,
    borderRadius: 73,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.38,
    shadowRadius: 18,
    ...(Platform.OS === 'web'
      ? ({ backdropFilter: 'blur(10px)' } as Record<string, string>)
      : {}),
  },
  ringCenterContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactTimerDigits: {
    fontSize: 34,
    lineHeight: 40,
    marginTop: 3,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
  artWindowSpacer: {
    flex: 1,
    minHeight: 72,
  },
  bottomControlDock: {
    width: '100%',
    alignItems: 'center',
  },
  centeredText: {
    textAlign: 'center',
  },
  secondaryDock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  secondaryPill: {
    flex: 1,
    minHeight: 40,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    ...(Platform.OS === 'web'
      ? ({ backdropFilter: 'blur(12px)' } as Record<string, string>)
      : {}),
  },
  bloomWrap: {
    marginBottom: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moodPrompt: {
    letterSpacing: 1.0,
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  moodRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
    width: '100%',
  },
  moodChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  reflectionLabel: {
    width: '100%',
    marginTop: spacing.md,
    marginBottom: 4,
    textAlign: 'left',
  },
  reflectionInput: {
    width: '100%',
    paddingHorizontal: spacing.lg,
    paddingVertical: 13,
    borderRadius: radii.md,
    borderWidth: 1,
  },
});
