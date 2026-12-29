import {
  HabitTemplate,
  MoodKey,
  RoutineConfig,
  RoutinePeriod,
} from '../types/routine';

const INITIAL_TIMESTAMP = '2026-01-01T00:00:00.000Z';

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDefaultPeriodForTime(date: Date = new Date()): RoutinePeriod {
  const hour = date.getHours();
  if (hour >= 4 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 18) return 'afternoon';
  return 'evening';
}

export function createDefaultRoutines(): Record<RoutinePeriod, RoutineConfig> {
  return {
    morning: {
      period: 'morning',
      title: 'Morning Ritual',
      subtitle: 'Begin with warmth, light, and unhurried presence',
      reminderTime: '07:15',
      ambientSound: 'morning',
      updatedAt: INITIAL_TIMESTAMP,
      habits: [
        {
          id: 'morning-water',
          title: 'Drink a glass of water',
          cue: 'Sip slowly by a bright window before reaching for your phone',
          durationMinutes: 2,
          icon: 'water',
        },
        {
          id: 'morning-stretch',
          title: 'Gentle wake-up stretch',
          cue: 'Roll your shoulders, open your chest, and lengthen your spine',
          durationMinutes: 5,
          icon: 'stretch',
        },
        {
          id: 'morning-breath',
          title: 'Three quiet breaths',
          cue: 'Inhale softly for four counts, exhale slowly for six',
          durationMinutes: 3,
          icon: 'breath',
        },
        {
          id: 'morning-intention',
          title: 'Set one gentle intention',
          cue: 'Choose the single thing that will make today feel meaningful',
          durationMinutes: 3,
          icon: 'sun',
        },
      ],
    },
    afternoon: {
      period: 'afternoon',
      title: 'Afternoon Reset',
      subtitle: 'Pause the rush and restore calm midday clarity',
      reminderTime: '13:30',
      ambientSound: 'afternoon',
      updatedAt: INITIAL_TIMESTAMP,
      habits: [
        {
          id: 'afternoon-walk',
          title: 'Step into natural light',
          cue: 'Take a relaxed walk outside and let your eyes rest on the horizon',
          durationMinutes: 8,
          icon: 'walk',
        },
        {
          id: 'afternoon-tea',
          title: 'Refill water or warm tea',
          cue: 'Hydrate intentionally and notice the warmth in your hands',
          durationMinutes: 3,
          icon: 'tea',
        },
        {
          id: 'afternoon-posture',
          title: 'Unclench jaw & shoulders',
          cue: 'Drop your shoulders away from your ears and soften your gaze',
          durationMinutes: 2,
          icon: 'leaf',
        },
        {
          id: 'afternoon-pause',
          title: 'Screen-free mindful pause',
          cue: 'Close your tabs for a moment and breathe without multitasking',
          durationMinutes: 4,
          icon: 'sparkle',
        },
      ],
    },
    evening: {
      period: 'evening',
      title: 'Evening Unwind',
      subtitle: 'Soften the light and prepare body and mind for deep rest',
      reminderTime: '21:15',
      ambientSound: 'evening',
      updatedAt: INITIAL_TIMESTAMP,
      habits: [
        {
          id: 'evening-sunset',
          title: 'Digital sunset',
          cue: 'Dim your screens, silence notifications, and switch to warm lamps',
          durationMinutes: 2,
          icon: 'moon',
        },
        {
          id: 'evening-tidy',
          title: 'Reset one quiet corner',
          cue: 'Clear your desk or bedside table so tomorrow greets you gently',
          durationMinutes: 5,
          icon: 'sparkle',
        },
        {
          id: 'evening-gratitude',
          title: 'Note one small gratitude',
          cue: 'Name a quiet moment from today worth remembering',
          durationMinutes: 3,
          icon: 'journal',
        },
        {
          id: 'evening-reading',
          title: 'Quiet reading or soft music',
          cue: 'Spend a few unhurried pages letting the day dissolve',
          durationMinutes: 10,
          icon: 'book',
        },
      ],
    },
  };
}

