import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useTheme } from '../../theme/ThemeContext';
import {
  springBloom,
  springSnappy,
  triggerHaptic,
  USE_NATIVE_DRIVER,
  useReducedMotion,
} from '../../theme/motion';
import {
  radii,
  TIME_PERIODS,
  typography,
  type TimePeriod,
} from '../../theme/tokens';

export interface TimePeriodTabsProps {
  value: TimePeriod;
  onChange: (period: TimePeriod) => void;
  /** Shows a subtle botanical completion dot next to any finished period */
  completedPeriods?: Partial<Record<TimePeriod, boolean>>;
  style?: StyleProp<ViewStyle>;
}

const TRACK_PADDING = 4;

type WebBackdropStyle = ViewStyle & {
  backdropFilter?: string;
  WebkitBackdropFilter?: string;
};

const WEB_FROST: WebBackdropStyle =
  Platform.OS === 'web'
    ? {
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
      }
    : {};

const PERIOD_LABELS: Record<TimePeriod, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
};

function PeriodMiniIcon({
  period,
  color,
  active,
  reducedMotion,
}: {
  period: TimePeriod;
  color: string;
  active: boolean;
  reducedMotion: boolean;
}): React.ReactElement {
  const iconScale = useRef(new Animated.Value(1)).current;
  const wasActive = useRef(active);

  useEffect(() => {
    if (active && !wasActive.current && !reducedMotion) {
      iconScale.setValue(0.84);
      Animated.spring(iconScale, {
        toValue: 1,
        ...springBloom,
        useNativeDriver: USE_NATIVE_DRIVER,
      }).start();
    }
    wasActive.current = active;
  }, [active, reducedMotion, iconScale]);

  const svg =
    period === 'morning' ? (
      <Svg width={15} height={15} viewBox="0 0 18 18" fill="none">
        <Path
          d="M4.5 12.2C4.5 9.7 6.5 7.7 9 7.7C11.5 7.7 13.5 9.7 13.5 12.2"
          stroke={color}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
        <Line x1={2.5} y1={13.8} x2={15.5} y2={13.8} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
        <Line x1={9} y1={3.4} x2={9} y2={5.2} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
        <Line x1={4.6} y1={5.4} x2={5.8} y2={6.6} stroke={color} strokeWidth={1.4} strokeLinecap="round" />
        <Line x1={13.4} y1={5.4} x2={12.2} y2={6.6} stroke={color} strokeWidth={1.4} strokeLinecap="round" />
      </Svg>
    ) : period === 'afternoon' ? (
      <Svg width={15} height={15} viewBox="0 0 18 18" fill="none">
        <Circle cx={9} cy={9} r={3.2} stroke={color} strokeWidth={1.6} />
        <Line x1={9} y1={2.2} x2={9} y2={3.8} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
        <Line x1={9} y1={14.2} x2={9} y2={15.8} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
        <Line x1={2.2} y1={9} x2={3.8} y2={9} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
        <Line x1={14.2} y1={9} x2={15.8} y2={9} stroke={color} strokeWidth={1.5} strokeLinecap="round" />
        <Line x1={4.2} y1={4.2} x2={5.3} y2={5.3} stroke={color} strokeWidth={1.4} strokeLinecap="round" />
        <Line x1={12.7} y1={12.7} x2={13.8} y2={13.8} stroke={color} strokeWidth={1.4} strokeLinecap="round" />
        <Line x1={13.8} y1={4.2} x2={12.7} y2={5.3} stroke={color} strokeWidth={1.4} strokeLinecap="round" />
        <Line x1={5.3} y1={12.7} x2={4.2} y2={13.8} stroke={color} strokeWidth={1.4} strokeLinecap="round" />
      </Svg>
    ) : (
      <Svg width={15} height={15} viewBox="0 0 18 18" fill="none">
        <Path
          d="M11.6 3.5C8.4 3.7 5.8 6.3 5.8 9.6C5.8 13 8.5 15.5 11.9 15.5C13.3 15.5 14.6 15 15.5 14.1C14.7 14.3 13.8 14.3 13 14C10.6 13.2 9.4 10.6 10.2 8.2C10.6 7 11.4 6.1 12.4 5.5C12.1 4.7 11.9 4.1 11.6 3.5Z"
          stroke={color}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );

  return (
    <Animated.View style={{ transform: [{ scale: iconScale }] }}>
      {svg}
    </Animated.View>
  );
}

