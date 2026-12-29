/**
 * Zustand slice for flat 1-level SubtaskSection CRUD, tri-state toggles,
 * unified timeline DnD moves, and bundle JSON imports.
 */

import { createToast } from '../state/profileGuards';
import {
  addSectionToTree, createSectionNode, deleteSection, mapSectionById,
  moveSubtaskOrSection, toggleSectionCompletion,
} from './sectionUtils';
import type { TrackerState } from '../state/store';
import { normalizeTimelineOrder } from './timelineUtils';
import type { Subtask, SubtaskSection, TaskItem } from '../core/types';

export interface SectionSlice {
  addSection: (taskId: string, parentSectionId: string | null, title: string) => boolean;
  renameSection: (taskId: string, sectionId: string, title: string) => void;
  toggleSectionCollapse: (taskId: string, sectionId: string) => void;
  toggleSectionFlag: (taskId: string, sectionId: string) => void;
  toggleSectionDone: (taskId: string, sectionId: string, completed: boolean) => void;
  removeSection: (taskId: string, sectionId: string, mode: 'promote' | 'cascade') => void;
  moveSectionItem: (taskId: string, activeId: string, overId: string | null, targetParentId: string | null) => boolean;
  moveSubtaskToContainer: (taskId: string, subtaskId: string, targetSectionId: string | null) => boolean;
  addSubtaskToSection: (taskId: string, sectionId: string, title: string, minutes: number, url?: string) => void;
  importSubtaskBundle: (taskId: string, subtasks: readonly Subtask[], sections: readonly SubtaskSection[], mode: 'append' | 'replace') => void;
}

const dirtyFlag = (s: TrackerState) => (s.syncConfig.provider === 'github-gist' ? { hasUnsyncedChanges: true } : {});
const owns = (s: TrackerState, t: TaskItem | undefined) => Boolean(t?.profileId && s.activeProfileIds.includes(t.profileId));

