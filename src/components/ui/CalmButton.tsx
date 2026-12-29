import React, { useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import {
  springTactile,
  triggerHaptic,
  USE_NATIVE_DRIVER,
  useReducedMotion,
} from '../../theme/motion';
import { radii, spacing, typography, type TimePeriod } from '../../theme/tokens';

export type CalmButtonVariant = 'primary' | 'secondary' | 'ghost' | 'glass';
export type CalmButtonSize = 'sm' | 'md' | 'lg';

export interface CalmButtonProps {
  label: string;
  onPress: () => void;
  variant?: CalmButtonVariant;
  size?: CalmButtonSize;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

const SIZE_CONFIG: Record<
  CalmButtonSize,
  { minHeight: number; paddingHorizontal: number; gap: number }
> = {
  sm: { minHeight: 40, paddingHorizontal: 14, gap: 6 },
  md: { minHeight: 48, paddingHorizontal: 20, gap: 8 },
  lg: { minHeight: 54, paddingHorizontal: 24, gap: 10 },
};

const PRIMARY_PLINTH_COLORS: Record<TimePeriod, string> = {
  morning: '#8C3623',
  afternoon: '#1F503E',
  evening: '#B68B46',
};

export function CalmButton({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  leftIcon,
  rightIcon,
  fullWidth = false,
  disabled = false,
  accessibilityLabel,
  style,
  textStyle,
}: CalmButtonProps): React.ReactElement {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const pressDepth = useRef(new Animated.Value(0)).current;

  const isPrimary = variant === 'primary';

  const handlePressIn = (): void => {
    if (disabled) return;
    triggerHaptic('tap');

    if (reducedMotion) return;

    Animated.parallel([
      Animated.spring(scale, {
        toValue: isPrimary ? 0.99 : 0.97,
        ...springTactile,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(pressDepth, {
        toValue: isPrimary ? 2.5 : 0,
        ...springTactile,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  };

  const handlePressOut = (): void => {
    if (reducedMotion) return;

    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        ...springTactile,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
      Animated.spring(pressDepth, {
        toValue: 0,
        ...springTactile,
        useNativeDriver: USE_NATIVE_DRIVER,
      }),
    ]).start();
  };

  const sizeMetrics = SIZE_CONFIG[size];
  const plinthColor = PRIMARY_PLINTH_COLORS[theme.period];

  const faceColors: ViewStyle = isPrimary
    ? {
        backgroundColor: theme.colors.accentPrimary,
        borderColor: 'transparent',
        borderWidth: 0,
      }
    : variant === 'secondary'
    ? {
        backgroundColor: theme.colors.accentSoft,
        borderColor: theme.colors.borderSubtle,
        borderWidth: 1,
        borderBottomWidth: 2,
        borderBottomColor: theme.colors.borderStrong,
      }
    : variant === 'glass'
    ? {
        backgroundColor: theme.colors.surfaceGlass,
        borderColor: theme.colors.borderSubtle,
        borderWidth: 1,
        borderBottomWidth: 2,
        borderBottomColor: theme.colors.borderStrong,
      }
    : {
        backgroundColor: 'transparent',
        borderColor: 'transparent',
        borderWidth: 0,
      };

  const labelColor = isPrimary
    ? theme.colors.textOnAccent
    : variant === 'secondary'
    ? theme.colors.accentPrimary
    : theme.colors.textPrimary;

  const shadowStyle = isPrimary
    ? theme.shadows.cta
    : variant === 'glass'
    ? theme.shadows.subtle
    : undefined;

  if (isPrimary) {
    return (
      <Animated.View
        style={[
          fullWidth ? styles.fullWidth : styles.selfSized,
          styles.primaryPlinth,
          { backgroundColor: plinthColor },
          shadowStyle,
          { transform: [{ scale }] },
          disabled ? styles.disabled : undefined,
          style,
        ]}
      >
        <Pressable
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          disabled={disabled}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityState={{ disabled }}
          style={fullWidth ? styles.fullWidth : undefined}
        >
          {({ pressed }) => (
            <Animated.View
              style={[
                styles.button,
                {
                  minHeight: sizeMetrics.minHeight,
                  paddingHorizontal: sizeMetrics.paddingHorizontal,
                  gap: sizeMetrics.gap,
                  transform: [{ translateY: pressDepth }],
                },
                faceColors,
                fullWidth ? styles.fullWidth : undefined,
                reducedMotion && pressed && !disabled ? styles.pressed : undefined,
              ]}
            >
              {leftIcon ? <View style={styles.iconSlot}>{leftIcon}</View> : null}
              <Text
                numberOfLines={1}
                style={[
                  size === 'sm' ? typography.labelMedium : typography.bodyStrong,
                  { color: labelColor },
                  textStyle,
                ]}
              >
                {label}
              </Text>
              {rightIcon ? <View style={styles.iconSlot}>{rightIcon}</View> : null}
            </Animated.View>
          )}
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[
        fullWidth ? styles.fullWidth : styles.selfSized,
        { transform: [{ scale }] },
        style,
      ]}
    >
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled }}
        style={({ pressed }) => [
          styles.button,
          {
            minHeight: sizeMetrics.minHeight,
            paddingHorizontal: sizeMetrics.paddingHorizontal,
            gap: sizeMetrics.gap,
          },
          faceColors,
          shadowStyle,
          fullWidth ? styles.fullWidth : undefined,
          pressed && !disabled ? styles.pressed : undefined,
          disabled ? styles.disabled : undefined,
        ]}
      >
        {leftIcon ? <View style={styles.iconSlot}>{leftIcon}</View> : null}
        <Text
          numberOfLines={1}
          style={[
            size === 'sm' ? typography.labelMedium : typography.bodyStrong,
            { color: labelColor },
            textStyle,
          ]}
        >
          {label}
        </Text>
        {rightIcon ? <View style={styles.iconSlot}>{rightIcon}</View> : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fullWidth: {
    width: '100%',
  },
  selfSized: {
    alignSelf: 'center',
  },
  primaryPlinth: {
    borderRadius: radii.pill,
    paddingBottom: 3,
  },
  button: {
    borderRadius: radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
  },
  iconSlot: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.9,
  },
  disabled: {
    opacity: 0.48,
  },
});
