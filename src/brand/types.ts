import type { ImageSourcePropType } from 'react-native';
import type { CircadianPalette, CircadianTheme, TimePeriod } from '../theme/tokens';
import type {
  AmbientSoundKey,
  HabitIconKey,
  HabitTemplate,
  MoodKey,
  RoutineConfig,
  RoutinePeriod,
  ScripturePassage,
} from '../types/routine';

export type ArtPackSeason = 'core' | 'spring' | 'summer' | 'autumn' | 'winter';

export interface ArtPackDefinition {
  id: string;
  season: ArtPackSeason;
  title: string;
  subtitle: string;
  description: string;
  tier: 'free' | 'paid';
  available: boolean;
  priceLabel: string;
  iapProductId?: string;
  /** Preview swatch hex colors used in the gallery postcard when artwork is upcoming */
  paletteSwatches: readonly [string, string, string];
  /** Ordered scene keys showcased in the gallery preview strip */
  featuredSceneKeys: readonly HabitIconKey[];
  /** Scene descriptors overriding core scenes for this pack */
  scenes: Partial<Record<HabitIconKey, BrandSceneDescriptor>>;
  /** Platform-specific media resolver for this pack's scenes (returns null to fall back to core) */
  getSceneMedia?: (key: HabitIconKey) => BrandSceneMediaAsset | null;
  /** Optional subtle circadian palette overrides harmonizing UI with the season */
  themeOverrides?: Partial<Record<TimePeriod, Partial<CircadianPalette>>>;
  /** Optional matching alternate iOS Home Screen icon key */
  alternateIconLabel?: string;
}

export interface AllSeasonsPassOffer {
  id: string;
  title: string;
  subtitle: string;
  priceLabel: string;
  iapProductId: string;
}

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

export interface BrandStreakCopy {
  /** Small caps label under the big number, e.g. "day streak". */
  unitSingular: string;
  unitPlural: string;
  /** Big headline per period, e.g. "Morning complete". */
  periodCompleteTitles: Record<RoutinePeriod, string>;
  /** Headline when all three periods are done today. */
  fullDayTitle: string;
  /** Line shown when this completion started a brand-new streak (streak === 1). */
  beginLine: string;
  /** Line shown when this completion extended the streak; `{n}` is replaced. */
  extendedLine: string;
  /** Line shown when today already counted (second/third period). */
  keptLine: string;
  newBestLabel: string;
  continueCta: string;
  /** Optional per-period verse shown under the headline (Christian skin). */
  verses?: Record<RoutinePeriod, ScripturePassage>;
}

export interface BrandReminderCopy {
  /** Notification title per routine. */
  titles: Record<RoutinePeriod, string>;
  /** Body with {routine}, {steps}, {noun}, {minutes} placeholders. */
  bodyTemplate: string;
  /** Appended when a streak is alive; {n} = streak days. */
  streakLine: string;
  settingsTitle: string;
  settingsDescription: string;
  /** Shown when the browser/OS hasn't granted permission yet. */
  allowCta: string;
  /** Shown when permission was denied at the system level. */
  deniedHelp: string;
  /** Shown on iOS while delivery is provisional (quiet). */
  quietHelp: string;
}

export interface BrandCopy {
  streak: BrandStreakCopy;
  reminders: BrandReminderCopy;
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
  artPacks: readonly ArtPackDefinition[];
  allSeasonsPass: AllSeasonsPassOffer;
  createDefaultRoutines: () => Record<RoutinePeriod, RoutineConfig>;
  habitTemplates: readonly HabitTemplate[];
  getDailyVerse?: (dateKey: string, period: RoutinePeriod) => ScripturePassage | null;
  verseLibrary?: readonly ScripturePassage[];
}
