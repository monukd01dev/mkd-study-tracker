/**
 * Memoized sortable live subtask checklist row used inside TaskDetailModal and TaskRow.
 * Column order: Drag Handle -> Checkbox -> Title (tooltip) -> Link -> Duration -> Move to -> Revision.
 */

import { memo } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useReducedMotion } from 'framer-motion';
import { ExternalLink, Flag, GripVertical } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import { formatDuration } from '../insights/metrics';
import type { Subtask, TimeFormat } from '../core/types';
import { MoveToMenu, type MoveTargetOption } from './MoveToMenu';
import { SubtaskTitleTooltip } from './SubtaskTitleTooltip';

interface SortableSubtaskItemProps {
  readonly taskId: string;
  readonly sub: Subtask;
  readonly expanded: boolean;
  readonly dragDisabled: boolean;
  readonly timeFormat: TimeFormat;
  readonly moveTargets?: readonly MoveTargetOption[];
  readonly currentSectionId?: string | null;
  readonly onMoveTo?: (subtaskId: string, targetSectionId: string | null) => void;
  readonly onToggleSubtask: (taskId: string, subtaskId: string) => void;
  readonly onToggleRevision: (taskId: string, subtaskId?: string) => void;
}

export const SortableSubtaskItem = memo(function SortableSubtaskItem({
  taskId, sub, expanded, dragDisabled, timeFormat,
  moveTargets, currentSectionId = null, onMoveTo, onToggleSubtask, onToggleRevision,
}: SortableSubtaskItemProps) {
  const reduceMotion = useReducedMotion();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: sub.id,
    disabled: dragDisabled || !expanded,
  });

  const style = {
    borderColor: 'var(--oled-border)',
    transform: CSS.Transform.toString(transform),
    transition: reduceMotion || isDragging ? undefined : transition,
    zIndex: isDragging ? 20 : undefined,
    position: isDragging ? ('relative' as const) : undefined,
    backgroundColor: isDragging ? 'var(--oled-black)' : undefined,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`flex items-center justify-between gap-2 px-2.5 py-2 ${isDragging ? 'rounded-md shadow-lg ring-1 ring-[var(--oled-accent)]' : ''}`}
    >
      <button
        type="button" {...attributes} {...listeners}
        disabled={dragDisabled || !expanded}
        tabIndex={expanded && !dragDisabled ? 0 : -1}
        aria-label={`Reorder ${sub.title}`}
        className={`shrink-0 rounded p-0.5 touch-none ${
          dragDisabled || !expanded ? 'cursor-default opacity-25' : 'cursor-grab opacity-60 hover:opacity-100 active:cursor-grabbing'
        }`}
      >
        <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <input
        type="checkbox"
        checked={sub.completed}
        disabled={!expanded}
        onChange={() => onToggleSubtask(taskId, sub.id)}
        aria-label={`Mark ${sub.title} ${sub.completed ? 'incomplete' : 'complete'}`}
        className="oled-checkbox"
      />

      <SubtaskTitleTooltip title={sub.title} completed={sub.completed} />

      <div className="flex shrink-0 items-center gap-1.5">
        {sub.url && (
          <ActionTooltip label="Open link" disabled={!expanded}>
            <a
              href={sub.url} target="_blank" rel="noopener noreferrer" tabIndex={expanded ? 0 : -1}
              aria-label={`Open link for ${sub.title}`} className="accent-blue rounded p-1 hover:opacity-80"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </ActionTooltip>
        )}
        <span className="code rounded px-2 py-0.5 text-xs">
          {formatDuration(sub.estimatedMinutes, timeFormat)}
        </span>
        {onMoveTo && moveTargets && moveTargets.length > 0 && (
          <MoveToMenu
            itemTitle={sub.title}
            currentSectionId={currentSectionId}
            sections={moveTargets}
            disabled={!expanded}
            onMoveTo={(targetId) => onMoveTo(sub.id, targetId)}
          />
        )}
        <ActionTooltip label={sub.needsRevision ? 'Clear revision flag' : 'Flag for revision'} disabled={!expanded}>
          <button
            type="button" tabIndex={expanded ? 0 : -1} onClick={() => onToggleRevision(taskId, sub.id)}
            aria-label={sub.needsRevision ? `Clear revision flag for ${sub.title}` : `Flag ${sub.title} for revision`}
            aria-pressed={sub.needsRevision}
            className={`cursor-pointer rounded p-1 hover:opacity-80 ${sub.needsRevision ? 'accent-gold' : ''}`}
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </ActionTooltip>
      </div>
    </li>
  );
});
