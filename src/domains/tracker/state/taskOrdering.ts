/**
 * Pure task/book completion detection, completed-last sorting,
 * and mode-scoped search & filter helpers.
 */

import { resolveBookStatus } from '../insights/readingInsights';
import type { Category, ReadingFormat, ReadingStatus, TaskFilter, TaskItem, TaskPriority } from '../core/types';

export interface TaskQueryFilters {
  readonly query: string;
  readonly status: TaskFilter;
  readonly priority: 'all' | TaskPriority;
  readonly categoryId: 'all' | string;
}

export interface BookQueryFilters {
  readonly query: string;
  readonly status: 'all' | ReadingStatus;
  readonly format: 'all' | ReadingFormat;
  readonly categoryId: 'all' | string;
}

/** True when all subtasks are completed (if subtasks exist) or task is marked done. */
export function isTaskCompleted(task: TaskItem): boolean {
  if (task.reading) return resolveBookStatus(task) === 'finished';
  if (task.subtasks.length > 0) return task.subtasks.every((s) => s.completed);
  return task.completed;
}

/** Stable sort: incomplete items first in original order, completed at the end. */
export function sortTasksCompletedLast(tasks: readonly TaskItem[]): TaskItem[] {
  const active: TaskItem[] = [];
  const done: TaskItem[] = [];
  for (const task of tasks) {
    if (isTaskCompleted(task)) done.push(task);
    else active.push(task);
  }
  return [...active, ...done];
}

/** Study-mode search & filter (title, category, links, subtasks, status, priority). */
export function filterTasksByQuery(
  tasks: readonly TaskItem[],
  filters: TaskQueryFilters,
  categories: readonly Category[],
): TaskItem[] {
  const q = filters.query.trim().toLowerCase();
  const catNames = new Map(categories.map((c) => [c.id, c.name.toLowerCase()]));

  return tasks.filter((task) => {
    const done = isTaskCompleted(task);
    if (filters.status === 'active' && done) return false;
    if (filters.status === 'completed' && !done) return false;
    if (filters.status === 'revision' && !task.needsRevision && !task.subtasks.some((s) => s.needsRevision)) return false;
    if (filters.priority !== 'all' && task.priority !== filters.priority) return false;
    if (filters.categoryId !== 'all' && task.categoryId !== filters.categoryId) return false;

    if (!q) return true;
    const catName = catNames.get(task.categoryId) ?? task.category;
    if (task.title.toLowerCase().includes(q) || task.instructor?.toLowerCase().includes(q) || catName.includes(q) || task.category.toLowerCase().includes(q)) return true;
    if (task.resources.some((r) => r.label.toLowerCase().includes(q) || r.url.toLowerCase().includes(q))) return true;
    if (task.subtasks.some((s) => s.title.toLowerCase().includes(q))) return true;
    return false;
  });
}

/** Reader-mode search & filter (title, author, genre, notes, status, format). */
export function filterBooksByQuery(
  books: readonly TaskItem[],
  filters: BookQueryFilters,
  categories: readonly Category[],
): TaskItem[] {
  const q = filters.query.trim().toLowerCase();
  const catNames = new Map(categories.map((c) => [c.id, c.name.toLowerCase()]));

  return books.filter((book) => {
    const status = resolveBookStatus(book);
    const fmt = book.reading?.format ?? 'book';
    if (filters.status !== 'all' && status !== filters.status) return false;
    if (filters.format !== 'all' && fmt !== filters.format) return false;
    if (filters.categoryId !== 'all' && book.categoryId !== filters.categoryId) return false;

    if (!q) return true;
    const catName = catNames.get(book.categoryId) ?? book.category;
    if (book.title.toLowerCase().includes(q)) return true;
    if (book.reading?.author?.toLowerCase().includes(q)) return true;
    if (catName.includes(q) || book.reading?.notes?.toLowerCase().includes(q)) return true;
    return false;
  });
}
