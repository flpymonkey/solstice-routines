import type { BrandReminderCopy } from '../brand/types';
import { shiftDateKey } from '../state/streak';
import type {
  DailyCheckin,
  RoutineConfig,
  RoutinePeriod,
} from '../types/routine';
import { ROUTINE_PERIODS } from '../types/routine';
import type { ReminderPrefs, ScheduledReminder } from './types';

function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    values[key] !== undefined ? String(values[key]) : ''
  );
}

function dateAt(dateKey: string, hhmm: string): Date | null {
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  const [hh, mm] = hhmm.split(':').map((n) => parseInt(n, 10));
  if ([y, m, d, hh, mm].some((n) => Number.isNaN(n))) return null;
  return new Date(y, m - 1, d, hh, mm, 0, 0);
}

export function formatReminderTime(hhmm: string): string {
  const [hh, mm] = hhmm.split(':').map((n) => parseInt(n, 10));
  if (Number.isNaN(hh) || Number.isNaN(mm)) return hhmm;
  const suffix = hh >= 12 ? 'PM' : 'AM';
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, '0')} ${suffix}`;
}

export interface BuildReminderPlanInput {
  routines: Record<RoutinePeriod, RoutineConfig>;
  todayDateKey: string;
  todayCheckin: DailyCheckin;
  prefs: ReminderPrefs;
  streak: number;
  copy: BrandReminderCopy;
  stepsNounSingular: string;
  stepsNounPlural: string;
  now?: Date;
  days?: number;
}

/**
 * One reminder per enabled routine per day for the next `days` days, skipping
 * anything already in the past and any routine already completed today.
 */
export function buildReminderPlan({
  routines,
  todayDateKey,
  todayCheckin,
  prefs,
  streak,
  copy,
  stepsNounSingular,
  stepsNounPlural,
  now = new Date(),
  days = 7,
}: BuildReminderPlanInput): ScheduledReminder[] {
  if (!prefs.enabled) return [];
  const done = new Set(todayCheckin.completedHabitIds);
  const plan: ScheduledReminder[] = [];

  for (let offset = 0; offset < days; offset += 1) {
    const dateKey = shiftDateKey(todayDateKey, offset);
    for (const period of ROUTINE_PERIODS) {
      if (!prefs.periods[period]) continue;
      const routine = routines[period];
      if (!routine || routine.habits.length === 0) continue;
      if (offset === 0 && todayCheckin.completedPeriods.includes(period)) continue;

      const fireAt = dateAt(dateKey, routine.reminderTime);
      if (!fireAt || fireAt.getTime() <= now.getTime() + 15_000) continue;

      const habits =
        offset === 0 ? routine.habits.filter((h) => !done.has(h.id)) : routine.habits;
      const steps = habits.length || routine.habits.length;
      const minutes = (habits.length ? habits : routine.habits).reduce(
        (sum, h) => sum + h.durationMinutes,
        0
      );

      let body = fill(copy.bodyTemplate, {
        routine: routine.title,
        steps,
        noun: steps === 1 ? stepsNounSingular : stepsNounPlural,
        minutes,
      });
      if (streak > 0 && offset <= 1) {
        body += ` ${fill(copy.streakLine, { n: streak })}`;
      }

      plan.push({
        id: `${dateKey}:${period}`,
        dateKey,
        period,
        fireAt,
        title: copy.titles[period],
        body,
      });
    }
  }
  return plan;
}
