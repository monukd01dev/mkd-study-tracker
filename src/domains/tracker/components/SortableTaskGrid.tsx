/**
 * Accessible drag-and-drop task & book grid/list powered by @dnd-kit.
 * Renders a 2:3 vertical bookshelf grid with BookCard in pure Reading mode,
 * keeps TaskCard untouched for Study mode, and adapts cleanly in Mixed mode.
 */

import {
  closestCenter, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import { rectSortingStrategy, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { AnimatePresence } from 'framer-motion';
import { useShallow } from 'zustand/react/shallow';
import { useIsSafeMode } from '../../cloud/hooks/useIsSafeMode';
import { getActiveAppMode, isReadingTask } from '../core/profiles';
import { useTrackerStore } from '../state/store';
import type { Category, DateFormatPreset, TaskItem, TaskLayoutMode, TimeFormat } from '../core/types';
import { BookCard } from './BookCard';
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
  const isSafeMode = useIsSafeMode();
  const canDrag = enableDrag && !isSafeMode;
  const { profiles, activeProfileIds } = useTrackerStore(useShallow((s) => ({ profiles: s.profiles, activeProfileIds: s.activeProfileIds })));
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) onReorder(String(active.id), String(over.id));
  };
  const isRow = taskLayoutMode === 'row';
  const isBookshelf = !isRow && getActiveAppMode(profiles, activeProfileIds) === 'reader';
  const listClass = isRow
    ? 'flex flex-col gap-3'
    : isBookshelf
      ? 'grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4'
      : 'grid grid-cols-1 gap-5 md:grid-cols-2';
  const strategy = isRow ? verticalListSortingStrategy : rectSortingStrategy;

  const content = (
    <div className={`relative z-0 isolate ${listClass}`}>
      <AnimatePresence mode="popLayout">
        {tasks.map((task) => {
          const props = {
            task, category: catMap.get(task.categoryId), timeFormat, dateFormatPreset,
            onEditTask, onOpenAppendSubtasks, onToggleSubtask, onToggleRevision, onRemoveTask,
          };
          if (isRow) return <TaskRow key={task.id} {...props} enableDrag={canDrag} onOpenDetail={onOpenDetail} />;
          if (isReadingTask(task, profiles)) return <BookCard key={task.id} task={task} category={catMap.get(task.categoryId)} enableDrag={canDrag} onOpenDetail={onOpenDetail} />;
          return <TaskCard key={task.id} {...props} enableDrag={canDrag} onOpenDetail={onOpenDetail} />;
        })}
      </AnimatePresence>
    </div>
  );

  if (!canDrag) return content;

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={tasks.map((t) => t.id)} strategy={strategy}>
        {content}
      </SortableContext>
    </DndContext>
  );
}
