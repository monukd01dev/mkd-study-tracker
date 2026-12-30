/**
 * Sortable subtask editor row inside a SectionEditorCard (same-section DnD only).
 * Features matching 3-column CSS Grid, MoveToMenu, and two-step inline delete.
 */

import { memo } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useReducedMotion } from 'framer-motion';
import { GripVertical, Trash2 } from 'lucide-react';
import type { Subtask } from '../core/types';
import { MoveToMenu, type MoveTargetOption } from './MoveToMenu';

interface SectionSubtaskEditorRowProps {
  readonly secId: string;
  readonly sub: Subtask;
  readonly dragDisabled: boolean;
  readonly moveTargets: readonly MoveTargetOption[];
  readonly confirmDelete: boolean;
  readonly onUpdate: (patch: Partial<Subtask>) => void;
  readonly onMoveTo: (targetSectionId: string | null) => void;
  readonly onRequestDelete: () => void;
  readonly onConfirmDelete: () => void;
  readonly onCancelDelete: () => void;
}

const SUB_GRID = 'grid min-w-0 flex-1 grid-cols-1 items-center gap-2 sm:grid-cols-[1.4fr_0.55fr_1.2fr]';

export const SectionSubtaskEditorRow = memo(function SectionSubtaskEditorRow({
  secId, sub, dragDisabled, moveTargets, confirmDelete, onUpdate, onMoveTo, onRequestDelete, onConfirmDelete, onCancelDelete,
}: SectionSubtaskEditorRowProps) {
  const reduceMotion = useReducedMotion();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: sub.id, disabled: dragDisabled });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition: reduceMotion || isDragging ? undefined : transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 20 : undefined,
    borderColor: isDragging ? 'var(--oled-accent)' : 'transparent',
    backgroundColor: isDragging ? 'var(--oled-surface)' : undefined,
  } as const;

  return (
    <div ref={setNodeRef} style={style} className="flex items-center gap-2 rounded-lg border p-1">
      <button
        type="button" {...attributes} {...listeners} disabled={dragDisabled}
        aria-label={`Reorder subtask ${sub.title || 'row'}`}
        className={`shrink-0 rounded p-1.5 touch-none ${dragDisabled ? 'cursor-default opacity-30' : 'cursor-grab opacity-65 hover:opacity-100 active:cursor-grabbing'}`}
      >
        <GripVertical className="h-4 w-4" aria-hidden="true" />
      </button>

      <div className={SUB_GRID}>
        <input value={sub.title} onChange={(e) => onUpdate({ title: e.target.value })} placeholder="Subtask title" aria-label="Subtask title" className="input text-sm" />
        <input type="number" min="0" step="1" value={sub.estimatedMinutes || ''} onChange={(e) => onUpdate({ estimatedMinutes: Math.max(0, Math.round(Number(e.target.value) || 0)) })} placeholder="Min" aria-label="Subtask minutes" className="input text-sm" />
        <input value={sub.url ?? ''} onChange={(e) => onUpdate({ url: e.target.value.trim() || undefined })} placeholder="Video/Link URL" aria-label="Subtask URL" className="input text-sm" />
      </div>

      {confirmDelete ? (
        <div className="flex shrink-0 items-center gap-1 text-[10px]">
          <button type="button" onClick={onConfirmDelete} className="button px-2 py-1 text-[10px]" style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)', boxShadow: 'none' }}>Confirm</button>
          <button type="button" onClick={onCancelDelete} className="cursor-pointer px-1 opacity-75 hover:opacity-100">Cancel</button>
        </div>
      ) : (
        <div className="flex shrink-0 items-center gap-1">
          <MoveToMenu itemTitle={sub.title} currentSectionId={secId} sections={moveTargets} onMoveTo={onMoveTo} />
          <button type="button" onClick={onRequestDelete} aria-label={`Delete ${sub.title}`} className="button button--ghost button--icon shrink-0">
            <Trash2 className="h-4 w-4" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
});
