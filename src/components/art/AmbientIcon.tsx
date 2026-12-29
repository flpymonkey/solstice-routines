import React from 'react';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';
import { useTheme } from '../../theme/ThemeContext';

export type AmbientIconKey = 'morning' | 'afternoon' | 'evening' | 'off';

export interface AmbientIconProps {
  name: AmbientIconKey;
  size?: number;
  color?: string;
  accentColor?: string;
  strokeWidth?: number;
}

export function AmbientIcon({
  name,
  size = 22,
  color,
  accentColor,
  strokeWidth = 1.75,
}: AmbientIconProps): React.ReactElement {
  const { theme } = useTheme();
  const stroke = color ?? theme.colors.accentPrimary;
  const fillAccent = accentColor ?? stroke;
  const duotoneOpacity = theme.isDark ? 0.24 : 0.18;

  const renderGlyph = (): React.ReactElement => {
    switch (name) {
      case 'morning':
        return (
          <G>
            {/* Warm dawn sun rising over horizon with delicate sunrays */}
            <Path
              d="M6.4 16C6.4 12.9 8.9 10.4 12 10.4C15.1 10.4 17.6 12.9 17.6 16"
              fill={fillAccent}
              fillOpacity={duotoneOpacity + 0.06}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
            <Line
              x1={3.2}
              y1={16}
              x2={20.8}
              y2={16}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
            <Line
              x1={6.4}
              y1={19.2}
              x2={17.6}
              y2={19.2}
              stroke={stroke}
              strokeWidth={strokeWidth * 0.85}
              strokeOpacity={0.5}
              strokeLinecap="round"
            />
            <Line x1={12} y1={4.4} x2={12} y2={6.8} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
            <Line x1={6.2} y1={6.8} x2={7.8} y2={8.4} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
            <Line x1={17.8} y1={6.8} x2={16.2} y2={8.4} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" />
            <Line x1={3.6} y1={11.8} x2={5.4} y2={12.4} stroke={stroke} strokeWidth={strokeWidth * 0.9} strokeLinecap="round" />
            <Line x1={20.4} y1={11.8} x2={18.6} y2={12.4} stroke={stroke} strokeWidth={strokeWidth * 0.9} strokeLinecap="round" />
          </G>
        );

      case 'afternoon':
        return (
          <G>
            {/* Sunlit botanical leaf paired with serene afternoon breeze */}
            <Path
              d="M18.8 4.4C13.6 4.6 9.5 7.2 8.8 12.2C8.7 13.1 9.1 13.8 9.8 14.2C10.5 14.6 11.4 14.7 12.3 14.5C16.6 13.7 18.8 9.6 18.8 4.4Z"
              fill={fillAccent}
              fillOpacity={duotoneOpacity + 0.04}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M7.4 15.8C10.2 13 13.2 10.2 16 7.4"
              stroke={stroke}
              strokeWidth={strokeWidth * 0.95}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M3.6 17.6H14.8C16.1 17.6 17 16.8 17 15.7"
              stroke={stroke}
              strokeWidth={strokeWidth * 0.9}
              strokeLinecap="round"
              fill="none"
              strokeOpacity={0.85}
            />
            <Path
              d="M5.6 20.4H12.4C13.4 20.4 14.2 19.8 14.4 19"
              stroke={stroke}
              strokeWidth={strokeWidth * 0.85}
              strokeLinecap="round"
              fill="none"
              strokeOpacity={0.55}
            />
          </G>
        );

      case 'evening':
        return (
          <G>
            {/* Velvet twilight crescent moon with 4-point star & constellations */}
            <Path
              d="M13.6 4.4C9.5 4.7 6.2 8.1 6.2 12.3C6.2 16.6 9.6 19.9 13.9 19.9C15.8 19.9 17.6 19.2 18.9 18C17.8 18.3 16.6 18.2 15.5 17.8C12.5 16.8 10.9 13.5 12 10.4C12.5 9 13.4 7.8 14.6 7C14.3 6 14 5.1 13.6 4.4Z"
              fill={fillAccent}
              fillOpacity={duotoneOpacity + 0.05}
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M18 5.2L18.6 7L20.4 7.6L18.6 8.2L18 10L17.4 8.2L15.6 7.6L17.4 7L18 5.2Z"
              fill={stroke}
            />
            <Circle cx={19.4} cy={12.6} r={1} fill={stroke} opacity={0.72} />
            <Circle cx={16.6} cy={11.8} r={0.75} fill={stroke} opacity={0.48} />
          </G>
        );

      case 'off':
        return (
          <G>
            {/* Serene acoustic wave hushed by a calm stillness line */}
            <Circle
              cx={12}
              cy={12}
              r={7.5}
              fill={fillAccent}
              fillOpacity={duotoneOpacity * 0.65}
            />
            <Path
              d="M4.2 12.2C5.9 10.4 7.8 10.4 9.5 12.2C11.2 14 13.1 14 14.8 12.2C16.5 10.4 18.3 10.4 19.8 12"
              stroke={stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeOpacity={0.55}
              fill="none"
            />
            <Line
              x1={5.2}
              y1={5.2}
              x2={18.8}
              y2={18.8}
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
