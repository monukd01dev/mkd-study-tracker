/**
 * Pure virtual row projector flattening interleaved sections + ungrouped subtasks
 * into a single VirtualRow[] list with prefix-sum offsets for fast scroll windowing.
 */

import type { SubDraft } from '../components/taskDrafts';
import { buildEditorTimeline, encodeRootDraftId } from '../components/subtaskEditorHelpers';
import type { Subtask, SubtaskSection, TimelineRef } from '../core/types';

export type VirtualRow =
  | {
      readonly kind: 'sectionHeader';
      readonly key: string;
      readonly sortableId: string;
      readonly section: SubtaskSection;
      readonly expanded: boolean;
      readonly estHeight: number;
    }
  | {
      readonly kind: 'sectionAddBar';
      readonly key: string;
      readonly sectionId: string;
      readonly estHeight: number;
    }
  | {
      readonly kind: 'sectionConfirmDelete';
      readonly key: string;
      readonly section: SubtaskSection;
      readonly estHeight: number;
    }
  | {
      readonly kind: 'sectionSubtaskRow';
      readonly key: string;
      readonly sortableId: string;
      readonly sectionId: string;
      readonly sub: Subtask;
      readonly dragDisabled: boolean;
      readonly estHeight: number;
    }
  | {
      readonly kind: 'sectionEmpty';
      readonly key: string;
      readonly sectionId: string;
      readonly estHeight: number;
    }
  | {
      readonly kind: 'subtaskRow';
      readonly key: string;
      readonly sortableId: string;
      readonly sub: SubDraft;
      readonly dragDisabled: boolean;
      readonly estHeight: number;
    };

export interface VirtualProjection {
  readonly rows: readonly VirtualRow[];
  readonly offsets: readonly number[];
  readonly totalHeight: number;
  readonly rootSortableIds: readonly string[];
}

export const ROW_HEIGHTS = {
  sectionHeader: 64,
  sectionAddBar: 118,
  sectionConfirmDelete: 46,
  sectionSubtaskRow: 54,
  sectionEmpty: 40,
  subtaskRow: 54,
} as const;

export const encodeVirtualSecSubId = (secId: string, subId: string): string => `vsecsub:${secId}:${subId}`;

export function projectEditorVirtualRows(params: {
  readonly sections: readonly SubtaskSection[];
  readonly subtasks: readonly SubDraft[];
  readonly timelineOrder: readonly TimelineRef[];
  readonly collapsedSectionIds: ReadonlySet<string>;
  readonly addingInSectionId: string | null;
  readonly confirmDeleteSectionId: string | null;
}): VirtualProjection {
  const { sections, subtasks, timelineOrder, collapsedSectionIds, addingInSectionId, confirmDeleteSectionId } = params;
  const entries = buildEditorTimeline(sections, subtasks, timelineOrder);
  const rows: VirtualRow[] = [];
  const rootSortableIds: string[] = [];

  for (const entry of entries) {
    if (entry.kind === 'section') {
      const sec = entry.item;
      const expanded = !collapsedSectionIds.has(sec.id);
      rootSortableIds.push(sec.id);
      rows.push({
        kind: 'sectionHeader', key: `hdr:${sec.id}`, sortableId: sec.id,
        section: sec, expanded, estHeight: ROW_HEIGHTS.sectionHeader,
      });
      if (confirmDeleteSectionId === sec.id) {
        rows.push({
          kind: 'sectionConfirmDelete', key: `del:${sec.id}`,
          section: sec, estHeight: ROW_HEIGHTS.sectionConfirmDelete,
        });
      }
      if (expanded) {
        if (addingInSectionId === sec.id) {
          rows.push({
            kind: 'sectionAddBar', key: `add:${sec.id}`,
            sectionId: sec.id, estHeight: ROW_HEIGHTS.sectionAddBar,
          });
        }
        if (sec.subtasks.length === 0 && addingInSectionId !== sec.id) {
          rows.push({
            kind: 'sectionEmpty', key: `emp:${sec.id}`,
            sectionId: sec.id, estHeight: ROW_HEIGHTS.sectionEmpty,
          });
        } else {
          const dragDisabled = sec.subtasks.length < 2;
          for (const sub of sec.subtasks) {
            const sid = encodeVirtualSecSubId(sec.id, sub.id);
            rows.push({
              kind: 'sectionSubtaskRow', key: sid, sortableId: sid,
              sectionId: sec.id, sub, dragDisabled, estHeight: ROW_HEIGHTS.sectionSubtaskRow,
            });
          }
        }
      }
    } else {
      const sid = encodeRootDraftId(entry.item.id);
      rootSortableIds.push(sid);
      rows.push({
        kind: 'subtaskRow', key: sid, sortableId: sid,
        sub: entry.item, dragDisabled: entries.length < 2, estHeight: ROW_HEIGHTS.subtaskRow,
      });
    }
  }

  const offsets: number[] = new Array(rows.length);
  let totalHeight = 0;
  for (let i = 0; i < rows.length; i++) {
    offsets[i] = totalHeight;
    totalHeight += rows[i].estHeight;
  }

  return { rows, offsets, totalHeight, rootSortableIds };
}
