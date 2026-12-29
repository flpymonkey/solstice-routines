import React from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { radii, spacing } from '../../theme/tokens';

export type GlassCardVariant = 'glass' | 'strong' | 'solid' | 'subtle';

export interface GlassCardProps {
  children: React.ReactNode;
  variant?: GlassCardVariant;
  padding?: number;
  radius?: number;
  elevated?: boolean;
  style?: StyleProp<ViewStyle>;
}

type WebBackdropStyle = ViewStyle & {
  backdropFilter?: string;
  WebkitBackdropFilter?: string;
};

const WEB_GLASS_BLUR: WebBackdropStyle =
  Platform.OS === 'web'
    ? {
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
      }
    : {};

const WEB_STRONG_BLUR: WebBackdropStyle =
  Platform.OS === 'web'
    ? {
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
      }
    : {};

export function GlassCard({
  children,
  variant = 'glass',
  padding = spacing.cardPadding,
  radius = radii.card,
  elevated = true,
  style,
}: GlassCardProps): React.ReactElement {
  const { theme } = useTheme();

  const backgroundColor =
    variant === 'solid'
      ? theme.colors.surfaceCard
      : variant === 'subtle'
      ? theme.colors.surfaceCardSubtle
      : variant === 'strong'
      ? theme.colors.surfaceGlassStrong
      : theme.colors.surfaceGlass;

  const blurStyle =
    variant === 'strong'
      ? WEB_STRONG_BLUR
      : variant === 'glass'
      ? WEB_GLASS_BLUR
      : undefined;

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor,
          borderColor: theme.colors.borderSubtle,
          borderRadius: radius,
          padding,
        },
        elevated ? theme.shadows.card : undefined,
        blurStyle,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
  },
});
