/**
 * Full-year (Jan 1 – Dec 31) adapter converting study minutes AND reading pages
 * into `react-activity-calendar` entries with All / Minutes / Pages filtering.
 */

import type { Activity } from 'react-activity-calendar';
import type { Subtask, TaskItem } from '../core/types';

export type HeatmapMetric = 'all' | 'minutes' | 'pages';

export interface MonthlyActivityGroup {
  readonly key: string;
  readonly label: string;
  readonly activities: Activity[];
}

export interface RollingYearHeatmap {
  readonly year: number;
  readonly metric: HeatmapMetric;
  readonly activities: Activity[];
  readonly months: readonly MonthlyActivityGroup[];
  readonly currentStreak: number;
  readonly bestStreak: number;
  readonly activeDays: number;
  readonly bestDayLabel: string;
  readonly totalMinutes: number;
  readonly totalPages: number;
  readonly minutesByDay: Readonly<Record<string, number>>;
  readonly pagesByDay: Readonly<Record<string, number>>;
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

const minLevel = (mins: number): 0 | 1 | 2 | 3 | 4 => (mins <= 0 ? 0 : mins < 30 ? 1 : mins < 60 ? 2 : mins < 120 ? 3 : 4);
const pageLevel = (pages: number): 0 | 1 | 2 | 3 | 4 => (pages <= 0 ? 0 : pages < 12 ? 1 : pages < 25 ? 2 : pages < 45 ? 3 : 4);

function groupByMonth(activities: readonly Activity[]): MonthlyActivityGroup[] {
  const groups: MonthlyActivityGroup[] = [];
  for (const act of activities) {
    const key = act.date.slice(0, 7);
    const monthIdx = Number(act.date.slice(5, 7)) - 1;
    let last = groups[groups.length - 1];
    if (!last || last.key !== key) { last = { key, label: MONTHS[monthIdx] ?? '', activities: [] }; groups.push(last); }
    last.activities.push(act);
  }
  return groups;
}

export function buildRollingYearHeatmap(
  tasks: readonly TaskItem[],
  referenceDate: Date = new Date(),
  metric: HeatmapMetric = 'all',
): RollingYearHeatmap {
  const minsMap = new Map<string, number>();
  const pagesMap = new Map<string, number>();
  const addMin = (key: string | null, mins: number) => { if (key && mins > 0) minsMap.set(key, (minsMap.get(key) ?? 0) + mins); };
  const addPages = (key: string | null, pages: number) => { if (key && pages > 0) pagesMap.set(key, (pagesMap.get(key) ?? 0) + pages); };

  for (const t of tasks) {
    for (const s of t.subtasks) if (s.completed) addMin(isoToLocalKey(s.completedAt), subActualMin(s));
    if (t.completed && t.subtasks.length === 0 && !t.reading) addMin(isoToLocalKey(t.completedAt), taskTotalMin(t));
    if (t.reading?.dailyLog) {
      for (const [day, p] of Object.entries(t.reading.dailyLog)) if (p > 0) addPages(day, p);
    }
  }

  const year = referenceDate.getFullYear();
  const todayKey = toLocalKey(new Date(year, referenceDate.getMonth(), referenceDate.getDate()));
  const start = new Date(year, 0, 1);
  const end = new Date(year, 11, 31);

  const activities: Activity[] = [];
  const pastOrToday: Activity[] = [];
  const minutesByDay: Record<string, number> = {};
  const pagesByDay: Record<string, number> = {};
  let bestDay = { date: '—', score: 0 };
  let totalMinutes = 0; let totalPages = 0; let activeDays = 0;

  for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const key = toLocalKey(d);
    const isFuture = key > todayKey;
    const mins = isFuture ? 0 : minsMap.get(key) ?? 0;
    const pages = isFuture ? 0 : pagesMap.get(key) ?? 0;
    if (mins > 0) minutesByDay[key] = mins;
    if (pages > 0) pagesByDay[key] = pages;

    const lv = metric === 'minutes' ? minLevel(mins)
      : metric === 'pages' ? pageLevel(pages)
      : (Math.max(minLevel(mins), pageLevel(pages)) as 0 | 1 | 2 | 3 | 4);
    const count = metric === 'pages' ? pages : metric === 'minutes' ? mins : (mins + pages);
    const entry: Activity = { date: key, count, level: lv };
    activities.push(entry);

    if (!isFuture) {
      pastOrToday.push(entry);
      totalMinutes += mins;
      totalPages += pages;
      if (lv > 0) activeDays += 1;
      const score = metric === 'pages' ? pages : metric === 'minutes' ? mins : lv * 1000 + mins + pages;
      if (score > bestDay.score) bestDay = { date: key, score };
    }
  }

  let bestStreak = 0; let run = 0;
  for (const a of pastOrToday) { if (a.level > 0) { run += 1; bestStreak = Math.max(bestStreak, run); } else run = 0; }
  let currentStreak = 0;
  for (let i = pastOrToday.length - 1; i >= 0; i--) {
    if (pastOrToday[i].level > 0) currentStreak += 1;
    else if (i === pastOrToday.length - 1) continue;
    else break;
  }

  return {
    year, metric, activities, months: groupByMonth(activities), currentStreak, bestStreak, activeDays,
    bestDayLabel: bestDay.score > 0 ? bestDay.date : '—', totalMinutes, totalPages, minutesByDay, pagesByDay,
  };
}
