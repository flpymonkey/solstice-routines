import type { BrandConfig } from '../../src/brand/types';
import type {
  HabitTemplate,
  RoutineConfig,
  RoutinePeriod,
} from '../../src/types/routine';
import appMeta from './app-meta.json';
import { SELAH_ALL_SEASONS_PASS, SELAH_ART_PACKS } from './packs';
import { getBrandSceneMedia } from './sceneMedia';
import { SELAH_ICON_KEYS, SELAH_SCENES } from './scenes';
import { SELAH_THEMES } from './themes';
import { SELAH_VERSE_LIBRARY, getSelahDailyVerse } from './verses';

const INITIAL_TIMESTAMP = '2026-01-01T00:00:00.000Z';

function createSelahDefaultRoutines(): Record<RoutinePeriod, RoutineConfig> {
  return {
    morning: {
      period: 'morning',
      title: 'Morning Devotion',
      subtitle: 'Begin the day in stillness, gratitude, and the Word',
      reminderTime: '07:00',
      ambientSound: 'morning',
      updatedAt: INITIAL_TIMESTAMP,
      scripture: {
        reference: 'Lamentations 3:22–23',
        text: 'The steadfast love of the LORD never ceases; His mercies are new every morning.',
        translation: 'BSB',
      },
      habits: [
        {
          id: 'selah-morning-gratitude',
          title: 'Offer the morning in gratitude',
          cue: 'Before checking your phone, thank God for the gift of a new day',
          durationMinutes: 2,
          icon: 'prayer',
          scripture: {
            reference: 'Lamentations 3:22–23',
            text: 'His mercies never come to an end; they are new every morning.',
            translation: 'BSB',
          },
        },
        {
          id: 'selah-morning-scripture',
          title: 'Read today’s Scripture slowly',
          cue: 'Read a short passage aloud and linger over one phrase that speaks to you',
          durationMinutes: 5,
          icon: 'scripture',
          scripture: {
            reference: 'Psalm 119:105',
            text: 'Your word is a lamp to my feet and a light to my path.',
            translation: 'BSB',
          },
        },
        {
          id: 'selah-morning-breath-prayer',
          title: 'Stillness & breath prayer',
          cue: 'Inhale softly: “Lord, You are near.” Exhale slowly: “Here is my heart.”',
          durationMinutes: 3,
          icon: 'breath',
          scripture: {
            reference: 'Psalm 46:10',
            text: 'Be still, and know that I am God.',
            translation: 'BSB',
          },
        },
        {
          id: 'selah-morning-entrust',
          title: 'Entrust today’s work to God',
          cue: 'Place your meetings, loved ones, and worries quietly in His hands',
          durationMinutes: 3,
          icon: 'sun',
          scripture: {
            reference: 'Proverbs 16:3',
            text: 'Commit your works to the LORD, and your plans will be achieved.',
            translation: 'BSB',
          },
        },
      ],
    },
    afternoon: {
      period: 'afternoon',
      title: 'Midday Pause',
      subtitle: 'Return your heart to peace in the middle of the day',
      reminderTime: '13:00',
      ambientSound: 'afternoon',
      updatedAt: INITIAL_TIMESTAMP,
      scripture: {
        reference: 'Isaiah 26:3',
        text: 'You will keep in perfect peace the steadfast of mind, because he trusts in You.',
        translation: 'BSB',
      },
      habits: [
        {
          id: 'selah-afternoon-walk',
          title: 'Walk & notice creation',
          cue: 'Step outside, lift your eyes to the sky, and thank God for His handiwork',
          durationMinutes: 6,
          icon: 'walk',
          scripture: {
            reference: 'Psalm 19:1',
            text: 'The heavens declare the glory of God; the skies proclaim the work of His hands.',
            translation: 'BSB',
          },
        },
        {
          id: 'selah-afternoon-tea',
          title: 'Warm cup & quiet thanks',
          cue: 'Pause with water or tea and name three small mercies from this morning',
          durationMinutes: 3,
          icon: 'tea',
          scripture: {
            reference: '1 Thessalonians 5:18',
            text: 'Give thanks in every circumstance, for this is God’s will for you in Christ Jesus.',
            translation: 'BSB',
          },
        },
        {
          id: 'selah-afternoon-release',
          title: 'Release midday anxiety',
          cue: 'Unclench your hands and surrender whatever is weighing heavily on your mind',
          durationMinutes: 3,
          icon: 'olive',
          scripture: {
            reference: '1 Peter 5:7',
            text: 'Cast all your anxiety on Him, because He cares for you.',
            translation: 'BSB',
          },
        },
        {
          id: 'selah-afternoon-intercede',
          title: 'Pray briefly for someone',
          cue: 'Bring one friend, family member, or neighbor before the Lord in blessing',
          durationMinutes: 3,
          icon: 'sparkle',
          scripture: {
            reference: 'Philippians 4:7',
            text: 'The peace of God, which surpasses all understanding, will guard your hearts and your minds.',
            translation: 'BSB',
          },
        },
      ],
    },
    evening: {
      period: 'evening',
      title: 'Evening Examen',
      subtitle: 'Lay down your cares and rest in God’s faithfulness',
      reminderTime: '21:15',
      ambientSound: 'evening',
      updatedAt: INITIAL_TIMESTAMP,
      scripture: {
        reference: 'Psalm 4:8',
        text: 'I will lie down and sleep in peace, for You alone, O LORD, make me dwell in safety.',
        translation: 'BSB',
      },
      habits: [
        {
          id: 'selah-evening-quiet',
          title: 'Step away from noise',
          cue: 'Silence notifications, dim the room, and enter an unhurried evening sabbath',
          durationMinutes: 2,
          icon: 'moon',
          scripture: {
            reference: 'Matthew 11:28',
            text: 'Come to Me, all you who are weary and burdened, and I will give you rest.',
            translation: 'BSB',
          },
        },
        {
          id: 'selah-evening-examen',
          title: 'Evening Examen & gratitude',
          cue: 'Notice where you sensed God’s grace today and release any regrets to Him',
          durationMinutes: 5,
          icon: 'journal',
          scripture: {
            reference: 'Psalm 139:23',
            text: 'Search me, O God, and know my heart; test me and know my anxious thoughts.',
            translation: 'BSB',
          },
        },
        {
          id: 'selah-evening-psalm',
          title: 'Dwell on a bedtime Psalm',
          cue: 'Read a soothing Psalm slowly by warm light as your thoughts settle',
          durationMinutes: 5,
          icon: 'examen',
          scripture: {
            reference: 'Psalm 4:8',
            text: 'In peace I will lie down and sleep, for You alone, O LORD, make me dwell in safety.',
            translation: 'BSB',
          },
        },
        {
          id: 'selah-evening-worship',
          title: 'Rest in quiet worship',
          cue: 'Let a calm hymn or gentle soundscape guide your heart into peaceful sleep',
          durationMinutes: 4,
          icon: 'music',
          scripture: {
            reference: 'Psalm 23:2',
            text: 'He makes me lie down in green pastures; He leads me beside quiet waters.',
            translation: 'BSB',
          },
        },
      ],
    },
  };
}

