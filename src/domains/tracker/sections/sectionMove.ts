/**
 * Pure 1-level-flat drag-and-drop move helper for unified interleaved
 * sections + ungrouped subtasks (`timelineOrder`), plus subtask-in-section moves.
 */

import { mapSectionById } from './sectionUtils';
import { moveTimelineRef, normalizeTimelineOrder, syncSectionOrders } from './timelineUtils';
import type { Subtask, SubtaskSection, TimelineRef } from '../core/types';

export interface MoveResult {
  readonly ok: true;
  readonly sections: SubtaskSection[];
  readonly rootSubtasks: Subtask[];
  readonly timelineOrder: TimelineRef[];
}

export interface MoveBlocked {
  readonly ok: false;
  readonly error: string;
}

export function moveSubtaskOrSection(
  rootSections: readonly SubtaskSection[],
  activeId: string,
  overId: string | null,
  targetParentId: string | null,
  rootSubtasks: readonly Subtask[] = [],
  currentOrder?: readonly TimelineRef[],
): MoveResult | MoveBlocked {
  const baseOrder = normalizeTimelineOrder(rootSections, rootSubtasks, currentOrder);

  // Moving a top-level section: reorder in unified timelineOrder (nesting disabled).
  if (rootSections.some((s) => s.id === activeId)) {
    if (targetParentId) return { ok: false, error: 'Sections are flat (1 level max).' };
    const nextOrder = moveTimelineRef(baseOrder, activeId, overId);
    const nextSections = syncSectionOrders(rootSections, nextOrder);
    return { ok: true, sections: nextSections, rootSubtasks: [...rootSubtasks], timelineOrder: nextOrder };
  }

  // Extract subtask from loose root or any section.
  let movedSub: Subtask | null = null;
  let fromRoot = false;
  const nextRootSubs = [...rootSubtasks];
  const rIdx = nextRootSubs.findIndex((x) => x.id === activeId);
  if (rIdx !== -1) {
    movedSub = nextRootSubs[rIdx];
    fromRoot = true;
    nextRootSubs.splice(rIdx, 1);
  }
  const stripped = rootSections.map((sec) => {
    const idx = sec.subtasks.findIndex((x) => x.id === activeId);
    if (idx === -1) return sec;
    movedSub = sec.subtasks[idx];
    return { ...sec, subtasks: sec.subtasks.filter((x) => x.id !== activeId) };
  });

  if (!movedSub) return { ok: false, error: 'Could not move item.' };
  const sub: Subtask = movedSub;

  // Target is root timeline (reorder if already root, or insert if pulled out of a section).
  if (!targetParentId) {
    const toSub = overId ? nextRootSubs.findIndex((x) => x.id === overId) : -1;
    if (toSub === -1) nextRootSubs.push(sub); else nextRootSubs.splice(toSub, 0, sub);
    const nextOrder = fromRoot
      ? moveTimelineRef(baseOrder, activeId, overId)
      : (() => {
          const added: TimelineRef[] = [...baseOrder, { kind: 'subtask', id: activeId }];
          return overId ? moveTimelineRef(added, activeId, overId) : added;
        })();
    return { ok: true, sections: stripped, rootSubtasks: nextRootSubs, timelineOrder: nextOrder };
  }

  // Target is inside a section (drop onto section or reorder within section).
  const nextSections = mapSectionById(stripped, targetParentId, (p) => {
    const copy = [...p.subtasks];
    const to = overId ? copy.findIndex((x) => x.id === overId) : -1;
    if (to === -1) copy.push(sub); else copy.splice(to, 0, sub);
    return { ...p, collapsed: false, subtasks: copy };
  });
  const nextOrder = fromRoot ? baseOrder.filter((r) => !(r.kind === 'subtask' && r.id === activeId)) : baseOrder;
  return { ok: true, sections: nextSections, rootSubtasks: nextRootSubs, timelineOrder: nextOrder };
}
