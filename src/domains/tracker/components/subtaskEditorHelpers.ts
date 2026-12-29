/**
 * Pure conversion & same-container helpers for EditTaskModal's unified
 * interleaved SubtaskEditorList (sections + ungrouped draft rows + section subtasks).
 */

import type { Subtask, SubtaskSection, TimelineRef } from '../core/types';
import type { SubDraft } from './taskDrafts';

export const subDraftToSubtask = (d: SubDraft): Subtask => {
  const mins = Number(d.minutes);
  const id = d.origId ?? (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? `sub_${crypto.randomUUID().slice(0, 8)}`
    : `sub_${Date.now().toString(36)}_${d.id}`);
  return {
    id, title: d.title.trim() || 'Untitled subtask',
    estimatedMinutes: Number.isFinite(mins) && mins >= 0 ? Math.round(mins) : 0,
    ...(d.sessionMinutes !== undefined ? { sessionMinutes: d.sessionMinutes } : {}),
    ...(d.revisionCount !== undefined ? { revisionCount: d.revisionCount } : {}),
    completed: d.completed, completedAt: d.completedAt, needsRevision: d.needsRevision,
    ...(d.revisedAt ? { revisedAt: d.revisedAt } : {}), ...(d.notes ? { notes: d.notes } : {}),
    ...(d.url.trim() ? { url: d.url.trim() } : {}),
  };
};

export const subtaskToDraftOmitId = (s: Subtask): Omit<SubDraft, 'id'> => ({
  origId: s.id, title: s.title, minutes: s.estimatedMinutes > 0 ? String(s.estimatedMinutes) : '',
  url: s.url ?? '', completed: s.completed, completedAt: s.completedAt, needsRevision: s.needsRevision,
  sessionMinutes: s.sessionMinutes, revisionCount: s.revisionCount, revisedAt: s.revisedAt, notes: s.notes,
});

export const encodeRootDraftId = (draftId: number): string => `draft:${draftId}`;

/** Build timeline entries using `draft:<id>` for root SubDrafts and `sec.id` for sections. */
export function buildEditorTimeline(
  sections: readonly SubtaskSection[],
  subtasks: readonly SubDraft[],
  order: readonly TimelineRef[],
): Array<{ kind: 'section'; id: string; item: SubtaskSection } | { kind: 'subtask'; id: string; item: SubDraft }> {
  const secMap = new Map(sections.map((s) => [s.id, s]));
  const subMap = new Map(subtasks.map((s) => [encodeRootDraftId(s.id), s]));
  const usedSec = new Set<string>(); const usedSub = new Set<string>();
  const out: Array<{ kind: 'section'; id: string; item: SubtaskSection } | { kind: 'subtask'; id: string; item: SubDraft }> = [];
  for (const ref of order) {
    if (ref.kind === 'section') {
      const sec = secMap.get(ref.id);
      if (sec && !usedSec.has(sec.id)) { usedSec.add(sec.id); out.push({ kind: 'section', id: sec.id, item: sec }); }
    } else {
      const sub = subMap.get(ref.id);
      if (sub && !usedSub.has(ref.id)) { usedSub.add(ref.id); out.push({ kind: 'subtask', id: ref.id, item: sub }); }
    }
  }
  for (const s of sections) if (!usedSec.has(s.id)) out.push({ kind: 'section', id: s.id, item: s });
  for (const s of subtasks) {
    const key = encodeRootDraftId(s.id);
    if (!usedSub.has(key)) out.push({ kind: 'subtask', id: key, item: s });
  }
  return out;
}

/** Move a root draft row into a target section (local state update only until Save). */
export function moveDraftToSection(
  draftId: number,
  targetSectionId: string | null,
  subtasks: readonly SubDraft[],
  sections: readonly SubtaskSection[],
): { sections: SubtaskSection[]; title: string; targetName: string } | null {
  if (!targetSectionId) return null;
  const draft = subtasks.find((s) => s.id === draftId);
  if (!draft) return null;
  const created = subDraftToSubtask(draft);
  const targetName = sections.find((s) => s.id === targetSectionId)?.title ?? 'section';
  return {
    title: created.title,
    targetName,
    sections: sections.map((s) => (s.id === targetSectionId ? { ...s, collapsed: false, subtasks: [...s.subtasks, created] } : s)),
  };
}

/** Move a section subtask to another section or back to Ungrouped (local state update only). */
export function moveSectionSubToTarget(
  fromSectionId: string,
  sub: import('../core/types').Subtask,
  targetSectionId: string | null,
  sections: readonly SubtaskSection[],
): { sections: SubtaskSection[]; targetName: string; promoteToRoot: boolean } | null {
  if (targetSectionId === fromSectionId) return null;
  const targetName = targetSectionId ? (sections.find((s) => s.id === targetSectionId)?.title ?? 'section') : 'Ungrouped';
  return {
    targetName,
    promoteToRoot: targetSectionId === null,
    sections: sections.map((s) => {
      if (s.id === fromSectionId) return { ...s, subtasks: s.subtasks.filter((x) => x.id !== sub.id) };
      if (s.id === targetSectionId) return { ...s, collapsed: false, subtasks: [...s.subtasks, sub] };
      return s;
    }),
  };
}
