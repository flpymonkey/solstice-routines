import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ImageStyle,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Path } from 'react-native-svg';
import { useBrand } from '../../brand';
import { useArtPacks } from '../../purchases';
import { useTheme } from '../../theme/ThemeContext';
import {
  MOTION,
  springBloom,
  springGentle,
  springTactile,
  triggerHaptic,
  USE_NATIVE_DRIVER,
  useReducedMotion,
} from '../../theme/motion';
import { fontFamily, radii, spacing, typography } from '../../theme/tokens';
import type { ScripturePassage } from '../../types/routine';
import { HabitIcon, type HabitIconKey } from '../art/HabitIcon';
import { SparkleBurst } from '../motion/SparkleBurst';

export interface HabitCardProps {
  title: string;
  cue?: string;
  durationMinutes: number;
  icon: HabitIconKey;
  scripture?: ScripturePassage;
  completed?: boolean;
  onPress?: () => void;
  onToggleComplete?: () => void;
  /** Enables serene customize controls on a clean bottom action bar */
  editMode?: boolean;
  /** Shows a whisper-soft painterly poster peek on the right edge (default true when not editing) */
  showArtPeek?: boolean;
  onEdit?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onDelete?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  style?: StyleProp<ViewStyle>;
}

const CHECK_PATH_LENGTH = 16;

type WebMaskedImageStyle = ImageStyle & {
  maskImage?: string;
  WebkitMaskImage?: string;
};

const WEB_ART_MASK: WebMaskedImageStyle =
  Platform.OS === 'web'
    ? {
        maskImage:
          'linear-gradient(to right, transparent 0%, transparent 26%, rgba(0,0,0,0.22) 48%, rgba(0,0,0,0.78) 76%, black 100%)',
        WebkitMaskImage:
          'linear-gradient(to right, transparent 0%, transparent 26%, rgba(0,0,0,0.22) 48%, rgba(0,0,0,0.78) 76%, black 100%)',
      }
    : {};

function CheckGlyph({
  color,
  drawProgress,
}: {
  color: string;
  drawProgress: number;
}): React.ReactElement {
  const clamped = Math.max(0, Math.min(1, drawProgress));
  const dashOffset = CHECK_PATH_LENGTH * (1 - clamped);
  return (
    <Svg width={15} height={15} viewBox="0 0 18 18" fill="none">
      <Path
        d="M4.2 9.4L7.4 12.6L14 5.8"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={`${CHECK_PATH_LENGTH} ${CHECK_PATH_LENGTH}`}
        strokeDashoffset={dashOffset}
      />
    </Svg>
  );
}