export function TimePeriodTabs({
  value,
  onChange,
  completedPeriods,
  style,
}: TimePeriodTabsProps): React.ReactElement {
  const { theme } = useTheme();
  const reducedMotion = useReducedMotion();
  const [trackWidth, setTrackWidth] = useState<number>(0);
  const activeIndex = TIME_PERIODS.indexOf(value);
  const translateX = useRef(new Animated.Value(0)).current;
  const hasInitialized = useRef(false);

  const segmentWidth =
    trackWidth > TRACK_PADDING * 2
      ? (trackWidth - TRACK_PADDING * 2) / TIME_PERIODS.length
      : 0;

  useEffect(() => {
    if (segmentWidth <= 0) return;
    const targetX = activeIndex * segmentWidth;

    if (!hasInitialized.current || reducedMotion) {
      translateX.setValue(targetX);
      hasInitialized.current = true;
      return;
    }

    Animated.spring(translateX, {
      toValue: targetX,
      ...springSnappy,
      useNativeDriver: USE_NATIVE_DRIVER,
    }).start();
  }, [activeIndex, segmentWidth, reducedMotion, translateX]);

  const handleLayout = (event: LayoutChangeEvent): void => {
    const nextWidth = event.nativeEvent.layout.width;
    if (nextWidth > 0 && Math.abs(nextWidth - trackWidth) > 0.5) {
      setTrackWidth(nextWidth);
    }
  };

  return (
    <View
      onLayout={handleLayout}
      accessibilityRole="tablist"
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surfaceGlassStrong,
          borderColor: theme.colors.borderSubtle,
        },
        theme.shadows.floating,
        WEB_FROST,
        style,
      ]}
    >
      {/* Smooth sliding active pill */}
      {segmentWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.activePill,
            {
              width: segmentWidth,
              backgroundColor: theme.isDark
                ? theme.colors.surfaceCardSubtle
                : theme.colors.surfaceCard,
              borderColor: theme.colors.borderSubtle,
              transform: [{ translateX }],
            },
            theme.shadows.subtle,
          ]}
        />
      ) : null}

      {TIME_PERIODS.map((period) => {
        const isActive = period === value;
        const isDone = Boolean(completedPeriods?.[period]);
        const contentColor = isActive
          ? theme.colors.accentPrimary
          : theme.colors.textSecondary;

        return (
          <Pressable
            key={period}
            onPress={() => {
              if (period !== value) {
                triggerHaptic('soft');
                onChange(period);
              }
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            aria-selected={isActive}
            accessibilityLabel={`${PERIOD_LABELS[period]} routine${isDone ? ', completed' : ''}`}
            hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
            style={styles.tab}
          >
            <PeriodMiniIcon
              period={period}
              color={contentColor}
              active={isActive}
              reducedMotion={reducedMotion}
            />
            <Text
              numberOfLines={1}
              style={[
                typography.labelMedium,
                styles.tabLabel,
                {
                  color: isActive
                    ? theme.colors.textPrimary
                    : theme.colors.textSecondary,
                },
              ]}
            >
              {PERIOD_LABELS[period]}
            </Text>
            {isDone ? (
              <View
                style={[
                  styles.completionDot,
                  { backgroundColor: theme.colors.successBloom },
                ]}
              />
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.pill,
    borderWidth: 1,
    padding: TRACK_PADDING,
    minHeight: 52,
    position: 'relative',
  },
  activePill: {
    position: 'absolute',
    top: TRACK_PADDING,
    bottom: TRACK_PADDING,
    left: TRACK_PADDING,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  tab: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 6,
    borderRadius: radii.pill,
    zIndex: 1,
  },
  tabLabel: {
    fontSize: 12.5,
    letterSpacing: 0.1,
  },
  completionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
