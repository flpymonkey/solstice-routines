import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Image,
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
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { soundEngine } from '../audio';
import { useBrand } from '../brand';
import { CalmButton, CalmSwitch, GlassCard } from '../components/ui';
import { useArtPacks } from '../purchases';
import { formatReminderTime, useReminders } from '../reminders';
import { useRoutines } from '../state/RoutineContext';
import { ROUTINE_PERIODS } from '../types/routine';
import {
  formatClockLabel,
  formatSelectionSummary,
  hasSelectedApps,
  useMorningShield,
} from '../shield';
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
import { ArtPackGallerySheet } from './ArtPackGallerySheet';

export interface SettingsSheetProps {
  visible: boolean;
  onClose: () => void;
}

const LOCK_START_PRESETS: ReadonlyArray<{ hour: number; minute: number }> = [
  { hour: 5, minute: 0 },
  { hour: 5, minute: 30 },
  { hour: 6, minute: 0 },
  { hour: 6, minute: 30 },
  { hour: 7, minute: 0 },
] as const;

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

function BellGlyph({ color }: { color: string }): React.ReactElement {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M6 16V11C6 7.7 8.7 5 12 5C15.3 5 18 7.7 18 11V16L19.5 17.5H4.5L6 16Z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <Path d="M10 19.5C10.4 20.4 11.1 21 12 21C12.9 21 13.6 20.4 14 19.5" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
    </Svg>
  );
}

