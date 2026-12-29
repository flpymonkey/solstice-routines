import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import {
  soundEngine,
  useSoundEngine,
  type AmbientPeriod,
  type SfxName,
} from '../audio';
import { AmbientIcon } from '../components/art';
import { CalmButton, CalmSwitch, GlassCard } from '../components/ui';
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

export interface SoundscapeSheetProps {
  visible: boolean;
  onClose: () => void;
}

interface SoundscapeOption {
  id: AmbientPeriod | 'off';
  title: string;
  description: string;
  badge: string;
}

const SOUNDSCAPE_OPTIONS: readonly SoundscapeOption[] = [
  {
    id: 'morning',
    title: 'Dawn Chorus',
    description: 'Warm sunlit breeze and gentle morning birdsong',
    badge: 'Morning',
  },
  {
    id: 'afternoon',
    title: 'Sunlit Meadow',
    description: 'Open sky air and soft rustling leaves',
    badge: 'Afternoon',
  },
  {
    id: 'evening',
    title: 'Velvet Twilight',
    description: 'Deep harmonic calm for evening rest',
    badge: 'Evening',
  },
  {
    id: 'off',
    title: 'Silence',
    description: 'Pure quiet stillness with no ambient audio',
    badge: 'Quiet',
  },
] as const;

const VOLUME_PRESETS: ReadonlyArray<{ label: string; value: number }> = [
  { label: 'Soft', value: 0.25 },
  { label: 'Medium', value: 0.48 },
  { label: 'Lush', value: 0.72 },
] as const;

