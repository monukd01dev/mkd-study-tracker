/**
 * Observer-backed windowed interleaved Section + Subtask view (TaskDetailModal).
 * Same-container DnD only: root DndContext reorders top-level timeline entries;
 * each SectionNode owns its own inner DndContext. Cross-section moves use MoveToMenu.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  closestCenter, DndContext, type DragEndEvent, DragOverlay, type DragStartEvent,
  KeyboardSensor, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { ChevronsDownUp, ChevronsUpDown, Folder, GripVertical } from 'lucide-react';
import { useVisibleWindow } from '../../../hooks/useVisibleWindow';
import { notifySafeModeBlocked, useIsSafeMode } from '../../cloud/hooks/useIsSafeMode';
import { restrictToVerticalAxis } from '../ui/dndModifiers';
import { formatDuration } from '../insights/metrics';
import { computeSectionStats, flattenSectionSubtasks } from '../sections/sectionUtils';
import { useTrackerStore } from '../state/store';
import { buildTimelineEntries } from '../sections/timelineUtils';
import type { Subtask, SubtaskSection, TimeFormat, TimelineRef } from '../core/types';
import type { MoveTargetOption } from './MoveToMenu';
import { SectionNode } from './SectionTreeViewNode';
import { SortableSubtaskItem } from './SortableSubtaskItem';

interface SectionTreeViewProps {
  readonly taskId: string;
  readonly sections: readonly SubtaskSection[];
  readonly rootSubtasks?: readonly Subtask[];
  readonly timelineOrder?: readonly TimelineRef[];
  readonly timeFormat: TimeFormat;
  readonly onToggleSubtask: (taskId: string, subtaskId: string) => void;
  readonly onToggleRevision: (taskId: string, subtaskId?: string) => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const AUTO_COLLAPSE_THRESHOLD = 40;

export function SectionTreeView({
  taskId, sections, rootSubtasks = [], timelineOrder, timeFormat, onToggleSubtask, onToggleRevision,
}: SectionTreeViewProps) {
  const isSafeMode = useIsSafeMode();
  const moveSectionItem = useTrackerStore((s) => s.moveSectionItem);
  const moveSubtaskToContainer = useTrackerStore((s) => s.moveSubtaskToContainer);
  const toggleSectionFlag = useTrackerStore((s) => s.toggleSectionFlag);
  const toggleSectionDone = useTrackerStore((s) => s.toggleSectionDone);

  const [activeId, setActiveId] = useState<string | null>(null);
  const [collapsedIds, setCollapsedIds] = useState<ReadonlySet<string>>(() => new Set());

  const totalSubtasks = useMemo(
    () => rootSubtasks.length + flattenSectionSubtasks(sections).length,
    [rootSubtasks.length, sections],
  );
  const moveTargets = useMemo<MoveTargetOption[]>(
    () => sections.map((s) => ({ id: s.id, title: s.title })),
    [sections],
  );

  useEffect(() => {
    setCollapsedIds(new Set(totalSubtasks > AUTO_COLLAPSE_THRESHOLD ? sections.map((s) => s.id) : sections.filter((s) => s.collapsed).map((s) => s.id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId]);

  const handleToggleCollapse = useCallback((sectionId: string) => {
    setCollapsedIds((prev) => { const next = new Set(prev); if (next.has(sectionId)) next.delete(sectionId); else next.add(sectionId); return next; });
  }, []);
  const handleReorderInner = useCallback((sectionId: string, aid: string, oid: string) => {
    if (isSafeMode) { notifySafeModeBlocked(); return; }
    moveSectionItem(taskId, aid, oid, sectionId);
  }, [isSafeMode, moveSectionItem, taskId]);
  const handleMoveTo = useCallback((subtaskId: string, targetSectionId: string | null) => {
    if (isSafeMode) { notifySafeModeBlocked(); return; }
    moveSubtaskToContainer(taskId, subtaskId, targetSectionId);
  }, [isSafeMode, moveSubtaskToContainer, taskId]);

  const expandAll = useCallback(() => setCollapsedIds(new Set()), []);
  const collapseAll = useCallback(() => setCollapsedIds(new Set(sections.map((s) => s.id))), [sections]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const entries = useMemo(() => buildTimelineEntries(sections, rootSubtasks, timelineOrder), [sections, rootSubtasks, timelineOrder]);
  const { visibleCount, hasMore, sentinelRef, showAll } = useVisibleWindow(entries.length, 16, 12);
  const visibleEntries = useMemo(() => entries.slice(0, visibleCount), [entries, visibleCount]);
  const entryIds = useMemo(() => visibleEntries.map((e) => e.id), [visibleEntries]);

  const handleDragStart = (e: DragStartEvent) => { if (!isSafeMode) setActiveId(String(e.active.id)); };
  const handleDragEnd = (e: DragEndEvent) => {
    setActiveId(null);
    if (isSafeMode || !e.over || e.active.id === e.over.id) return;
    const aid = String(e.active.id); const oid = String(e.over.id);
    if (!entryIds.includes(aid) || !entryIds.includes(oid)) return;
    // Strictly reorder top-level root timeline entries (never mutates parent container).
    moveSectionItem(taskId, aid, oid, null);
  };

  const activeSec = activeId ? sections.find((s) => s.id === activeId) ?? null : null;
  const activeSub = !activeSec && activeId ? rootSubtasks.find((s) => s.id === activeId) ?? null : null;
  const allCollapsed = sections.length > 0 && sections.every((s) => collapsedIds.has(s.id));

  return (
    <div className="space-y-2.5">
      {sections.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <span className="opacity-70">
            {totalSubtasks > AUTO_COLLAPSE_THRESHOLD ? 'Large task mode: sections collapsed by default' : `${sections.length} ${sections.length === 1 ? 'section' : 'sections'}`}
          </span>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={expandAll} disabled={!allCollapsed && collapsedIds.size === 0} className="button button--ghost px-2 py-0.5 text-[11px] disabled:opacity-40"><ChevronsUpDown className="h-3 w-3" aria-hidden="true" /><span>Expand All</span></button>
            <button type="button" onClick={collapseAll} disabled={allCollapsed} className="button button--ghost px-2 py-0.5 text-[11px] disabled:opacity-40"><ChevronsDownUp className="h-3 w-3" aria-hidden="true" /><span>Collapse All</span></button>
          </div>
        </div>
      )}

      <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]} onDragStart={handleDragStart} onDragEnd={handleDragEnd} onDragCancel={() => setActiveId(null)}>
        <SortableContext items={entryIds} strategy={verticalListSortingStrategy}>
          <div className="space-y-2">
            {visibleEntries.map((entry) =>
              entry.kind === 'section' ? (
                <SectionNode
                  key={entry.id} taskId={taskId} section={entry.item} collapsed={collapsedIds.has(entry.id)}
                  timeFormat={timeFormat} moveTargets={moveTargets} onReorderInner={handleReorderInner}
                  onMoveTo={handleMoveTo} onToggleCollapse={handleToggleCollapse} onToggleFlag={toggleSectionFlag}
                  onToggleDone={toggleSectionDone} onToggleSubtask={onToggleSubtask} onToggleRevision={onToggleRevision}
                />
              ) : (
                <ul key={entry.id} className="rounded-lg border" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                  <SortableSubtaskItem
                    taskId={taskId} sub={entry.item} expanded dragDisabled={isSafeMode || entries.length < 2}
                    timeFormat={timeFormat} moveTargets={moveTargets} currentSectionId={null}
                    onMoveTo={handleMoveTo} onToggleSubtask={onToggleSubtask} onToggleRevision={onToggleRevision}
                  />
                </ul>
              ),
            )}
          </div>
        </SortableContext>

        {hasMore && (
          <div ref={sentinelRef} className="flex items-center justify-center gap-2 py-2 text-xs">
            <span className="opacity-65">Showing {visibleCount} of {entries.length} entries</span>
            <button type="button" onClick={showAll} className="button button--ghost px-2.5 py-1 text-xs">Load All</button>
          </div>
        )}

        {typeof document !== 'undefined' && createPortal(
          <DragOverlay zIndex={80} modifiers={[restrictToVerticalAxis]} dropAnimation={{ duration: 140, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}>
            {activeSec && (
              <div className="flex items-center gap-2 rounded-lg border-2 px-3 py-2 text-xs font-semibold shadow-2xl" style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>
                <GripVertical className="h-3.5 w-3.5 opacity-70" aria-hidden="true" /><Folder className="accent-main h-3.5 w-3.5" aria-hidden="true" />
                <span className="max-w-[260px] truncate">{activeSec.title}</span><span className="code rounded px-1.5 py-0.5 text-[10px]">{computeSectionStats(activeSec).totalCount} items</span>
              </div>
            )}
            {activeSub && (
              <div className="flex items-center gap-2 rounded-lg border-2 px-3 py-2 text-xs font-semibold shadow-2xl" style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>
                <GripVertical className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                <span className="max-w-[280px] truncate">{activeSub.title}</span><span className="code rounded px-1.5 py-0.5 text-[10px]">{formatDuration(activeSub.estimatedMinutes, timeFormat)}</span>
              </div>
            )}
          </DragOverlay>,
          document.body,
        )}
      </DndContext>
    </div>
  );
}
