/**
 * Pure domain calculations for base-60 durations, effort breakdowns,
 * revision queues, upcoming task sorting, heatmaps, and streaks.
 */

import { flattenSectionSubtasks } from '../sections/sectionUtils';
import type {
  DailyHeatmap, DailyInsight, HeatmapIntensity,
  RevisionQueueItem, TaskHoursBreakdown, TaskItem, TaskPriority, TimeFormat,
} from '../core/types';

export const PRIORITY_RANK: Readonly<Record<TaskPriority, number>> = { urgent: 0, high: 1, medium: 2, low: 3 };
const round2 = (value: number): number => Math.round(value * 100) / 100;

/** Format integer minutes into base-60 text: '0m', '45m', '1h 15m', or '2h'. */
export function formatMinutesBase60(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  if (safe === 0) return '0m';
  const hrs = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hrs === 0) return `${mins}m`;
  return mins === 0 ? `${hrs}h` : `${hrs}h ${mins}m`;
}

/** Format duration in minutes as base-60 (default) or decimal hours. */
export function formatDuration(totalMinutes: number, format: TimeFormat = 'base60'): string {
  if (format === 'decimal') return `${round2(Math.max(0, totalMinutes) / 60)}h`;
  return formatMinutesBase60(totalMinutes);
}

function toDateKey(input: string | Date | null | undefined): string | null {
  if (!input) return null;
  const date = input instanceof Date ? input : new Date(input);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

function shiftDateKey(dateKey: string, deltaDays: number): string {
  const date = new Date(`${dateKey}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + deltaDays);
  return date.toISOString().slice(0, 10);
}

function computeIntensity(minutes: number, completions: number): HeatmapIntensity {
  const score = minutes + completions * 15;
  if (score <= 0) return 0;
  if (score < 30) return 1;
  if (score < 60) return 2;
  if (score < 120) return 3;
  return 4;
}

function singleTaskHours(task: TaskItem): { completed: number; total: number } {
  const allSubs = task.sections?.length ? [...task.subtasks, ...flattenSectionSubtasks(task.sections)] : task.subtasks;
  if (allSubs.length > 0) {
    const totalMin = allSubs.reduce((sum, s) => sum + Math.max(0, s.estimatedMinutes), 0);
    if (totalMin > 0) {
      const doneMin = allSubs.reduce((s, x) => s + (x.completed ? Math.max(0, x.estimatedMinutes) : 0), 0);
      return { completed: doneMin / 60, total: totalMin / 60 };
    }
    const total = Math.max(0, task.estimatedHours);
    return { completed: total * (allSubs.filter((s) => s.completed).length / allSubs.length), total };
  }
  const total = Math.max(0, task.estimatedHours); return { completed: task.completed ? total : 0, total };
}

export function computeTaskHours(input: TaskItem | readonly TaskItem[]): TaskHoursBreakdown {
  const items = Array.isArray(input) ? input : [input];
  let completed = 0;
  let total = 0;
  for (const task of items) {
    const raw = singleTaskHours(task);
    completed += raw.completed;
    total += raw.total;
  }
  const roundedTotal = round2(total);
  const roundedCompleted = round2(Math.min(completed, total));
  return { completed: roundedCompleted, remaining: round2(Math.max(0, roundedTotal - roundedCompleted)), total: roundedTotal };
}

/** Return incomplete scheduled tasks sorted by priority, then nearest deadline/start date. */
export function getUpcomingTasks(tasks: readonly TaskItem[]): TaskItem[] {
  return tasks
    .filter((t) => !t.completed && (t.startDate || t.targetEndDate))
    .sort((a, b) => {
      const byPriority = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      if (byPriority !== 0) return byPriority;
      const aDate = a.targetEndDate ?? a.startDate ?? '9999-12-31';
      const bDate = b.targetEndDate ?? b.startDate ?? '9999-12-31';
      return aDate.localeCompare(bDate) || a.title.localeCompare(b.title);
    });
}

export function getRevisionQueue(tasks: readonly TaskItem[]): RevisionQueueItem[] {
  const queue: RevisionQueueItem[] = [];
  for (const task of tasks) {
    if (task.needsRevision) {
      queue.push({
        taskId: task.id, taskTitle: task.title, subtaskId: null, title: task.title,
        category: task.category, priority: task.priority,
        estimatedMinutes: Math.round(singleTaskHours(task).total * 60),
        flaggedAt: task.revisedAt ?? task.updatedAt,
      });
    }
    for (const sub of task.subtasks) {
      if (!sub.needsRevision) continue;
      queue.push({
        taskId: task.id, taskTitle: task.title, subtaskId: sub.id, title: sub.title,
        category: task.category, priority: task.priority,
        estimatedMinutes: Math.max(0, sub.estimatedMinutes),
        flaggedAt: sub.revisedAt ?? task.revisedAt ?? task.updatedAt,
      });
    }
  }
  return queue.sort((a, b) => {
    const byPriority = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (byPriority !== 0) return byPriority;
    if (a.flaggedAt !== b.flaggedAt) {
      if (!a.flaggedAt) return 1;
      if (!b.flaggedAt) return -1;
      return a.flaggedAt.localeCompare(b.flaggedAt);
    }
    return a.title.localeCompare(b.title);
  });
}

interface DayTotals { completedSubtasks: number; completedTasks: number; minutesLogged: number; revisionsFlagged: number; }

export function buildDailyHeatmap(tasks: readonly TaskItem[]): DailyHeatmap {
  const buckets = new Map<string, DayTotals>();
  const ensure = (key: string): DayTotals => {
    let day = buckets.get(key);
    if (!day) { day = { completedSubtasks: 0, completedTasks: 0, minutesLogged: 0, revisionsFlagged: 0 }; buckets.set(key, day); }
    return day;
  };
  for (const task of tasks) {
    const hasSubDurations = task.subtasks.some((s) => s.estimatedMinutes > 0);
    for (const sub of task.subtasks) {
      if (sub.completed) {
        const key = toDateKey(sub.completedAt);
        if (key) { const day = ensure(key); day.completedSubtasks += 1; day.minutesLogged += Math.max(0, sub.estimatedMinutes); }
      }
      if (sub.needsRevision) {
        const key = toDateKey(sub.revisedAt ?? task.revisedAt ?? task.updatedAt);
        if (key) ensure(key).revisionsFlagged += 1;
      }
    }
    if (task.completed) {
      const key = toDateKey(task.completedAt);
      if (key) { const day = ensure(key); day.completedTasks += 1; if (!hasSubDurations) day.minutesLogged += Math.max(0, task.estimatedHours) * 60; }
    }
    if (task.needsRevision) {
      const key = toDateKey(task.revisedAt ?? task.updatedAt);
      if (key) ensure(key).revisionsFlagged += 1;
    }
  }
  const heatmap: Record<string, DailyInsight> = {};
  for (const [date, d] of buckets.entries()) {
    const minutesLogged = Math.round(d.minutesLogged);
    heatmap[date] = {
      date, completedSubtasks: d.completedSubtasks, completedTasks: d.completedTasks,
      minutesLogged, hoursLogged: round2(minutesLogged / 60), revisionsFlagged: d.revisionsFlagged,
      intensity: computeIntensity(minutesLogged, d.completedSubtasks + d.completedTasks),
    };
  }
  return heatmap;
}

const isActiveDay = (d: DailyInsight | undefined): boolean =>
  !!d && (d.completedSubtasks > 0 || d.completedTasks > 0 || d.minutesLogged > 0);

export function computeStreakDays(heatmap: DailyHeatmap, referenceDate: Date | string = new Date()): number {
  const todayKey = toDateKey(referenceDate);
  if (!todayKey) return 0;
  let cursor = isActiveDay(heatmap[todayKey]) ? todayKey : shiftDateKey(todayKey, -1);
  let streak = 0;
  while (isActiveDay(heatmap[cursor])) { streak += 1; cursor = shiftDateKey(cursor, -1); }
  return streak;
}
