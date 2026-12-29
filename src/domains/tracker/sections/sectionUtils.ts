/**
 * Pure helpers for flat 1-level SubtaskSection lists (MAX_SECTION_DEPTH = 1).
 * Handles stats aggregation, tri-state toggles, cycle/depth-guarded moves,
 * promote/cascade deletion, and auto-flattening migration for legacy Level 3+.
 */

import type { Subtask, SubtaskSection, TaskItem } from '../core/types';

export const MAX_SECTION_DEPTH = 1;

export interface SectionStats {
  readonly doneCount: number;
  readonly totalCount: number;
  readonly doneMinutes: number;
  readonly remainingMinutes: number;
  readonly state: 'none' | 'some' | 'all';
}

export function createSectionNode(title: string, order = 0, id?: string): SubtaskSection {
  const uid = id ?? (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? `sec_${crypto.randomUUID().slice(0, 8)}`
    : `sec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`);
  return { id: uid, title: title.trim() || 'Untitled Section', collapsed: false, flagged: false, order, childrenSections: [], subtasks: [] };
}

export function computeSectionStats(section: SubtaskSection): SectionStats {
  let doneCount = 0; let totalCount = 0; let doneMinutes = 0; let remainingMinutes = 0;
  for (const s of section.subtasks) {
    totalCount += 1;
    const mins = Math.max(0, s.sessionMinutes ?? s.estimatedMinutes);
    if (s.completed) { doneCount += 1; doneMinutes += mins; } else remainingMinutes += Math.max(0, s.estimatedMinutes);
  }
  for (const child of section.childrenSections) {
    const cs = computeSectionStats(child);
    doneCount += cs.doneCount; totalCount += cs.totalCount;
    doneMinutes += cs.doneMinutes; remainingMinutes += cs.remainingMinutes;
  }
  return { doneCount, totalCount, doneMinutes, remainingMinutes, state: totalCount === 0 || doneCount === 0 ? 'none' : doneCount >= totalCount ? 'all' : 'some' };
}

export function flattenSectionSubtasks(sections: readonly SubtaskSection[] | undefined): Subtask[] {
  if (!sections?.length) return [];
  const out: Subtask[] = [];
  for (const sec of sections) out.push(...sec.subtasks, ...flattenSectionSubtasks(sec.childrenSections));
  return out;
}

export function countSections(sections: readonly SubtaskSection[] | undefined): number {
  if (!sections?.length) return 0;
  return sections.reduce((sum, s) => sum + 1 + countSections(s.childrenSections), 0);
}

export function subtreeHeight(section: SubtaskSection): number {
  return section.childrenSections.length === 0 ? 1 : 1 + Math.max(...section.childrenSections.map(subtreeHeight));
}

export function getSectionDepth(sections: readonly SubtaskSection[], id: string, depth = 1): number {
  for (const s of sections) {
    if (s.id === id) return depth;
    const f = getSectionDepth(s.childrenSections, id, depth + 1);
    if (f !== -1) return f;
  }
  return -1;
}

const isDescendant = (root: SubtaskSection, targetId: string): boolean =>
  root.childrenSections.some((c) => c.id === targetId || isDescendant(c, targetId));

export function toggleSectionCompletion(section: SubtaskSection, completed: boolean, now = new Date().toISOString()): SubtaskSection {
  return {
    ...section,
    subtasks: section.subtasks.map((s) => ({ ...s, completed, completedAt: completed ? (s.completedAt ?? now) : null })),
    childrenSections: section.childrenSections.map((c) => toggleSectionCompletion(c, completed, now)),
  };
}

export function mapSectionById(sections: readonly SubtaskSection[], id: string, fn: (sec: SubtaskSection) => SubtaskSection): SubtaskSection[] {
  return sections.map((s) => (s.id === id ? fn(s) : { ...s, childrenSections: mapSectionById(s.childrenSections, id, fn) }));
}

