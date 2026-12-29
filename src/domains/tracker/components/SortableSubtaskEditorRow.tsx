/**
 * Memoized sortable ungrouped subtask editor row used inside SubtaskEditorList.
 * Keeps drag activation on GripVertical and provides explicit MoveToMenu when sections exist.
 */

import { memo } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useReducedMotion } from 'framer-motion';
import { GripVertical, Trash2 } from 'lucide-react';
import { MoveToMenu, type MoveTargetOption } from './MoveToMenu';
import { encodeRootDraftId } from './subtaskEditorHelpers';
import type { SubDraft } from './taskDrafts';

interface SortableSubtaskEditorRowProps {
  readonly sub: SubDraft;
  readonly dragDisabled: boolean;
  readonly moveTargets?: readonly MoveTargetOption[];
  readonly onMoveTo?: (draftId: number, targetSectionId: string | null) => void;
  readonly onUpdate: (id: number, patch: Partial<SubDraft>) => void;
  readonly onRemove: (id: number) => void;
}

export const SortableSubtaskEditorRow = memo(function SortableSubtaskEditorRow({
  sub, dragDisabled, moveTargets, onMoveTo, onUpdate, onRemove,
}: SortableSubtaskEditorRowProps) {
  const reduceMotion = useReducedMotion();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: encodeRootDraftId(sub.id),
    disabled: dragDisabled,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition: reduceMotion || isDragging ? undefined : transition,
    opacity: isDragging ? 0.45 : 1,
    zIndex: isDragging ? 20 : undefined,
    backgroundColor: isDragging ? 'var(--oled-black)' : undefined,
    borderColor: isDragging ? 'var(--oled-accent)' : 'transparent',
  } as const;

  return (
    <div ref={setNodeRef} style={style} className={`flex items-center gap-2 rounded-lg border p-1 ${isDragging ? 'shadow-lg' : ''}`}>
      <button
        type="button" {...attributes} {...listeners} disabled={dragDisabled}
        aria-label={`Reorder subtask ${sub.title || 'row'}`}
        className={`shrink-0 rounded p-1.5 touch-none ${dragDisabled ? 'cursor-default opacity-30' : 'cursor-grab opacity-70 hover:opacity-100 active:cursor-grabbing'}`}
      >
        <GripVertical className="h-4 w-4" aria-hidden="true" />
      </button>

      <div className="grid min-w-0 flex-1 grid-cols-1 items-center gap-2 sm:grid-cols-[1.4fr_0.55fr_1.2fr]">
        <input value={sub.title} onChange={(e) => onUpdate(sub.id, { title: e.target.value })} placeholder="Subtask title" aria-label="Subtask title" className="input text-sm" />
        <input type="number" min="0" step="1" value={sub.minutes} onChange={(e) => onUpdate(sub.id, { minutes: e.target.value })} placeholder="Min" aria-label="Subtask duration in minutes" className="input text-sm" />
        <input value={sub.url} onChange={(e) => onUpdate(sub.id, { url: e.target.value })} placeholder="Video/Link URL" aria-label="Subtask link URL" className="input text-sm" />
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {onMoveTo && moveTargets && moveTargets.length > 0 && (
          <MoveToMenu itemTitle={sub.title} currentSectionId={null} sections={moveTargets} onMoveTo={(targetId) => onMoveTo(sub.id, targetId)} />
        )}
        <button type="button" onClick={() => onRemove(sub.id)} aria-label="Remove subtask row" className="button button--ghost button--icon shrink-0">
          <Trash2 className="h-4 w-4" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
});
