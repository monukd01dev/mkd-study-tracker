/**
 * Memoized VIEW, CHECK & SAME-CONTAINER REORDER 1-level section node for TaskDetailModal.
 * Owns its own isolated inner DndContext so subtasks can only reorder within this section.
 * Cross-section moves use the explicit MoveToMenu button.
 */

import { memo, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { closestCenter, DndContext, type DragEndEvent, DragOverlay, type DragStartEvent, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, ChevronRight, Flag, GripVertical } from 'lucide-react';
import { useState } from 'react';
import { formatDuration } from '../insights/metrics';
import { notifySafeModeBlocked, useIsSafeMode } from '../../cloud/hooks/useIsSafeMode';
import { computeSectionStats } from '../sections/sectionUtils';
import { restrictToVerticalAxis } from '../ui/dndModifiers';
import type { SubtaskSection, TimeFormat } from '../core/types';
import type { MoveTargetOption } from './MoveToMenu';
import { SortableSubtaskItem } from './SortableSubtaskItem';

interface SectionNodeProps {
  readonly taskId: string;
  readonly section: SubtaskSection;
  readonly collapsed: boolean;
  readonly timeFormat: TimeFormat;
  readonly moveTargets: readonly MoveTargetOption[];
  readonly onReorderInner: (sectionId: string, activeId: string, overId: string) => void;
  readonly onMoveTo: (subtaskId: string, targetSectionId: string | null) => void;
  readonly onToggleCollapse: (sectionId: string) => void;
  readonly onToggleFlag: (taskId: string, sectionId: string) => void;
  readonly onToggleDone: (taskId: string, sectionId: string, completed: boolean) => void;
  readonly onToggleSubtask: (taskId: string, subtaskId: string) => void;
  readonly onToggleRevision: (taskId: string, subtaskId?: string) => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const INSTANT_ANIM_THRESHOLD = 25;

export const SectionNode = memo(function SectionNode({
  taskId, section, collapsed, timeFormat, moveTargets,
  onReorderInner, onMoveTo, onToggleCollapse, onToggleFlag, onToggleDone, onToggleSubtask, onToggleRevision,
}: SectionNodeProps) {
  const reduceMotion = useReducedMotion();
  const isSafeMode = useIsSafeMode();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id, disabled: isSafeMode });
  const innerSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const stats = useMemo(() => computeSectionStats(section), [section]);
  const allDone = stats.totalCount > 0 && stats.doneCount >= stats.totalCount;
  const subIds = useMemo(() => section.subtasks.map((s) => s.id), [section.subtasks]);
  const skipAnim = Boolean(reduceMotion || isDragging || section.subtasks.length > INSTANT_ANIM_THRESHOLD);
  const anim = skipAnim ? { duration: 0 } : { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const };

  const [innerDragId, setInnerDragId] = useState<string | null>(null);
  const handleInnerDragStart = (e: DragStartEvent) => { if (!isSafeMode) setInnerDragId(String(e.active.id)); };
  const handleInnerDragEnd = (e: DragEndEvent) => {
    setInnerDragId(null);
    if (isSafeMode || !e.over || e.active.id === e.over.id) return;
    onReorderInner(section.id, String(e.active.id), String(e.over.id));
  };
  const activeInnerSub = innerDragId ? section.subtasks.find((s) => s.id === innerDragId) ?? null : null;

  const style = {
    borderColor: section.flagged ? 'var(--oled-gold)' : 'var(--oled-border)',
    transform: CSS.Translate.toString(transform),
    transition: reduceMotion || isDragging ? undefined : transition,
    opacity: isDragging ? 0.3 : 1,
    zIndex: isDragging ? 20 : undefined,
    backgroundColor: 'var(--oled-surface)',
  };

  const renderInnerList = () => (
    <div className="px-2.5 py-2">
      <DndContext sensors={innerSensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]} onDragStart={handleInnerDragStart} onDragEnd={handleInnerDragEnd} onDragCancel={() => setInnerDragId(null)}>
        <SortableContext items={subIds} strategy={verticalListSortingStrategy}>
          <ul className="divide-y rounded-md border" style={{ ...BORDER, backgroundColor: 'var(--oled-black)' }}>
            {section.subtasks.map((sub) => (
              <SortableSubtaskItem
                key={sub.id} taskId={taskId} sub={sub} expanded dragDisabled={isSafeMode || section.subtasks.length < 2}
                timeFormat={timeFormat} moveTargets={moveTargets} currentSectionId={section.id}
                onMoveTo={onMoveTo} onToggleSubtask={onToggleSubtask} onToggleRevision={onToggleRevision}
              />
            ))}
          </ul>
        </SortableContext>
        {typeof document !== 'undefined' && createPortal(
          <DragOverlay zIndex={80} modifiers={[restrictToVerticalAxis]} dropAnimation={{ duration: 140, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}>
            {activeInnerSub && (
              <div className="flex items-center gap-2 rounded-lg border-2 px-3 py-2 text-xs font-semibold shadow-2xl" style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>
                <GripVertical className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                <span className="max-w-[280px] truncate">{activeInnerSub.title}</span><span className="code rounded px-1.5 py-0.5 text-[10px]">{formatDuration(activeInnerSub.estimatedMinutes, timeFormat)}</span>
              </div>
            )}
          </DragOverlay>,
          document.body,
        )}
      </DndContext>
    </div>
  );

  return (
    <div ref={setNodeRef} style={style} className="rounded-lg border">
      <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-2">
        {!isSafeMode && (
          <button type="button" {...attributes} {...listeners} aria-label={`Reorder section ${section.title}`} className="cursor-grab touch-none rounded p-0.5 opacity-60 hover:opacity-100 active:cursor-grabbing">
            <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
        <button type="button" onClick={() => onToggleCollapse(section.id)} aria-expanded={!collapsed} aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${section.title}`} className="cursor-pointer rounded p-0.5 opacity-75 hover:opacity-100">
          {collapsed ? <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
        </button>
        <input
          type="checkbox" checked={allDone}
          onChange={() => (isSafeMode ? notifySafeModeBlocked() : onToggleDone(taskId, section.id, !allDone))}
          aria-label={`Mark all items in ${section.title} ${allDone ? 'incomplete' : 'complete'}`}
          className="oled-checkbox h-4 w-4"
        />
        <span className="heading-ink min-w-0 flex-1 truncate text-xs font-semibold sm:text-sm">{section.title}</span>
        <span className="code shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold">
          {stats.doneCount}/{stats.totalCount} • {formatDuration(stats.doneMinutes + stats.remainingMinutes, timeFormat)}
        </span>
        {!isSafeMode && (
          <button type="button" onClick={() => onToggleFlag(taskId, section.id)} aria-pressed={Boolean(section.flagged)} aria-label={`Flag section ${section.title}`} className={`cursor-pointer rounded p-1 hover:opacity-100 ${section.flagged ? 'accent-gold' : 'opacity-65'}`}>
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {skipAnim ? (
        !collapsed && section.subtasks.length > 0 && <div className="border-t" style={BORDER}>{renderInnerList()}</div>
      ) : (
        <AnimatePresence initial={false}>
          {!collapsed && section.subtasks.length > 0 && (
            <motion.div key="body" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={anim} className="overflow-hidden border-t" style={BORDER}>
              {renderInnerList()}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
});
