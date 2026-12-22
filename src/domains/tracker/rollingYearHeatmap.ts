/**
 * Pure adapter converting tracker task completions into a full calendar year
 * (Jan 1 – Dec 31) of `react-activity-calendar` entries grouped by month.
 */

import type { Activity } from 'react-activity-calendar';
import type { Subtask, TaskItem } from './types';

export interface MonthlyActivityGroup {
  readonly key: string;
  readonly label: string;
  readonly activities: Activity[];
}

export interface RollingYearHeatmap {
  readonly year: number;
  readonly activities: Activity[];
  readonly months: readonly MonthlyActivityGroup[];
  readonly currentStreak: number;
  readonly bestStreak: number;
  readonly activeDays: number;
  readonly bestDayLabel: string;
  readonly totalMinutes: number;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const pad2 = (n: number): string => String(n).padStart(2, '0');
const toLocalKey = (d: Date): string => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const isoToLocalKey = (iso: string | null | undefined): string | null => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : toLocalKey(d);
};
const subActualMin = (s: Subtask): number => Math.max(0, s.sessionMinutes ?? s.estimatedMinutes);
const taskTotalMin = (t: TaskItem): number =>
  t.subtasks.length > 0
    ? t.subtasks.reduce((sum, s) => sum + Math.max(0, s.estimatedMinutes), 0) || Math.round(Math.max(0, t.estimatedHours) * 60)
    : Math.round(Math.max(0, t.estimatedHours) * 60);

/** Group chronological Activity[] into complete Jan–Dec calendar-month buckets. */
function groupByMonth(activities: readonly Activity[]): MonthlyActivityGroup[] {
  const groups: MonthlyActivityGroup[] = [];
  for (const act of activities) {
    const key = act.date.slice(0, 7); // YYYY-MM
    const monthIdx = Number(act.date.slice(5, 7)) - 1;
    let last = groups[groups.length - 1];
    if (!last || last.key !== key) {
      last = { key, label: MONTHS[monthIdx] ?? '', activities: [] };
      groups.push(last);
    }
    last.activities.push(act);
  }
  return groups;
}

/** Build full Jan 1 – Dec 31 calendar-year Activity[], month groups, and streak metrics. */
export function buildRollingYearHeatmap(tasks: readonly TaskItem[], referenceDate: Date = new Date()): RollingYearHeatmap {
  const byDay = new Map<string, { minutes: number; subtasksDone: number }>();
  const add = (key: string | null, mins: number, count: number) => {
    if (!key) return;
    const cur = byDay.get(key) ?? { minutes: 0, subtasksDone: 0 };
    byDay.set(key, { minutes: cur.minutes + mins, subtasksDone: cur.subtasksDone + count });
  };

  for (const t of tasks) {
    for (const s of t.subtasks) if (s.completed) add(isoToLocalKey(s.completedAt), subActualMin(s), 1);
    if (t.completed && t.subtasks.length === 0) add(isoToLocalKey(t.completedAt), taskTotalMin(t), 1);
  }

  const year = referenceDate.getFullYear();
  const todayKey = toLocalKey(new Date(year, referenceDate.getMonth(), referenceDate.getDate()));
  const start = new Date(year, 0, 1);
  const end = new Date(year, 11, 31);

  const activities: Activity[] = [];
  const pastOrToday: Activity[] = [];
  let bestDay = { date: '—', minutes: 0 };
  let totalMinutes = 0;
  let activeDays = 0;

  for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const key = toLocalKey(d);
    const isFuture = key > todayKey;
    const stat = isFuture ? { minutes: 0, subtasksDone: 0 } : byDay.get(key) ?? { minutes: 0, subtasksDone: 0 };
    const level: 0 | 1 | 2 | 3 | 4 = stat.minutes <= 0 ? 0 : stat.minutes < 30 ? 1 : stat.minutes < 60 ? 2 : stat.minutes < 120 ? 3 : 4;
    const entry: Activity = { date: key, count: stat.minutes, level };
    activities.push(entry);
    if (!isFuture) {
      pastOrToday.push(entry);
      totalMinutes += stat.minutes;
      if (stat.minutes > 0 || stat.subtasksDone > 0) activeDays += 1;
      if (stat.minutes > bestDay.minutes) bestDay = { date: key, minutes: stat.minutes };
    }
  }

  let bestStreak = 0; let run = 0;
  for (const a of pastOrToday) {
    if (a.count > 0) { run += 1; bestStreak = Math.max(bestStreak, run); } else run = 0;
  }
  let currentStreak = 0;
  for (let i = pastOrToday.length - 1; i >= 0; i--) {
    if (pastOrToday[i].count > 0) currentStreak += 1;
    else if (i === pastOrToday.length - 1) continue;
    else break;
  }

  return {
    year, activities, months: groupByMonth(activities), currentStreak, bestStreak, activeDays,
    bestDayLabel: bestDay.minutes > 0 ? bestDay.date : '—', totalMinutes,
  };
}