const SELAH_HABIT_TEMPLATES: readonly HabitTemplate[] = [
  {
    id: 'tpl-selah-psalm',
    title: 'Read a morning Psalm',
    cue: 'Let one Psalm shape your thoughts before the rush of the day begins',
    durationMinutes: 4,
    icon: 'scripture',
    recommendedPeriod: 'morning',
    scripture: {
      reference: 'Psalm 143:8',
      text: 'Let me hear Your loving devotion in the morning, for I have put my trust in You.',
      translation: 'BSB',
    },
  },
  {
    id: 'tpl-selah-lords-prayer',
    title: 'Pray the Lord’s Prayer slowly',
    cue: 'Pause after each phrase and let the words settle gently in your heart',
    durationMinutes: 3,
    icon: 'prayer',
    recommendedPeriod: 'morning',
    scripture: {
      reference: 'Matthew 6:9',
      text: 'Our Father in heaven, hallowed be Your name.',
      translation: 'BSB',
    },
  },
  {
    id: 'tpl-selah-abide',
    title: 'Abide in quiet silence',
    cue: 'Sit without agenda for three unhurried minutes in God’s presence',
    durationMinutes: 3,
    icon: 'olive',
    recommendedPeriod: 'afternoon',
    scripture: {
      reference: 'John 15:4',
      text: 'Remain in Me, and I will remain in you.',
      translation: 'BSB',
    },
  },
  {
    id: 'tpl-selah-gratitude-list',
    title: 'Write three daily mercies',
    cue: 'Name three specific blessings God showed you since waking',
    durationMinutes: 4,
    icon: 'journal',
    recommendedPeriod: 'evening',
    scripture: {
      reference: 'Psalm 103:2',
      text: 'Bless the LORD, O my soul, and do not forget all His kind deeds.',
      translation: 'BSB',
    },
  },
  {
    id: 'tpl-selah-forgiveness',
    title: 'Release & forgive before sleep',
    cue: 'Hand over any lingering frustration so your heart rests lightly tonight',
    durationMinutes: 3,
    icon: 'examen',
    recommendedPeriod: 'evening',
    scripture: {
      reference: 'Ephesians 4:26',
      text: 'Do not let the sun set upon your anger.',
      translation: 'BSB',
    },
  },
  {
    id: 'tpl-selah-blessing',
    title: 'Pray a blessing over home',
    cue: 'Ask God’s peace and protection over everyone under your roof tonight',
    durationMinutes: 2,
    icon: 'moon',
    recommendedPeriod: 'evening',
    scripture: {
      reference: 'Numbers 6:24–26',
      text: 'The LORD bless you and keep you; the LORD lift up His countenance upon you and give you peace.',
      translation: 'BSB',
    },
  },
];

