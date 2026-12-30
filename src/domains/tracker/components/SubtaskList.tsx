/**
 * Shared 60fps accordion subtask/chapter list (used by BookDetailModal & TaskRow).
 * Uses vertical-only DnD, portaled DragOverlay (z-[80]), and Safe Mode locks.
 */

import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  closestCenter, DndContext, type DragEndEvent, DragOverlay, type DragStartEvent,
  KeyboardSensor, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { GripVertical } from 'lucide-react';
import { useIsSafeMode } from '../../cloud/hooks/useIsSafeMode';
import { formatDuration } from '../insights/metrics';
import { useTrackerStore } from '../state/store';
import type { Subtask, TimeFormat } from '../core/types';
import { restrictToVerticalAxis } from '../ui/dndModifiers';
import { SortableSubtaskItem } from './SortableSubtaskItem';

interface SubtaskListProps {
  readonly taskId: string;
  readonly subtasks: readonly Subtask[];
  readonly expanded: boolean;
  readonly timeFormat: TimeFormat;
  readonly onToggleSubtask: (taskId: string, subtaskId: string) => void;
  readonly onToggleRevision: (taskId: string, subtaskId?: string) => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function SubtaskList({
  taskId, subtasks, expanded, timeFormat, onToggleSubtask, onToggleRevision,
}: SubtaskListProps) {
  const isSafeMode = useIsSafeMode();
  const reorderSubtasks = useTrackerStore((s) => s.reorderSubtasks);
  const [activeId, setActiveId] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const itemIds = useMemo(() => subtasks.map((s) => s.id), [subtasks]);
  const dragDisabled = isSafeMode || subtasks.length < 2;
  const activeSub = activeId ? subtasks.find((s) => s.id === activeId) ?? null : null;

  const handleDragStart = (event: DragStartEvent) => {
    if (!dragDisabled) setActiveId(String(event.active.id));
  };
  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!dragDisabled && over && active.id !== over.id && itemIds.includes(String(active.id)) && itemIds.includes(String(over.id))) {
      reorderSubtasks(taskId, String(active.id), String(over.id));
    }
  };

  return (
    <div className="accordion" data-open={expanded} aria-hidden={!expanded}>
      <div className="accordion__inner">
        {subtasks.length > 0 && (
          <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]} onDragStart={handleDragStart} onDragCancel={() => setActiveId(null)} onDragEnd={handleDragEnd}>
            <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
              <ul className="theme-surface mt-2.5 divide-y rounded-lg border" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                {subtasks.map((sub) => (
                  <SortableSubtaskItem
                    key={sub.id} taskId={taskId} sub={sub} expanded={expanded}
                    dragDisabled={dragDisabled} timeFormat={timeFormat}
                    onToggleSubtask={onToggleSubtask} onToggleRevision={onToggleRevision}
                  />
                ))}
              </ul>
            </SortableContext>
            {typeof document !== 'undefined' && createPortal(
              <DragOverlay zIndex={80} modifiers={[restrictToVerticalAxis]} dropAnimation={{ duration: 140, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}>
                {activeSub && (
                  <div className="flex items-center gap-2 rounded-lg border-2 px-3 py-2 text-xs font-semibold shadow-2xl" style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>
                    <GripVertical className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                    <span className="max-w-[280px] truncate">{activeSub.title}</span>
                    {activeSub.estimatedMinutes > 0 && <span className="code rounded px-1.5 py-0.5 text-[10px]">{formatDuration(activeSub.estimatedMinutes, timeFormat)}</span>}
                  </div>
                )}
              </DragOverlay>,
              document.body,
            )}
          </DndContext>
        )}
      </div>
    </div>
  );
}
