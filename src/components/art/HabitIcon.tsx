import React from 'react';
import Svg, { Circle, Ellipse, G, Line, Path } from 'react-native-svg';
import { useTheme } from '../../theme/ThemeContext';

export type HabitIconKey =
  | 'water'
  | 'sun'
  | 'stretch'
  | 'breath'
  | 'tea'
  | 'journal'
  | 'walk'
  | 'book'
  | 'sparkle'
  | 'moon'
  | 'leaf'
  | 'music'
  | 'prayer'
  | 'scripture'
  | 'olive'
  | 'examen';

export const HABIT_ICON_KEYS: readonly HabitIconKey[] = [
  'water',
  'sun',
  'stretch',
  'breath',
  'tea',
  'journal',
  'walk',
  'book',
  'sparkle',
  'moon',
  'leaf',
  'music',
  'prayer',
  'scripture',
  'olive',
  'examen',
] as const;

export const HABIT_ICON_LABELS: Record<HabitIconKey, string> = {
  water: 'Hydrate',
  sun: 'Sunlight',
  stretch: 'Stretch',
  breath: 'Breath',
  tea: 'Tea & Nourish',
  journal: 'Journal',
  walk: 'Walk',
  book: 'Read',
  sparkle: 'Intention',
  moon: 'Unwind',
  leaf: 'Nature',
  music: 'Sound',
  prayer: 'Prayer',
  scripture: 'Scripture',
  olive: 'Olive Grove',
  examen: 'Examen',
};

export interface HabitIconProps {
  name: HabitIconKey;
  size?: number;
  color?: string;
  accentColor?: string;
  strokeWidth?: number;
}

