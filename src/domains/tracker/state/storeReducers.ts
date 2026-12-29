/**
 * Pure immutable list reducers used by the Zustand tracker store.
 * Keeps telemetry timestamps and revision counters consistent across actions.
 */

import { flattenSectionSubtasks, toggleRevisionInSections, toggleSubtaskInSections } from '../sections/sectionUtils';
import type { Category, Subtask, TaskItem } from '../core/types';

/** Reorder any array of identified items by moving activeId to overId's position. */
function moveItemById<T extends { readonly id: string }>(items: readonly T[], activeId: string, overId: string): T[] {
  const from = items.findIndex((item) => item.id === activeId);
  const to = items.findIndex((item) => item.id === overId);
  if (from === -1 || to === -1 || from === to) return [...items];
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

/** Reorder tasks array cleanly by moving activeId to overId's position. */
export function moveTaskById(tasks: readonly TaskItem[], activeId: string, overId: string): TaskItem[] {
  return moveItemById(tasks, activeId, overId);
}

/** Reorder subtasks inside a task by moving activeId to overId's position. */
export function moveSubtaskById(task: TaskItem, activeId: string, overId: string, now: string): TaskItem {
  const subtasks = moveItemById(task.subtasks, activeId, overId);
  return subtasks === task.subtasks ? task : { ...task, subtasks, updatedAt: now };
}

/** Remove any category within its mode if at least one category remains in that mode. */
export function applyRemoveCategory<T extends TaskItem>(
  categories: readonly Category[],
  tasks: readonly TaskItem[],
  deletedTasks: readonly T[],
  id: string,
  reassignToId?: string,
  now = new Date().toISOString(),
): { categories: Category[]; tasks: TaskItem[]; deletedTasks: T[] } | null {
  const target = categories.find((c) => c.id === id);
  if (!target) return null;
  const targetMode = target.mode ?? 'study';
  const sameModeRemaining = categories.filter((c) => c.id !== id && (c.mode ?? 'study') === targetMode);
  if (sameModeRemaining.length === 0) return null;
  const remaining = categories.filter((c) => c.id !== id);
  const fallback =
    sameModeRemaining.find((c) => c.id === reassignToId) ??
    sameModeRemaining.find((c) => c.id === (targetMode === 'reader' ? 'reader-general' : 'general')) ??
    sameModeRemaining[0];
  return {
    categories: remaining,
    tasks: tasks.map((t) =>
      t.categoryId === id ? { ...t, categoryId: fallback.id, category: fallback.name, updatedAt: now } : t,
    ),
    deletedTasks: deletedTasks.map((t) =>
      t.categoryId === id ? { ...t, categoryId: fallback.id, category: fallback.name } : t,
    ),
  };
}

/** Merge incoming categories avoiding duplicate IDs or case-insensitive names. */
export function mergeCategories(existing: readonly Category[], incoming: readonly Category[]): Category[] {
  const ids = new Set(existing.map((c) => c.id));
  const names = new Set(existing.map((c) => c.name.trim().toLowerCase()));
  const next = [...existing];
  for (const cat of incoming) {
    if (!ids.has(cat.id) && !names.has(cat.name.trim().toLowerCase())) {
      ids.add(cat.id);
      names.add(cat.name.trim().toLowerCase());
      next.push(cat);
    }
  }
  return next;
}

/** Merge incoming tasks by ID, updating matches and appending new entries. */
export function mergeTasksById(existing: readonly TaskItem[], incoming: readonly TaskItem[]): TaskItem[] {
  const indexById = new Map(existing.map((task, idx) => [task.id, idx]));
  const next = [...existing];
  for (const task of incoming) {
    const idx = indexById.get(task.id);
    if (idx !== undefined) next[idx] = task;
    else { indexById.set(task.id, next.length); next.push(task); }
  }
  return next;
}

/** Append new subtasks without wiping existing progress or colliding on IDs. */
export function applyAppendSubtasks(task: TaskItem, incoming: readonly Subtask[], now: string): TaskItem {
  const seen = new Set(task.subtasks.map((x) => x.id));
  const unique = incoming.map((sub, i) =>
    seen.has(sub.id) ? { ...sub, id: `${sub.id}_${Date.now().toString(36)}_${i}` } : sub,
  );
  const subtasks = [...task.subtasks, ...unique];
  const allDone = subtasks.length > 0 && subtasks.every((x) => x.completed);
  return { ...task, subtasks, completed: allDone, completedAt: allDone ? task.completedAt ?? now : null, updatedAt: now };
}

/** Toggle subtask completion, stamping completedAt and preserving sessionMinutes fallback. */
export function applyToggleSubtask(task: TaskItem, subtaskId: string, now: string): TaskItem {
  let matched = false;
  const subtasks = task.subtasks.map((sub) => {
    if (sub.id !== subtaskId) return sub;
    matched = true;
    const nextDone = !sub.completed;
    return {
      ...sub,
      completed: nextDone,
      completedAt: nextDone ? now : null,
      sessionMinutes: nextDone ? sub.sessionMinutes ?? sub.estimatedMinutes : sub.sessionMinutes,
    };
  });
  if (!matched && task.sections?.length) {
    const secRes = toggleSubtaskInSections(task.sections, subtaskId, now);
    if (!secRes.matched) return task;
    const allSubs = [...subtasks, ...flattenSectionSubtasks(secRes.sections)];
    const allDone = allSubs.length > 0 && allSubs.every((x) => x.completed);
    return { ...task, sections: secRes.sections, completed: allDone, completedAt: allDone ? task.completedAt ?? now : null, updatedAt: now };
  }
  if (!matched) return task;
  const allDone = subtasks.length > 0 && subtasks.every((x) => x.completed);
  return { ...task, subtasks, completed: allDone, completedAt: allDone ? task.completedAt ?? now : null, updatedAt: now };
}

/** Toggle revision flag on a task or subtask and increment revisionCount when turned ON. */
export function applyToggleRevision(task: TaskItem, subtaskId: string | undefined, now: string): TaskItem {
  if (!subtaskId) {
    const next = !task.needsRevision;
    return {
      ...task,
      needsRevision: next,
      revisedAt: next ? now : task.revisedAt,
      revisionCount: next ? task.revisionCount + 1 : task.revisionCount,
      updatedAt: now,
    };
  }
  let matched = false;
  let turnedOn = false;
  const subtasks = task.subtasks.map((sub) => {
    if (sub.id !== subtaskId) return sub;
    matched = true;
    turnedOn = !sub.needsRevision;
    return {
      ...sub,
      needsRevision: turnedOn,
      revisedAt: turnedOn ? now : sub.revisedAt ?? null,
      revisionCount: turnedOn ? (sub.revisionCount ?? 0) + 1 : (sub.revisionCount ?? 0),
    };
  });
  if (!matched && task.sections?.length) {
    const secRes = toggleRevisionInSections(task.sections, subtaskId, now);
    if (!secRes.matched) return task;
    return { ...task, sections: secRes.sections, revisedAt: secRes.turnedOn ? now : task.revisedAt, revisionCount: secRes.turnedOn ? task.revisionCount + 1 : task.revisionCount, updatedAt: now };
  }
  if (!matched) return task;
  return {
    ...task,
    subtasks,
    revisedAt: turnedOn ? now : task.revisedAt,
    revisionCount: turnedOn ? task.revisionCount + 1 : task.revisionCount,
    updatedAt: now,
  };
}

