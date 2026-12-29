import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export type TimePeriod = 'morning' | 'afternoon' | 'evening';

export const TIME_PERIODS: readonly TimePeriod[] = ['morning', 'afternoon', 'evening'] as const;

export interface CircadianPalette {
  // Painterly horizon & celestial sky
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  orbCore: string;
  orbHalo: string;
  orbHaloOuter: string;
  cloudFill: string;
  starFill: string;
  hillFar: string;
  hillMid: string;
  hillNear: string;
  botanicalAccent: string;
  waterRibbon: string;
  lanternGlow: string;

  // Canvas & elevated surfaces
  bgCanvas: string;
  surfaceCard: string;
  surfaceCardSubtle: string;
  surfaceGlass: string;
  surfaceGlassStrong: string;
  borderSubtle: string;
  borderStrong: string;

  // High-contrast ink tokens (WCAG AA/AAA)
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textOnAccent: string;
  textOnSuccess: string;
  textOnHorizon: string;
  textOnHorizonSubtle: string;

  // Semantic & goal-gradient accents
  accentPrimary: string;
  accentSoft: string;
  accentGlow: string;
  accentWarm: string;
  successBloom: string;
  successSoft: string;
  progressTrack: string;
  progressFill: string;
  dangerSoft: string;
  dangerText: string;
}

export interface CircadianShadows {
  card: ViewStyle;
  floating: ViewStyle;
  cta: ViewStyle;
  subtle: ViewStyle;
}

export interface CircadianTheme {
  period: TimePeriod;
  label: string;
  worldName: string;
  isDark: boolean;
  statusBarStyle: 'dark' | 'light';
  colors: CircadianPalette;
  shadows: CircadianShadows;
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 44,
  screenPadding: 20,
  cardPadding: 20,
} as const;

export const radii = {
  xs: 8,
  sm: 12,
  icon: 14,
  md: 18,
  card: 24,
  sheet: 28,
  pill: 999,
} as const;

const SERIF_FONT = Platform.select<string>({
  web: "Georgia, 'Iowan Old Style', 'Times New Roman', serif",
  ios: 'Georgia',
  default: 'serif',
});

const SANS_FONT = Platform.select<string>({
  web: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, sans-serif",
  ios: 'System',
  default: 'sans-serif',
});

export const fontFamily = {
  serif: SERIF_FONT,
  sans: SANS_FONT,
} as const;

export const typography: Record<
  | 'displayHero'
  | 'displayTimer'
  | 'titleLarge'
  | 'titleMedium'
  | 'bodyStrong'
  | 'bodyRegular'
  | 'labelMedium'
  | 'caption'
  | 'tabularCaption',
  TextStyle
