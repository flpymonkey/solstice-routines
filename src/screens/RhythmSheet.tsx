import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line } from 'react-native-svg';
import { soundEngine } from '../audio';
import { useBrand } from '../brand';
import { getLocalDateKey } from '../data/defaultRoutines';
import { CalmButton, GlassCard, RitualProgressRing } from '../components/ui';
import { useRoutines } from '../state/RoutineContext';
import {
  MOTION,
  USE_NATIVE_DRIVER,
  radii,
  spacing,
  springGentle,
  typography,
  useReducedMotion,
  useTheme,
} from '../theme';
import { ROUTINE_PERIODS, type RoutinePeriod } from '../types/routine';

export interface RhythmSheetProps {
  visible: boolean;
  onClose: () => void;
}

const DAY_INITIALS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as const;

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

function openExternalUrl(url: string): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  void Linking.openURL(url);
}

export function RhythmSheet({
  visible,
  onClose,
}: RhythmSheetProps): React.ReactElement {
  const insets = useSafeAreaInsets();
  const brand = useBrand();
  const { theme } = useTheme();
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const isWideViewport = width >= 600;
  const {
    activePeriod,
    routines,
    checkins,
    todayDateKey,
    todayCheckin,
    setActivePeriod,
    user,
    cloudAvailable,
    syncStatus,
    authNotice,
    triggerSignInAndSync,
    retrySync,
    signOut,
    streak,
  } = useRoutines();

  const sheetOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(28)).current;
  const sheetScale = useRef(new Animated.Value(0.96)).current;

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
  }, [visible, isWideViewport, reducedMotion, sheetOpacity, sheetTranslateY, sheetScale]);

  const lastSevenDays = useMemo(() => {
    const today = new Date();
    const list: Array<{
      dateKey: string;
      dayLabel: string;
      isToday: boolean;
      stepsCompleted: number;
      periodsCompleted: number;
      lit: boolean;
    }> = [];

    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() - offset
      );
      const dateKey = getLocalDateKey(date);
      const record = checkins[dateKey];
      const stepsCompleted = record?.completedHabitIds.length ?? 0;
      const periodsCompleted = record?.completedPeriods.length ?? 0;
      list.push({
        dateKey,
        dayLabel: DAY_INITIALS[date.getDay()],
        isToday: offset === 0,
        stepsCompleted,
        periodsCompleted,
        lit: stepsCompleted > 0 || periodsCompleted > 0,
      });
    }
    return list;
  }, [checkins, todayDateKey, visible]);

  const rhythmDaysCount = useMemo(
    () =>
      Object.values(checkins).filter(
        (c) => c.completedHabitIds.length > 0 || c.completedPeriods.length > 0
      ).length,
    [checkins]
  );

  const moodInfo = useMemo(() => {
    if (!todayCheckin.mood) return null;
    return (
      brand.copy.moodOptions.find((item) => item.key === todayCheckin.mood) ??
      null
    );
  }, [brand.copy.moodOptions, todayCheckin.mood]);

  const userDisplayLabel =
    user?.displayName?.trim() ||
    user?.email?.split('@')[0] ||
    'Your account';

  const handleJumpPeriod = (period: RoutinePeriod): void => {
    if (period === activePeriod) {
      void soundEngine.playSfx('tap_wood');
    } else {
      setActivePeriod(period);
    }
    onClose();
  };

  const handleCloseWithTap = (): void => {
    void soundEngine.playSfx('tap_wood');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.overlay,
          {
            justifyContent: isWideViewport ? 'center' : 'flex-end',
            paddingTop: isWideViewport
              ? spacing.xxl
              : Math.max(insets.top + 12, spacing.xl),
            paddingBottom: isWideViewport
              ? spacing.xxl
              : Math.max(insets.bottom + 8, spacing.md),
          },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFillObject}
          onPress={onClose}
          accessibilityLabel="Close gentle rhythm sheet"
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            {
              backgroundColor: theme.colors.bgCanvas,
              borderColor: theme.colors.borderSubtle,
              maxHeight: Math.min(
                height - Math.max(insets.top + insets.bottom + 24, 48),
                740
              ),
              opacity: sheetOpacity,
              transform: [
                { translateY: sheetTranslateY },
                { scale: sheetScale },
              ],
            },
            theme.shadows.floating,
          ]}
        >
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

          <View
            style={[
              styles.headerRow,
              isWideViewport && { paddingTop: spacing.xl },
            ]}
          >
            <View style={styles.headerText}>
              <Text
                style={[
                  typography.titleLarge,
                  { color: theme.colors.textPrimary },
                ]}
              >
                {brand.copy.rhythmSheetTitle}
              </Text>
              <Text
                style={[
                  typography.bodyRegular,
                  { color: theme.colors.textSecondary },
                ]}
              >
                {streak.current > 0
                  ? `${streak.current}-day streak · best ${streak.best} — ${brand.copy.rhythmSheetSubtitle.toLowerCase()}.`
                  : rhythmDaysCount === 0
                    ? brand.copy.rhythmSheetSubtitle
                    : `${rhythmDaysCount} ${
                        rhythmDaysCount === 1 ? 'day' : 'days'
                      } tended — ${brand.copy.rhythmSheetSubtitle.toLowerCase()}.`}
              </Text>
            </View>
            <Pressable
              onPress={handleCloseWithTap}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close rhythm sheet"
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

          <ScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* 7-Day Lantern Constellation */}
            <GlassCard
              variant="solid"
              padding={spacing.md}
              radius={radii.md}
              elevated={false}
            >
              <View style={styles.cardHeaderRow}>
                <Text
                  style={[
                    typography.caption,
                    styles.sectionLabel,
                    { color: theme.colors.textMuted },
                  ]}
                >
                  7-DAY LANTERN CONSTELLATION
                </Text>
                <Text
                  style={[
                    typography.tabularCaption,
                    { color: theme.colors.accentPrimary },
                  ]}
                >
                  {lastSevenDays.filter((d) => d.lit).length} / 7 lit
                </Text>
              </View>

              <View style={styles.lanternRow}>
                {lastSevenDays.map((day) => (
                  <View key={day.dateKey} style={styles.lanternItem}>
                    <View style={styles.lanternOrbWrap}>
                      <Svg width={36} height={36} viewBox="0 0 36 36">
                        {day.lit ? (
                          <>
                            <Circle
                              cx={18}
                              cy={18}
                              r={16}
                              fill={theme.colors.accentSoft}
                            />
                            <Circle
                              cx={18}
                              cy={18}
                              r={10}
                              fill={theme.colors.lanternGlow}
                              fillOpacity={0.65}
                            />
                            <Circle
                              cx={18}
                              cy={18}
                              r={6}
                              fill={theme.colors.accentPrimary}
                            />
                          </>
                        ) : (
                          <>
                            <Circle
                              cx={18}
                              cy={18}
                              r={12}
                              fill={theme.colors.surfaceCardSubtle}
                              stroke={
                                day.isToday
                                  ? theme.colors.accentPrimary
                                  : theme.colors.borderStrong
                              }
                              strokeWidth={day.isToday ? 1.6 : 1}
                              strokeDasharray={day.isToday ? '3 3' : undefined}
                            />
                            <Circle
                              cx={18}
                              cy={18}
                              r={3}
                              fill={theme.colors.borderStrong}
                            />
                          </>
                        )}
                      </Svg>
                    </View>
                    <Text
                      style={[
                        typography.caption,
                        {
                          color: day.isToday
                            ? theme.colors.textPrimary
                            : theme.colors.textMuted,
                          fontWeight: day.isToday ? '700' : '500',
                        },
                      ]}
                    >
                      {day.dayLabel}
                    </Text>
                  </View>
                ))}
              </View>

              <Text
                style={[
                  typography.caption,
                  styles.lanternWhisper,
                  { color: theme.colors.textMuted },
                ]}
              >
                Every quiet day counts — no streaks to break.
              </Text>
            </GlassCard>

            {/* Today's Three Routine Rings */}
            <Text
              style={[
                typography.caption,
                styles.sectionLabel,
                {
                  color: theme.colors.textMuted,
                  marginTop: spacing.md,
                  marginBottom: spacing.sm,
                },
              ]}
            >
              TODAY&apos;S THREE HORIZONS
            </Text>

            <View style={styles.ringsGrid}>
              {ROUTINE_PERIODS.map((period) => {
                const routine = routines[period];
                const total = routine.habits.length;
                const done = routine.habits.filter((h) =>
                  todayCheckin.completedHabitIds.includes(h.id)
                ).length;
                const progress = total > 0 ? done / total : 0;

                return (
                  <Pressable
                    key={period}
                    onPress={() => handleJumpPeriod(period)}
                    accessibilityRole="button"
                    accessibilityLabel={`Switch to ${brand.copy.periodLabels[period]} routine`}
                    style={({ pressed }) => [
                      styles.ringCard,
                      {
                        backgroundColor: theme.colors.surfaceCard,
                        borderColor:
                          period === activePeriod
                            ? theme.colors.accentPrimary
                            : theme.colors.borderSubtle,
                        opacity: pressed ? 0.88 : 1,
                        transform: [{ scale: pressed ? 0.97 : 1 }],
                      },
                    ]}
                  >
                    <RitualProgressRing
                      progress={progress}
                      size={56}
                      strokeWidth={5}
                      springOnChange
                      fillColor={
                        progress >= 1
                          ? theme.colors.successBloom
                          : theme.colors.progressFill
                      }
                    >
                      <Text
                        style={[
                          typography.tabularCaption,
                          { color: theme.colors.textPrimary },
                        ]}
                      >
                        {done}/{total}
                      </Text>
                    </RitualProgressRing>
                    <Text
                      style={[
                        typography.labelMedium,
                        { color: theme.colors.textPrimary, marginTop: 6 },
                      ]}
                    >
                      {brand.copy.periodLabels[period]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Today's Reflection & Mood */}
            <GlassCard
              variant="subtle"
              padding={spacing.md}
              radius={radii.md}
              elevated={false}
              style={styles.reflectionCard}
            >
              <Text
                style={[
                  typography.caption,
                  styles.sectionLabel,
                  { color: theme.colors.textMuted, marginBottom: 6 },
                ]}
              >
                TODAY&apos;S CHECK-IN
              </Text>
              {moodInfo || todayCheckin.reflection ? (
                <View style={styles.reflectionBody}>
                  {moodInfo ? (
                    <View
                      style={[
                        styles.moodBadge,
                        { backgroundColor: theme.colors.accentSoft },
                      ]}
                    >
                      <Text
                        style={[
                          typography.labelMedium,
                          { color: theme.colors.accentPrimary },
                        ]}
                      >
                        Feeling {moodInfo.label}
                      </Text>
                    </View>
                  ) : null}
                  {todayCheckin.reflection ? (
                    <Text
                      style={[
                        typography.bodyRegular,
                        { color: theme.colors.textPrimary },
                      ]}
                    >
                      “{todayCheckin.reflection}”
                    </Text>
                  ) : null}
                </View>
              ) : (
                <Text
                  style={[
                    typography.bodyRegular,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  Complete a guided ritual to leave a quiet mood check-in or
                  note for today.
                </Text>
              )}
            </GlassCard>

            {/* Cloud Sync & Account */}
            {cloudAvailable ? (
              <GlassCard
                variant="solid"
                padding={spacing.md}
                radius={radii.md}
                elevated={false}
                style={styles.syncCard}
              >
                <Text
                  style={[
                    typography.caption,
                    styles.sectionLabel,
                    { color: theme.colors.textMuted, marginBottom: 6 },
                  ]}
                >
                  SYNC ACROSS DEVICES
                </Text>

                {user ? (
                  <View style={styles.syncStack}>
                    <View style={styles.syncStatusRow}>
                      <View
                        style={[
                          styles.statusDot,
                          {
                            backgroundColor:
                              syncStatus === 'error'
                                ? theme.colors.dangerText
                                : theme.colors.successBloom,
                          },
                        ]}
                      />
                      <Text
                        style={[
                          typography.bodyRegular,
                          {
                            color:
                              syncStatus === 'error'
                                ? theme.colors.dangerText
                                : theme.colors.textPrimary,
                            flex: 1,
                          },
                        ]}
                      >
                        {syncStatus === 'error'
                          ? 'Sync issue'
                          : syncStatus === 'syncing'
                          ? `Syncing ${userDisplayLabel}...`
                          : `Synced as ${userDisplayLabel}`}
                      </Text>
                    </View>
                    <View style={styles.syncActionsRow}>
                      <CalmButton
                        label={
                          syncStatus === 'syncing'
                            ? 'Syncing...'
                            : syncStatus === 'error'
                            ? 'Retry Sync'
                            : 'Save & Sync Now'
                        }
                        onPress={() =>
                          void (syncStatus === 'error'
                            ? retrySync()
                            : triggerSignInAndSync())
                        }
                        variant="secondary"
                        size="sm"
                        disabled={syncStatus === 'syncing'}
                        style={{ flex: 1 }}
                      />
                      <CalmButton
                        label="Sign out"
                        onPress={() => void signOut()}
                        variant="ghost"
                        size="sm"
                      />
                    </View>
                  </View>
                ) : (
                  <View style={styles.syncStack}>
                    <Text
                      style={[
                        typography.bodyRegular,
                        { color: theme.colors.textSecondary },
                      ]}
                    >
                      {brand.copy.syncSignInPrompt}
                    </Text>
                    <CalmButton
                      label="Sign in with Google"
                      onPress={() => void triggerSignInAndSync()}
                      variant="primary"
                      size="md"
                      fullWidth
                    />
                  </View>
                )}

                {authNotice ? (
                  <View
                    style={[
                      styles.noticeBox,
                      {
                        backgroundColor: theme.colors.surfaceCardSubtle,
                        borderColor: theme.colors.borderSubtle,
                      },
                    ]}
                  >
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
                        style={styles.openBrowserBtn}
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
              </GlassCard>
            ) : null}
          </ScrollView>

          <View
            style={[
              styles.footer,
              {
                borderTopColor: theme.colors.borderSubtle,
                backgroundColor: theme.colors.bgCanvas,
                paddingBottom: isWideViewport
                  ? spacing.xl
                  : Math.max(insets.bottom + 10, spacing.lg),
              },
            ]}
          >
            <CalmButton
              label="Close"
              onPress={handleCloseWithTap}
              variant="secondary"
              size="md"
              fullWidth
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 16, 30, 0.48)',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    paddingTop: spacing.xxl,
  },
  sheetContainer: {
    width: '100%',
    maxWidth: 460,
    borderRadius: radii.sheet,
    borderWidth: 1,
    overflow: 'hidden',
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
  headerText: {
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
  scrollView: {
    flexShrink: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.xl,
    paddingBottom: 36,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  sectionLabel: {
    letterSpacing: 1.0,
  },
  lanternRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lanternWhisper: {
    marginTop: 6,
    textAlign: 'center',
    fontSize: 12,
  },
  lanternItem: {
    alignItems: 'center',
    gap: 4,
  },
  lanternOrbWrap: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringsGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  ringCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  reflectionCard: {
    marginTop: spacing.sm,
  },
  reflectionBody: {
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  moodBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  syncCard: {
    marginTop: spacing.sm,
  },
  syncStack: {
    gap: spacing.sm,
  },
  syncStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 99,
  },
  syncActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  noticeBox: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1,
    gap: spacing.sm,
  },
  openBrowserBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    borderTopWidth: 1,
  },
});
