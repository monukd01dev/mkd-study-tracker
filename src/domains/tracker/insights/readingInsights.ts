/**
 * Pure Book Reader analytics, view-mode detection, and daily page-log helpers.
 */

import { DEFAULT_PROFILE_ID, isReadingTask, type Profile } from '../core/profiles';
import type { TaskItem } from '../core/types';

export type ProfileViewMode = 'study' | 'reading' | 'mixed';

export interface ReadingInsightsSummary {
  readonly pagesToday: number;
  readonly dailyPageGoal: number;
  readonly booksTotal: number;
  readonly booksCompleted: number;
  readonly booksCompletedThisYear: number;
  readonly currentlyReading: number;
  readonly queuedCount: number;
  readonly avgPagesPerDay: number;
  readonly activeStreak: number;
  readonly estimatedFinishDays: number | null;
  readonly totalPagesLogged: number;
}

const pad2 = (n: number): string => String(n).padStart(2, '0');
export const localDayKey = (d: Date = new Date()): string =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

/** Detect whether the current active selection is pure study, pure reading, or mixed. */
export function getProfileViewMode(profiles: readonly Profile[], activeIds: readonly string[]): ProfileViewMode {
  const active = profiles.filter((p) => activeIds.includes(p.id));
  if (active.length === 0) return 'study';
  const hasReading = active.some((p) => p.template === 'reading');
  const hasStudy = active.some((p) => p.template !== 'reading');
  if (hasReading && hasStudy) return 'mixed';
  return hasReading ? 'reading' : 'study';
}

/** Derive status cleanly from explicit status or page progress. */
export function resolveBookStatus(task: TaskItem): 'queued' | 'reading' | 'finished' {
  const r = task.reading;
  if (r?.status) return r.status;
  if (task.completed || (r && r.totalPages > 0 && r.currentPage >= r.totalPages)) return 'finished';
  if (r && r.currentPage > 0) return 'reading';
  return 'queued';
}

/** Aggregate pages read today, books completed, active pace, streak, and finish ETA. */
export function buildReadingInsights(
  tasks: readonly TaskItem[],
  profiles: readonly Profile[],
  dailyPageGoal = 30,
  referenceDate: Date = new Date(),
): ReadingInsightsSummary {
  const books = tasks.filter((t) => isReadingTask(t, profiles));
  const todayKey = localDayKey(referenceDate);
  const yearPrefix = `${referenceDate.getFullYear()}-`;
  const byDay = new Map<string, number>();

  let booksCompleted = 0;
  let booksCompletedThisYear = 0;
  let currentlyReading = 0;
  let queuedCount = 0;
  let remainingPages = 0;
  let totalPagesLogged = 0;

  for (const b of books) {
    const status = resolveBookStatus(b);
    if (status === 'finished') {
      booksCompleted += 1;
      if (b.completedAt?.startsWith(yearPrefix)) booksCompletedThisYear += 1;
    } else if (status === 'reading') {
      currentlyReading += 1;
      if (b.reading && b.reading.totalPages > b.reading.currentPage) {
        remainingPages += b.reading.totalPages - b.reading.currentPage;
      }
    } else {
      queuedCount += 1;
    }
    const log = b.reading?.dailyLog;
    if (log) {
      for (const [day, pages] of Object.entries(log)) {
        if (typeof pages === 'number' && pages > 0) {
          byDay.set(day, (byDay.get(day) ?? 0) + pages);
          totalPagesLogged += pages;
        }
      }
    }
  }

  // Rolling 14-day average pace across active reading window.
  let recent14 = 0;
  for (let i = 0; i < 14; i++) {
    const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate() - i);
    recent14 += byDay.get(localDayKey(d)) ?? 0;
  }
  const avgPagesPerDay = Math.round(recent14 / 14);

  // Consecutive reading streak (allowing today to be 0 if user read yesterday).
  let activeStreak = 0;
  for (let i = 0; i < 365; i++) {
    const d = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate() - i);
    if ((byDay.get(localDayKey(d)) ?? 0) > 0) activeStreak += 1;
    else if (i === 0) continue;
    else break;
  }

  const estimatedFinishDays = remainingPages > 0 && avgPagesPerDay > 0
    ? Math.max(1, Math.ceil(remainingPages / avgPagesPerDay))
    : null;

  return {
    pagesToday: byDay.get(todayKey) ?? 0,
    dailyPageGoal,
    booksTotal: books.length,
    booksCompleted,
    booksCompletedThisYear,
    currentlyReading,
    queuedCount,
    avgPagesPerDay,
    activeStreak,
    estimatedFinishDays,
    totalPagesLogged,
  };
}

/** Check if a task belongs to a reading profile safely. */
export function isTaskInProfileId(task: TaskItem, profileId: string): boolean {
  return (task.profileId ?? DEFAULT_PROFILE_ID) === profileId;
}