const SFX_PREVIEWS: ReadonlyArray<{ name: SfxName; label: string }> = [
  { name: 'tap_wood', label: 'Wood Tap' },
  { name: 'habit_complete', label: 'Habit Chime' },
  { name: 'ritual_start', label: 'Singing Bowl' },
  { name: 'step_transition', label: 'Water Glide' },
  { name: 'ritual_complete', label: 'Bloom Harp' },
  { name: 'gentle_undo', label: 'Gentle Undo' },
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


function NoteIcon({ color }: { color: string }): React.ReactElement {
  return (
    <Svg width={15} height={15} viewBox="0 0 18 18" fill="none">
      <Path
        d="M7.5 13V4.8L14.2 3.5V11.5"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx={5.6} cy={13.2} r={2} stroke={color} strokeWidth={1.5} />
      <Circle cx={12.3} cy={11.7} r={2} stroke={color} strokeWidth={1.5} />
    </Svg>
  );
}

export function SoundscapeSheet({
  visible,
  onClose,
}: SoundscapeSheetProps): React.ReactElement {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const audio = useSoundEngine();
  const isWideViewport = width >= 600;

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

  const selectedAmbient: AmbientPeriod | 'off' = audio.ambientActive
    ? audio.ambientPeriod
    : 'off';

  const handleSelectAmbient = (choice: AmbientPeriod | 'off'): void => {
    void soundEngine.playSfx('tap_wood');
    if (choice === 'off') {
      void soundEngine.setAmbient(audio.ambientPeriod, false);
    } else {
      void soundEngine.setAmbient(choice, true);
    }
  };

  const handleSelectVolume = (vol: number): void => {
    soundEngine.setAmbientVolume(vol);
    void soundEngine.playSfx('tap_wood');
  };

  const handleToggleChimes = (enabled: boolean): void => {
    soundEngine.setSfxEnabled(enabled);
    if (enabled) {
      void soundEngine.playSfx('habit_complete');
    }
  };

  const handlePreviewSfx = (name: SfxName): void => {
    void soundEngine.playSfx(name, { forcePreview: true });
  };

  const handleCloseWithTap = (): void => {
    void soundEngine.playSfx('tap_wood');
    onClose();
  };

  const activeVolumePreset = VOLUME_PRESETS.reduce((closest, candidate) =>
    Math.abs(candidate.value - audio.ambientVolume) <
    Math.abs(closest.value - audio.ambientVolume)
      ? candidate
      : closest
  );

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
          accessibilityLabel="Close soundscape sheet"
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
                Soundscape
              </Text>
              <Text
                style={[
                  typography.bodyRegular,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Gentle acoustic ambience and tactile chimes
              </Text>
            </View>
            <Pressable
              onPress={handleCloseWithTap}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Close soundscape settings"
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
            <Text
              style={[
                typography.caption,
                styles.sectionLabel,
                { color: theme.colors.textMuted },
              ]}
            >
              AMBIENT ATMOSPHERE
            </Text>

            <View style={styles.optionList}>
              {SOUNDSCAPE_OPTIONS.map((option) => {
                const isSelected = selectedAmbient === option.id;
                return (
                  <Pressable
                    key={option.id}
                    onPress={() => handleSelectAmbient(option.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    style={({ pressed }) => [
                      styles.optionCard,
                      {
                        backgroundColor: isSelected
                          ? theme.colors.accentSoft
                          : theme.colors.surfaceCard,
                        borderColor: isSelected
                          ? theme.colors.accentPrimary
                          : theme.colors.borderSubtle,
                        opacity: pressed ? 0.9 : 1,
                        transform: [{ scale: pressed ? 0.98 : 1 }],
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.optionIconCircle,
                        {
                          backgroundColor: isSelected
                            ? theme.colors.accentPrimary
                            : theme.colors.surfaceCardSubtle,
                        },
                      ]}
                    >
                      <AmbientIcon
                        name={option.id}
                        size={20}
                        color={
                          isSelected
                            ? theme.colors.textOnAccent
                            : theme.colors.accentPrimary
                        }
                      />
                    </View>

                    <View style={styles.optionBody}>
                      <View style={styles.optionTitleRow}>
                        <Text
                          style={[
                            typography.bodyStrong,
                            { color: theme.colors.textPrimary },
                          ]}
                        >
                          {option.title}
                        </Text>
                        {isSelected && option.id !== 'off' ? (
                          <View
                            style={[
                              styles.playingBadge,
                              { backgroundColor: theme.colors.accentPrimary },
                            ]}
                          >
                            <Text
                              style={[
                                typography.caption,
                                {
                                  color: theme.colors.textOnAccent,
                                  fontSize: 11,
                                },
                              ]}
                            >
                              Playing
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text
                        style={[
                          typography.caption,
                          { color: theme.colors.textSecondary },
                        ]}
                      >
                        {option.description}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            {audio.ambientActive ? (
              <GlassCard
                variant="subtle"
                padding={spacing.md}
                radius={radii.md}
                elevated={false}
                style={styles.volumeCard}
              >
                <View style={styles.volumeHeader}>
                  <Text
                    style={[
                      typography.labelMedium,
                      { color: theme.colors.textPrimary },
                    ]}
                  >
                    Ambience Level
                  </Text>
                  <Text
                    style={[
                      typography.caption,
                      { color: theme.colors.textMuted },
                    ]}
                  >
                    {activeVolumePreset.label}
                  </Text>
                </View>

                <View style={styles.volumeRow}>
                  {VOLUME_PRESETS.map((preset) => {
                    const active = activeVolumePreset.label === preset.label;
                    return (
                      <Pressable
                        key={preset.label}
                        onPress={() => handleSelectVolume(preset.value)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        style={({ pressed }) => [
                          styles.volumePill,
                          {
                            backgroundColor: active
                              ? theme.colors.accentPrimary
                              : theme.colors.surfaceCard,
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
                          {preset.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </GlassCard>
            ) : null}

            <GlassCard
              variant="solid"
              padding={spacing.md}
              radius={radii.md}
              elevated={false}
              style={styles.chimesCard}
            >
              <View style={styles.chimesRow}>
                <View style={styles.chimesText}>
                  <Text
                    style={[
                      typography.bodyStrong,
                      { color: theme.colors.textPrimary },
                    ]}
                  >
                    Interactive Chimes
                  </Text>
                  <Text
                    style={[
                      typography.caption,
                      { color: theme.colors.textSecondary },
                    ]}
                  >
                    Warm acoustic notes when checking off habits
                  </Text>
                </View>
                <CalmSwitch
                  value={audio.sfxEnabled}
                  onValueChange={handleToggleChimes}
                  accessibilityLabel="Toggle interactive chimes"
                />
              </View>
            </GlassCard>

            <Text
              style={[
                typography.caption,
                styles.sectionLabel,
                { color: theme.colors.textMuted, marginTop: spacing.lg },
              ]}
            >
              SOUND PALETTE PREVIEW
            </Text>

            <View style={styles.previewWrap}>
              {SFX_PREVIEWS.map((item) => (
                <Pressable
                  key={item.name}
                  onPress={() => handlePreviewSfx(item.name)}
                  accessibilityRole="button"
                  accessibilityLabel={`Preview ${item.label}`}
                  style={({ pressed }) => [
                    styles.previewChip,
                    {
                      backgroundColor: theme.colors.surfaceCard,
                      borderColor: theme.colors.borderSubtle,
                      opacity: pressed ? 0.86 : 1,
                      transform: [{ scale: pressed ? 0.97 : 1 }],
                    },
                  ]}
                >
                  <NoteIcon color={theme.colors.accentPrimary} />
                  <Text
                    style={[
                      typography.labelMedium,
                      { color: theme.colors.textPrimary },
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              ))}
            </View>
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
              label="Done"
              onPress={handleCloseWithTap}
              variant="primary"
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
  sectionLabel: {
    letterSpacing: 1.1,
    marginBottom: spacing.sm,
  },
  optionList: {
    gap: 8,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    gap: spacing.md,
  },
  optionIconCircle: {
    width: 40,
    height: 40,
    borderRadius: radii.icon,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionBody: {
    flex: 1,
    gap: 2,
  },
  optionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  playingBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  volumeCard: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  volumeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  volumeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  volumePill: {
    flex: 1,
    minHeight: 38,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chimesCard: {
    marginTop: spacing.md,
  },
  chimesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  chimesText: {
    flex: 1,
    gap: 2,
  },
  previewWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  previewChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
    borderTopWidth: 1,
  },
});