function ChevronUpGlyph({ color }: { color: string }): React.ReactElement {
  return (
    <Svg width={15} height={15} viewBox="0 0 18 18" fill="none">
      <Path
        d="M4.8 11.2L9 7L13.2 11.2"
        stroke={color}
        strokeWidth={1.85}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function ChevronDownGlyph({ color }: { color: string }): React.ReactElement {
  return (
    <Svg width={15} height={15} viewBox="0 0 18 18" fill="none">
      <Path
        d="M4.8 7L9 11.2L13.2 7"
        stroke={color}
        strokeWidth={1.85}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function EditPencilGlyph({ color }: { color: string }): React.ReactElement {
  return (
    <Svg width={14} height={14} viewBox="0 0 18 18" fill="none">
      <Path
        d="M12.2 3.8L14.2 5.8L6.6 13.4L4 14L4.6 11.4L12.2 3.8Z"
        stroke={color}
        strokeWidth={1.65}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

function CloseGlyph({ color }: { color: string }): React.ReactElement {
  return (
    <Svg width={13} height={13} viewBox="0 0 18 18" fill="none">
      <Path
        d="M5 5L13 13M13 5L5 13"
        stroke={color}
        strokeWidth={1.85}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function HabitCard({
  title,
  cue,
  durationMinutes,
  icon,
  scripture,
  completed = false,
  onPress,
  onToggleComplete,
  editMode = false,
  showArtPeek = true,
  onEdit,
  onMoveUp,
  onMoveDown,
  onDelete,
  canMoveUp = true,
  canMoveDown = true,
  style,
}: HabitCardProps): React.ReactElement {
  const brand = useBrand();
  const { getEffectiveSceneMedia } = useArtPacks();
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const sceneMedia = useMemo(
    () => getEffectiveSceneMedia(icon),
    [getEffectiveSceneMedia, icon]
  );

  const cardScale = useRef(new Animated.Value(1)).current;
  const cardLift = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(1)).current;
  const rippleScale = useRef(new Animated.Value(0.8)).current;
  const rippleOpacity = useRef(new Animated.Value(0)).current;
  const checkDrawAnim = useRef(new Animated.Value(completed ? 1 : 0)).current;
  const [checkDraw, setCheckDraw] = useState<number>(completed ? 1 : 0);
  const [burstKey, setBurstKey] = useState<number>(0);

  const prevCompleted = useRef(completed);
  const userToggledRef = useRef(false);

  useEffect(() => {
    const listenerId = checkDrawAnim.addListener(({ value }) => {
      setCheckDraw(value);
    });
    return () => {
      checkDrawAnim.removeListener(listenerId);
    };
  }, [checkDrawAnim]);

  useEffect(() => {
    const wasUserToggle = userToggledRef.current;
    userToggledRef.current = false;

    let activeAnim: Animated.CompositeAnimation | null = null;

    if (completed && !prevCompleted.current) {
      if (!wasUserToggle || reducedMotion) {
        checkDrawAnim.setValue(1);
        checkScale.setValue(1);
        rippleOpacity.setValue(0);
        prevCompleted.current = completed;
        return;
      }

      triggerHaptic('check');
      setBurstKey((k) => k + 1);

      checkScale.setValue(0.76);
      rippleScale.setValue(0.82);
      rippleOpacity.setValue(0.62);
      checkDrawAnim.setValue(0);

      activeAnim = Animated.parallel([
        // Check orb springBloom pop
        Animated.spring(checkScale, {
          toValue: 1,
          ...springBloom,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        // Radial shimmer ripple
        Animated.timing(rippleScale, {
          toValue: 1.95,
          duration: MOTION.durations.rippleExpand,
          easing: MOTION.easing.calm,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        Animated.timing(rippleOpacity, {
          toValue: 0,
          duration: MOTION.durations.rippleExpand,
          easing: MOTION.easing.calm,
          useNativeDriver: USE_NATIVE_DRIVER,
        }),
        // Subtle joyful card elevation breath
        Animated.sequence([
          Animated.parallel([
            Animated.spring(cardScale, {
              toValue: 1.014,
              ...springGentle,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.spring(cardLift, {
              toValue: -2,
              ...springGentle,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]),
          Animated.parallel([
            Animated.spring(cardScale, {
              toValue: 1,
              ...springGentle,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
            Animated.spring(cardLift, {
              toValue: 0,
              ...springGentle,
              useNativeDriver: USE_NATIVE_DRIVER,
            }),
          ]),
        ]),
        // Crisp SVG checkmark stroke-draw
        Animated.sequence([
          Animated.delay(25),
          Animated.timing(checkDrawAnim, {
            toValue: 1,
            duration: MOTION.durations.checkDraw,
            easing: MOTION.easing.calm,
            useNativeDriver: false,
          }),
        ]),
      ]);
      activeAnim.start();
    } else if (!completed && prevCompleted.current) {
      checkDrawAnim.setValue(0);
      rippleOpacity.setValue(0);
      if (wasUserToggle) {
        triggerHaptic('soft');
        if (!reducedMotion) {
          checkScale.setValue(0.92);
          activeAnim = Animated.spring(checkScale, {
            toValue: 1,
            ...springTactile,
            useNativeDriver: USE_NATIVE_DRIVER,
          });
          activeAnim.start();
        }
      }
    }

    prevCompleted.current = completed;

    return () => {
      activeAnim?.stop();
    };
  }, [
    completed,
    reducedMotion,
    checkScale,
    rippleScale,
    rippleOpacity,
    cardScale,
    cardLift,
    checkDrawAnim,
  ]);

  const handleCardPressIn = (): void => {
    if (reducedMotion || (!onPress && !(editMode && onEdit))) return;
    Animated.spring(cardScale, {
      toValue: 0.985,
      ...springTactile,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const handleCardPressOut = (): void => {
    if (reducedMotion) return;
    Animated.spring(cardScale, {
      toValue: 1,
      ...springTactile,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const handlePrimaryPress = (): void => {
    if (editMode && onEdit) {
      onEdit();
      return;
    }
    onPress?.();
  };

  const handleCheckPress = (): void => {
    userToggledRef.current = true;
    onToggleComplete?.();
  };

  const isCompletedRow = completed && !editMode;
  const hasEditActions = Boolean(onMoveUp || onMoveDown || onEdit || onDelete);
  const renderArtPeek = showArtPeek && !editMode;

  const peekVeilColors = useMemo<
    [string, string, string, string, string]
  >(() => {
    if (isCompletedRow) {
      return theme.isDark
        ? [
            'rgba(27, 42, 50, 1)',
            'rgba(27, 42, 50, 1)',
            'rgba(27, 42, 50, 0.80)',
            'rgba(27, 42, 50, 0.58)',
            'rgba(27, 42, 50, 0.44)',
          ]
        : [
            'rgba(228, 242, 235, 1)',
            'rgba(228, 242, 235, 1)',
            'rgba(228, 242, 235, 0.74)',
            'rgba(228, 242, 235, 0.28)',
            'rgba(228, 242, 235, 0.08)',
          ];
    }
    return theme.isDark
      ? [
          'rgba(30, 34, 61, 1)',
          'rgba(30, 34, 61, 1)',
          'rgba(30, 34, 61, 0.78)',
          'rgba(30, 34, 61, 0.54)',
          'rgba(30, 34, 61, 0.42)',
        ]
      : [
          'rgba(255, 255, 255, 1)',
          'rgba(255, 255, 255, 1)',
          'rgba(255, 255, 255, 0.68)',
          'rgba(255, 255, 255, 0.22)',
          'rgba(255, 255, 255, 0)',
        ];
  }, [isCompletedRow, theme.isDark]);

  return (
    <Animated.View
      style={[
        styles.outerWrapper,
        { transform: [{ translateY: cardLift }, { scale: cardScale }] },
        style,
      ]}
    >
      <View
        style={[
          styles.cardShell,
          {
            backgroundColor: isCompletedRow
              ? theme.colors.successSoft
              : theme.colors.surfaceCard,
            borderColor: isCompletedRow
              ? 'transparent'
              : theme.colors.borderSubtle,
          },
          theme.shadows.card,
        ]}
      >
        {/* Full-bleed seam-free painterly backdrop dissolving smoothly into card surface on the left */}
        {renderArtPeek ? (
          <View pointerEvents="none" style={styles.artPeekClip}>
            <Image
              source={sceneMedia.posterSource}
              resizeMode="cover"
              style={[
                styles.artPeekImage,
                WEB_ART_MASK,
                {
                  opacity: isCompletedRow
                    ? theme.isDark
                      ? 0.52
                      : 0.44
                    : theme.isDark
                    ? 0.78
                    : 0.82,
                },
              ]}
            />
            <LinearGradient
              colors={peekVeilColors}
              locations={[0, 0.3, 0.56, 0.78, 1]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={StyleSheet.absoluteFill}
            />
          </View>
        ) : null}

        <View style={styles.topRow}>
          <Pressable
            onPress={handlePrimaryPress}
            onPressIn={handleCardPressIn}
            onPressOut={handleCardPressOut}
            disabled={!onPress && !(editMode && onEdit)}
            accessibilityRole="button"
            accessibilityLabel={`${title}, ${durationMinutes} minutes${isCompletedRow ? ', completed' : ''}`}
            style={styles.primaryArea}
          >
          {/* Left bespoke icon badge */}
          <View
            style={[
              styles.iconBadge,
              {
                backgroundColor: isCompletedRow
                  ? theme.isDark
                    ? 'rgba(140, 197, 168, 0.20)'
                    : 'rgba(61, 122, 94, 0.14)'
                  : theme.colors.accentSoft,
              },
            ]}
          >
            <HabitIcon
              name={icon}
              size={22}
              color={
                isCompletedRow
                  ? theme.colors.successBloom
                  : theme.colors.accentPrimary
              }
            />
          </View>

          {/* Center copy: full-width wrapping title + non-squeezing metadata line */}
          <View style={styles.content}>
            <Text
              numberOfLines={2}
              style={[
                typography.bodyStrong,
                styles.title,
                {
                  color: isCompletedRow
                    ? theme.colors.textSecondary
                    : theme.colors.textPrimary,
                },
              ]}
            >
              {title}
            </Text>

            <View style={styles.metaRow}>
              <View
                style={[
                  styles.durationPill,
                  {
                    backgroundColor: isCompletedRow
                      ? theme.isDark
                        ? 'rgba(140, 197, 168, 0.16)'
                        : 'rgba(61, 122, 94, 0.11)'
                      : theme.colors.surfaceCardSubtle,
                  },
                ]}
              >
                <Text
                  style={[
                    typography.tabularCaption,
                    {
                      color: isCompletedRow
                        ? theme.colors.successBloom
                        : theme.colors.textMuted,
                    },
                  ]}
                >
                  {durationMinutes} min
                </Text>
              </View>

              {isCompletedRow ? (
                <Text
                  style={[
                    typography.caption,
                    { color: theme.colors.successBloom },
                  ]}
                >
                  · Done
                </Text>
              ) : null}
            </View>

            {cue ? (
              <Text
                numberOfLines={2}
                style={[
                  typography.caption,
                  styles.cue,
                  {
                    color: isCompletedRow
                      ? theme.colors.textMuted
                      : theme.colors.textSecondary,
                  },
                ]}
              >
                {cue}
              </Text>
            ) : null}

            {brand.features.scripture && scripture?.reference ? (
              <Text
                numberOfLines={1}
                style={[
                  styles.scriptureRef,
                  {
                    color: isCompletedRow
                      ? theme.colors.textMuted
                      : theme.colors.accentPrimary,
                    opacity: isCompletedRow ? 0.72 : 0.84,
                  },
                ]}
              >
                {scripture.reference}
              </Text>
            ) : null}
          </View>

          </Pressable>

          {/* Sibling normal-mode tactile check orb + unclipped SparkleBurst (never nested inside card Pressable) */}
          {!editMode && onToggleComplete ? (
            <Pressable
              onPress={handleCheckPress}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: completed }}
              aria-checked={completed}
              accessibilityLabel={`Mark ${title} as ${completed ? 'incomplete' : 'complete'}`}
              style={styles.checkTouchArea}
            >
              <SparkleBurst burstKey={burstKey} size={86} />
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.rippleRing,
                  {
                    borderColor: theme.colors.successBloom,
                    opacity: rippleOpacity,
                    transform: [{ scale: rippleScale }],
                  },
                ]}
              />
              <Animated.View
                style={[
                  styles.checkOrb,
                  {
                    backgroundColor: completed
                      ? theme.colors.successBloom
                      : 'transparent',
                    borderColor: completed
                      ? theme.colors.successBloom
                      : theme.colors.borderStrong,
                    transform: [{ scale: checkScale }],
                  },
                ]}
              >
                {completed ? (
                  <CheckGlyph
                    color={theme.colors.textOnSuccess}
                    drawProgress={checkDraw}
                  />
                ) : null}
              </Animated.View>
            </Pressable>
          ) : null}
        </View>

        {/* Edit mode serene bottom action bar */}
        {editMode && hasEditActions ? (
          <View
            style={[
              styles.editFooter,
              { borderTopColor: theme.colors.borderSubtle },
            ]}
          >
            <View style={styles.reorderGroup}>
              {onMoveUp ? (
                <Pressable
                  onPress={onMoveUp}
                  disabled={!canMoveUp}
                  hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                  accessibilityRole="button"
                  accessibilityLabel={`Move ${title} up`}
                  accessibilityState={{ disabled: !canMoveUp }}
                  style={({ pressed }) => [
                    styles.footerIconBtn,
                    { backgroundColor: theme.colors.surfaceCardSubtle },
                    pressed && canMoveUp && styles.actionPressed,
                    !canMoveUp && styles.actionDisabled,
                  ]}
                >
                  <ChevronUpGlyph color={theme.colors.textPrimary} />
                </Pressable>
              ) : null}

              {onMoveDown ? (
                <Pressable
                  onPress={onMoveDown}
                  disabled={!canMoveDown}
                  hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                  accessibilityRole="button"
                  accessibilityLabel={`Move ${title} down`}
                  accessibilityState={{ disabled: !canMoveDown }}
                  style={({ pressed }) => [
                    styles.footerIconBtn,
                    { backgroundColor: theme.colors.surfaceCardSubtle },
                    pressed && canMoveDown && styles.actionPressed,
                    !canMoveDown && styles.actionDisabled,
                  ]}
                >
                  <ChevronDownGlyph color={theme.colors.textPrimary} />
                </Pressable>
              ) : null}
            </View>

            <View style={styles.editDeleteGroup}>
              {onEdit ? (
                <Pressable
                  onPress={onEdit}
                  hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                  accessibilityRole="button"
                  accessibilityLabel={`Edit ${title}`}
                  style={({ pressed }) => [
                    styles.footerLabeledBtn,
                    { backgroundColor: theme.colors.accentSoft },
                    pressed && styles.actionPressed,
                  ]}
                >
                  <EditPencilGlyph color={theme.colors.accentPrimary} />
                  <Text
                    style={[
                      typography.caption,
                      styles.footerBtnLabel,
                      { color: theme.colors.accentPrimary },
                    ]}
                  >
                    Edit
                  </Text>
                </Pressable>
              ) : null}

              {onDelete ? (
                <Pressable
                  onPress={onDelete}
                  hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${title}`}
                  style={({ pressed }) => [
                    styles.footerLabeledBtn,
                    { backgroundColor: theme.colors.dangerSoft },
                    pressed && styles.actionPressed,
                  ]}
                >
                  <CloseGlyph color={theme.colors.dangerText} />
                  <Text
                    style={[
                      typography.caption,
                      styles.footerBtnLabel,
                      { color: theme.colors.dangerText },
                    ]}
                  >
                    Remove
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}
      </View>
    </Animated.View>
  );
}

const CARD_RADIUS = radii.card - 2;

const styles = StyleSheet.create({
  outerWrapper: {
    overflow: 'visible',
  },
  cardShell: {
    borderRadius: CARD_RADIUS,
    borderWidth: 1,
    overflow: 'visible',
  },
  artPeekClip: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: CARD_RADIUS - 1,
    overflow: 'hidden',
  },
  artPeekImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 14,
    paddingHorizontal: 15,
    gap: spacing.md,
  },
  primaryArea: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: radii.icon,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  content: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  title: {
    lineHeight: 21,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  durationPill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: radii.pill,
    alignSelf: 'flex-start',
  },
  cue: {
    fontWeight: '400',
    lineHeight: 18,
  },
  scriptureRef: {
    fontFamily: fontFamily.serif,
    fontStyle: 'italic',
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 0.15,
    marginTop: 1,
  },
  checkTouchArea: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 4,
    overflow: 'visible',
  },
  rippleRing: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
  },
  checkOrb: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomLeftRadius: CARD_RADIUS,
    borderBottomRightRadius: CARD_RADIUS,
    gap: spacing.sm,
  },
  reorderGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editDeleteGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  footerIconBtn: {
    minWidth: 40,
    minHeight: 38,
    paddingHorizontal: 10,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerLabeledBtn: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: radii.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  footerBtnLabel: {
    fontWeight: '600',
  },
  actionPressed: {
    opacity: 0.78,
  },
  actionDisabled: {
    opacity: 0.34,
  },
});
