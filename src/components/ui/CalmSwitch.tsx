import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { radii } from '../../theme/tokens';

export interface CalmSwitchProps {
  value: boolean;
  onValueChange: (next: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const USE_NATIVE_DRIVER = Platform.OS !== 'web';
const TRACK_WIDTH = 52;
const TRACK_HEIGHT = 30;
const THUMB_SIZE = 24;
const TRACK_PADDING = 3;
const THUMB_TRAVEL = TRACK_WIDTH - THUMB_SIZE - TRACK_PADDING * 2;

export function CalmSwitch({
  value,
  onValueChange,
  disabled = false,
  accessibilityLabel,
  style,
}: CalmSwitchProps): React.ReactElement {
  const { theme } = useTheme();
  const translateX = useRef(new Animated.Value(value ? THUMB_TRAVEL : 0)).current;
  const thumbScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.spring(translateX, {
      toValue: value ? THUMB_TRAVEL : 0,
      tension: 260,
      friction: 22,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [value, translateX]);

  const handlePressIn = (): void => {
    if (disabled) return;
    Animated.spring(thumbScale, {
      toValue: 0.92,
      tension: 300,
      friction: 18,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const handlePressOut = (): void => {
    Animated.spring(thumbScale, {
      toValue: 1,
      tension: 260,
      friction: 16,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  };

  const trackBg = value
    ? theme.colors.accentPrimary
    : theme.colors.surfaceCardSubtle;

  const trackBorder = value
    ? theme.colors.accentPrimary
    : theme.colors.borderStrong;

  const thumbBg =
    theme.isDark && value ? theme.colors.textOnAccent : '#FFFDF9';

  return (
    <Pressable
      onPress={() => {
        if (!disabled) {
          onValueChange(!value);
        }
      }}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      hitSlop={{ top: 10, bottom: 10, left: 8, right: 8 }}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      aria-checked={value}
      style={[
        styles.track,
        {
          backgroundColor: trackBg,
          borderColor: trackBorder,
        },
        value ? theme.shadows.subtle : undefined,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.thumb,
          {
            backgroundColor: thumbBg,
            transform: [{ translateX }, { scale: thumbScale }],
          },
          theme.shadows.subtle,
        ]}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderRadius: radii.pill,
    borderWidth: 1,
    padding: TRACK_PADDING,
    justifyContent: 'center',
  },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: THUMB_SIZE / 2,
  },
  disabled: {
    opacity: 0.48,
  },
});