> = {
  displayHero: {
    fontFamily: SERIF_FONT,
    fontSize: 31,
    lineHeight: 38,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  displayTimer: {
    fontFamily: SANS_FONT,
    fontSize: 46,
    lineHeight: 52,
    fontWeight: '500',
    letterSpacing: -1.0,
    fontVariant: ['tabular-nums'],
  },
  titleLarge: {
    fontFamily: SERIF_FONT,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  titleMedium: {
    fontFamily: SERIF_FONT,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  bodyStrong: {
    fontFamily: SANS_FONT,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    letterSpacing: 0,
  },
  bodyRegular: {
    fontFamily: SANS_FONT,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
    letterSpacing: 0,
  },
  labelMedium: {
    fontFamily: SANS_FONT,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  caption: {
    fontFamily: SANS_FONT,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    letterSpacing: 0.25,
  },
  tabularCaption: {
    fontFamily: SANS_FONT,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 0.15,
    fontVariant: ['tabular-nums'],
  },
};

export function createAmbientShadow(params: {
  color: string;
  opacity: number;
  radius: number;
  offsetY: number;
  elevation: number;
}): ViewStyle {
  return {
    shadowColor: params.color,
    shadowOffset: { width: 0, height: params.offsetY },
    shadowOpacity: params.opacity,
    shadowRadius: params.radius,
    elevation: Platform.OS === 'android' ? params.elevation : 0,
  };
}

export const THEMES: Record<TimePeriod, CircadianTheme> = {
  morning: {
    period: 'morning',
    label: 'Morning',
    worldName: 'Warm Dawn',
    isDark: false,
    statusBarStyle: 'dark',
    colors: {
      skyTop: '#FDE8D7',
      skyMid: '#F9CEB0',
      skyHorizon: '#F4B38E',
      orbCore: '#FFF9EC',
      orbHalo: 'rgba(255, 224, 178, 0.58)',
      orbHaloOuter: 'rgba(255, 212, 160, 0.26)',
      cloudFill: 'rgba(255, 250, 245, 0.76)',
      starFill: 'rgba(255, 249, 236, 0.45)',
      hillFar: '#E3A48F',
      hillMid: '#C77F73',
      hillNear: '#8C5157',
      botanicalAccent: '#6F3D44',
      waterRibbon: 'rgba(255, 232, 215, 0.45)',
      lanternGlow: '#F8D49A',

      bgCanvas: '#FFF9F3',
      surfaceCard: '#FFFFFF',
      surfaceCardSubtle: '#FDF2E9',
      surfaceGlass: 'rgba(255, 250, 245, 0.82)',
      surfaceGlassStrong: 'rgba(255, 250, 245, 0.92)',
      borderSubtle: 'rgba(140, 81, 87, 0.12)',
      borderStrong: 'rgba(140, 81, 87, 0.22)',

      textPrimary: '#2E1F27',
      textSecondary: '#664E56',
      textMuted: '#786068',
      textOnAccent: '#FFFDFB',
      textOnSuccess: '#FFFFFF',
      textOnHorizon: '#2E1F27',
      textOnHorizonSubtle: '#583A44',

      accentPrimary: '#B94E35',
      accentSoft: '#FCE7DD',
      accentGlow: 'rgba(185, 78, 53, 0.22)',
      accentWarm: '#DF8B4C',
      successBloom: '#3D7A5E',
      successSoft: '#E4F2EB',
      progressTrack: 'rgba(185, 78, 53, 0.15)',
      progressFill: '#C96244',
      dangerSoft: '#FCE8E6',
      dangerText: '#9E3730',
    },
    shadows: {
      card: createAmbientShadow({
        color: '#2E1F27',
        opacity: 0.06,
        radius: 20,
        offsetY: 8,
        elevation: 3,
      }),
      floating: createAmbientShadow({
        color: '#5C3039',
        opacity: 0.1,
        radius: 24,
        offsetY: 10,
        elevation: 5,
      }),
      cta: createAmbientShadow({
        color: '#B94E35',
        opacity: 0.24,
        radius: 16,
        offsetY: 6,
        elevation: 4,
      }),
      subtle: createAmbientShadow({
        color: '#2E1F27',
        opacity: 0.04,
        radius: 10,
        offsetY: 3,
        elevation: 1,
      }),
    },
  },

  afternoon: {
    period: 'afternoon',
    label: 'Afternoon',
    worldName: 'Sunlit Meadow',
    isDark: false,
    statusBarStyle: 'dark',
    colors: {
      skyTop: '#CFE7F7',
      skyMid: '#E5F2EC',
      skyHorizon: '#F8EED8',
      orbCore: '#FFFDF0',
      orbHalo: 'rgba(255, 238, 186, 0.65)',
      orbHaloOuter: 'rgba(255, 242, 200, 0.28)',
      cloudFill: 'rgba(255, 255, 255, 0.82)',
      starFill: 'rgba(255, 253, 240, 0.40)',
      hillFar: '#A2C7B5',
      hillMid: '#75A38D',
      hillNear: '#46705E',
      botanicalAccent: '#325546',
      waterRibbon: 'rgba(207, 231, 247, 0.56)',
      lanternGlow: '#F6DB98',

      bgCanvas: '#F5F9F6',
      surfaceCard: '#FFFFFF',
      surfaceCardSubtle: '#EAF2EC',
      surfaceGlass: 'rgba(246, 251, 248, 0.82)',
      surfaceGlassStrong: 'rgba(246, 251, 248, 0.92)',
      borderSubtle: 'rgba(46, 85, 68, 0.11)',
      borderStrong: 'rgba(46, 85, 68, 0.22)',

      textPrimary: '#1C3129',
      textSecondary: '#476257',
      textMuted: '#5D776C',
      textOnAccent: '#FFFFFF',
      textOnSuccess: '#FFFFFF',
      textOnHorizon: '#1C3129',
      textOnHorizonSubtle: '#355347',

      accentPrimary: '#2E6E56',
      accentSoft: '#E0F0E9',
      accentGlow: 'rgba(46, 110, 86, 0.20)',
      accentWarm: '#D4943A',
      successBloom: '#2E6E56',
      successSoft: '#E2F2EA',
      progressTrack: 'rgba(46, 110, 86, 0.14)',
      progressFill: '#347A60',
      dangerSoft: '#FCEAE8',
      dangerText: '#9E3D36',
    },
    shadows: {
      card: createAmbientShadow({
        color: '#1C3129',
        opacity: 0.06,
        radius: 20,
        offsetY: 8,
        elevation: 3,
      }),
      floating: createAmbientShadow({
        color: '#1C3129',
        opacity: 0.09,
        radius: 24,
        offsetY: 10,
        elevation: 5,
      }),
      cta: createAmbientShadow({
        color: '#2E6E56',
        opacity: 0.22,
        radius: 16,
        offsetY: 6,
        elevation: 4,
      }),
      subtle: createAmbientShadow({
        color: '#1C3129',
        opacity: 0.04,
        radius: 10,
        offsetY: 3,
        elevation: 1,
      }),
    },
  },

  evening: {
    period: 'evening',
    label: 'Evening',
    worldName: 'Velvet Twilight',
    isDark: true,
    statusBarStyle: 'light',
    colors: {
      skyTop: '#12172E',
      skyMid: '#23294D',
      skyHorizon: '#483C69',
      orbCore: '#FAF3DF',
      orbHalo: 'rgba(232, 217, 178, 0.28)',
      orbHaloOuter: 'rgba(228, 185, 116, 0.14)',
      cloudFill: 'rgba(182, 174, 219, 0.18)',
      starFill: 'rgba(250, 243, 223, 0.84)',
      hillFar: '#363259',
      hillMid: '#252344',
      hillNear: '#16162E',
      botanicalAccent: '#0F1024',
      waterRibbon: 'rgba(182, 174, 219, 0.16)',
      lanternGlow: '#F2C679',

      bgCanvas: '#131629',
      surfaceCard: '#1E223D',
      surfaceCardSubtle: '#272C4D',
      surfaceGlass: 'rgba(26, 30, 54, 0.78)',
      surfaceGlassStrong: 'rgba(26, 30, 54, 0.90)',
      borderSubtle: 'rgba(235, 228, 250, 0.12)',
      borderStrong: 'rgba(235, 228, 250, 0.24)',

      textPrimary: '#F5F1E8',
      textSecondary: '#B9B5CE',
      textMuted: '#948FAA',
      textOnAccent: '#181A2E',
      textOnSuccess: '#13221B',
      textOnHorizon: '#F5F1E8',
      textOnHorizonSubtle: '#CFCBE0',

      accentPrimary: '#E4B974',
      accentSoft: 'rgba(228, 185, 116, 0.16)',
      accentGlow: 'rgba(228, 185, 116, 0.26)',
      accentWarm: '#F2C679',
      successBloom: '#8CC5A8',
      successSoft: 'rgba(140, 197, 168, 0.14)',
      progressTrack: 'rgba(228, 185, 116, 0.16)',
      progressFill: '#E4B974',
      dangerSoft: 'rgba(224, 118, 112, 0.18)',
      dangerText: '#F29A94',
    },
    shadows: {
      card: createAmbientShadow({
        color: '#070914',
        opacity: 0.34,
        radius: 22,
        offsetY: 10,
        elevation: 4,
      }),
      floating: createAmbientShadow({
        color: '#05060F',
        opacity: 0.42,
        radius: 28,
        offsetY: 12,
        elevation: 6,
      }),
      cta: createAmbientShadow({
        color: '#E4B974',
        opacity: 0.26,
        radius: 16,
        offsetY: 6,
        elevation: 4,
      }),
      subtle: createAmbientShadow({
        color: '#070914',
        opacity: 0.22,
        radius: 10,
        offsetY: 3,
        elevation: 2,
      }),
    },
  },
};

let activeThemes: Record<TimePeriod, CircadianTheme> = THEMES;

export function setActiveThemes(themes: Record<TimePeriod, CircadianTheme>): void {
  activeThemes = themes;
}

export function getTheme(period: TimePeriod): CircadianTheme {
  return activeThemes[period] ?? THEMES[period];
}

export function getCurrentTimePeriod(date: Date = new Date()): TimePeriod {
  const hour = date.getHours();
  if (hour >= 4 && hour < 12) {
    return 'morning';
  }
  if (hour >= 12 && hour < 18) {
    return 'afternoon';
  }
  return 'evening';
}