export const DEFAULT_ROUTINES: Record<RoutinePeriod, RoutineConfig> =
  createDefaultRoutines();

export const HABIT_TEMPLATES: readonly HabitTemplate[] = [
  {
    id: 'tpl-morning-sunlight',
    title: 'Morning sky light',
    cue: 'Step onto a porch or open a window for natural daylight',
    durationMinutes: 5,
    icon: 'sun',
    recommendedPeriod: 'morning',
  },
  {
    id: 'tpl-morning-tea',
    title: 'Brew slow morning tea',
    cue: 'Savor the first warm cup before opening your inbox',
    durationMinutes: 4,
    icon: 'tea',
    recommendedPeriod: 'morning',
  },
  {
    id: 'tpl-morning-pages',
    title: 'Three-line morning note',
    cue: 'Clear lingering thoughts onto paper in a few honest lines',
    durationMinutes: 4,
    icon: 'journal',
    recommendedPeriod: 'morning',
  },
  {
    id: 'tpl-morning-bed',
    title: 'Smooth the duvet',
    cue: 'Begin with one calm, completed gesture in your space',
    durationMinutes: 2,
    icon: 'sparkle',
    recommendedPeriod: 'morning',
  },
  {
    id: 'tpl-afternoon-water',
    title: 'Midday hydration pause',
    cue: 'Drink a full glass of cool water away from your desk',
    durationMinutes: 1,
    icon: 'water',
    recommendedPeriod: 'afternoon',
  },
  {
    id: 'tpl-afternoon-stretch',
    title: 'Neck & wrist release',
    cue: 'Gently circle your wrists and tilt your ear toward each shoulder',
    durationMinutes: 3,
    icon: 'stretch',
    recommendedPeriod: 'afternoon',
  },
  {
    id: 'tpl-afternoon-breath',
    title: 'Box breathing reset',
    cue: 'Four slow cycles of inhale, hold, exhale, and rest',
    durationMinutes: 3,
    icon: 'breath',
    recommendedPeriod: 'afternoon',
  },
  {
    id: 'tpl-afternoon-music',
    title: 'Listen to one calm track',
    cue: 'Close your eyes for a single instrumental song to reset focus',
    durationMinutes: 4,
    icon: 'music',
    recommendedPeriod: 'afternoon',
  },
  {
    id: 'tpl-evening-herbal',
    title: 'Warm herbal infusion',
    cue: 'Steep chamomile or mint as a gentle signal that work is done',
    durationMinutes: 5,
    icon: 'tea',
    recommendedPeriod: 'evening',
  },
  {
    id: 'tpl-evening-walk',
    title: 'Twilight neighborhood stroll',
    cue: 'Take a slow loop outside as the evening air cools',
    durationMinutes: 10,
    icon: 'walk',
    recommendedPeriod: 'evening',
  },
  {
    id: 'tpl-evening-stretch',
    title: 'Restorative floor stretch',
    cue: 'Unwind your lower back and hips with slow, easy breathing',
    durationMinutes: 6,
    icon: 'stretch',
    recommendedPeriod: 'evening',
  },
  {
    id: 'tpl-evening-lights',
    title: 'Lights low & phone away',
    cue: 'Place your phone across the room so rest stays uninterrupted',
    durationMinutes: 1,
    icon: 'moon',
    recommendedPeriod: 'evening',
  },
] as const;

export const MOOD_OPTIONS: ReadonlyArray<{
  key: MoodKey;
  label: string;
  caption: string;
}> = [
  { key: 'calm', label: 'Calm', caption: 'Unhurried and clear' },
  { key: 'energized', label: 'Energized', caption: 'Light and ready' },
  { key: 'grateful', label: 'Grateful', caption: 'Warm and appreciative' },
  { key: 'grounded', label: 'Grounded', caption: 'Steady and present' },
  { key: 'rested', label: 'Rested', caption: 'Soft and restored' },
] as const;
