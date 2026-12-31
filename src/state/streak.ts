import type { DailyCheckin } from '../types/routine';

export interface StreakSummary {
  /** Consecutive days (ending today, or yesterday if today isn't counted yet). */
  current: number;
  /** Longest run ever recorded. */
  best: number;
  /** True when today already counts toward the streak. */
  todayCounted: boolean;
  /** Last 7 days (oldest → today) flags for a small week strip. */
  week: ReadonlyArray<{ dateKey: string; counted: boolean; isToday: boolean }>;
}

/** A day counts toward the streak once at least one period is fully completed. */
export function dayCounts(checkin: DailyCheckin | undefined): boolean {
  return !!checkin && checkin.completedPeriods.length > 0;
}

function parseKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

function toKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const date = parseKey(dateKey);
  date.setDate(date.getDate() + deltaDays);
  return toKey(date);
}

export function computeStreak(
  checkins: Record<string, DailyCheckin>,
  todayDateKey: string
): StreakSummary {
  const todayCounted = dayCounts(checkins[todayDateKey]);

  let current = 0;
  let cursor = todayCounted ? todayDateKey : shiftDateKey(todayDateKey, -1);
  // Hard cap protects against pathological loops.
  for (let i = 0; i < 3660 && dayCounts(checkins[cursor]); i += 1) {
    current += 1;
    cursor = shiftDateKey(cursor, -1);
  }

  const countedKeys = Object.keys(checkins)
    .filter((key) => key <= todayDateKey && dayCounts(checkins[key]))
    .sort();
  let best = 0;
  let run = 0;
  let prevKey: string | null = null;
  for (const key of countedKeys) {
    run = prevKey && shiftDateKey(prevKey, 1) === key ? run + 1 : 1;
    if (run > best) best = run;
    prevKey = key;
  }
  best = Math.max(best, current);

  const week: Array<{ dateKey: string; counted: boolean; isToday: boolean }> = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const key = shiftDateKey(todayDateKey, -offset);
    week.push({ dateKey: key, counted: dayCounts(checkins[key]), isToday: offset === 0 });
  }

  return { current, best, todayCounted, week };
}
