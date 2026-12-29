/**
 * Generic pure helpers for flat 1-level section stats, toggles,
 * same-container reordering, and "Move to" container resolution.
 * Shared across Study Tasks and Checklists with zero domain coupling.
 */

import type { MoveTargetOption } from '../ui/MoveToPortalMenu';

export interface IdentifiedItem {
  readonly id: string;
}

export interface FlatSectionLike<TItem extends IdentifiedItem> {
  readonly id: string;
  readonly title: string;
  readonly items: readonly TItem[];
}

export interface FlatSectionStats {
  readonly doneCount: number;
  readonly totalCount: number;
  readonly allDone: boolean;
}

/** Compute binary completion stats for a flat 1-level section. */
export function computeFlatSectionStats<TItem extends IdentifiedItem>(
  items: readonly TItem[],
  isDone: (item: TItem) => boolean,
): FlatSectionStats {
  let doneCount = 0;
  for (const item of items) if (isDone(item)) doneCount += 1;
  const totalCount = items.length;
  return { doneCount, totalCount, allDone: totalCount > 0 && doneCount >= totalCount };
}

/** Toggle all items inside a list to the target checked state. */
export function toggleAllItems<TItem>(
  items: readonly TItem[],
  completed: boolean,
  apply: (item: TItem, completed: boolean) => TItem,
): TItem[] {
  return items.map((item) => apply(item, completed));
}

/** Reorder an array of identified items by active/over IDs (same container only). */
export function reorderById<TItem extends IdentifiedItem>(
  items: readonly TItem[],
  activeId: string,
  overId: string,
): TItem[] {
  const from = items.findIndex((i) => i.id === activeId);
  const to = items.findIndex((i) => i.id === overId);
  if (from === -1 || to === -1 || from === to) return [...items];
  const copy = [...items];
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved);
  return copy;
}

/** Project sections into MoveToPortalMenu destination options. */
export function resolveMoveTargets<TItem extends IdentifiedItem>(
  sections: readonly FlatSectionLike<TItem>[],
): MoveTargetOption[] {
  return sections.map((s) => ({ id: s.id, title: s.title }));
}

/** Move a single item between root items and any flat section cleanly. */
export function moveItemBetweenContainers<TItem extends IdentifiedItem, TSec extends FlatSectionLike<TItem>>(
  sections: readonly TSec[],
  rootItems: readonly TItem[],
  itemId: string,
  targetSectionId: string | null,
): { sections: TSec[]; rootItems: TItem[]; moved: TItem; targetTitle: string } | null {
  let found: TItem | null = null;
  const nextRoot = rootItems.filter((item) => {
    if (item.id === itemId) { found = item; return false; }
    return true;
  });
  const stripped = sections.map((sec) => {
    if (!sec.items.some((i) => i.id === itemId)) return sec;
    const nextItems = sec.items.filter((i) => {
      if (i.id === itemId) { found = i; return false; }
      return true;
    });
    return { ...sec, items: nextItems } as TSec;
  });
  if (!found) return null;
  const movedItem: TItem = found;
  if (targetSectionId === null) {
    return { sections: stripped, rootItems: [...nextRoot, movedItem], moved: movedItem, targetTitle: 'Ungrouped' };
  }
  const target = stripped.find((s) => s.id === targetSectionId);
  if (!target) return null;
  return {
    sections: stripped.map((s) => (s.id === targetSectionId ? ({ ...s, items: [...s.items, movedItem] } as TSec) : s)),
    rootItems: nextRoot,
    moved: movedItem,
    targetTitle: target.title,
  };
}