export function toggleSubtaskInSections(sections: readonly SubtaskSection[], subtaskId: string, now: string): { sections: SubtaskSection[]; matched: boolean } {
  let matched = false;
  const next = sections.map((sec) => {
    const subtasks = sec.subtasks.map((sub) => {
      if (sub.id !== subtaskId) return sub;
      matched = true; const done = !sub.completed;
      return { ...sub, completed: done, completedAt: done ? now : null, sessionMinutes: done ? sub.sessionMinutes ?? sub.estimatedMinutes : sub.sessionMinutes };
    });
    const child = toggleSubtaskInSections(sec.childrenSections, subtaskId, now);
    if (child.matched) matched = true;
    return { ...sec, subtasks, childrenSections: child.sections };
  });
  return { sections: next, matched };
}

export function toggleRevisionInSections(sections: readonly SubtaskSection[], subtaskId: string, now: string): { sections: SubtaskSection[]; matched: boolean; turnedOn: boolean } {
  let matched = false; let turnedOn = false;
  const next = sections.map((sec) => {
    const subtasks = sec.subtasks.map((sub) => {
      if (sub.id !== subtaskId) return sub;
      matched = true; turnedOn = !sub.needsRevision;
      return { ...sub, needsRevision: turnedOn, revisedAt: turnedOn ? now : sub.revisedAt ?? null, revisionCount: turnedOn ? (sub.revisionCount ?? 0) + 1 : (sub.revisionCount ?? 0) };
    });
    const child = toggleRevisionInSections(sec.childrenSections, subtaskId, now);
    if (child.matched) { matched = true; turnedOn = child.turnedOn; }
    return { ...sec, subtasks, childrenSections: child.sections };
  });
  return { sections: next, matched, turnedOn };
}

export function addSectionToTree(
  sections: readonly SubtaskSection[], parentId: string | null, newSection: SubtaskSection,
): { ok: true; sections: SubtaskSection[] } | { ok: false; error: string } {
  if (parentId) return { ok: false, error: 'Sections are flat (1 level max).' };
  return { ok: true, sections: [...sections, { ...newSection, order: sections.length, childrenSections: [] }] };
}

export function deleteSection(
  root: readonly SubtaskSection[], sectionId: string, mode: 'promote' | 'cascade',
): { sections: SubtaskSection[]; promotedSubtasks: Subtask[] } {
  const promotedSubtasks: Subtask[] = [];
  const walk = (list: readonly SubtaskSection[], isRoot: boolean): SubtaskSection[] => {
    const next: SubtaskSection[] = [];
    for (const s of list) {
      if (s.id === sectionId) {
        if (mode === 'promote') {
          if (isRoot) promotedSubtasks.push(...s.subtasks);
          for (const child of s.childrenSections) next.push(child);
        }
        continue;
      }
      const targetChild = s.childrenSections.find((c) => c.id === sectionId);
      const extraSubs = mode === 'promote' && targetChild ? targetChild.subtasks : [];
      next.push({ ...s, subtasks: [...s.subtasks, ...extraSubs], childrenSections: walk(s.childrenSections, false) });
    }
    return next.map((sec, i) => ({ ...sec, order: i }));
  };
  return { sections: walk(root, true), promotedSubtasks };
}

/** Auto-flatten any legacy Level 2 or Level 3+ nested sections into Level 1 without losing subtasks. */
export function clampSectionsToMaxDepth(sections: readonly SubtaskSection[]): SubtaskSection[] {
  return sections.map((l1, i) => ({
    ...l1,
    order: typeof l1.order === 'number' ? l1.order : i,
    subtasks: [
      ...(Array.isArray(l1.subtasks) ? l1.subtasks : []),
      ...flattenSectionSubtasks(l1.childrenSections),
    ],
    childrenSections: [],
  }));
}

export function migrateTaskSections(task: TaskItem): TaskItem {
  if (!Array.isArray(task.sections) || task.sections.length === 0) return task;
  return { ...task, sections: clampSectionsToMaxDepth(task.sections) };
}

export { moveSubtaskOrSection } from './sectionMove';