function ShieldLockGlyph({ color }: { color: string }): React.ReactElement {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 3L19 6.2V11.6C19 16.2 16 19.8 12 21.2C8 19.8 5 16.2 5 11.6V6.2L12 3Z"
        fill={color}
        fillOpacity={0.14}
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <Rect
        x={9.2}
        y={11.5}
        width={5.6}
        height={4.4}
        rx={1.2}
        stroke={color}
        strokeWidth={1.6}
      />
      <Path
        d="M10.4 11.5V10.1C10.4 9.2 11.1 8.5 12 8.5C12.9 8.5 13.6 9.2 13.6 10.1V11.5"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function ChevronRightGlyph({ color }: { color: string }): React.ReactElement {
  return (
    <Svg width={16} height={16} viewBox="0 0 18 18" fill="none">
      <Path
        d="M6.8 4.4L11.4 9L6.8 13.6"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function StatusDot({ color }: { color: string }): React.ReactElement {
  return (
    <Svg width={8} height={8} viewBox="0 0 8 8">
      <Circle cx={4} cy={4} r={4} fill={color} />
    </Svg>
  );
}

export function SettingsSheet({
  visible,
  onClose,
}: SettingsSheetProps): React.ReactElement {
  const insets = useSafeAreaInsets();
  const brand = useBrand();
  const { theme } = useTheme();
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const isWideViewport = width >= 600;

  const [galleryVisible, setGalleryVisible] = useState<boolean>(false);

  const { activePack, getPackPreviewMedia } = useArtPacks();
  const activeThumbKey =
    activePack.featuredSceneKeys[0] ?? brand.iconKeys[0] ?? 'sun';
  const activeThumbMedia = getPackPreviewMedia(activePack.id, activeThumbKey);

  const {
    isNativeSupported,
    authState,
    settings,
    isMorningCompleteToday,
    isCurrentlyLocked,
    statusMessage,
    openAppPicker,
    requestPermission,
    setEnabled,
    setLockStartTime,
    emergencyUnlockToday,
    relockForMorning,
  } = useMorningShield();

  const copy = brand.copy.morningShield;
  const reminders = useReminders();
  const reminderCopy = brand.copy.reminders;
  const { routines } = useRoutines();
  const hasApps = hasSelectedApps(settings.selectionSummary);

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

  const handleClose = (): void => {
    void soundEngine.playSfx('tap_wood');
    onClose();
  };

  const handleToggleShield = (next: boolean): void => {
    void soundEngine.playSfx('tap_wood');
    void setEnabled(next);
  };

  const statusDescriptor = (() => {
    if (!settings.enabled) {
      return {
        dotColor: theme.colors.textMuted,
        label: 'Off · other apps remain accessible in the morning',
      };
    }
    if (!isNativeSupported) {
      return {
        dotColor: theme.colors.accentPrimary,
        label: 'Ready for iOS mobile build · activates automatically on iPhone',
      };
    }
    if (authState !== 'approved') {
      return {
        dotColor: theme.colors.accentWarm,
        label: 'Screen Time permission needed on this iPhone',
      };
    }
    if (!hasApps) {
      return {
        dotColor: theme.colors.accentWarm,
        label: 'Choose at least one app or category to pause each morning',
      };
    }
    if (isCurrentlyLocked) {
      return {
        dotColor: theme.colors.accentPrimary,
        label: copy.lockedStatusLabel,
      };
    }
    if (isMorningCompleteToday) {
      return {
        dotColor: theme.colors.successBloom,
        label: copy.unlockedStatusLabel,
      };
    }
    return {
      dotColor: theme.colors.successBloom,
      label: `${copy.scheduledStatusLabel} at ${formatClockLabel(
        settings.lockStartHour,
        settings.lockStartMinute
      )}`,
    };
  })();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.backdrop,
          isWideViewport && styles.backdropCentered,
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFillObject}
          onPress={handleClose}
          accessibilityLabel="Close settings"
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            isWideViewport && styles.sheetContainerWide,
            {
              backgroundColor: theme.colors.bgCanvas,
              borderColor: theme.colors.borderSubtle,
              maxHeight: Math.round(height * (isWideViewport ? 0.86 : 0.88)),
              paddingBottom: isWideViewport
                ? spacing.lg
                : Math.max(spacing.lg, insets.bottom + 12),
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
                  styles.handleBar,
                  { backgroundColor: theme.colors.borderStrong },
                ]}
              />
            </View>
          ) : null}

          <View style={styles.headerRow}>
            <View style={styles.headerCopy}>
              <Text
                style={[
                  typography.titleLarge,
                  { color: theme.colors.textPrimary },
                ]}
              >
                {copy.settingsTitle}
              </Text>
              <Text
                style={[
                  typography.caption,
                  { color: theme.colors.textSecondary, marginTop: 2 },
                ]}
              >
                {copy.settingsSubtitle}
              </Text>
            </View>

            <Pressable
              onPress={handleClose}
              accessibilityRole="button"
              accessibilityLabel="Close settings"
              hitSlop={10}
              style={[
                styles.closeButton,
                {
                  backgroundColor: theme.colors.surfaceCard,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
            >
              <CloseIcon color={theme.colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Seasonal Art Packs Entry Card */}
            <Pressable
              onPress={() => {
                void soundEngine.playSfx('tap_wood');
                setGalleryVisible(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Browse seasonal art packs"
              style={({ pressed }) => [
                {
                  opacity: pressed ? 0.92 : 1,
                  transform: [{ scale: pressed ? 0.99 : 1 }],
                },
              ]}
            >
              <GlassCard style={styles.artPackRowCard}>
                <View
                  style={[
                    styles.artPackThumb,
                    {
                      backgroundColor: activePack.paletteSwatches[0],
                      borderColor: theme.colors.borderSubtle,
                    },
                  ]}
                >
                  <Image
                    source={activeThumbMedia.posterSource}
                    resizeMode="cover"
                    style={styles.artPackThumbImage}
                  />
                </View>

                <View style={styles.artPackCopy}>
                  <Text
                    style={[
                      styles.artPackEyebrow,
                      { color: theme.colors.accentPrimary },
                    ]}
                  >
                    ATMOSPHERE & ART PACKS
                  </Text>
                  <Text
                    style={[
                      typography.titleMedium,
                      { color: theme.colors.textPrimary, marginTop: 2 },
                    ]}
                  >
                    {activePack.title}
                  </Text>
                  <Text
                    style={[
                      typography.caption,
                      { color: theme.colors.textSecondary, marginTop: 2 },
                    ]}
                  >
                    Explore seasonal living paintings
                  </Text>
                </View>

                <ChevronRightGlyph color={theme.colors.textMuted} />
              </GlassCard>
            </Pressable>

            {/* Daily Reminders Card */}
            <GlassCard style={styles.sectionCard}>
              <View style={styles.toggleRow}>
                <View style={[styles.iconTile, { backgroundColor: theme.colors.accentSoft }]}>
                  <BellGlyph color={theme.colors.accentPrimary} />
                </View>
                <View style={styles.toggleCopy}>
                  <Text style={[typography.titleMedium, { color: theme.colors.textPrimary }]}>
                    {reminderCopy.settingsTitle}
                  </Text>
                  <Text
                    style={[
                      typography.caption,
                      { color: theme.colors.textSecondary, marginTop: 4, lineHeight: 18 },
                    ]}
                  >
                    {reminderCopy.settingsDescription}
                  </Text>
                </View>
                <CalmSwitch
                  value={reminders.prefs.enabled}
                  onValueChange={(next) => {
                    void soundEngine.playSfx('tap_wood');
                    reminders.setEnabled(next);
                  }}
                  accessibilityLabel={reminderCopy.settingsTitle}
                />
              </View>

              {reminders.prefs.enabled ? (
                <>
                  <View style={styles.reminderChipRow}>
                    {ROUTINE_PERIODS.map((p) => {
                      const on = reminders.prefs.periods[p];
                      return (
                        <Pressable
                          key={p}
                          onPress={() => {
                            void soundEngine.playSfx('tap_wood');
                            reminders.togglePeriod(p);
                          }}
                          accessibilityRole="switch"
                          accessibilityState={{ checked: on }}
                          accessibilityLabel={`${brand.copy.periodLabels[p]} reminder at ${formatReminderTime(routines[p].reminderTime)}`}
                          style={({ pressed }) => [
                            styles.reminderChip,
                            {
                              backgroundColor: on ? theme.colors.accentSoft : 'transparent',
                              borderColor: on ? theme.colors.accentPrimary : theme.colors.borderSubtle,
                              opacity: pressed ? 0.85 : 1,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              typography.caption,
                              { color: on ? theme.colors.textPrimary : theme.colors.textMuted, fontWeight: '600' },
                            ]}
                          >
                            {brand.copy.periodLabels[p]}
                          </Text>
                          <Text
                            style={[
                              typography.caption,
                              { color: on ? theme.colors.accentPrimary : theme.colors.textMuted, fontSize: 11 },
                            ]}
                          >
                            {formatReminderTime(routines[p].reminderTime)}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  {reminders.supported && reminders.permission === 'default' ? (
                    <View style={styles.controlsStack}>
                      <CalmButton
                        label={reminderCopy.allowCta}
                        variant="secondary"
                        onPress={() => reminders.promptFromGesture(true)}
                      />
                    </View>
                  ) : null}
                  {reminders.permission === 'denied' ? (
                    <Text style={[typography.caption, styles.reminderHelp, { color: theme.colors.textSecondary }]}>
                      {reminderCopy.deniedHelp}
                    </Text>
                  ) : null}
                  {reminders.permission === 'provisional' ? (
                    <Text style={[typography.caption, styles.reminderHelp, { color: theme.colors.textSecondary }]}>
                      {reminderCopy.quietHelp}
                    </Text>
                  ) : null}
                </>
              ) : null}
            </GlassCard>

            {/* Morning App Lock (iOS Screen Time) Card */}
            <GlassCard style={styles.sectionCard}>
              <View style={styles.toggleRow}>
                <View
                  style={[
                    styles.iconTile,
                    { backgroundColor: theme.colors.accentSoft },
                  ]}
                >
                  <ShieldLockGlyph color={theme.colors.accentPrimary} />
                </View>

                <View style={styles.toggleCopy}>
                  <View style={styles.titleBadgeRow}>
                    <Text
                      style={[
                        typography.titleMedium,
                        { color: theme.colors.textPrimary },
                      ]}
                    >
                      {copy.toggleTitle}
                    </Text>
                    <View
                      style={[
                        styles.iosBadge,
                        { backgroundColor: theme.colors.surfaceCardSubtle },
                      ]}
                    >
                      <Text
                        style={[
                          styles.iosBadgeText,
                          { color: theme.colors.textSecondary },
                        ]}
                      >
                        iOS
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={[
                      typography.caption,
                      {
                        color: theme.colors.textSecondary,
                        marginTop: 4,
                        lineHeight: 18,
                      },
                    ]}
                  >
                    {copy.toggleDescription}
                  </Text>
                </View>

                <CalmSwitch
                  value={settings.enabled}
                  onValueChange={handleToggleShield}
                  accessibilityLabel={copy.toggleTitle}
                />
              </View>

              <View
                style={[
                  styles.statusBanner,
                  {
                    backgroundColor: theme.colors.surfaceCardSubtle,
                    borderColor: theme.colors.borderSubtle,
                  },
                ]}
              >
                <StatusDot color={statusDescriptor.dotColor} />
                <Text
                  style={[
                    typography.caption,
                    { color: theme.colors.textPrimary, flex: 1 },
                  ]}
                >
                  {statusDescriptor.label}
                </Text>
              </View>

              {statusMessage ? (
                <View
                  style={[
                    styles.noticeBox,
                    {
                      backgroundColor: theme.colors.dangerSoft,
                      borderColor: theme.colors.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={[
                      typography.caption,
                      { color: theme.colors.dangerText, lineHeight: 18 },
                    ]}
                  >
                    {statusMessage}
                  </Text>
                </View>
              ) : null}

              {settings.enabled ? (
                <View style={styles.controlsStack}>
                  {isNativeSupported ? (
                    <>
                      {authState !== 'approved' ? (
                        <CalmButton
                          label={copy.grantAccessCta}
                          variant="primary"
                          onPress={() => {
                            void requestPermission();
                          }}
                        />
                      ) : (
                        <View style={styles.selectionBlock}>
                          <View style={styles.selectionHeader}>
                            <Text
                              style={[
                                typography.labelMedium,
                                { color: theme.colors.textSecondary },
                              ]}
                            >
                              BLOCKED APPS
                            </Text>
                            <Text
                              style={[
                                typography.caption,
                                { color: theme.colors.textMuted },
                              ]}
                            >
                              {formatSelectionSummary(settings.selectionSummary)}
                            </Text>
                          </View>

                          <CalmButton
                            label={hasApps ? copy.changeAppsCta : copy.chooseAppsCta}
                            variant={hasApps ? 'secondary' : 'primary'}
                            onPress={() => {
                              void openAppPicker();
                            }}
                          />
                        </View>
                      )}
                    </>
                  ) : (
                    <View
                      style={[
                        styles.infoNote,
                        {
                          backgroundColor: theme.colors.surfaceCard,
                          borderColor: theme.colors.borderSubtle,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          typography.caption,
                          { color: theme.colors.textSecondary, lineHeight: 18 },
                        ]}
                      >
                        {Platform.OS === 'ios'
                          ? `Install a custom iOS build of ${brand.meta.name} (iOS 16+ on a physical iPhone with Apple Screen Time enabled) to select and lock other apps.`
                          : `Available on the ${brand.meta.name} iOS mobile app. Uses Apple Screen Time on iPhone (iOS 16+) to pause chosen apps until your morning steps are complete.`}
                      </Text>
                    </View>
                  )}

                  <View style={styles.timeSection}>
                    <Text
                      style={[
                        typography.labelMedium,
                        { color: theme.colors.textSecondary },
                      ]}
                    >
                      DAILY LOCK STARTS AT
                    </Text>
                    <View style={styles.chipRow}>
                      {LOCK_START_PRESETS.map((preset) => {
                        const isSelected =
                          settings.lockStartHour === preset.hour &&
                          settings.lockStartMinute === preset.minute;
                        const label = formatClockLabel(preset.hour, preset.minute);
                        return (
                          <Pressable
                            key={label}
                            onPress={() => {
                              void soundEngine.playSfx('tap_wood');
                              void setLockStartTime(preset.hour, preset.minute);
                            }}
                            accessibilityRole="button"
                            accessibilityState={{ selected: isSelected }}
                            style={[
                              styles.timeChip,
                              {
                                backgroundColor: isSelected
                                  ? theme.colors.accentPrimary
                                  : theme.colors.surfaceCard,
                                borderColor: isSelected
                                  ? theme.colors.accentPrimary
                                  : theme.colors.borderSubtle,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                typography.caption,
                                {
                                  color: isSelected
                                    ? theme.colors.textOnAccent
                                    : theme.colors.textPrimary,
                                  fontWeight: isSelected ? '700' : '500',
                                },
                              ]}
                            >
                              {label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                    <Text
                      style={[
                        typography.caption,
                        { color: theme.colors.textMuted, lineHeight: 17 },
                      ]}
                    >
                      Unlocks automatically the moment you finish your morning steps
                      (with a {formatClockLabel(settings.unlockFallbackHour, 0)} safety
                      release).
                    </Text>
                  </View>

                  {isNativeSupported && isCurrentlyLocked ? (
                    <Pressable
                      onPress={() => {
                        void soundEngine.playSfx('tap_wood');
                        emergencyUnlockToday();
                      }}
                      style={styles.escapeHatch}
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
                        Need urgent access? Unlock apps for today
                      </Text>
                    </Pressable>
                  ) : null}

                  {isNativeSupported &&
                  authState === 'approved' &&
                  hasApps &&
                  !isCurrentlyLocked &&
                  !isMorningCompleteToday ? (
                    <Pressable
                      onPress={() => {
                        void soundEngine.playSfx('tap_wood');
                        relockForMorning();
                      }}
                      style={styles.escapeHatch}
                      accessibilityRole="button"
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
                        Pause chosen apps now
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </GlassCard>

            <View style={styles.footerInfo}>
              <Text
                style={[
                  typography.caption,
                  { color: theme.colors.textMuted, textAlign: 'center' },
                ]}
              >
                {brand.meta.name} · {brand.meta.tagline}
              </Text>
            </View>
          </ScrollView>
        </Animated.View>
      </View>

      <ArtPackGallerySheet
        visible={galleryVisible}
        onClose={() => setGalleryVisible(false)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  reminderChipRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  reminderChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    gap: 2,
  },
  reminderHelp: {
    marginTop: 10,
    lineHeight: 18,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(14, 14, 24, 0.44)',
    justifyContent: 'flex-end',
  },
  backdropCentered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  sheetContainer: {
    width: '100%',
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    borderWidth: 1,
    paddingHorizontal: spacing.screenPadding,
    paddingTop: spacing.sm,
  },
  sheetContainerWide: {
    maxWidth: 480,
    borderRadius: radii.sheet,
    paddingTop: spacing.lg,
  },
  handleRow: {
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  handleBar: {
    width: 38,
    height: 4,
    borderRadius: radii.pill,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  headerCopy: {
    flex: 1,
    paddingRight: spacing.md,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  artPackRowCard: {
    padding: spacing.md + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  artPackThumb: {
    width: 48,
    height: 60,
    borderRadius: radii.sm,
    overflow: 'hidden',
    borderWidth: 1,
  },
  artPackThumbImage: {
    width: '100%',
    height: '100%',
  },
  artPackCopy: {
    flex: 1,
  },
  artPackEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  sectionCard: {
    padding: spacing.cardPadding,
    gap: spacing.md,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: radii.icon,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  toggleCopy: {
    flex: 1,
  },
  titleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexWrap: 'wrap',
  },
  iosBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  iosBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  noticeBox: {
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  controlsStack: {
    gap: spacing.md,
  },
  selectionBlock: {
    gap: spacing.sm,
  },
  selectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  infoNote: {
    padding: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  timeSection: {
    gap: spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  timeChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  escapeHatch: {
    alignSelf: 'center',
    paddingVertical: 4,
  },
  footerInfo: {
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
  },
});
