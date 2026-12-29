/**
 * Draft state types and conversion helpers for AddTaskModal create/edit flows.
 * Stores subtask durations in base-60 minutes and preserves unified timelineOrder.
 */

import type { ResourceType, ScheduleType, SubtaskSection, TaskItem, TaskPriority, TimelineRef } from '../core/types';

export interface LinkDraft {
  id: number;
  origId?: string;
  type: ResourceType;
  label: string;
  url: string;
}

export interface SubDraft {
  id: number; origId?: string; title: string; minutes: string; url: string;
  completed: boolean; completedAt: string | null; needsRevision: boolean;
  sessionMinutes?: number; revisionCount?: number; revisedAt?: string | null; notes?: string;
}

export const blankLink = (id: number): LinkDraft => ({ id, type: 'other', label: '', url: '' });

export const blankSub = (id: number): SubDraft => ({
  id, title: '', minutes: '', url: '', completed: false, completedAt: null, needsRevision: false,
});

/** Convert an existing TaskItem into editable draft state + draft timelineOrder. */
export function taskToDrafts(task: TaskItem): {
  links: LinkDraft[];
  subtasks: SubDraft[];
  timelineOrder: TimelineRef[];
  nextRowId: number;
} {
  let rid = 1;
  const links: LinkDraft[] = task.resources.map((r) => ({
    id: rid++, origId: r.id, type: r.type, label: r.label, url: r.url,
  }));
  const subOrigToDraftId = new Map<string, number>();
  const subtasks: SubDraft[] = task.subtasks.length > 0
    ? task.subtasks.map((s) => {
        const id = rid++;
        subOrigToDraftId.set(s.id, id);
        return {
          id, origId: s.id, title: s.title,
          minutes: s.estimatedMinutes > 0 ? String(s.estimatedMinutes) : '',
          url: s.url ?? '', completed: s.completed, completedAt: s.completedAt,
          needsRevision: s.needsRevision, sessionMinutes: s.sessionMinutes,
          revisionCount: s.revisionCount, revisedAt: s.revisedAt, notes: s.notes,
        };
      })
    : [blankSub(rid++)];

  // Map persisted subtask origId -> draft key `draft:<id>` so new unsaved rows also interleave cleanly.
  const timelineOrder: TimelineRef[] = [];
  if (task.timelineOrder?.length) {
    for (const ref of task.timelineOrder) {
      if (ref.kind === 'section') timelineOrder.push({ kind: 'section', id: ref.id });
      else {
        const dId = subOrigToDraftId.get(ref.id);
        if (dId !== undefined) timelineOrder.push({ kind: 'subtask', id: `draft:${dId}` });
      }
    }
  }
  return { links, subtasks, timelineOrder, nextRowId: rid };
}

/** Build a schema-compatible task payload from modal drafts (mapping draft timeline IDs -> real IDs). */
export function draftsToPayload(params: {
  editingTask: TaskItem | null;
  title: string;
  instructor: string;
  categoryId: string;
  categoryName: string;
  priority: TaskPriority;
  scheduleType: ScheduleType;
  startDate: string;
  targetEndDate: string;
  backgroundUrl: string;
  backgroundPresetId: string;
  estimatedHours: string;
  links: LinkDraft[];
  subtasks: SubDraft[];
  sections?: readonly SubtaskSection[];
  timelineOrder?: readonly TimelineRef[];
}): Record<string, unknown> {
  const { editingTask, title, instructor, categoryId, categoryName, priority, scheduleType, startDate, targetEndDate, backgroundUrl, backgroundPresetId, estimatedHours, links, subtasks, sections, timelineOrder } = params;
  const resources = links
    .filter((r) => r.label.trim() || r.url.trim())
    .map((r) => ({ ...(r.origId ? { id: r.origId } : {}), label: r.label.trim() || r.url.trim(), url: r.url.trim(), type: r.type }));

  const draftIdToRealId = new Map<string, string>();
  const cleanSubs = subtasks
    .filter((s) => s.title.trim() || s.url.trim() || s.minutes.trim())
    .map((s) => {
      const m = Number(s.minutes);
      const estimatedMinutes = Number.isFinite(m) && m >= 0 ? Math.round(m) : 0;
      const realId = s.origId ?? `sub_${Date.now().toString(36)}_${s.id}`;
      draftIdToRealId.set(`draft:${s.id}`, realId);
      return {
        id: realId, title: s.title.trim(), estimatedMinutes,
        ...(s.sessionMinutes !== undefined ? { sessionMinutes: s.sessionMinutes } : {}),
        ...(s.revisionCount !== undefined ? { revisionCount: s.revisionCount } : {}),
        completed: s.completed, completedAt: s.completedAt, needsRevision: s.needsRevision,
        ...(s.revisedAt ? { revisedAt: s.revisedAt } : {}), ...(s.notes ? { notes: s.notes } : {}),
        ...(s.url.trim() ? { url: s.url.trim() } : {}),
      };
    });

  const resolvedOrder: TimelineRef[] = [];
  if (timelineOrder?.length) {
    const secIds = new Set((sections ?? []).map((s) => s.id));
    for (const ref of timelineOrder) {
      if (ref.kind === 'section' && secIds.has(ref.id)) resolvedOrder.push({ kind: 'section', id: ref.id });
      else if (ref.kind === 'subtask') {
        const realId = draftIdToRealId.get(ref.id);
        if (realId) resolvedOrder.push({ kind: 'subtask', id: realId });
      }
    }
  }

  const subTotalHrs = cleanSubs.reduce((sum, s) => sum + s.estimatedMinutes / 60, 0);
  const manualHrs = Number(estimatedHours);

  return {
    ...(editingTask ? {
      id: editingTask.id, description: editingTask.description, tags: editingTask.tags,
      profileId: editingTask.profileId, reading: editingTask.reading,
      sourcePlaylistId: editingTask.sourcePlaylistId, sourcePlaylistUrl: editingTask.sourcePlaylistUrl,
      needsRevision: editingTask.needsRevision, revisedAt: editingTask.revisedAt, revisionCount: editingTask.revisionCount,
      createdAt: editingTask.createdAt, completedAt: editingTask.completedAt,
      completed: cleanSubs.length > 0 ? cleanSubs.every((s) => s.completed) : editingTask.completed,
    } : {}),
    title: title.trim(),
    ...(instructor.trim() ? { instructor: instructor.trim() } : {}),
    category: categoryName.trim().toLowerCase() || 'general',
    categoryId: categoryId || 'general',
    priority, scheduleType,
    ...(startDate ? { startDate } : {}),
    ...(targetEndDate ? { targetEndDate } : {}),
    ...(backgroundUrl.trim() ? { backgroundUrl: backgroundUrl.trim() } : {}),
    ...(backgroundPresetId.trim() ? { backgroundPresetId: backgroundPresetId.trim() } : {}),
    estimatedHours: subTotalHrs > 0 ? Math.round(subTotalHrs * 100) / 100 : (Number.isFinite(manualHrs) && manualHrs >= 0 ? manualHrs : 0),
    resources, subtasks: cleanSubs,
    ...(sections?.length ? { sections } : {}),
    ...(resolvedOrder.length ? { timelineOrder: resolvedOrder } : {}),
  };
}
