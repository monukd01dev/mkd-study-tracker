/**
 * Pure helpers for unified interleaved top-level ordering of flat sections
 * and ungrouped subtasks (`timelineOrder`). 100% backwards-compatible with
 * legacy tasks that only store `sections` and `subtasks` separately.
 */

import type { SubtaskSection, TimelineRef } from '../core/types';

export interface HasId {
  readonly id: string;
}

export type TimelineEntry<TSec extends HasId, TSub extends HasId> =
  | { readonly kind: 'section'; readonly id: string; readonly item: TSec }
  | { readonly kind: 'subtask'; readonly id: string; readonly item: TSub };

/** Build ordered interleaved entries from sections + root subtasks using optional timelineOrder. */
export function buildTimelineEntries<TSec extends HasId, TSub extends HasId>(
  sections: readonly TSec[],
  rootSubtasks: readonly TSub[],
  timelineOrder?: readonly TimelineRef[],
): TimelineEntry<TSec, TSub>[] {
  const secMap = new Map<string, TSec>();
  for (const s of sections) secMap.set(s.id, s);
  const subMap = new Map<string, TSub>();
  for (const s of rootSubtasks) subMap.set(s.id, s);

  const usedSec = new Set<string>();
  const usedSub = new Set<string>();
  const out: TimelineEntry<TSec, TSub>[] = [];

  if (timelineOrder?.length) {
    for (const ref of timelineOrder) {
      if (ref.kind === 'section') {
        const sec = secMap.get(ref.id);
        if (sec && !usedSec.has(sec.id)) {
          usedSec.add(sec.id);
          out.push({ kind: 'section', id: sec.id, item: sec });
        }
      } else {
        const sub = subMap.get(ref.id);
        if (sub && !usedSub.has(sub.id)) {
          usedSub.add(sub.id);
          out.push({ kind: 'subtask', id: sub.id, item: sub });
        }
      }
    }
  }

  // Append any entries missing from timelineOrder (legacy tasks or newly created items).
  for (const sec of sections) {
    if (!usedSec.has(sec.id)) out.push({ kind: 'section', id: sec.id, item: sec });
  }
  for (const sub of rootSubtasks) {
    if (!usedSub.has(sub.id)) out.push({ kind: 'subtask', id: sub.id, item: sub });
  }
  return out;
}

/** Return clean TimelineRef[] synchronized with existing section and root subtask IDs. */
export function normalizeTimelineOrder<TSec extends HasId, TSub extends HasId>(
  sections: readonly TSec[],
  rootSubtasks: readonly TSub[],
  timelineOrder?: readonly TimelineRef[],
): TimelineRef[] {
  return buildTimelineEntries(sections, rootSubtasks, timelineOrder).map((e) => ({
    kind: e.kind,
    id: e.id,
  }));
}

/** Reorder a top-level TimelineRef array when activeId is moved to overId. */
export function moveTimelineRef(
  order: readonly TimelineRef[],
  activeId: string,
  overId: string | null,
): TimelineRef[] {
  const from = order.findIndex((r) => r.id === activeId);
  if (from === -1) return [...order];
  const copy = [...order];
  const [moved] = copy.splice(from, 1);
  const to = overId ? copy.findIndex((r) => r.id === overId) : -1;
  if (to === -1) copy.push(moved); else copy.splice(to, 0, moved);
  return copy;
}

/** Parse optional persisted/imported timelineOrder safely without rejecting legacy payloads. */
export function parseTimelineOrder(raw: unknown): TimelineRef[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const out: TimelineRef[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const kind = rec.kind === 'section' || rec.kind === 'subtask' ? rec.kind : null;
    const id = typeof rec.id === 'string' && rec.id.trim().length > 0 ? rec.id.trim() : null;
    if (kind && id) out.push({ kind, id });
  }
  return out.length > 0 ? out : undefined;
}

/** Convert section list + draft IDs into a unified draggable ID list. */
export function buildDraftTimelineKey(kind: 'section' | 'subtask', id: string): string {
  return kind === 'section' ? `sec:${id}` : `sub:${id}`;
}

/** Helper to sync section order field from unified timeline order. */
export function syncSectionOrders(
  sections: readonly SubtaskSection[],
  order: readonly TimelineRef[],
): SubtaskSection[] {
  const idxMap = new Map<string, number>();
  let n = 0;
  for (const ref of order) {
    if (ref.kind === 'section') idxMap.set(ref.id, n++);
  }
  return sections.map((s) => ({ ...s, order: idxMap.get(s.id) ?? s.order }));
}
