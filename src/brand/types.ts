import type { ImageSourcePropType } from 'react-native';
import type { CircadianTheme, TimePeriod } from '../theme/tokens';
import type {
  AmbientSoundKey,
  HabitIconKey,
  HabitTemplate,
  MoodKey,
  RoutineConfig,
  RoutinePeriod,
  ScripturePassage,
} from '../types/routine';

export interface BrandAppMeta {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  slug: string;
  bundleIdentifier: string;
  androidPackage: string;
  appGroup?: string;
  themeColor: string;
  backgroundColor: string;
  faviconSvg: string;
}

export interface BrandShieldCopy {
  settingsTitle: string;
  settingsSubtitle: string;
  toggleTitle: string;
  toggleDescription: string;
  shieldOverlayTitle: string;
  shieldOverlaySubtitle: string;
  shieldOverlayPrimaryButton: string;
  shieldIconSystemName: string;
  chooseAppsCta: string;
  changeAppsCta: string;
  grantAccessCta: string;
  lockedStatusLabel: string;
  unlockedStatusLabel: string;
  scheduledStatusLabel: string;
}

export interface BrandSceneDescriptor {
  key: HabitIconKey;
  title: string;
  atmosphere: string;
  webVideoUri: string;
  webPosterUri: string;
  /** Optional relative source folder ('shared' -> assets/scenes, 'brand' -> brands/<id>/scenes) */
  source?: 'shared' | 'brand';
}

export interface BrandSceneMediaAsset {
  posterSource: ImageSourcePropType;
  videoSource: number | { uri: string };
  webPosterUri?: string;
  webVideoUri?: string;
}

export interface BrandFeatures {
  /** Enables per-habit Bible verses in guided mode and customize modal. */
  scripture: boolean;
  /** Enables the rotating Daily Anchor Verse ribbon on TodayScreen. */
  dailyAnchorVerse: boolean;
}

export interface BrandCopy {
  periodLabels: Record<RoutinePeriod, string>;
  periodGreetings: Record<RoutinePeriod, string>;
  periodCtaLabels: Record<
    RoutinePeriod,
    { begin: string; continue: string; replay: string }
  >;
  celebrationHeadlines: Record<RoutinePeriod, string>;
  celebrationSubtitles: Record<RoutinePeriod, string>;
  partialCelebrationHeadline: string;
  partialCelebrationSubtitle: string;
  emptyRoutineSummary: string;
  emptyRoutineAction: string;
  stepsNounSingular: string;
  stepsNounPlural: string;
  customizeButton: string;
  customizeSheetTitle: string;
  customizeSheetSubtitle: string;
  rhythmButton: string;
  rhythmSheetTitle: string;
  rhythmSheetSubtitle: string;
  soundButton: string;
  reflectionLabel: string;
  reflectionPlaceholder: string;
  moodPrompt: string;
  completeStepCta: string;
  completeFinalStepCta: string;
  skipStepCta: string;
  saveReflectionCta: string;
  returnHomeCta: string;
  syncSignInPrompt: string;
  ambientChoices: ReadonlyArray<{ key: AmbientSoundKey; label: string }>;
  moodOptions: ReadonlyArray<{ key: MoodKey; label: string; description: string }>;
  morningShield: BrandShieldCopy;
  dailyVerseLabel?: string;
  habitVersePickerLabel?: string;
  habitVersePlaceholderRef?: string;
  habitVersePlaceholderText?: string;
}

export interface BrandConfig {
  meta: BrandAppMeta;
  features: BrandFeatures;
  themes: Record<TimePeriod, CircadianTheme>;
  copy: BrandCopy;
  /** Ordered list of 12 curated icon/scene keys surfaced by this brand. */
  iconKeys: readonly HabitIconKey[];
  iconLabels: Partial<Record<HabitIconKey, string>>;
  scenes: Partial<Record<HabitIconKey, BrandSceneDescriptor>>;
  getSceneMedia: (key: HabitIconKey) => BrandSceneMediaAsset;
  createDefaultRoutines: () => Record<RoutinePeriod, RoutineConfig>;
  habitTemplates: readonly HabitTemplate[];
  getDailyVerse?: (dateKey: string, period: RoutinePeriod) => ScripturePassage | null;
  verseLibrary?: readonly ScripturePassage[];
}
