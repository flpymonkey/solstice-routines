import React, { useId, useMemo } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useTheme } from '../../theme/ThemeContext';
import {
  radii,
  spacing,
  TIME_PERIODS,
  typography,
  type TimePeriod,
} from '../../theme/tokens';

export interface DailyRhythmArcProps {
  /** Currently selected period */
  activePeriod: TimePeriod;
  /** Switches active period when any celestial node is tapped */
  onSelectPeriod: (period: TimePeriod) => void;
  /** Completion fraction (0..1) for each period */
  progressByPeriod: Record<TimePeriod, number>;
  /** Optional custom summary line (auto-computed if omitted) */
  summaryText?: string;
  style?: StyleProp<ViewStyle>;
}

const SHORT_LABELS: Record<TimePeriod, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function NodeGlyph({
  period,
  completed,
  color,
}: {
  period: TimePeriod;
  completed: boolean;
  color: string;
}): React.ReactElement {
  if (completed) {
    return (
      <Svg width={12} height={12} viewBox="0 0 16 16" fill="none">
        <Path
          d="M3.6 8.3L6.6 11.3L12.6 5.1"
          stroke={color}
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
    );
  }

  if (period === 'morning') {
    return (
      <Svg width={12} height={12} viewBox="0 0 16 16" fill="none">
        <Path
          d="M4.2 10.6C4.2 8.5 5.9 6.8 8 6.8C10.1 6.8 11.8 8.5 11.8 10.6"
          stroke={color}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
        <Path
          d="M2.6 12H13.4M8 3.2V4.6"
          stroke={color}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  if (period === 'afternoon') {
    return (
      <Svg width={12} height={12} viewBox="0 0 16 16" fill="none">
        <Circle cx={8} cy={8} r={2.8} stroke={color} strokeWidth={1.6} />
        <Path
          d="M8 2.2V3.5M8 12.5V13.8M2.2 8H3.5M12.5 8H13.8"
          stroke={color}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  return (
    <Svg width={12} height={12} viewBox="0 0 16 16" fill="none">
      <Path
        d="M10.4 3.2C7.6 3.4 5.4 5.7 5.4 8.5C5.4 11.4 7.7 13.6 10.6 13.6C11.8 13.6 12.8 13.2 13.6 12.5C12.9 12.7 12.2 12.6 11.5 12.4C9.5 11.7 8.4 9.5 9.1 7.4C9.5 6.4 10.1 5.6 11 5.1C10.8 4.4 10.6 3.8 10.4 3.2Z"
        stroke={color}
        strokeWidth={1.55}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function DailyRhythmArc({
  activePeriod,
  onSelectPeriod,
  progressByPeriod,
  summaryText,
  style,
}: DailyRhythmArcProps): React.ReactElement {
  const { theme } = useTheme();
  const rawId = useId();
  const uid = useMemo(() => rawId.replace(/[^a-zA-Z0-9_-]/g, ''), [rawId]);
  const arcGradId = `sol-day-arc-${theme.period}-${uid}`;

  const completedCount = TIME_PERIODS.reduce(
    (acc, period) => acc + (clamp01(progressByPeriod[period] ?? 0) >= 0.999 ? 1 : 0),
    0
  );

  const computedSummary =
    summaryText ??
    (completedCount === 3
      ? 'All 3 rituals complete today'
      : completedCount === 0
      ? 'Today’s circadian rhythm'
      : `${completedCount} of 3 rituals complete today`);

  const nodeSize = 28;
  const ringRadius = 11.5;
  const ringCircumference = 2 * Math.PI * ringRadius;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surfaceGlass,
          borderColor: theme.colors.borderSubtle,
        },
        theme.shadows.subtle,
        style,
      ]}
    >
      {/* Delicate dotted curved circadian arc connecting Morning -> Afternoon -> Evening */}
      <View style={styles.arcTrackRow}>
        <View style={styles.arcSvgWrap} pointerEvents="none">
          <Svg
            width="100%"
            height={28}
            viewBox="0 0 260 28"
            preserveAspectRatio="none"
          >
            <Defs>
              <LinearGradient id={arcGradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <Stop offset="0%" stopColor={theme.colors.accentWarm} stopOpacity={0.7} />
                <Stop offset="50%" stopColor={theme.colors.successBloom} stopOpacity={0.78} />
                <Stop offset="100%" stopColor={theme.colors.accentPrimary} stopOpacity={0.7} />
              </LinearGradient>
            </Defs>
            <Path
              d="M 28 19 Q 130 3 232 19"
              stroke={`url(#${arcGradId})`}
              strokeWidth={1.6}
              strokeDasharray="3.5 4.5"
              strokeLinecap="round"
              fill="none"
            />
          </Svg>
        </View>

        <View style={styles.nodesRow}>
          {TIME_PERIODS.map((period, idx) => {
            const progress = clamp01(progressByPeriod[period] ?? 0);
            const isComplete = progress >= 0.999;
            const isPartial = progress > 0 && !isComplete;
            const isActive = period === activePeriod;
            const dashOffset = ringCircumference * (1 - progress);
            // Gentle arc lift for center node (Afternoon zenith)
            const verticalOffset = idx === 1 ? -4 : 2;

            return (
              <Pressable
                key={period}
                onPress={() => onSelectPeriod(period)}
                hitSlop={{ top: 10, bottom: 10, left: 12, right: 12 }}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={`${SHORT_LABELS[period]} ritual, ${
                  isComplete
                    ? 'complete'
                    : isPartial
                    ? `${Math.round(progress * 100)} percent complete`
                    : 'not started'
                }`}
                style={({ pressed }) => [
                  styles.nodeTouch,
                  { transform: [{ translateY: verticalOffset }] },
                  pressed && styles.nodePressed,
                ]}
              >
                <View style={styles.nodeOrbWrap}>
                  {/* Subtle halo behind active or completed node */}
                  {isActive || isComplete ? (
                    <View
                      pointerEvents="none"
                      style={[
                        styles.nodeHalo,
                        {
                          backgroundColor: isComplete
                            ? theme.colors.successSoft
                            : theme.colors.accentGlow,
                        },
                      ]}
                    />
                  ) : null}

                  <View
                    style={[
                      styles.nodeCircle,
                      {
                        width: nodeSize,
                        height: nodeSize,
                        borderRadius: nodeSize / 2,
                        backgroundColor: isComplete
                          ? theme.colors.successBloom
                          : theme.colors.surfaceCard,
                        borderColor: isComplete
                          ? theme.colors.successBloom
                          : isActive
                          ? theme.colors.accentPrimary
                          : theme.colors.borderStrong,
                      },
                    ]}
                  >
                    {/* Partial progress SVG arc overlay */}
                    {isPartial ? (
                      <Svg
                        width={nodeSize}
                        height={nodeSize}
                        viewBox={`0 0 ${nodeSize} ${nodeSize}`}
                        style={StyleSheet.absoluteFill}
                      >
                        <Circle
                          cx={nodeSize / 2}
                          cy={nodeSize / 2}
                          r={ringRadius}
                          stroke={theme.colors.progressFill}
                          strokeWidth={2.4}
                          strokeLinecap="round"
                          strokeDasharray={`${ringCircumference} ${ringCircumference}`}
                          strokeDashoffset={dashOffset}
                          fill="none"
                          transform={`rotate(-90 ${nodeSize / 2} ${nodeSize / 2})`}
                        />
                      </Svg>
                    ) : null}

                    <NodeGlyph
                      period={period}
                      completed={isComplete}
                      color={
                        isComplete
                          ? theme.colors.textOnSuccess
                          : isActive
                          ? theme.colors.accentPrimary
                          : theme.colors.textMuted
                      }
                    />
                  </View>
                </View>

                <Text
                  numberOfLines={1}
                  style={[
                    typography.caption,
                    styles.nodeLabel,
                    {
                      color: isActive
                        ? theme.colors.textPrimary
                        : theme.colors.textMuted,
                      fontWeight: isActive ? '600' : '500',
                    },
                  ]}
                >
                  {SHORT_LABELS[period]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Calm day summary whisper */}
      <Text
        numberOfLines={1}
        style={[
          typography.caption,
          styles.summaryText,
          { color: theme.colors.textSecondary },
        ]}
      >
        {computedSummary}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radii.card - 4,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    paddingBottom: 9,
    gap: 4,
  },
  arcTrackRow: {
    position: 'relative',
    minHeight: 46,
    justifyContent: 'center',
  },
  arcSvgWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: 2,
    height: 28,
  },
  nodesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.sm,
  },
  nodeTouch: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minWidth: 64,
  },
  nodePressed: {
    opacity: 0.78,
  },
  nodeOrbWrap: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeHalo: {
    position: 'absolute',
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  nodeCircle: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeLabel: {
    fontSize: 11,
    lineHeight: 14,
  },
  summaryText: {
    textAlign: 'center',
    fontSize: 11.5,
    lineHeight: 15,
  },
});
