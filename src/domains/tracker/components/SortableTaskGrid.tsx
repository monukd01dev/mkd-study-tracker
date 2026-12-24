/**
 * Accessible drag-and-drop task grid/list powered by @dnd-kit/core & @dnd-kit/sortable.
 * Only activates dragging from the dedicated GripVertical handle on TaskCard.
 */

import {
  closestCenter, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import { rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { AnimatePresence } from 'framer-motion';
import type { Category, DateFormatPreset, TaskItem, TaskLayoutMode, TimeFormat } from '../types';
import { TaskCard } from './TaskCard';
import { TaskRow } from './TaskRow';

interface SortableTaskGridProps {
  readonly tasks: readonly TaskItem[];
  readonly catMap: ReadonlyMap<string, Category>;
  readonly timeFormat: TimeFormat;
  readonly dateFormatPreset: DateFormatPreset;
  readonly taskLayoutMode: TaskLayoutMode;
  readonly enableDrag: boolean;
  readonly onReorder: (activeId: string, overId: string) => void;
  readonly onOpenDetail: (task: TaskItem) => void;
  readonly onEditTask: (task: TaskItem) => void;
  readonly onOpenAppendSubtasks: (task: TaskItem) => void;
  readonly onToggleSubtask: (taskId: string, subtaskId: string) => void;
  readonly onToggleRevision: (taskId: string, subtaskId?: string) => void;
  readonly onRemoveTask: (taskId: string) => void;
}

export function SortableTaskGrid({
  tasks, catMap, timeFormat, dateFormatPreset, taskLayoutMode, enableDrag, onReorder,
  onOpenDetail, onEditTask, onOpenAppendSubtasks, onToggleSubtask, onToggleRevision, onRemoveTask,
}: SortableTaskGridProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) onReorder(String(active.id), String(over.id));
  };

  const isRow = taskLayoutMode === 'row';
  const listClass = isRow ? 'flex flex-col gap-3' : 'grid grid-cols-1 gap-5 md:grid-cols-2';
  const strategy = isRow ? verticalListSortingStrategy : rectSortingStrategy;

  const content = (
    <div className={listClass}>
      <AnimatePresence mode="popLayout">
        {tasks.map((task) => {
          const props = {
            task, category: catMap.get(task.categoryId), timeFormat, dateFormatPreset,
            onEditTask, onOpenAppendSubtasks, onToggleSubtask, onToggleRevision, onRemoveTask,
          };
          return isRow
            ? <TaskRow key={task.id} {...props} enableDrag={enableDrag} onOpenDetail={onOpenDetail} />
            : <TaskCard key={task.id} {...props} enableDrag={enableDrag} onOpenDetail={onOpenDetail} />;
        })}
      </AnimatePresence>
    </div>
  );

  if (!enableDrag) return content;

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={tasks.map((t) => t.id)} strategy={strategy}>
        {content}
      </SortableContext>
    </DndContext>
  );
}