export const brandConfig: BrandConfig = {
  meta: appMeta,
  features: {
    scripture: true,
    dailyAnchorVerse: true,
  },
  themes: SELAH_THEMES,
  copy: {
    periodLabels: {
      morning: 'Morning',
      afternoon: 'Midday',
      evening: 'Evening',
    },
    periodGreetings: {
      morning: 'His mercies are new this morning',
      afternoon: 'Return to quiet waters',
      evening: 'Rest in His faithfulness tonight',
    },
    periodCtaLabels: {
      morning: {
        begin: 'Begin Devotion',
        continue: 'Continue Devotion',
        replay: 'Replay Devotion',
      },
      afternoon: {
        begin: 'Begin Midday Pause',
        continue: 'Continue Pause',
        replay: 'Replay Pause',
      },
      evening: {
        begin: 'Begin Examen',
        continue: 'Continue Examen',
        replay: 'Replay Examen',
      },
    },
    reminders: {
      titles: {
        morning: 'Begin your day with Him',
        afternoon: 'Pause and abide',
        evening: 'Rest in His peace',
      },
      bodyTemplate: '{routine} awaits · {steps} {noun}, {minutes} min.',
      streakLine: '{n} days of faithfulness 🔥',
      settingsTitle: 'Daily reminders',
      settingsDescription: 'A gentle call to prayer at each time you set — skipped once it’s kept.',
      allowCta: 'Allow notifications',
      deniedHelp: 'Notifications are blocked. Allow them for this app in your device or browser settings.',
      quietHelp: 'Arriving quietly in Notification Center. Tap “Keep” on one to get banners.',
    },
    streak: {
      unitSingular: 'day of faithfulness',
      unitPlural: 'days of faithfulness',
      periodCompleteTitles: {
        morning: 'Morning offered to God',
        afternoon: 'Midday pause kept',
        evening: 'Examen complete',
      },
      fullDayTitle: 'A whole day surrendered to Him',
      beginLine: 'A new season of faithfulness begins today. His mercies meet you again tomorrow.',
      extendedLine: '{n} days walking with Him. Small, steady faithfulness is becoming fruit.',
      keptLine: 'Today is already kept — this is overflow, received with gratitude.',
      newBestLabel: 'Longest season yet',
      continueCta: 'Go in peace',
      verses: {
        morning: {
          reference: 'Lamentations 3:22–23',
          text: 'His mercies never come to an end; they are new every morning. Great is Your faithfulness!',
          translation: 'BSB',
        },
        afternoon: {
          reference: 'Galatians 6:9',
          text: 'Let us not grow weary in well-doing, for in due time we will reap a harvest, if we do not give up.',
          translation: 'BSB',
        },
        evening: {
          reference: 'Psalm 4:8',
          text: 'I will lie down and sleep in peace, for You alone, O LORD, make me dwell in safety.',
          translation: 'BSB',
        },
      },
    },
    celebrationHeadlines: {
      morning: 'Your morning is anchored in grace',
      afternoon: 'Your heart is restored in peace',
      evening: 'Your day rests safely in His hands',
    },
    celebrationSubtitles: {
      morning: 'Walk forward unhurried, carrying His Word and peace with you.',
      afternoon: 'You paused to abide — step back into the day with a steady spirit.',
      evening: 'Everything from today is gently laid down. Sleep in peace tonight.',
    },
    partialCelebrationHeadline: 'A sacred pause well kept',
    partialCelebrationSubtitle:
      'Grace meets you right where you are. Return to the remaining steps whenever you are ready.',
    emptyRoutineSummary: 'Shape your personal rhythm of prayer and Scripture',
    emptyRoutineAction: 'Add Practices',
    stepsNounSingular: 'practice',
    stepsNounPlural: 'practices',
    customizeButton: 'Customize',
    customizeSheetTitle: 'Customize Rhythm',
    customizeSheetSubtitle: 'Shape practices, pacing, and paired Scripture',
    rhythmButton: 'Grace Log',
    rhythmSheetTitle: 'Grace & Rhythm',
    rhythmSheetSubtitle: 'Unrushed faithfulness, day by day',
    soundButton: 'Sound',
    reflectionLabel: 'Prayer or gratitude note (optional)',
    reflectionPlaceholder: 'A prayer, answered mercy, or verse that stayed with you...',
    moodPrompt: 'How is your heart resting now?',
    completeStepCta: 'Amen · Next Practice',
    completeFinalStepCta: 'Amen · Finish Devotion',
    skipStepCta: 'Move gently',
    saveReflectionCta: 'Save & Close',
    returnHomeCta: 'Return to Today',
    syncSignInPrompt: 'Sign in with Google to save your devotions across devices',
    ambientChoices: [
      { key: 'morning', label: 'Dawn Chapel Light' },
      { key: 'afternoon', label: 'Quiet Waters' },
      { key: 'evening', label: 'Evening Vespers' },
      { key: 'off', label: 'Sacred Silence' },
    ],
    moodOptions: [
      { key: 'calm', label: 'Peaceful', description: 'Still and unhurried in spirit' },
      { key: 'energized', label: 'Renewed', description: 'Strengthened for the day' },
      { key: 'grateful', label: 'Grateful', description: 'Aware of quiet mercies' },
      { key: 'grounded', label: 'Anchored', description: 'Steady in God’s Word' },
      { key: 'rested', label: 'Rested', description: 'Ready to lay down cares' },
    ],
    morningShield: {
      settingsTitle: 'Settings',
      settingsSubtitle: 'Guard your morning stillness',
      toggleTitle: 'Guard Your Morning',
      toggleDescription:
        'Keep distracting apps paused each morning until your Morning Devotion is complete.',
      shieldOverlayTitle: 'Seek First the Morning',
      shieldOverlaySubtitle:
        'Complete your Morning Devotion in Selah to unlock your apps.',
      shieldOverlayPrimaryButton: 'Return to Devotion',
      shieldIconSystemName: 'book.closed.fill',
      chooseAppsCta: 'Choose Apps to Block',
      changeAppsCta: 'Edit Blocked Apps',
      grantAccessCta: 'Allow Screen Time Access',
      lockedStatusLabel: 'Apps paused until Morning Devotion is complete',
      unlockedStatusLabel: 'Morning Devotion complete · apps unlocked for today',
      scheduledStatusLabel: 'Scheduled for tomorrow morning',
    },
    dailyVerseLabel: 'Verse for this hour',
    habitVersePickerLabel: 'Paired Bible verse (optional)',
    habitVersePlaceholderRef: 'e.g. Psalm 23:2',
    habitVersePlaceholderText: 'Short verse to dwell on during this practice...',
  },
  iconKeys: SELAH_ICON_KEYS,
  iconLabels: {
    prayer: 'Prayer Arch',
    scripture: 'Scripture',
    breath: 'Breath Prayer',
    sun: 'Morning Light',
    walk: 'Creation Walk',
    tea: 'Thanksgiving',
    olive: 'Olive Grove',
    sparkle: 'Intercession',
    moon: 'Sabbath Rest',
    journal: 'Examen',
    examen: 'Evening Psalm',
    music: 'Quiet Worship',
  },
  scenes: SELAH_SCENES,
  getSceneMedia: getBrandSceneMedia,
  artPacks: SELAH_ART_PACKS,
  allSeasonsPass: SELAH_ALL_SEASONS_PASS,
  createDefaultRoutines: createSelahDefaultRoutines,
  habitTemplates: SELAH_HABIT_TEMPLATES,
  getDailyVerse: getSelahDailyVerse,
  verseLibrary: SELAH_VERSE_LIBRARY,
};
