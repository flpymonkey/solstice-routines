import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Image,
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
import { soundEngine } from '../audio';
import { type ArtPackDefinition, useBrand } from '../brand';
import { CalmButton, GlassCard } from '../components/ui';
import { useArtPacks } from '../purchases';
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

export interface ArtPackGallerySheetProps {
  visible: boolean;
  onClose: () => void;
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

function CheckBadgeGlyph({ color }: { color: string }): React.ReactElement {
  return (
    <Svg width={13} height={13} viewBox="0 0 16 16" fill="none">
      <Path
        d="M3.5 8.2L6.6 11.2L12.5 5.2"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function SparkGlyph({ color }: { color: string }): React.ReactElement {
  return (
    <Svg width={14} height={14} viewBox="0 0 18 18" fill="none">
      <Path
        d="M9 2.2L10.6 7.4L15.8 9L10.6 10.6L9 15.8L7.4 10.6L2.2 9L7.4 7.4L9 2.2Z"
        fill={color}
        fillOpacity={0.22}
        stroke={color}
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ArtPackGallerySheet({
  visible,
  onClose,
}: ArtPackGallerySheetProps): React.ReactElement {
  const insets = useSafeAreaInsets();
  const brand = useBrand();
  const { theme } = useTheme();
  const { width, height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const isWideViewport = width >= 600;

  const {
    packs,
    activePackId,
    hasAllSeasonsPass,
    isNativeStoreAvailable,
    busyPackId,
    noticeMessage,
    isPackUnlocked,
    selectPack,
    unlockPack,
    unlockAllSeasonsPass,
    restorePurchases,
  } = useArtPacks();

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

  const renderPackCard = (pack: ArtPackDefinition): React.ReactElement => {
    const unlocked = isPackUnlocked(pack.id);
    const isActive = activePackId === pack.id;
    const isBusy = busyPackId === pack.id;

    return (
      <GlassCard
        key={pack.id}
        style={[
          styles.packCard,
          isActive && {
            borderColor: theme.colors.accentPrimary,
            borderWidth: 1.5,
          },
        ]}
      >
        {/* Top Row: Title + Free / Active / Price Badge */}
        <View style={styles.packHeader}>
          <View style={styles.packTitleWrap}>
            <Text
              style={[
                typography.titleMedium,
                { color: theme.colors.textPrimary },
              ]}
            >
              {pack.title}
            </Text>
            <Text
              style={[
                typography.caption,
                { color: theme.colors.textSecondary, marginTop: 2 },
              ]}
            >
              {pack.subtitle}
            </Text>
          </View>

          <View
            style={[
              styles.tierPill,
              {
                backgroundColor: isActive
                  ? theme.colors.accentPrimary
                  : unlocked
                    ? theme.colors.successSoft
                    : theme.colors.surfaceCardSubtle,
              },
            ]}
          >
            {isActive ? (
              <CheckBadgeGlyph color={theme.colors.textOnAccent} />
            ) : null}
            <Text
              style={[
                styles.tierPillText,
                {
                  color: isActive
                    ? theme.colors.textOnAccent
                    : unlocked
                      ? theme.colors.successBloom
                      : theme.colors.textSecondary,
                },
              ]}
            >
              {isActive
                ? 'Active'
                : pack.tier === 'free'
                  ? 'Free'
                  : unlocked
                    ? 'Owned'
                    : pack.available
                      ? pack.priceLabel.split(' · ')[0]
                      : 'Soon'}
            </Text>
          </View>
        </View>

        {/* Live 4-Painting Strip for available packs, or Painterly Swatch Preview for upcoming seasons */}
        {pack.available && pack.featuredSceneKeys.length > 0 ? (
          <View style={styles.previewStrip}>
            {pack.featuredSceneKeys.slice(0, 4).map((sceneKey) => {
              const media =
                pack.getSceneMedia?.(sceneKey) ?? brand.getSceneMedia(sceneKey);
              const descriptor = pack.scenes[sceneKey] ?? brand.scenes[sceneKey];
              return (
                <View
                  key={sceneKey}
                  style={[
                    styles.previewThumbWrap,
                    {
                      backgroundColor: pack.paletteSwatches[0],
                      borderColor: theme.colors.borderSubtle,
                    },
                  ]}
                >
                  <Image
                    source={media.posterSource}
                    resizeMode="cover"
                    style={styles.previewThumbImage}
                    accessibilityLabel={descriptor?.title ?? sceneKey}
                  />
                </View>
              );
            })}
          </View>
        ) : (
          <View style={styles.swatchRow}>
            {pack.paletteSwatches.map((hex, idx) => (
              <View
                key={`${pack.id}-swatch-${idx}`}
                style={[
                  styles.swatchBar,
                  {
                    backgroundColor: hex,
                    borderColor: theme.colors.borderSubtle,
                  },
                ]}
              />
            ))}
          </View>
        )}

        <Text
          style={[
            typography.caption,
            { color: theme.colors.textSecondary, lineHeight: 19 },
          ]}
        >
          {pack.description}
        </Text>

        {/* Action Row */}
        {pack.available ? (
          isActive ? (
            <View
              style={[
                styles.activeFooter,
                { backgroundColor: theme.colors.accentSoft },
              ]}
            >
              <Svg width={7} height={7} viewBox="0 0 8 8">
                <Circle cx={4} cy={4} r={4} fill={theme.colors.accentPrimary} />
              </Svg>
              <Text
                style={[
                  typography.caption,
                  { color: theme.colors.accentPrimary, fontWeight: '600' },
                ]}
              >
                Currently painting your routines
              </Text>
            </View>
          ) : unlocked ? (
            <CalmButton
              label={`Use ${pack.title}`}
              variant="secondary"
              size="sm"
              onPress={() => {
                void soundEngine.playSfx('habit_complete');
                selectPack(pack.id);
              }}
            />
          ) : (
            <CalmButton
              label={
                isBusy
                  ? 'Unlocking...'
                  : isNativeStoreAvailable
                    ? `Unlock · ${pack.priceLabel}`
                    : `Preview & Unlock · ${pack.priceLabel}`
              }
              variant="primary"
              size="sm"
              onPress={() => {
                void soundEngine.playSfx('habit_complete');
                void unlockPack(pack.id);
              }}
            />
          )
        ) : (
          <Text
            style={[
              typography.caption,
              {
                color: theme.colors.textMuted,
                fontStyle: 'italic',
              },
            ]}
          >
            {hasAllSeasonsPass
              ? 'Included automatically in your All-Seasons Pass upon release'
              : `${pack.priceLabel} · Included in All-Seasons Pass`}
          </Text>
        )}
      </GlassCard>
    );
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
          styles.backdrop,
          isWideViewport && styles.backdropCentered,
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFillObject}
          onPress={handleClose}
          accessibilityLabel="Close art pack gallery"
        />

        <Animated.View
          style={[
            styles.sheetContainer,
            isWideViewport && styles.sheetContainerWide,
            {
              backgroundColor: theme.colors.bgCanvas,
              borderColor: theme.colors.borderSubtle,
              maxHeight: Math.round(height * (isWideViewport ? 0.88 : 0.90)),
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
                Seasonal Art Packs
              </Text>
              <Text
                style={[
                  typography.caption,
                  { color: theme.colors.textSecondary, marginTop: 2 },
                ]}
              >
                Every feature is free forever · support {brand.meta.name} with living seasonal art
              </Text>
            </View>

            <Pressable
              onPress={handleClose}
              accessibilityRole="button"
              accessibilityLabel="Close art pack gallery"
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
            {noticeMessage ? (
              <View
                style={[
                  styles.noticePill,
                  {
                    backgroundColor: theme.colors.accentSoft,
                    borderColor: theme.colors.borderSubtle,
                  },
                ]}
              >
                <SparkGlyph color={theme.colors.accentPrimary} />
                <Text
                  style={[
                    typography.caption,
                    { color: theme.colors.textPrimary, flex: 1, lineHeight: 18 },
                  ]}
                >
                  {noticeMessage}
                </Text>
              </View>
            ) : null}

            {packs.map(renderPackCard)}

            {/* All-Seasons Pass Card */}
            <GlassCard
              style={[
                styles.passCard,
                {
                  backgroundColor: theme.colors.surfaceCardSubtle,
                  borderColor: theme.colors.borderStrong,
                },
              ]}
            >
              <View style={styles.passTitleRow}>
                <SparkGlyph color={theme.colors.accentPrimary} />
                <Text
                  style={[
                    typography.titleMedium,
                    { color: theme.colors.textPrimary, flex: 1 },
                  ]}
                >
                  {brand.allSeasonsPass.title}
                </Text>
              </View>
              <Text
                style={[
                  typography.caption,
                  { color: theme.colors.textSecondary, lineHeight: 19 },
                ]}
              >
                {brand.allSeasonsPass.subtitle}
              </Text>

              {hasAllSeasonsPass ? (
                <View
                  style={[
                    styles.activeFooter,
                    { backgroundColor: theme.colors.successSoft },
                  ]}
                >
                  <CheckBadgeGlyph color={theme.colors.successBloom} />
                  <Text
                    style={[
                      typography.caption,
                      { color: theme.colors.successBloom, fontWeight: '600' },
                    ]}
                  >
                    All-Seasons Pass active · thank you for supporting {brand.meta.name}
                  </Text>
                </View>
              ) : (
                <CalmButton
                  label={
                    busyPackId === brand.allSeasonsPass.id
                      ? 'Unlocking...'
                      : `Unlock All Seasons · ${brand.allSeasonsPass.priceLabel}`
                  }
                  variant="secondary"
                  size="sm"
                  onPress={() => {
                    void soundEngine.playSfx('ritual_complete');
                    void unlockAllSeasonsPass();
                  }}
                />
              )}
            </GlassCard>

            {/* Mandatory Apple Restore Purchases Footer */}
            <View style={styles.footerRow}>
              <Pressable
                onPress={() => {
                  void soundEngine.playSfx('tap_wood');
                  void restorePurchases();
                }}
                accessibilityRole="button"
                style={styles.restoreButton}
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
                  {busyPackId === 'restore'
                    ? 'Checking purchases...'
                    : 'Restore Purchases'}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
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
    maxWidth: 500,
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
    alignItems: 'flex-start',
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
  noticePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  packCard: {
    padding: spacing.cardPadding,
    gap: spacing.sm + 2,
  },
  packHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  packTitleWrap: {
    flex: 1,
  },
  tierPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  tierPillText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  previewStrip: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
  },
  previewThumbWrap: {
    flex: 1,
    aspectRatio: 0.72,
    borderRadius: radii.sm,
    overflow: 'hidden',
    borderWidth: 1,
  },
  previewThumbImage: {
    width: '100%',
    height: '100%',
  },
  swatchRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    height: 16,
  },
  swatchBar: {
    flex: 1,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  activeFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.sm,
  },
  passCard: {
    padding: spacing.cardPadding,
    gap: spacing.sm + 2,
  },
  passTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  footerRow: {
    alignItems: 'center',
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
  },
  restoreButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
});
