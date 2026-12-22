/**
 * Pure task completion detection, completed-last sorting, and multi-field filtering.
 */

import type { Category, TaskFilter, TaskItem, TaskPriority } from './types';

export interface TaskQueryFilters {
  readonly query: string;
  readonly status: TaskFilter;
  readonly priority: 'all' | TaskPriority;
  readonly categoryId: 'all' | string;
}

/** True when all subtasks are completed (if subtasks exist) or task is marked done. */
export function isTaskCompleted(task: TaskItem): boolean {
  if (task.subtasks.length > 0) return task.subtasks.every((s) => s.completed);
  return task.completed;
}

/** Stable sort: incomplete tasks first in original order, completed tasks at the end. */
export function sortTasksCompletedLast(tasks: readonly TaskItem[]): TaskItem[] {
  const active: TaskItem[] = [];
  const done: TaskItem[] = [];
  for (const task of tasks) {
    if (isTaskCompleted(task)) done.push(task);
    else active.push(task);
  }
  return [...active, ...done];
}

/** Filter tasks by search text, status, priority, and category. */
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
    if (task.title.toLowerCase().includes(q)) return true;
    if (catName.includes(q) || task.category.toLowerCase().includes(q)) return true;
    if (task.resources.some((r) => r.label.toLowerCase().includes(q) || r.url.toLowerCase().includes(q))) return true;
    if (task.subtasks.some((s) => s.title.toLowerCase().includes(q))) return true;
    return false;
  });
}

