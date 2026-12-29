/**
 * Pure analytics helpers powering the schedule partitioner and 4-mode Hero Insights Pane
 * (Daily, Weekly, Monthly, and 20-week Streak heatmap).
 */

import type { Category, ScheduleMode, Subtask, TaskItem } from '../core/types';

export type DayBucket = 'weekday' | 'weekend';

const CATEGORY_PALETTE = ['#0080FF', '#FFD700', '#BF00FF', '#39FF14'] as const;
const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const pad2 = (n: number): string => String(n).padStart(2, '0');
const toLocalKey = (d: Date): string => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const isoToLocalKey = (iso: string | null | undefined): string | null => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : toLocalKey(d);
};
const shiftDays = (d: Date, delta: number): Date => {
  const next = new Date(d);
  next.setDate(next.getDate() + delta);
  return next;
};
const subActualMin = (s: Subtask): number => Math.max(0, s.sessionMinutes ?? s.estimatedMinutes);
const taskTotalMin = (t: TaskItem): number =>
  t.subtasks.length > 0
    ? t.subtasks.reduce((sum, s) => sum + Math.max(0, s.estimatedMinutes), 0) || Math.round(Math.max(0, t.estimatedHours) * 60)
    : Math.round(Math.max(0, t.estimatedHours) * 60);

/** Classify Sat/Sun as 'weekend' and Mon–Fri as 'weekday'. */
export function getDayBucket(date: Date = new Date()): DayBucket {
  const day = date.getDay();
  return day === 0 || day === 6 ? 'weekend' : 'weekday';
}

/** Split tasks into active primary focus and collapsible off-day secondary queue. */
export function partitionTasksBySchedule(
  tasks: readonly TaskItem[],
  mode: ScheduleMode,
  date: Date = new Date(),
): { primary: TaskItem[]; secondary: TaskItem[]; activeBucket: DayBucket | 'all'; isAuto: boolean } {
  const isAuto = mode === 'auto';
  if (mode === 'all') return { primary: [...tasks], secondary: [], activeBucket: 'all', isAuto: false };
  const activeBucket: DayBucket = isAuto ? getDayBucket(date) : mode;
  const primary: TaskItem[] = [];
  const secondary: TaskItem[] = [];
  for (const t of tasks) {
    if (t.scheduleType === 'anytime' || t.scheduleType === activeBucket) primary.push(t);
    else secondary.push(t);
  }
  return { primary, secondary, activeBucket, isAuto };
}

/** Compute today's goal progress, completed minutes, revision touches, and top category. */
export function buildDailyInsight(tasks: readonly TaskItem[], date: Date = new Date()) {
  const todayKey = toLocalKey(date);
  let targetMinutes = 0; let actualMinutes = 0; let completedSubtasks = 0; let revisionTouches = 0;
  const catDone = new Map<string, number>();

  for (const t of tasks) {
    const tTotal = taskTotalMin(t);
    if (!t.completed) targetMinutes += tTotal;
    if (t.needsRevision) revisionTouches += 1;
    let taskDoneToday = 0;
    for (const s of t.subtasks) {
      if (s.needsRevision) revisionTouches += 1;
      if (s.completed && isoToLocalKey(s.completedAt) === todayKey) {
        const mins = subActualMin(s);
        actualMinutes += mins; taskDoneToday += mins; completedSubtasks += 1;
      }
    }
    if (t.completed && t.subtasks.length === 0 && isoToLocalKey(t.completedAt) === todayKey) {
      actualMinutes += tTotal; taskDoneToday += tTotal;
    }
    if (taskDoneToday > 0) catDone.set(t.category, (catDone.get(t.category) ?? 0) + taskDoneToday);
  }
  const goalMinutes = Math.max(60, Math.min(240, actualMinutes + Math.min(targetMinutes, 120)));
  const topCategory = [...catDone.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—';
  return { goalMinutes, actualMinutes, remainingMinutes: targetMinutes, completedSubtasks, revisionTouches, topCategory };
}

/** Compute a 7-day rolling bar series plus weekday vs. weekend completion split. */
export function buildWeeklyInsight(tasks: readonly TaskItem[], date: Date = new Date()) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = shiftDays(date, i - 6);
    return { key: toLocalKey(d), label: DAY_LABELS[d.getDay()], bucket: getDayBucket(d), estimatedMinutes: 0, completedMinutes: 0 };
  });
  const byKey = new Map(days.map((d) => [d.key, d]));
  const avgEst = Math.round(tasks.reduce((s, t) => s + taskTotalMin(t), 0) / Math.max(7, tasks.length * 2));
  for (const d of days) d.estimatedMinutes = Math.max(30, avgEst);

  for (const t of tasks) {
    for (const s of t.subtasks) {
      const k = isoToLocalKey(s.completedAt);
      const bucket = k ? byKey.get(k) : undefined;
      if (s.completed && bucket) bucket.completedMinutes += subActualMin(s);
    }
    if (t.completed && t.subtasks.length === 0) {
      const k = isoToLocalKey(t.completedAt);
      const bucket = k ? byKey.get(k) : undefined;
      if (bucket) bucket.completedMinutes += taskTotalMin(t);
    }
  }
  const weekdayMinutes = days.filter((d) => d.bucket === 'weekday').reduce((s, d) => s + d.completedMinutes, 0);
  const weekendMinutes = days.filter((d) => d.bucket === 'weekend').reduce((s, d) => s + d.completedMinutes, 0);
  return { days, weekdayMinutes, weekendMinutes, totalCompleted: weekdayMinutes + weekendMinutes, totalEstimated: days.reduce((s, d) => s + d.estimatedMinutes, 0) };
}

