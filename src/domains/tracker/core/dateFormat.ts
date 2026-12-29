/**
 * Pure date and clock formatting helpers (en-IN / local timezone safe).
 * Parses YYYY-MM-DD as local calendar dates to avoid UTC offset shifts.
 */

import type { DateFormatPreset, TaskItem } from './types';

const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;
const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const pad2 = (n: number): string => String(n).padStart(2, '0');

export const DATE_FORMAT_PRESETS: readonly { id: DateFormatPreset; label: string }[] = [
  { id: 'ddd_d_mmm_yyyy', label: 'Day D Mon YYYY' },
  { id: 'dd_mmm_yyyy', label: 'DD Mon YYYY' },
  { id: 'full_short', label: 'Day, Mon D' },
  { id: 'iso', label: 'ISO YYYY-MM-DD' },
];

/** Parse a Date, ISO timestamp, or YYYY-MM-DD string safely into local time. */
export function parseDateInput(input: Date | string | null | undefined): Date | null {
  if (!input) return null;
  if (input instanceof Date) return Number.isNaN(input.getTime()) ? null : input;
  const m = DATE_ONLY_RE.exec(input.trim());
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const parsed = new Date(input);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/** Format a date using the selected preset (default: "Wed 23 Dec 2026"). */
export function formatDisplayDate(
  input: Date | string | null | undefined,
  preset: DateFormatPreset = 'ddd_d_mmm_yyyy',
): string {
  const d = parseDateInput(input);
  if (!d) return '';
  const dow = DAYS_SHORT[d.getDay()];
  const day = d.getDate();
  const mon = MONTHS_SHORT[d.getMonth()];
  const yr = d.getFullYear();

  if (preset === 'dd_mmm_yyyy') return `${pad2(day)} ${mon} ${yr}`;
  if (preset === 'full_short') return `${dow}, ${mon} ${day}`;
  if (preset === 'iso') return `${yr}-${pad2(d.getMonth() + 1)}-${pad2(day)}`;
  return `${dow} ${day} ${mon} ${yr}`;
}

/** Format current local clock time in 12h or 24h style using en-IN. */
export function formatDisplayTime(date: Date, use24h: boolean): string {
  return date.toLocaleTimeString('en-IN', {
    hour: use24h ? '2-digit' : 'numeric',
    minute: '2-digit',
    hour12: !use24h,
  });
}

/** Return true when a targetEndDate is strictly before today and task is incomplete. */
export function isOverdueDate(
  targetEndDate: string | undefined,
  completed: boolean,
  today: Date = new Date(),
): boolean {
  if (!targetEndDate || completed) return false;
  const due = parseDateInput(targetEndDate);
  if (!due) return false;
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return due.getTime() < startOfToday.getTime();
}

/** Milliseconds until the next exact :00 minute boundary (minimum 1000ms). */
export function msUntilNextMinute(nowMs: number = Date.now()): number {
  return Math.max(1000, 60_000 - (nowMs % 60_000) + 25);
}

/** Resolve completion timestamp ONLY when the task (or all subtasks) is completed. */
export function getTaskDoneDate(task: TaskItem): string | null {
  const allSubsDone = task.subtasks.length > 0 && task.subtasks.every((s) => s.completed);
  const done = task.subtasks.length > 0 ? allSubsDone : task.completed;
  if (!done) return null;
  if (task.completedAt) return task.completedAt;
  let latest: string | null = null;
  for (const s of task.subtasks) {
    if (s.completed && s.completedAt && (!latest || s.completedAt > latest)) latest = s.completedAt;
  }
  return latest;
}

