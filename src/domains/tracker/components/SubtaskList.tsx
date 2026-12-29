/**
 * Shared 60fps accordion subtask list used by both TaskDetailModal and TaskRow.
 * Supports accessible pointer & keyboard drag-and-drop reordering via @dnd-kit.
 */

import { useMemo } from 'react';
import {
  closestCenter, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useTrackerStore } from '../state/store';
import type { Subtask, TimeFormat } from '../core/types';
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
  const reorderSubtasks = useTrackerStore((s) => s.reorderSubtasks);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const itemIds = useMemo(() => subtasks.map((s) => s.id), [subtasks]);
  const dragDisabled = subtasks.length < 2;

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      reorderSubtasks(taskId, String(active.id), String(over.id));
    }
  };

  return (
    <div className="accordion" data-open={expanded} aria-hidden={!expanded}>
      <div className="accordion__inner">
        {subtasks.length > 0 && (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
              <ul
                className="theme-surface mt-2.5 divide-y rounded-lg border"
                style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}
              >
                {subtasks.map((sub) => (
                  <SortableSubtaskItem
                    key={sub.id}
                    taskId={taskId}
                    sub={sub}
                    expanded={expanded}
                    dragDisabled={dragDisabled}
                    timeFormat={timeFormat}
                    onToggleSubtask={onToggleSubtask}
                    onToggleRevision={onToggleRevision}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        )}
      </div>
    </div>
  );
}
