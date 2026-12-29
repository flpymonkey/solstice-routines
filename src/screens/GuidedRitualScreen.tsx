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
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Line, Path } from 'react-native-svg';
import { soundEngine, useSoundEngine } from '../audio';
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
import { MOOD_OPTIONS } from '../data/defaultRoutines';
import { useRoutines } from '../state/RoutineContext';
import {
  MOTION,
  USE_NATIVE_DRIVER,
  getTheme,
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

const CELEBRATION_HEADLINES: Record<RoutinePeriod, string> = {
  morning: 'Your morning is set in light',
  afternoon: 'Your afternoon feels steady',
  evening: 'Your evening is gently closed',
};

const CELEBRATION_SUBTITLES: Record<RoutinePeriod, string> = {
  morning: 'You began the day with calm clarity and unhurried presence.',
  afternoon: 'Your pace is restored — carry this quiet steadiness forward.',
  evening: 'The day is softly set down. Rest deeply tonight.',
};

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
  const theme = getTheme(period);
  const reducedMotion = useReducedMotion();
  const audio = useSoundEngine();
  const {
    routines,
    todayCheckin,
    toggleHabitComplete,
    completePeriodRitual,
    updateTodayReflection,
  } = useRoutines();

  const routine = routines[period];
  const habits = routine.habits;

  const [stepIndex, setStepIndex] = useState<number>(0);
  const [totalSeconds, setTotalSeconds] = useState<number>(180);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(180);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [breathPhase, setBreathPhase] = useState<BreathPhase>('inhale');
  const [completedSessionSteps, setCompletedSessionSteps] = useState<string[]>(
    []
  );
  const [isCelebration, setIsCelebration] = useState<boolean>(false);
  const [selectedMood, setSelectedMood] = useState<MoodKey | ''>('');
  const [reflection, setReflection] = useState<string>('');
  const [plusOneToastVisible, setPlusOneToastVisible] = useState<boolean>(false);

  const timerZeroNotifiedRef = useRef<boolean>(false);
  const celebrationSavedRef = useRef<boolean>(false);
  const breathTextOpacity = useRef(new Animated.Value(1)).current;
  const plusOneOpacity = useRef(new Animated.Value(0)).current;
  const plusOneTranslateY = useRef(new Animated.Value(6)).current;
  const plusOneAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  const enterCelebration = useCallback(
    (playSound = true) => {
      setIsCelebration(true);
      if (!celebrationSavedRef.current) {
        celebrationSavedRef.current = true;
        completePeriodRitual(period);
        triggerHaptic('celebrate');
      }
      if (playSound) {
        void soundEngine.playSfx('ritual_complete');
      }
    },
    [completePeriodRitual, period]
  );

  // Initialize guided ritual whenever modal becomes visible.
  useEffect(() => {
    if (!visible) return;

    const safeIndex = Math.max(
      0,
      Math.min(initialStepIndex, Math.max(0, habits.length - 1))
    );
    const firstHabit = habits[safeIndex];
    const initialDuration = (firstHabit?.durationMinutes ?? 3) * 60;

    setStepIndex(safeIndex);
    setTotalSeconds(initialDuration);
    setRemainingSeconds(initialDuration);
    setIsPaused(false);
    setBreathPhase('inhale');
    setCompletedSessionSteps([]);
    setSelectedMood(todayCheckin.mood ?? '');
    setReflection(todayCheckin.reflection ?? '');
    setPlusOneToastVisible(false);
    timerZeroNotifiedRef.current = false;
    celebrationSavedRef.current = false;

    if (habits.length === 0) {
      enterCelebration(false);
    } else {
      setIsCelebration(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, period, initialStepIndex]);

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

  useEffect(() => {
    return () => {
      plusOneAnimRef.current?.stop();
    };
  }, []);

  const currentHabit = habits[stepIndex];
  const nextHabit = habits[stepIndex + 1];
  const currentScene = useMemo(
    () => (currentHabit ? getSceneDescriptor(currentHabit.icon) : null),
    [currentHabit]
  );

  // Reset countdown cleanly when advancing to a different step.
  const loadStep = (nextIndex: number): void => {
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
  };

  // Live 1-second countdown interval.
  useEffect(() => {
    if (!visible || isCelebration || isPaused || !currentHabit) return;

    const id = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          if (!timerZeroNotifiedRef.current) {
            timerZeroNotifiedRef.current = true;
            void soundEngine.playSfx('habit_complete');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(id);
  }, [visible, isCelebration, isPaused, currentHabit]);

  const timerProgress = useMemo(() => {
    if (totalSeconds <= 0) return 1;
    return Math.max(
      0,
      Math.min(1, (totalSeconds - remainingSeconds) / totalSeconds)
    );
  }, [remainingSeconds, totalSeconds]);

  const overallStepProgress = useMemo(() => {
    if (isCelebration) return 1;
    if (habits.length === 0) return 1;
    return (stepIndex + timerProgress) / habits.length;
  }, [habits.length, isCelebration, stepIndex, timerProgress]);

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

  const handleAddMinute = (): void => {
    void soundEngine.playSfx('tap_wood');
    triggerHaptic('soft');
    timerZeroNotifiedRef.current = false;
    setTotalSeconds((prev) => prev + 60);
    setRemainingSeconds((prev) => prev + 60);

    plusOneAnimRef.current?.stop();
    setPlusOneToastVisible(true);
    plusOneOpacity.setValue(0);
    plusOneTranslateY.setValue(reducedMotion ? 0 : 6);

    const sequence = Animated.sequence([
      Animated.parallel([
        Animated.timing(plusOneOpacity, {
          toValue: 1,
          duration: 180,
          easing: MOTION.easing.calm,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(plusOneTranslateY, {
          toValue: reducedMotion ? 0 : -4,
          duration: 240,
          easing: MOTION.easing.calm,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
      Animated.delay(580),
      Animated.parallel([
        Animated.timing(plusOneOpacity, {
          toValue: 0,
          duration: 320,
          easing: MOTION.easing.calm,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(plusOneTranslateY, {
          toValue: reducedMotion ? 0 : -12,
          duration: 320,
          easing: MOTION.easing.calm,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
      ]),
    ]);

    plusOneAnimRef.current = sequence;
    sequence.start(({ finished }) => {
      if (finished) {
        setPlusOneToastVisible(false);
      }
    });
  };

  const handleTogglePause = (): void => {
    void soundEngine.playSfx(!isPaused ? 'gentle_undo' : 'tap_wood');
    triggerHaptic('soft');
    setIsPaused((prev) => !prev);
  };

  const handleCompleteStep = (): void => {
    if (!currentHabit) {
      enterCelebration(true);
      return;
    }

    if (!todayCheckin.completedHabitIds.includes(currentHabit.id)) {
      toggleHabitComplete(period, currentHabit.id);
    }

    setCompletedSessionSteps((prev) =>
      prev.includes(currentHabit.id) ? prev : [...prev, currentHabit.id]
    );

    const nextIndex = stepIndex + 1;
    if (nextIndex >= habits.length) {
      enterCelebration(true);
    } else {
      void soundEngine.playSfx('step_transition');
      loadStep(nextIndex);
    }
  };

  const handleSkipStep = (): void => {
    void soundEngine.playSfx('gentle_undo');
    triggerHaptic('soft');
    const nextIndex = stepIndex + 1;
    if (nextIndex >= habits.length) {
      enterCelebration(true);
    } else {
      loadStep(nextIndex);
    }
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
    completePeriodRitual(period, selectedMood, reflection);
    void soundEngine.playSfx('tap_wood');
    onClose();
  };

  const isLastStep = stepIndex >= habits.length - 1;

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
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View
            style={[
              styles.contentFrame,
              {
                paddingTop: Math.max(insets.top + 12, 22),
                paddingBottom: Math.max(insets.bottom + 16, 22),
              },
            ]}
          >
            {/* Top Minimal Navigation Bar */}
            <View style={styles.topBar}>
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

              {/* Dewdrop step progress dots */}
              <View style={styles.dewdropRow}>
                {habits.map((habit, idx) => {
                  const isActive = !isCelebration && idx === stepIndex;
                  const isDone =
                    isCelebration ||
                    idx < stepIndex ||
                    completedSessionSteps.includes(habit.id) ||
                    todayCheckin.completedHabitIds.includes(habit.id);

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
                    {CELEBRATION_HEADLINES[period]}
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
                    {CELEBRATION_SUBTITLES[period]}
                  </Text>

                  <Text
                    style={[
                      typography.caption,
                      styles.moodPrompt,
                      { color: theme.colors.textMuted },
                    ]}
                  >
                    HOW DO YOU FEEL RIGHT NOW?
                  </Text>

                  <View style={styles.moodRow}>
                    {MOOD_OPTIONS.map((option) => {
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

                  <TextInput
                    value={reflection}
                    onChangeText={setReflection}
                    placeholder="One soft thought to carry forward..."
                    placeholderTextColor={theme.colors.textMuted}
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
                    label="Return to Today"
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
                    style={styles.stepCopyWrap}
                  >
                    <Text
                      style={[
                        typography.displayHero,
                        styles.centeredText,
                        styles.canvasTitle,
                        {
                          color: theme.colors.textPrimary,
                          textShadowColor: theme.isDark
                            ? 'rgba(10, 12, 24, 0.72)'
                            : 'rgba(255, 250, 245, 0.88)',
                        },
                      ]}
                    >
                      {currentHabit.title}
                    </Text>

                    {currentHabit.cue ? (
                      <Text
                        style={[
                          typography.bodyRegular,
                          styles.centeredText,
                          styles.canvasCue,
                          {
                            color: theme.colors.textPrimary,
                            textShadowColor: theme.isDark
                              ? 'rgba(10, 12, 24, 0.65)'
                              : 'rgba(255, 250, 245, 0.90)',
                          },
                        ]}
                      >
                        {currentHabit.cue}
                      </Text>
                    ) : null}
                  </CrossFadeView>

                  {/* Ethereal Translucent Breathing Orb — Painting Glows Right Around & Through It */}
                  <View style={styles.ringWrap}>
                    {plusOneToastVisible ? (
                      <Animated.View
                        pointerEvents="none"
                        style={[
                          styles.plusOnePill,
                          {
                            backgroundColor: theme.isDark
                              ? 'rgba(18, 22, 42, 0.72)'
                              : 'rgba(255, 250, 245, 0.82)',
                            borderColor: theme.colors.accentPrimary,
                            opacity: plusOneOpacity,
                            transform: [{ translateY: plusOneTranslateY }],
                          },
                        ]}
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
                          +1 min added
                        </Text>
                      </Animated.View>
                    ) : null}

                    <BreathingLotusOrb
                      size={186}
                      period={period}
                      paused={isPaused}
                      active={visible && !isCelebration}
                      onPhaseChange={setBreathPhase}
                      style={styles.lotusOrb}
                    />

                    <View
                      style={[
                        styles.ringMistDisc,
                        {
                          backgroundColor: theme.isDark
                            ? 'rgba(16, 20, 40, 0.34)'
                            : 'rgba(255, 250, 245, 0.36)',
                        },
                      ]}
                    />

                    <RitualProgressRing
                      progress={timerProgress}
                      size={162}
                      strokeWidth={6}
                      breathing={false}
                      showGlowDot
                    >
                      <View style={styles.ringCenterContent}>
                        <HabitIcon
                          name={currentHabit.icon}
                          size={22}
                          color={theme.colors.accentPrimary}
                        />
                        <Text
                          style={[
                            typography.displayTimer,
                            styles.compactTimerDigits,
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
                          {remainingSeconds === 0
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
                <View style={styles.artWindowSpacer} pointerEvents="none" />

                {/* Minimalist Floating Bottom Control Dock */}
                <View style={styles.bottomControlDock}>
                  <CalmButton
                    label={isLastStep ? 'Finish Ritual' : 'Complete Step'}
                    onPress={handleCompleteStep}
                    variant="primary"
                    size="md"
                    fullWidth
                  />

                  <View style={styles.secondaryDock}>
                    <Pressable
                      onPress={handleTogglePause}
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
                        {isPaused ? 'Resume' : 'Pause'}
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={handleAddMinute}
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
                        +1 min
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
                        Skip gently
                      </Text>
                    </Pressable>
                  </View>

                  {!isLastStep && nextHabit ? (
                    <Text
                      numberOfLines={1}
                      style={[
                        typography.caption,
                        styles.upNextWhisper,
                        {
                          color: theme.colors.textPrimary,
                          textShadowColor: theme.isDark
                            ? 'rgba(10, 12, 24, 0.72)'
                            : 'rgba(255, 250, 245, 0.85)',
                        },
                      ]}
                    >
                      {`Up next · ${nextHabit.title} (${nextHabit.durationMinutes}m)`}
                    </Text>
                  ) : null}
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
    paddingHorizontal: spacing.sm,
  },
  canvasTitle: {
    fontSize: 27,
    lineHeight: 33,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 10,
  },
  canvasCue: {
    marginTop: 6,
    maxWidth: 320,
    opacity: 0.92,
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
    ...(Platform.OS === 'web'
      ? ({ backdropFilter: 'blur(8px)' } as Record<string, string>)
      : {}),
  },
  plusOnePill: {
    position: 'absolute',
    top: -10,
    zIndex: 10,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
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
    textShadowRadius: 6,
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
  upNextWhisper: {
    marginTop: spacing.sm,
    textAlign: 'center',
    opacity: 0.9,
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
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
  reflectionInput: {
    width: '100%',
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: 13,
    borderRadius: radii.md,
    borderWidth: 1,
  },
});
