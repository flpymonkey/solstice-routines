import type { BrandConfig } from '../../src/brand/types';
import {
  HABIT_TEMPLATES,
  MOOD_OPTIONS,
  createDefaultRoutines,
} from '../../src/data/defaultRoutines';
import { THEMES } from '../../src/theme/tokens';
import appMeta from './app-meta.json';
import { SOLSTICE_ALL_SEASONS_PASS, SOLSTICE_ART_PACKS } from './packs';
import { getBrandSceneMedia } from './sceneMedia';
import { SOLSTICE_ICON_KEYS, SOLSTICE_SCENES } from './scenes';

export const brandConfig: BrandConfig = {
  meta: appMeta,
  features: {
    scripture: false,
    dailyAnchorVerse: false,
  },
  themes: THEMES,
  copy: {
    periodLabels: {
      morning: 'Morning',
      afternoon: 'Afternoon',
      evening: 'Evening',
    },
    periodGreetings: {
      morning: 'Your morning begins softly',
      afternoon: 'A quiet midday reset',
      evening: 'Let the day soften',
    },
    periodCtaLabels: {
      morning: {
        begin: 'Begin Ritual',
        continue: 'Continue Ritual',
        replay: 'Replay Ritual',
      },
      afternoon: {
        begin: 'Begin Reset',
        continue: 'Continue Reset',
        replay: 'Replay Reset',
      },
      evening: {
        begin: 'Begin Unwind',
        continue: 'Continue Unwind',
        replay: 'Replay Unwind',
      },
    },
    reminders: {
      titles: {
        morning: 'Your morning ritual is ready',
        afternoon: 'A quiet reset is waiting',
        evening: 'Time to unwind',
      },
      bodyTemplate: '{steps} gentle {noun} · {minutes} min.',
      streakLine: 'Keep your {n}-day streak glowing 🔥',
      settingsTitle: 'Daily reminders',
      settingsDescription: 'A gentle nudge at each routine’s time — skipped once it’s done.',
      allowCta: 'Allow notifications',
      deniedHelp: 'Notifications are blocked. Allow them for this app in your device or browser settings.',
      quietHelp: 'Arriving quietly in Notification Center. Tap “Keep” on one to get banners.',
    },
    streak: {
      unitSingular: 'day streak',
      unitPlural: 'day streak',
      periodCompleteTitles: {
        morning: 'Morning complete',
        afternoon: 'Afternoon complete',
        evening: 'Evening complete',
      },
      fullDayTitle: 'A whole day, fully lived',
      beginLine: 'A new streak begins today. Come back tomorrow to keep it glowing.',
      extendedLine: '{n} days in a row. Your rhythm is becoming who you are.',
      keptLine: 'Today already counts — this one is pure bonus light.',
      newBestLabel: 'New personal best',
      continueCta: 'Carry this forward',
    },
    celebrationHeadlines: {
      morning: 'Your morning is set in light',
      afternoon: 'Your afternoon feels steady',
      evening: 'Your evening is gently closed',
    },
    celebrationSubtitles: {
      morning: 'You began the day with calm clarity and unhurried presence.',
      afternoon: 'Your pace is restored — carry this quiet steadiness forward.',
      evening: 'The day is softly set down. Rest deeply tonight.',
    },
    partialCelebrationHeadline: 'A gentle pause well taken',
    partialCelebrationSubtitle:
      'Every small step counts. Come back to the rest whenever you feel ready.',
    emptyRoutineSummary: 'Shape your own calm ritual',
    emptyRoutineAction: 'Add Steps',
    stepsNounSingular: 'step',
    stepsNounPlural: 'steps',
    customizeButton: 'Customize',
    customizeSheetTitle: 'Customize Routine',
    customizeSheetSubtitle: 'Shape steps, pacing, and gentle cues',
    rhythmButton: 'Rhythm',
    rhythmSheetTitle: 'Your Rhythm',
    rhythmSheetSubtitle: 'Quiet consistency, day by day',
    soundButton: 'Sound',
    reflectionLabel: 'Evening note (optional)',
    reflectionPlaceholder: 'One quiet thought or gratitude from today...',
    moodPrompt: 'How does your mind feel now?',
    completeStepCta: 'Complete Step',
    completeFinalStepCta: 'Finish Ritual',
    skipStepCta: 'Skip gently',
    saveReflectionCta: 'Save & Close',
    returnHomeCta: 'Return to Today',
    syncSignInPrompt: 'Sign in with Google to save across devices',
    ambientChoices: [
      { key: 'morning', label: 'Morning Dawn' },
      { key: 'afternoon', label: 'Afternoon Meadow' },
      { key: 'evening', label: 'Evening Twilight' },
      { key: 'off', label: 'Silence' },
    ],
    moodOptions: MOOD_OPTIONS.map((m) => ({
      key: m.key,
      label: m.label,
      description: m.caption,
    })),
    morningShield: {
      settingsTitle: 'Settings',
      settingsSubtitle: 'Quiet guardrails & preferences',
      toggleTitle: 'Morning App Lock',
      toggleDescription:
        'Keep distracting apps paused each morning until your Morning Ritual is complete.',
      shieldOverlayTitle: 'Morning Ritual First',
      shieldOverlaySubtitle:
        'Complete your morning steps in Solstice to unlock your apps.',
      shieldOverlayPrimaryButton: 'Back to Stillness',
      shieldIconSystemName: 'sun.horizon.fill',
      chooseAppsCta: 'Choose Apps to Block',
      changeAppsCta: 'Edit Blocked Apps',
      grantAccessCta: 'Allow Screen Time Access',
      lockedStatusLabel: 'Apps paused until Morning Ritual is complete',
      unlockedStatusLabel: 'Morning Ritual complete · apps unlocked for today',
      scheduledStatusLabel: 'Scheduled for tomorrow morning',
    },
  },
  iconKeys: SOLSTICE_ICON_KEYS,
  iconLabels: {
    water: 'Hydrate',
    stretch: 'Stretch',
    breath: 'Breath',
    sun: 'Sunlight',
    walk: 'Walk',
    tea: 'Tea & Nourish',
    leaf: 'Nature',
    sparkle: 'Intention',
    moon: 'Unwind',
    journal: 'Journal',
    book: 'Read',
    music: 'Sound',
  },
  scenes: SOLSTICE_SCENES,
  getSceneMedia: getBrandSceneMedia,
  artPacks: SOLSTICE_ART_PACKS,
  allSeasonsPass: SOLSTICE_ALL_SEASONS_PASS,
  createDefaultRoutines,
  habitTemplates: HABIT_TEMPLATES,
};
