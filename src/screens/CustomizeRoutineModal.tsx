import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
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
import Svg, { Line } from 'react-native-svg';
import { soundEngine } from '../audio';
import {
  HABIT_ICON_KEYS,
  HABIT_ICON_LABELS,
  HabitIcon,
  getSceneDescriptor,
  getSceneMedia,
} from '../components/art';
import {
  CalmButton,
  GlassCard,
  HabitCard,
  TimePeriodTabs,
} from '../components/ui';
import { HABIT_TEMPLATES } from '../data/defaultRoutines';
import { useRoutines } from '../state/RoutineContext';
import {
  MOTION,
  USE_NATIVE_DRIVER,
  radii,
  spacing,
  springGentle,
  triggerHaptic,
  typography,
  useReducedMotion,
  useTheme,
} from '../theme';
import type {
  AmbientSoundKey,
  HabitIconKey,
  HabitItem,
  RoutinePeriod,
} from '../types/routine';

export interface CustomizeRoutineModalProps {
  visible: boolean;
  onClose: () => void;
}

const REMINDER_PRESETS: Record<RoutinePeriod, readonly string[]> = {
  morning: ['06:30', '07:00', '07:15', '08:00'],
  afternoon: ['12:30', '13:30', '14:30', '15:30'],
  evening: ['20:30', '21:15', '22:00', '22:30'],
};

const AMBIENT_CHOICES: ReadonlyArray<{
  key: AmbientSoundKey;
  label: string;
}> = [
  { key: 'morning', label: 'Morning Dawn' },
  { key: 'afternoon', label: 'Afternoon Meadow' },
  { key: 'evening', label: 'Evening Twilight' },
  { key: 'off', label: 'Silence' },
] as const;

const DURATION_PRESETS: readonly number[] = [1, 2, 3, 5, 10, 15, 20] as const;

const PERIOD_NAMES: Record<RoutinePeriod, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
};