export function HabitIcon({
  name,
  size = 22,
  color,
  accentColor,
  strokeWidth = 1.75,
}: HabitIconProps): React.ReactElement {
  const { theme } = useTheme();
  const stroke = color ?? theme.colors.accentPrimary;
  const fillAccent = accentColor ?? stroke;
  const duotoneOpacity = theme.isDark ? 0.24 : 0.18;

  const renderGlyph = (): React.ReactElement => {
    switch (name) {
      case 'water':
        return (
          <G>
            {/* Graceful teardrop with duotone water fill and specular gleam */}
            <Path
              d="M12 3.2C12 3.2 6.2 10.1 6.2 14.4C6.2 17.7 8.8 20.4 12 20.4C15.2 20.4 17.8 17.7 17.8 14.4C17.8 10.1 12 3.2 12 3.2Z"
              fill={fillAccent}
              fillOpacity={duotoneOpacity}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M9.4 14.3C9.4 15.8 10.5 17 12 17.1"
              stroke={stroke}
              strokeWidth={strokeWidth * 0.9}
              strokeLinecap="round"
              fill="none"
            />
          </G>
        );

      case 'sun':
        return (
          <G>
            <Circle
              cx={12}
              cy={12}
              r={4.3}
              fill={fillAccent}
              fillOpacity={duotoneOpacity + 0.06}
              stroke={stroke}
              strokeWidth={strokeWidth}
            />
            <Line x1={12} y1={3} x2={12} y2={5.1} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
            <Line x1={12} y1={18.9} x2={12} y2={21} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
            <Line x1={3} y1={12} x2={5.1} y2={12} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
            <Line x1={18.9} y1={12} x2={21} y2={12} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
            <Line x1={5.6} y1={5.6} x2={7.1} y2={7.1} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
            <Line x1={16.9} y1={16.9} x2={18.4} y2={18.4} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
            <Line x1={18.4} y1={5.6} x2={16.9} y2={7.1} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
            <Line x1={7.1} y1={16.9} x2={5.6} y2={18.4} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
          </G>
        );

      case 'stretch':
        return (
          <G>
            {/* Uplifted serene sunrise stretch silhouette */}
            <Circle
              cx={12}
              cy={6.3}
              r={2.1}
              fill={fillAccent}
              fillOpacity={duotoneOpacity + 0.06}
              stroke={stroke}
              strokeWidth={strokeWidth}
            />
            <Path
              d="M5.4 7.8C7.2 10.6 9.4 11.8 12 11.8C14.6 11.8 16.8 10.6 18.6 7.8"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M12 11.8V16.2M12 16.2L8.6 20.4M12 16.2L15.4 20.4"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Path
              d="M4.5 20.4H19.5"
              stroke={stroke}
              strokeWidth={strokeWidth * 0.7}
              strokeOpacity={0.35}
              strokeLinecap="round"
            />
          </G>
        );

      case 'breath':
        return (
          <G>
            {/* Three lyrical flowing breath currents */}
            <Path
              d="M3.5 9.2H14.5C16.2 9.2 17.4 8 17.4 6.5C17.4 5 16.2 3.9 14.7 3.9C13.6 3.9 12.8 4.5 12.4 5.3"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M3.5 13H18.2C19.6 13 20.7 14 20.7 15.3C20.7 16.6 19.6 17.6 18.3 17.6C17.2 17.6 16.4 17 16.1 16.2"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M5.5 16.8H11.5C12.7 16.8 13.6 17.6 13.6 18.7C13.6 19.8 12.7 20.6 11.6 20.6"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
            />
            <Circle cx={7.2} cy={6.3} r={1.6} fill={fillAccent} fillOpacity={duotoneOpacity + 0.12} />
          </G>
        );

      case 'tea':
        return (
          <G>
            {/* Ceramic teacup with gentle rising steam */}
            <Path
              d="M5 10.5H15.8V14.8C15.8 17.3 13.8 19.2 11.3 19.2H9.5C7 19.2 5 17.3 5 14.8V10.5Z"
              fill={fillAccent}
              fillOpacity={duotoneOpacity}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinejoin="round"
            />
            <Path
              d="M15.8 11.6H17.6C18.9 11.6 19.9 12.6 19.9 13.9C19.9 15.2 18.9 16.2 17.6 16.2H15.8"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Path
              d="M8.6 7.8C8.6 6.7 9.5 6.3 9.5 5.2"
              stroke={stroke}
              strokeWidth={strokeWidth * 0.9}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M12.2 7.8C12.2 6.7 13.1 6.3 13.1 5.2"
              stroke={stroke}
              strokeWidth={strokeWidth * 0.9}
              strokeLinecap="round"
              fill="none"
            />
            <Line
              x1={4.5}
              y1={21}
              x2={16.3}
              y2={21}
              stroke={stroke}
              strokeWidth={strokeWidth * 0.85}
              strokeLinecap="round"
              strokeOpacity={0.6}
            />
          </G>
        );

      case 'journal':
        return (
          <G>
            {/* Poetic feather quill over a calm notebook line */}
            <Path
              d="M19.6 4.4C15.8 4.6 11.5 6.8 8.6 10.6C7.1 12.6 6.3 14.9 6.2 17.2C8.5 17.1 10.8 16.3 12.8 14.8C16.6 11.9 18.8 7.8 19.6 4.4Z"
              fill={fillAccent}
              fillOpacity={duotoneOpacity}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M4.6 19.6L14.5 9.7"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
            <Line
              x1={10.5}
              y1={19.6}
              x2={19.4}
              y2={19.6}
              stroke={stroke}
              strokeWidth={strokeWidth * 0.9}
              strokeLinecap="round"
              strokeOpacity={0.65}
            />
          </G>
        );

      case 'walk':
        return (
          <G>
            {/* Serene winding garden path toward soft horizon */}
            <Circle
              cx={16.8}
              cy={6.4}
              r={2.2}
              fill={fillAccent}
              fillOpacity={duotoneOpacity + 0.1}
              stroke={stroke}
              strokeWidth={strokeWidth * 0.9}
            />
            <Path
              d="M3.5 12.5C6.8 11 9.8 11.2 12.4 12.4"
              stroke={stroke}
              strokeWidth={strokeWidth * 0.85}
              strokeLinecap="round"
              strokeOpacity={0.55}
              fill="none"
            />
            <Path
              d="M6.2 20.4C7.2 16.6 10.6 15.6 11.7 13.8C12.5 12.5 11.5 11.4 10.8 10.6"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M15.6 20.4C14.2 16.8 13.6 15.4 13.7 13.6C13.8 12.3 14.5 11.3 15.3 10.6"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M8.6 20.4C9.4 17.8 11.4 16.5 12.4 14.8C13.1 16.6 13.8 18.2 14.2 20.4Z"
              fill={fillAccent}
              fillOpacity={duotoneOpacity}
            />
          </G>
        );

      case 'book':
        return (
          <G>
            {/* Open journal/book with soft curved pages */}
            <Path
              d="M12 6.6C10.2 5.4 7.3 5 4.4 5.6V17.8C7.3 17.2 10.2 17.6 12 18.9C13.8 17.6 16.7 17.2 19.6 17.8V5.6C16.7 5 13.8 5.4 12 6.6Z"
              fill={fillAccent}
              fillOpacity={duotoneOpacity}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Line
              x1={12}
              y1={6.6}
              x2={12}
              y2={18.9}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
            <Line
              x1={7.2}
              y1={9.8}
              x2={9.6}
              y2={10.1}
              stroke={stroke}
              strokeWidth={strokeWidth * 0.8}
              strokeLinecap="round"
              strokeOpacity={0.7}
            />
            <Line
              x1={14.4}
              y1={10.1}
              x2={16.8}
              y2={9.8}
              stroke={stroke}
              strokeWidth={strokeWidth * 0.8}
              strokeLinecap="round"
              strokeOpacity={0.7}
            />
          </G>
        );

      case 'sparkle':
        return (
          <G>
            {/* Four-point luminous star with two gentle companion glints */}
            <Path
              d="M12 3.2L13.9 9.1L19.8 11L13.9 12.9L12 18.8L10.1 12.9L4.2 11L10.1 9.1L12 3.2Z"
              fill={fillAccent}
              fillOpacity={duotoneOpacity + 0.04}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinejoin="round"
            />
            <Path
              d="M18.4 16.2L19 17.9L20.7 18.5L19 19.1L18.4 20.8L17.8 19.1L16.1 18.5L17.8 17.9L18.4 16.2Z"
              fill={stroke}
            />
            <Circle cx={6.2} cy={5.6} r={1.1} fill={stroke} opacity={0.7} />
          </G>
        );

      case 'moon':
        return (
          <G>
            {/* Sculpted twilight crescent moon + gentle stars */}
            <Path
              d="M14.8 4.4C10.5 4.6 7 8.2 7 12.6C7 17.1 10.6 20.4 15.1 20.4C17.2 20.4 19.1 19.6 20.4 18.3C19.3 18.6 18.1 18.6 16.9 18.2C13.7 17.1 12 13.7 13.1 10.4C13.6 8.9 14.6 7.7 15.9 6.9C15.5 5.9 15.2 5.1 14.8 4.4Z"
              fill={fillAccent}
              fillOpacity={duotoneOpacity + 0.04}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Circle cx={18.2} cy={7.2} r={1.15} fill={stroke} />
            <Circle cx={19.8} cy={10.8} r={0.85} fill={stroke} opacity={0.65} />
          </G>
        );

      case 'leaf':
        return (
          <G>
            {/* Organic eucalyptus/botanical leaf with central midrib */}
            <Path
              d="M19.4 4.6C12.2 4.8 6.4 8.6 5.6 15.8C5.5 16.9 5.9 17.9 6.8 18.4C7.7 18.9 8.8 19.1 10 18.9C16.2 17.9 19.4 12.1 19.4 4.6Z"
              fill={fillAccent}
              fillOpacity={duotoneOpacity}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M4.8 19.6C8.4 16 12.4 12.2 16.2 8.4"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
            />
          </G>
        );

      case 'music':
        return (
          <G>
            {/* Serene acoustic note with subtle sound wave arc */}
            <Ellipse
              cx={8.2}
              cy={17.6}
              rx={2.7}
              ry={2.1}
              fill={fillAccent}
              fillOpacity={duotoneOpacity + 0.06}
              stroke={stroke}
              strokeWidth={strokeWidth}
            />
            <Path
              d="M10.9 17.4V6.2L17.8 4.6V14.8"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <Ellipse
              cx={15.4}
              cy={15.4}
              rx={2.4}
              ry={1.9}
              fill={fillAccent}
              fillOpacity={duotoneOpacity + 0.06}
              stroke={stroke}
              strokeWidth={strokeWidth}
            />
            <Path
              d="M10.9 9.5L17.8 7.9"
              stroke={stroke}
              strokeWidth={strokeWidth * 0.85}
              strokeLinecap="round"
              strokeOpacity={0.65}
            />
          </G>
        );

      case 'prayer':
        return (
          <G>
            {/* Sunlit stone chapel archway with subtle dawn light */}
            <Path
              d="M5.5 20V11C5.5 7.4 8.4 4.5 12 4.5C15.6 4.5 18.5 7.4 18.5 11V20"
              fill={fillAccent}
              fillOpacity={duotoneOpacity}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Line
              x1={4}
              y1={20}
              x2={20}
              y2={20}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
            <Line
              x1={12}
              y1={8.5}
              x2={12}
              y2={15.2}
              stroke={stroke}
              strokeWidth={strokeWidth * 0.9}
              strokeLinecap="round"
            />
            <Line
              x1={9.4}
              y1={11.1}
              x2={14.6}
              y2={11.1}
              stroke={stroke}
              strokeWidth={strokeWidth * 0.9}
              strokeLinecap="round"
            />
          </G>
        );

      case 'scripture':
        return (
          <G>
            {/* Open illuminated Scripture with gentle ribbon bookmark */}
            <Path
              d="M3.5 6.4C5.7 5.5 8.8 5.6 12 7.2C15.2 5.6 18.3 5.5 20.5 6.4V17.6C18.2 16.8 15.2 16.9 12 18.5C8.8 16.9 5.8 16.8 3.5 17.6V6.4Z"
              fill={fillAccent}
              fillOpacity={duotoneOpacity}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinejoin="round"
            />
            <Line
              x1={12}
              y1={7.2}
              x2={12}
              y2={18.5}
              stroke={stroke}
              strokeWidth={strokeWidth * 0.9}
              strokeLinecap="round"
            />
            <Path
              d="M15.2 6.4V11.8L16.6 10.7L18 11.8V6.1"
              stroke={stroke}
              strokeWidth={strokeWidth * 0.85}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </G>
        );

      case 'olive':
        return (
          <G>
            {/* Graceful Mediterranean olive branch */}
            <Path
              d="M4.5 19.2C8.5 16.2 12.8 12.4 18.8 6.2"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M11.6 13.1C9.5 12.4 8.2 10.5 8.6 8.4C10.8 8.3 12.4 10 11.6 13.1Z"
              fill={fillAccent}
              fillOpacity={duotoneOpacity + 0.06}
              stroke={stroke}
              strokeWidth={strokeWidth * 0.9}
              strokeLinejoin="round"
            />
            <Path
              d="M15.5 9.3C15.1 7.1 16.2 5.2 18.4 4.5C19.1 6.6 17.9 8.7 15.5 9.3Z"
              fill={fillAccent}
              fillOpacity={duotoneOpacity + 0.06}
              stroke={stroke}
              strokeWidth={strokeWidth * 0.9}
              strokeLinejoin="round"
            />
            <Path
              d="M12.6 12.6C14.8 12.4 16.8 13.5 17.4 15.5C15.2 16.2 13.3 14.9 12.6 12.6Z"
              fill={fillAccent}
              fillOpacity={duotoneOpacity + 0.06}
              stroke={stroke}
              strokeWidth={strokeWidth * 0.9}
              strokeLinejoin="round"
            />
          </G>
        );

      case 'examen':
        return (
          <G>
            {/* Warm beeswax evening candle with gentle glow */}
            <Path
              d="M12 4.2C12 4.2 14.2 6.6 14.2 8.2C14.2 9.4 13.2 10.4 12 10.4C10.8 10.4 9.8 9.4 9.8 8.2C9.8 6.6 12 4.2 12 4.2Z"
              fill={fillAccent}
              fillOpacity={duotoneOpacity + 0.14}
              stroke={stroke}
              strokeWidth={strokeWidth * 0.95}
              strokeLinejoin="round"
            />
            <Path
              d="M8.8 12.4H15.2V19.6H8.8V12.4Z"
              fill={fillAccent}
              fillOpacity={duotoneOpacity}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinejoin="round"
            />
            <Line
              x1={6.4}
              y1={19.6}
              x2={17.6}
              y2={19.6}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
          </G>
        );
    }
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {renderGlyph()}
    </Svg>
  );
}
