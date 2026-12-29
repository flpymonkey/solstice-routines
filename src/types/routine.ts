export type RoutinePeriod = 'morning' | 'afternoon' | 'evening';

export const ROUTINE_PERIODS: readonly RoutinePeriod[] = [
  'morning',
  'afternoon',
  'evening',
] as const;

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
  | 'music';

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
] as const;

export type AmbientSoundKey = 'morning' | 'afternoon' | 'evening' | 'off';

export type MoodKey = 'calm' | 'energized' | 'grateful' | 'grounded' | 'rested';

export interface HabitItem {
  id: string;
  title: string;
  cue: string;
  durationMinutes: number;
  icon: HabitIconKey;
}

export interface RoutineConfig {
  period: RoutinePeriod;
  title: string;
  subtitle: string;
  reminderTime: string; // HH:MM
  ambientSound: AmbientSoundKey;
  habits: HabitItem[];
  updatedAt: string;
}

export interface DailyCheckin {
  dateKey: string; // YYYY-MM-DD
  completedHabitIds: string[];
  completedPeriods: RoutinePeriod[];
  mood?: MoodKey | '';
  reflection?: string;
  updatedAt: string;
}

export interface HabitTemplate {
  id: string;
  title: string;
  cue: string;
  durationMinutes: number;
  icon: HabitIconKey;
  recommendedPeriod: RoutinePeriod;
}

export interface FirestoreRoutineDoc extends RoutineConfig {
  ownerId: string;
}

export interface FirestoreCheckinDoc extends DailyCheckin {
  ownerId: string;
  mood: MoodKey | '';
  reflection: string;
}