function formatReminderLabel(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  if (!Number.isFinite(h)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const displayHour = h % 12 === 0 ? 12 : h % 12;
  return `${displayHour}:${mStr} ${suffix}`;
}

function CloseIcon({ color }: { color: string }): React.ReactElement {
  return (
    <Svg width={18} height={18} viewBox="0 0 20 20" fill="none">
      <Line
        x1={5}
        y1={5}
        x2={15}
        y2={15}
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      <Line
        x1={15}
        y1={5}
        x2={5}
        y2={15}
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function CustomizeRoutineModal({
  visible,
  onClose,
}: CustomizeRoutineModalProps): React.ReactElement {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const isWideViewport = width >= 600;

  const {
    activePeriod,
    setActivePeriod,
    routines,
    todayCheckin,
    updateRoutineMeta,
    addHabit,
    updateHabit,
    removeHabit,
    restoreHabit,
    reorderHabit,
    resetRoutineToDefault,
  } = useRoutines();

  const routine = routines[activePeriod];
  const scrollRef = useRef<ScrollView | null>(null);
  const formSectionYRef = useRef<number>(0);

  const sheetOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(28)).current;
  const sheetScale = useRef(new Animated.Value(0.96)).current;

  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [habitTitle, setHabitTitle] = useState<string>('');
  const [habitCue, setHabitCue] = useState<string>('');
  const [habitDuration, setHabitDuration] = useState<number>(3);
  const [habitIcon, setHabitIcon] = useState<HabitIconKey>('sparkle');
  const [undoEntry, setUndoEntry] = useState<{
    period: RoutinePeriod;
    habit: HabitItem;
    index: number;
  } | null>(null);
  const [recentlyAddedTemplateId, setRecentlyAddedTemplateId] = useState<
    string | null
  >(null);

  // Smooth spring entrance matching Soundscape & Rhythm sheets.
  useEffect(() => {
    if (!visible) return;

    if (reducedMotion) {
      sheetOpacity.setValue(0.4);
      sheetTranslateY.setValue(0);
      sheetScale.setValue(1);
      const fade = Animated.timing(sheetOpacity, {
        toValue: 1,
        duration: MOTION.durations.reducedFade,
        easing: MOTION.easing.calm,
        useNativeDriver: USE_NATIVE_DRIVER,
      });
      fade.start();
      return () => fade.stop();
    }

    sheetOpacity.setValue(0);
    sheetTranslateY.setValue(isWideViewport ? 12 : 42);
    sheetScale.setValue(isWideViewport ? 0.94 : 1);

    const anim = Animated.parallel([
      Animated.timing(sheetOpacity, {
        toValue: 1,
        duration: 220,
        easing: MOTION.easing.calm,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(sheetTranslateY, {
        toValue: 0,
        ...springGentle,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(sheetScale, {
        toValue: 1,
        ...springGentle,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [
    visible,
    isWideViewport,
    reducedMotion,
    sheetOpacity,
    sheetTranslateY,
    sheetScale,
  ]);

  // Clear inline edit state when period switches or modal closes.
  useEffect(() => {
    setEditingHabitId(null);
    setHabitTitle('');
    setHabitCue('');
    setHabitDuration(3);
    setHabitIcon(
      activePeriod === 'morning'
        ? 'sun'
        : activePeriod === 'afternoon'
        ? 'leaf'
        : 'moon'
    );
  }, [activePeriod, visible]);

  const completedPeriodsMap = useMemo(
    () => ({
      morning: todayCheckin.completedPeriods.includes('morning'),
      afternoon: todayCheckin.completedPeriods.includes('afternoon'),
      evening: todayCheckin.completedPeriods.includes('evening'),
    }),
    [todayCheckin.completedPeriods]
  );

  const periodTemplates = useMemo(
    () =>
      HABIT_TEMPLATES.filter((tpl) => tpl.recommendedPeriod === activePeriod),
    [activePeriod]
  );

  const existingTitleSet = useMemo(
    () =>
      new Set(
        routine.habits.map((item) => item.title.trim().toLowerCase())
      ),
    [routine.habits]
  );

  const selectedScene = useMemo(
    () => getSceneDescriptor(habitIcon),
    [habitIcon]
  );
  const selectedSceneMedia = useMemo(
    () => getSceneMedia(habitIcon),
    [habitIcon]
  );

  const handleStartEditHabit = (habit: HabitItem): void => {
    void soundEngine.playSfx('tap_wood');
    setEditingHabitId(habit.id);
    setHabitTitle(habit.title);
    setHabitCue(habit.cue);
    setHabitDuration(habit.durationMinutes);
    setHabitIcon(habit.icon);
    setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, formSectionYRef.current - 12),
        animated: true,
      });
    }, 80);
  };

  const handleCancelEdit = (): void => {
    void soundEngine.playSfx('tap_wood');
    setEditingHabitId(null);
    setHabitTitle('');
    setHabitCue('');
    setHabitDuration(3);
  };

  const handleSubmitHabit = (): void => {
    const trimmed = habitTitle.trim();
    if (!trimmed) return;

    if (editingHabitId) {
      updateHabit(activePeriod, editingHabitId, {
        title: trimmed,
        cue: habitCue.trim(),
        durationMinutes: habitDuration,
        icon: habitIcon,
      });
      setEditingHabitId(null);
    } else {
      const created = addHabit(activePeriod, {
        title: trimmed,
        cue: habitCue.trim(),
        durationMinutes: habitDuration,
        icon: habitIcon,
      });
      if (created) {
        void soundEngine.playSfx('habit_complete');
      }
    }

    setHabitTitle('');
    setHabitCue('');
    setHabitDuration(3);
  };

  const handleDeleteHabit = (habitId: string): void => {
    const removed = removeHabit(activePeriod, habitId);
    if (removed) {
      void soundEngine.playSfx('gentle_undo');
      triggerHaptic('soft');
      setUndoEntry({
        period: activePeriod,
        habit: removed.habit,
        index: removed.index,
      });
    }
    if (editingHabitId === habitId) {
      setEditingHabitId(null);
      setHabitTitle('');
      setHabitCue('');
      setHabitDuration(3);
    }
  };

  const handleUndoDelete = (): void => {
    if (!undoEntry) return;
    restoreHabit(undoEntry.period, undoEntry.habit, undoEntry.index);
    void soundEngine.playSfx('gentle_undo');
    triggerHaptic('soft');
    setUndoEntry(null);
  };

  const handleQuickAddTemplate = (templateId: string): void => {
    const tpl = HABIT_TEMPLATES.find((item) => item.id === templateId);
    if (!tpl) return;
    const created = addHabit(activePeriod, {
      title: tpl.title,
      cue: tpl.cue,
      durationMinutes: tpl.durationMinutes,
      icon: tpl.icon,
    });
    if (created) {
      void soundEngine.playSfx('habit_complete');
    }
    setRecentlyAddedTemplateId(templateId);
    setTimeout(() => {
      setRecentlyAddedTemplateId((current) =>
        current === templateId ? null : current
      );
    }, 1500);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={[
            styles.overlay,
            isWideViewport
              ? styles.overlayDesktop
              : {
                  justifyContent: 'flex-end',
                  paddingTop: Math.max(insets.top + 12, 24),
                },
          ]}
        >
          <Pressable
            style={StyleSheet.absoluteFillObject}
            onPress={onClose}
            accessibilityLabel="Close customize routine modal"
          />

          <Animated.View
            style={[
              styles.sheetContainer,
              {
                backgroundColor: theme.colors.bgCanvas,
                borderColor: theme.colors.borderSubtle,
                maxHeight: isWideViewport
                  ? Math.min(height * 0.9, 780)
                  : Math.min(height * 0.93, height - Math.max(insets.top, 16)),
                opacity: sheetOpacity,
                transform: [
                  { translateY: sheetTranslateY },
                  { scale: sheetScale },
                ],
              },
              isWideViewport
                ? styles.sheetDesktop
                : styles.sheetMobile,
              theme.shadows.floating,
            ]}
          >
            {/* Mobile Drag Handle — hidden on desktop centered modal */}
            {!isWideViewport ? (
              <View style={styles.handleRow}>
                <View
                  style={[
                    styles.handle,
                    { backgroundColor: theme.colors.borderStrong },
                  ]}
                />
              </View>
            ) : null}

            {/* Header */}
            <View
              style={[
                styles.headerRow,
                isWideViewport && { paddingTop: spacing.xl },
              ]}
            >
              <View style={styles.headerTitleCol}>
                <Text
                  style={[
                    typography.titleLarge,
                    { color: theme.colors.textPrimary },
                  ]}
                >
                  Customize Routine
                </Text>
                <Text
                  style={[
                    typography.caption,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  Shape each horizon to fit your natural rhythm
                </Text>
              </View>
              <Pressable
                onPress={() => {
                  void soundEngine.playSfx('tap_wood');
                  onClose();
                }}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Close customize routine"
                style={({ pressed }) => [
                  styles.closeButton,
                  {
                    backgroundColor: theme.colors.surfaceCardSubtle,
                    borderColor: theme.colors.borderSubtle,
                    opacity: pressed ? 0.84 : 1,
                    transform: [{ scale: pressed ? 0.96 : 1 }],
                  },
                ]}
              >
                <CloseIcon color={theme.colors.textPrimary} />
              </Pressable>
            </View>

            {/* Period switcher */}
            <View style={styles.tabsWrap}>
              <TimePeriodTabs
                value={activePeriod}
                onChange={setActivePeriod}
                completedPeriods={completedPeriodsMap}
              />
            </View>

            {/* Inline Undo Banner */}
            {undoEntry ? (
              <View
                style={[
                  styles.undoBanner,
                  {
                    backgroundColor: theme.colors.surfaceCard,
                    borderColor: theme.colors.accentPrimary,
                  },
                ]}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    typography.bodyRegular,
                    { color: theme.colors.textPrimary, flex: 1 },
                  ]}
                >
                  Removed “{undoEntry.habit.title}”
                </Text>
                <Pressable
                  onPress={handleUndoDelete}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Undo remove step"
                  style={({ pressed }) => [
                    styles.undoButton,
                    {
                      backgroundColor: theme.colors.accentSoft,
                      opacity: pressed ? 0.86 : 1,
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.labelMedium,
                      { color: theme.colors.accentPrimary },
                    ]}
                  >
                    Undo
                  </Text>
                </Pressable>
              </View>
            ) : null}

            <ScrollView
              ref={scrollRef}
              style={styles.scrollView}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.scrollContent}
            >
              {/* 1. YOUR STEPS — Immediate Steps-First Editing */}
              <View style={[styles.sectionHeaderRow, { marginTop: spacing.xs }]}>
                <Text
                  style={[
                    typography.caption,
                    styles.sectionLabel,
                    { color: theme.colors.textMuted, marginBottom: 0 },
                  ]}
                >
                  YOUR STEPS ({routine.habits.length})
                </Text>
                <Text
                  style={[
                    typography.caption,
                    { color: theme.colors.textMuted },
                  ]}
                >
                  Reorder, edit, or remove
                </Text>
              </View>

              {routine.habits.length > 0 ? (
                <View style={styles.stepsStack}>
                  {routine.habits.map((habit, index) => (
                    <HabitCard
                      key={habit.id}
                      title={habit.title}
                      cue={habit.cue}
                      durationMinutes={habit.durationMinutes}
                      icon={habit.icon}
                      editMode
                      canMoveUp={index > 0}
                      canMoveDown={index < routine.habits.length - 1}
                      onEdit={() => handleStartEditHabit(habit)}
                      onMoveUp={() => reorderHabit(activePeriod, habit.id, 'up')}
                      onMoveDown={() =>
                        reorderHabit(activePeriod, habit.id, 'down')
                      }
                      onDelete={() => handleDeleteHabit(habit.id)}
                    />
                  ))}
                </View>
              ) : (
                <GlassCard
                  variant="subtle"
                  padding={spacing.lg}
                  radius={radii.md}
                  elevated={false}
                >
                  <Text
                    style={[
                      typography.bodyRegular,
                      {
                        color: theme.colors.textSecondary,
                        textAlign: 'center',
                      },
                    ]}
                  >
                    No steps yet. Add a custom step below or tap an inspiration.
                  </Text>
                </GlassCard>
              )}

              {/* 2. INLINE ADD / EDIT STEP FORM */}
              <View
                onLayout={(e) => {
                  formSectionYRef.current = e.nativeEvent.layout.y;
                }}
              >
                <View style={styles.sectionHeaderRow}>
                  <Text
                    style={[
                      typography.caption,
                      styles.sectionLabel,
                      { color: theme.colors.textMuted, marginBottom: 0 },
                    ]}
                  >
                    {editingHabitId ? 'EDIT STEP' : 'ADD A CUSTOM STEP'}
                  </Text>
                  {editingHabitId ? (
                    <Pressable
                      onPress={handleCancelEdit}
                      hitSlop={8}
                      accessibilityRole="button"
                    >
                      <Text
                        style={[
                          typography.labelMedium,
                          { color: theme.colors.accentPrimary },
                        ]}
                      >
                        Cancel edit
                      </Text>
                    </Pressable>
                  ) : null}
                </View>

                <GlassCard
                  variant="solid"
                  padding={spacing.lg}
                  radius={radii.card}
                  elevated={false}
                  style={styles.cardGap}
                >
                  <View style={styles.fieldGroup}>
                    <Text
                      style={[
                        typography.labelMedium,
                        { color: theme.colors.textSecondary },
                      ]}
                    >
                      Step Name
                    </Text>
                    <TextInput
                      value={habitTitle}
                      onChangeText={setHabitTitle}
                      placeholder="e.g., Step outside for morning sky light"
                      placeholderTextColor={theme.colors.textMuted}
                      maxLength={80}
                      style={[
                        styles.input,
                        typography.bodyRegular,
                        {
                          color: theme.colors.textPrimary,
                          backgroundColor: theme.colors.surfaceCardSubtle,
                          borderColor: theme.colors.borderSubtle,
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text
                      style={[
                        typography.labelMedium,
                        { color: theme.colors.textSecondary },
                      ]}
                    >
                      Gentle Cue (optional)
                    </Text>
                    <TextInput
                      value={habitCue}
                      onChangeText={setHabitCue}
                      placeholder="e.g., Take three unhurried breaths by the window"
                      placeholderTextColor={theme.colors.textMuted}
                      maxLength={140}
                      style={[
                        styles.input,
                        typography.bodyRegular,
                        {
                          color: theme.colors.textPrimary,
                          backgroundColor: theme.colors.surfaceCardSubtle,
                          borderColor: theme.colors.borderSubtle,
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text
                      style={[
                        typography.labelMedium,
                        { color: theme.colors.textSecondary },
                      ]}
                    >
                      Duration
                    </Text>
                    <View style={styles.chipRow}>
                      {DURATION_PRESETS.map((mins) => {
                        const active = habitDuration === mins;
                        return (
                          <Pressable
                            key={mins}
                            onPress={() => {
                              void soundEngine.playSfx('tap_wood');
                              setHabitDuration(mins);
                            }}
                            accessibilityRole="button"
                            accessibilityState={{ selected: active }}
                            style={({ pressed }) => [
                              styles.durationPill,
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
                                typography.tabularCaption,
                                {
                                  color: active
                                    ? theme.colors.textOnAccent
                                    : theme.colors.textPrimary,
                                },
                              ]}
                            >
                              {mins}m
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>

                  <View style={styles.fieldGroup}>
                    <Text
                      style={[
                        typography.labelMedium,
                        { color: theme.colors.textSecondary },
                      ]}
                    >
                      Icon
                    </Text>
                    <View style={styles.iconGrid}>
                      {HABIT_ICON_KEYS.map((iconKey) => {
                        const active = habitIcon === iconKey;
                        return (
                          <Pressable
                            key={iconKey}
                            onPress={() => {
                              void soundEngine.playSfx('tap_wood');
                              setHabitIcon(iconKey);
                            }}
                            accessibilityRole="button"
                            accessibilityLabel={HABIT_ICON_LABELS[iconKey]}
                            accessibilityState={{ selected: active }}
                            style={({ pressed }) => [
                              styles.iconCell,
                              {
                                backgroundColor: active
                                  ? theme.colors.accentSoft
                                  : theme.colors.surfaceCardSubtle,
                                borderColor: active
                                  ? theme.colors.accentPrimary
                                  : theme.colors.borderSubtle,
                                opacity: pressed ? 0.88 : 1,
                                transform: [{ scale: pressed ? 0.97 : 1 }],
                              },
                            ]}
                          >
                            <HabitIcon
                              name={iconKey}
                              size={20}
                              color={
                                active
                                  ? theme.colors.accentPrimary
                                  : theme.colors.textSecondary
                              }
                            />
                            <Text
                              numberOfLines={1}
                              style={[
                                typography.caption,
                                {
                                  fontSize: 10,
                                  color: active
                                    ? theme.colors.accentPrimary
                                    : theme.colors.textMuted,
                                },
                              ]}
                            >
                              {HABIT_ICON_LABELS[iconKey]}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    {/* Living Scene Artwork Preview Pill */}
                    <View
                      style={[
                        styles.scenePreviewPill,
                        {
                          backgroundColor: theme.colors.surfaceCardSubtle,
                          borderColor: theme.colors.borderSubtle,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.sceneThumbWrap,
                          {
                            borderColor: theme.colors.borderSubtle,
                            backgroundColor: theme.colors.accentSoft,
                          },
                        ]}
                      >
                        <Image
                          source={selectedSceneMedia.posterSource}
                          resizeMode="cover"
                          style={styles.sceneThumb}
                        />
                      </View>
                      <View style={styles.scenePreviewText}>
                        <Text
                          numberOfLines={1}
                          style={[
                            typography.labelMedium,
                            { color: theme.colors.textPrimary },
                          ]}
                        >
                          {`Scene artwork: ${selectedScene.title}`}
                        </Text>
                        <Text
                          numberOfLines={2}
                          style={[
                            typography.caption,
                            { color: theme.colors.textSecondary },
                          ]}
                        >
                          {selectedScene.atmosphere}
                        </Text>
                      </View>
                    </View>
                  </View>

                  <CalmButton
                    label={
                      editingHabitId
                        ? 'Save Step Changes'
                        : `Add to ${PERIOD_NAMES[activePeriod]}`
                    }
                    onPress={handleSubmitHabit}
                    variant="primary"
                    size="md"
                    fullWidth
                    disabled={habitTitle.trim().length === 0}
                  />
                </GlassCard>
              </View>

              {/* 3. QUICK-ADD INSPIRATIONS */}
              <Text
                style={[
                  typography.caption,
                  styles.sectionLabel,
                  { color: theme.colors.textMuted, marginTop: spacing.xl },
                ]}
              >
                QUICK-ADD INSPIRATIONS
              </Text>

              <View style={styles.templatesGrid}>
                {periodTemplates.map((tpl) => {
                  const justAdded = recentlyAddedTemplateId === tpl.id;
                  const alreadyInRoutine = existingTitleSet.has(
                    tpl.title.trim().toLowerCase()
                  );
                  return (
                    <Pressable
                      key={tpl.id}
                      onPress={() => handleQuickAddTemplate(tpl.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Quick add ${tpl.title}`}
                      style={({ pressed }) => [
                        styles.templateCard,
                        {
                          backgroundColor: justAdded
                            ? theme.colors.successSoft
                            : theme.colors.surfaceCard,
                          borderColor: justAdded
                            ? theme.colors.successBloom
                            : theme.colors.borderSubtle,
                          opacity: pressed ? 0.88 : 1,
                          transform: [{ scale: pressed ? 0.97 : 1 }],
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.templateIconBox,
                          { backgroundColor: theme.colors.accentSoft },
                        ]}
                      >
                        <HabitIcon
                          name={tpl.icon}
                          size={19}
                          color={theme.colors.accentPrimary}
                        />
                      </View>
                      <View style={styles.templateBody}>
                        <Text
                          numberOfLines={2}
                          style={[
                            typography.labelMedium,
                            { color: theme.colors.textPrimary },
                          ]}
                        >
                          {tpl.title}
                        </Text>
                        <View style={styles.templateMetaRow}>
                          <Text
                            style={[
                              typography.tabularCaption,
                              {
                                color: justAdded
                                  ? theme.colors.successBloom
                                  : theme.colors.textMuted,
                              },
                            ]}
                          >
                            {justAdded ? 'Added ✓' : `+ ${tpl.durationMinutes} min`}
                          </Text>
                          {alreadyInRoutine && !justAdded ? (
                            <View
                              style={[
                                styles.inRoutinePill,
                                { backgroundColor: theme.colors.accentSoft },
                              ]}
                            >
                              <Text
                                style={[
                                  typography.caption,
                                  {
                                    color: theme.colors.accentPrimary,
                                    fontSize: 10,
                                    fontWeight: '600',
                                  },
                                ]}
                              >
                                In routine
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              {/* 4. ROUTINE DETAILS */}
              <Text
                style={[
                  typography.caption,
                  styles.sectionLabel,
                  { color: theme.colors.textMuted, marginTop: spacing.xl },
                ]}
              >
                ROUTINE DETAILS
              </Text>

              <GlassCard
                variant="solid"
                padding={spacing.lg}
                radius={radii.card}
                elevated={false}
                style={styles.cardGap}
              >
                <View style={styles.fieldGroup}>
                  <Text
                    style={[
                      typography.labelMedium,
                      { color: theme.colors.textSecondary },
                    ]}
                  >
                    Routine Name
                  </Text>
                  <TextInput
                    value={routine.title}
                    onChangeText={(text) =>
                      updateRoutineMeta(activePeriod, { title: text })
                    }
                    placeholder="Routine name"
                    placeholderTextColor={theme.colors.textMuted}
                    maxLength={80}
                    style={[
                      styles.input,
                      typography.bodyStrong,
                      {
                        color: theme.colors.textPrimary,
                        backgroundColor: theme.colors.surfaceCardSubtle,
                        borderColor: theme.colors.borderSubtle,
                      },
                    ]}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text
                    style={[
                      typography.labelMedium,
                      { color: theme.colors.textSecondary },
                    ]}
                  >
                    Intention Subtitle
                  </Text>
                  <TextInput
                    value={routine.subtitle}
                    onChangeText={(text) =>
                      updateRoutineMeta(activePeriod, { subtitle: text })
                    }
                    placeholder="A calming reminder of how you want to feel"
                    placeholderTextColor={theme.colors.textMuted}
                    maxLength={140}
                    multiline
                    textAlignVertical="top"
                    style={[
                      styles.input,
                      styles.multilineInput,
                      typography.bodyRegular,
                      {
                        color: theme.colors.textPrimary,
                        backgroundColor: theme.colors.surfaceCardSubtle,
                        borderColor: theme.colors.borderSubtle,
                      },
                    ]}
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text
                    style={[
                      typography.labelMedium,
                      { color: theme.colors.textSecondary },
                    ]}
                  >
                    Gentle Reminder Time
                  </Text>
                  <View style={styles.chipRow}>
                    {REMINDER_PRESETS[activePeriod].map((time) => {
                      const active = routine.reminderTime === time;
                      return (
                        <Pressable
                          key={time}
                          onPress={() => {
                            void soundEngine.playSfx('tap_wood');
                            updateRoutineMeta(activePeriod, {
                              reminderTime: time,
                            });
                          }}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          style={({ pressed }) => [
                            styles.chip,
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
                              typography.tabularCaption,
                              {
                                color: active
                                  ? theme.colors.textOnAccent
                                  : theme.colors.textPrimary,
                              },
                            ]}
                          >
                            {formatReminderLabel(time)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.fieldGroup}>
                  <Text
                    style={[
                      typography.labelMedium,
                      { color: theme.colors.textSecondary },
                    ]}
                  >
                    Preferred Ambient Soundscape
                  </Text>
                  <View style={styles.chipRow}>
                    {AMBIENT_CHOICES.map((choice) => {
                      const active = routine.ambientSound === choice.key;
                      return (
                        <Pressable
                          key={choice.key}
                          onPress={() => {
                            void soundEngine.playSfx('tap_wood');
                            updateRoutineMeta(activePeriod, {
                              ambientSound: choice.key,
                            });
                          }}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          style={({ pressed }) => [
                            styles.chip,
                            {
                              backgroundColor: active
                                ? theme.colors.accentSoft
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
                              typography.caption,
                              {
                                color: active
                                  ? theme.colors.accentPrimary
                                  : theme.colors.textPrimary,
                                fontWeight: active ? '600' : '500',
                              },
                            ]}
                          >
                            {choice.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              </GlassCard>

              {/* Restore Defaults */}
              <View style={styles.restoreRow}>
                <Pressable
                  onPress={() => resetRoutineToDefault(activePeriod)}
                  hitSlop={10}
                  accessibilityRole="button"
                >
                  <Text
                    style={[
                      typography.caption,
                      {
                        color: theme.colors.textMuted,
                        textDecorationLine: 'underline',
                      },
                    ]}
                  >
                    Restore default {PERIOD_NAMES[activePeriod].toLowerCase()}{' '}
                    routine
                  </Text>
                </Pressable>
              </View>
            </ScrollView>

            {/* Sticky Footer with Crisp Hairline Divider */}
            <View
              style={[
                styles.footer,
                {
                  borderTopColor: theme.colors.borderSubtle,
                  backgroundColor: theme.colors.bgCanvas,
                  paddingBottom: isWideViewport
                    ? spacing.xl
                    : Math.max(insets.bottom + 12, spacing.xl),
                },
              ]}
            >
              <CalmButton
                label="Done"
                onPress={() => {
                  void soundEngine.playSfx('tap_wood');
                  onClose();
                }}
                variant="primary"
                size="md"
                fullWidth
              />
            </View>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 16, 30, 0.48)',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
  },
  overlayDesktop: {
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
  },
  sheetContainer: {
    width: '100%',
    maxWidth: 520,
    borderWidth: 1,
    overflow: 'hidden',
  },
  sheetMobile: {
    borderRadius: radii.sheet,
  },
  sheetDesktop: {
    borderRadius: radii.sheet,
  },
  handleRow: {
    alignItems: 'center',
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 99,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  headerTitleCol: {
    flex: 1,
    gap: 2,
  },
  closeButton: {
    width: 38,
    height: 38,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsWrap: {
    paddingHorizontal: spacing.xl,
    marginBottom: spacing.md,
  },
  undoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: spacing.xl,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  undoButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  scrollView: {
    flexShrink: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xxl,
  },
  sectionLabel: {
    letterSpacing: 1.0,
    marginBottom: spacing.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xl,
    marginBottom: spacing.sm,
  },
  cardGap: {
    gap: spacing.md,
  },
  fieldGroup: {
    gap: 6,
  },
  input: {
    borderWidth: 1,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
  },
  multilineInput: {
    minHeight: 68,
    paddingTop: 11,
    paddingBottom: 11,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  durationPill: {
    minWidth: 46,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
  },
  stepsStack: {
    gap: spacing.sm,
  },
  templatesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  templateCard: {
    width: '48.5%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  templateIconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  templateBody: {
    flex: 1,
    gap: 3,
  },
  templateMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  inRoutinePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  iconCell: {
    width: '23%',
    flexGrow: 1,
    minWidth: 68,
    paddingVertical: 9,
    paddingHorizontal: 4,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  scenePreviewPill: {
    marginTop: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  sceneThumbWrap: {
    width: 36,
    height: 48,
    borderRadius: 9,
    borderWidth: 1,
    overflow: 'hidden',
  },
  sceneThumb: {
    width: 36,
    height: 48,
  },
  scenePreviewText: {
    flex: 1,
    gap: 2,
  },
  restoreRow: {
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    borderTopWidth: 1,
  },
});
