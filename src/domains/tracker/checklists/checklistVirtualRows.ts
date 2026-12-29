/**
 * Pure virtual row projector for EditChecklistModal.
 */

import { buildTimelineEntries } from '../sections/timelineUtils';
import type { TimelineRef } from '../core/types';
import type { ChecklistItem, ChecklistSection } from './types';

export type ChkVRow =
  | { readonly kind: 'hdr'; readonly key: string; readonly sid: string; readonly section: ChecklistSection; readonly expanded: boolean; readonly h: number }
  | { readonly kind: 'del'; readonly key: string; readonly section: ChecklistSection; readonly h: number }
  | { readonly kind: 'add'; readonly key: string; readonly sectionId: string; readonly h: number }
  | { readonly kind: 'item'; readonly key: string; readonly sid: string; readonly sectionId: string | null; readonly item: ChecklistItem; readonly dragDisabled: boolean; readonly h: number };

export function projectChecklistVirtualRows(params: {
  readonly sections: readonly ChecklistSection[];
  readonly items: readonly ChecklistItem[];
  readonly order: readonly TimelineRef[];
  readonly collapsed: ReadonlySet<string>;
  readonly addingInSectionId: string | null;
  readonly confirmDelSecId: string | null;
}) {
  const { sections, items, order, collapsed, addingInSectionId, confirmDelSecId } = params;
  const entries = buildTimelineEntries(sections, items, order);
  const rows: ChkVRow[] = [];
  const offsets: number[] = [];
  const rootIds: string[] = [];
  let totalH = 0;

  for (const e of entries) {
    if (e.kind === 'section') {
      const s = e.item;
      const exp = !collapsed.has(s.id);
      rootIds.push(s.id);
      offsets.push(totalH);
      rows.push({ kind: 'hdr', key: `h:${s.id}`, sid: s.id, section: s, expanded: exp, h: 62 });
      totalH += 62;
      if (confirmDelSecId === s.id) {
        offsets.push(totalH);
        rows.push({ kind: 'del', key: `d:${s.id}`, section: s, h: 46 });
        totalH += 46;
      }
      if (exp) {
        if (addingInSectionId === s.id) {
          offsets.push(totalH);
          rows.push({ kind: 'add', key: `a:${s.id}`, sectionId: s.id, h: 62 });
          totalH += 62;
        }
        for (const it of s.items) {
          const sid = `cs:${s.id}:${it.id}`;
          offsets.push(totalH);
          rows.push({ kind: 'item', key: sid, sid, sectionId: s.id, item: it, dragDisabled: s.items.length < 2, h: 52 });
          totalH += 52;
        }
      }
    } else {
      rootIds.push(e.id);
      offsets.push(totalH);
      rows.push({ kind: 'item', key: e.id, sid: e.id, sectionId: null, item: e.item, dragDisabled: entries.length < 2, h: 52 });
      totalH += 52;
    }
  }
  return { rows, offsets, totalH, rootIds };
}