export function createSectionSlice(
  set: (partial: Partial<TrackerState> | ((s: TrackerState) => Partial<TrackerState>)) => void,
  get: () => TrackerState,
): SectionSlice {
  const patchSections = (taskId: string, fn: (t: TaskItem, now: string) => TaskItem) => {
    const now = new Date().toISOString();
    set((s) => ({ tasks: s.tasks.map((t) => (t.id === taskId && owns(s, t) ? fn(t, now) : t)), ...dirtyFlag(s) }));
  };

  return {
    addSection: (taskId, parentSectionId, title) => {
      const task = get().tasks.find((t) => t.id === taskId);
      if (!task || !owns(get(), task)) return false;
      const node = createSectionNode(title);
      const res = addSectionToTree(task.sections ?? [], parentSectionId, node);
      if (!res.ok) { set({ lastToast: createToast(res.error, { tone: 'warning' }) }); return false; }
      patchSections(taskId, (t, now) => ({
        ...t, sections: res.sections,
        timelineOrder: normalizeTimelineOrder(res.sections, t.subtasks, t.timelineOrder),
        updatedAt: now,
      }));
      return true;
    },

    renameSection: (taskId, sectionId, title) => {
      const clean = title.trim(); if (!clean) return;
      patchSections(taskId, (t, now) => ({ ...t, sections: mapSectionById(t.sections ?? [], sectionId, (s) => ({ ...s, title: clean })), updatedAt: now }));
    },

    toggleSectionCollapse: (taskId, sectionId) => {
      patchSections(taskId, (t) => ({ ...t, sections: mapSectionById(t.sections ?? [], sectionId, (s) => ({ ...s, collapsed: !s.collapsed })) }));
    },

    toggleSectionFlag: (taskId, sectionId) => {
      patchSections(taskId, (t, now) => ({ ...t, sections: mapSectionById(t.sections ?? [], sectionId, (s) => ({ ...s, flagged: !s.flagged })), updatedAt: now }));
    },

    toggleSectionDone: (taskId, sectionId, completed) => {
      patchSections(taskId, (t, now) => ({ ...t, sections: mapSectionById(t.sections ?? [], sectionId, (s) => toggleSectionCompletion(s, completed, now)), updatedAt: now }));
    },

    removeSection: (taskId, sectionId, mode) => {
      patchSections(taskId, (t, now) => {
        const res = deleteSection(t.sections ?? [], sectionId, mode);
        const nextSubs = [...t.subtasks, ...res.promotedSubtasks];
        return { ...t, subtasks: nextSubs, sections: res.sections, timelineOrder: normalizeTimelineOrder(res.sections, nextSubs, t.timelineOrder), updatedAt: now };
      });
    },

    moveSectionItem: (taskId, activeId, overId, targetParentId) => {
      const task = get().tasks.find((t) => t.id === taskId);
      if (!task || !owns(get(), task)) return false;
      const res = moveSubtaskOrSection(task.sections ?? [], activeId, overId, targetParentId, task.subtasks, task.timelineOrder);
      if (!res.ok) { set({ lastToast: createToast(res.error, { tone: 'warning' }) }); return false; }
      patchSections(taskId, (t, now) => ({ ...t, sections: res.sections, subtasks: res.rootSubtasks, timelineOrder: res.timelineOrder, updatedAt: now }));
      return true;
    },

    moveSubtaskToContainer: (taskId, subtaskId, targetSectionId) => {
      const task = get().tasks.find((t) => t.id === taskId);
      if (!task || !owns(get(), task)) return false;
      const subTitle = task.subtasks.find((x) => x.id === subtaskId)?.title
        ?? (task.sections ?? []).flatMap((s) => s.subtasks).find((x) => x.id === subtaskId)?.title
        ?? 'subtask';
      const targetName = targetSectionId
        ? ((task.sections ?? []).find((s) => s.id === targetSectionId)?.title ?? 'section')
        : 'Ungrouped';
      const res = moveSubtaskOrSection(task.sections ?? [], subtaskId, null, targetSectionId, task.subtasks, task.timelineOrder);
      if (!res.ok) { set({ lastToast: createToast(res.error, { tone: 'warning' }) }); return false; }
      patchSections(taskId, (t, now) => ({ ...t, sections: res.sections, subtasks: res.rootSubtasks, timelineOrder: res.timelineOrder, updatedAt: now }));
      set({ lastToast: createToast(`Moved "${subTitle}" to ${targetName}`, { tone: 'success' }) });
      return true;
    },

    addSubtaskToSection: (taskId, sectionId, title, minutes, url) => {
      const clean = title.trim(); if (!clean) return;
      const id = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? `sub_${crypto.randomUUID().slice(0, 8)}` : `sub_${Date.now().toString(36)}`;
      const sub: Subtask = { id, title: clean, estimatedMinutes: Math.max(0, Math.round(minutes)), completed: false, completedAt: null, needsRevision: false, ...(url?.trim() ? { url: url.trim() } : {}) };
      patchSections(taskId, (t, now) => ({ ...t, sections: mapSectionById(t.sections ?? [], sectionId, (s) => ({ ...s, collapsed: false, subtasks: [...s.subtasks, sub] })), updatedAt: now }));
    },

    importSubtaskBundle: (taskId, incomingSubs, incomingSections, mode) => {
      patchSections(taskId, (t, now) => {
        const nextSubs = mode === 'replace' ? [...incomingSubs] : [...t.subtasks, ...incomingSubs];
        const nextSections = mode === 'replace' ? [...incomingSections] : [...(t.sections ?? []), ...incomingSections];
        return { ...t, subtasks: nextSubs, sections: nextSections, timelineOrder: normalizeTimelineOrder(nextSections, nextSubs, mode === 'replace' ? undefined : t.timelineOrder), updatedAt: now };
      });
      set({ lastToast: createToast(`Imported ${incomingSubs.length} subtasks & ${incomingSections.length} sections`, { tone: 'success' }) });
    },
  };
}