/** Compute 4-week rolling bars, category mix, and revision debt ratio. */
export function buildMonthlyInsight(tasks: readonly TaskItem[], categories: readonly Category[], date: Date = new Date()) {
  const weeks = [3, 2, 1, 0].map((w) => {
    const end = shiftDays(date, -w * 7);
    const start = shiftDays(end, -6);
    return { label: `W${4 - w}`, startKey: toLocalKey(start), endKey: toLocalKey(end), estimatedMinutes: 0, completedMinutes: 0 };
  });
  const catColors = new Map(categories.map((c) => [c.id, c.color]));
  const catMix = new Map<string, { name: string; color: string; minutes: number }>();
  let totalMinutes = 0;
  let revisionDebtMinutes = 0;

  for (const t of tasks) {
    const tTotal = taskTotalMin(t);
    totalMinutes += tTotal;
    if (t.needsRevision) revisionDebtMinutes += tTotal;
    const catName = categories.find((c) => c.id === t.categoryId)?.name ?? t.category;
    const color = catColors.get(t.categoryId) ?? CATEGORY_PALETTE[catMix.size % CATEGORY_PALETTE.length];
    const prev = catMix.get(t.categoryId) ?? { name: catName, color, minutes: 0 };
    catMix.set(t.categoryId, { ...prev, minutes: prev.minutes + tTotal });

    for (const s of t.subtasks) {
      if (s.needsRevision && !t.needsRevision) revisionDebtMinutes += Math.max(0, s.estimatedMinutes);
      const k = isoToLocalKey(s.completedAt);
      if (s.completed && k) {
        const wk = weeks.find((w) => k >= w.startKey && k <= w.endKey);
        if (wk) wk.completedMinutes += subActualMin(s);
      }
    }
  }
  const avgWeeklyEst = Math.max(60, Math.round(totalMinutes / 4));
  for (const w of weeks) w.estimatedMinutes = avgWeeklyEst;
  const revisionDebtRatio = totalMinutes > 0 ? Math.min(1, revisionDebtMinutes / totalMinutes) : 0;
  return { weeks, categories: [...catMix.values()].sort((a, b) => b.minutes - a.minutes), revisionDebtMinutes, totalMinutes, revisionDebtRatio };
}

export interface StreakCell { date: string; minutes: number; subtasksDone: number; level: 0 | 1 | 2 | 3 | 4; }

/** Build a GitHub-style contribution matrix covering the last `weeks` weeks. */
export function buildStreakMatrix(tasks: readonly TaskItem[], weeks = 20, referenceDate: Date = new Date()) {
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
  const totalDays = weeks * 7;
  const cells: StreakCell[] = [];
  let bestDay = { date: '—', minutes: 0 }; let totalMinutes = 0;
  for (let i = totalDays - 1; i >= 0; i--) {
    const key = toLocalKey(shiftDays(referenceDate, -i));
    const d = byDay.get(key) ?? { minutes: 0, subtasksDone: 0 };
    totalMinutes += d.minutes;
    if (d.minutes > bestDay.minutes) bestDay = { date: key, minutes: d.minutes };
    const level: 0 | 1 | 2 | 3 | 4 = d.minutes <= 0 ? 0 : d.minutes < 30 ? 1 : d.minutes < 60 ? 2 : d.minutes < 120 ? 3 : 4;
    cells.push({ date: key, minutes: d.minutes, subtasksDone: d.subtasksDone, level });
  }
  let bestStreak = 0; let run = 0; let currentStreak = 0;
  for (const c of cells) { if (c.minutes > 0 || c.subtasksDone > 0) { run += 1; bestStreak = Math.max(bestStreak, run); } else run = 0; }
  for (let i = cells.length - 1; i >= 0; i--) {
    const active = cells[i].minutes > 0 || cells[i].subtasksDone > 0;
    if (active) currentStreak += 1; else if (i === cells.length - 1) continue; else break;
  }
  return { cells, currentStreak, bestStreak, bestDayLabel: bestDay.minutes > 0 ? bestDay.date : '—', totalMinutes };
}
