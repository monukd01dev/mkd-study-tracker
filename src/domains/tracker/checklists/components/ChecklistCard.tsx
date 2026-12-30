/**
 * Clean OLED Checklist card (no duration, revision, or YouTube metadata).
 * Supports sortable drag handle (CSS.Translate, disabled in Safe Mode / search),
 * inline delete confirmation, Share, Export PDF, and Edit actions.
 */

import { memo, useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useReducedMotion } from 'framer-motion';
import { FileDown, GripVertical, ListChecks, Pencil, Share2, Trash2 } from 'lucide-react';
import { ActionTooltip } from '../../../../components/ui/ActionTooltip';
import { useIsSafeMode } from '../../../cloud/hooks/useIsSafeMode';
import { useShareUiStore } from '../../io/shareUiStore';
import { countChecklistStats } from '../schema';
import type { Checklist } from '../types';

interface ChecklistCardProps {
  readonly checklist: Checklist;
  readonly profileName: string;
  readonly enableDrag?: boolean;
  readonly onOpen: (checklist: Checklist) => void;
  readonly onEdit: (checklist: Checklist) => void;
  readonly onExportPdf: (checklist: Checklist) => void;
  readonly onDelete: (id: string) => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export const ChecklistCard = memo(function ChecklistCard({
  checklist, profileName, enableDrag = false, onOpen, onEdit, onExportPdf, onDelete,
}: ChecklistCardProps) {
  const [confirmDel, setConfirmDel] = useState(false);
  const isSafeMode = useIsSafeMode();
  const reduceMotion = useReducedMotion();
  const canDrag = enableDrag && !isSafeMode;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: checklist.id, disabled: !canDrag,
  });
  const stats = countChecklistStats(checklist);
  const doneAll = stats.total > 0 && stats.done >= stats.total;
  const cardStyle = {
    transform: CSS.Translate.toString(transform),
    transition: reduceMotion || isDragging ? undefined : transition,
    opacity: isDragging ? 0.3 : 1,
    borderColor: isDragging ? 'var(--accent)' : doneAll ? 'var(--accent-border)' : 'var(--border-subtle)',
  };

  return (
    <article
      ref={setNodeRef}
      style={cardStyle}
      onClick={() => onOpen(checklist)}
      className={`card flex cursor-pointer flex-col justify-between gap-4 p-5 ${isDragging ? 'ring-1 ring-dashed ring-[var(--accent)]' : ''}`}
    >
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            {canDrag && (
              <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} className="flex shrink-0 items-center">
                <ActionTooltip label="Reorder checklist">
                  <button
                    type="button" {...attributes} {...listeners}
                    aria-label={`Reorder checklist ${checklist.title}`}
                    className="inline-flex h-5 w-5 cursor-grab touch-none items-center justify-center rounded leading-none opacity-60 hover:opacity-100 active:cursor-grabbing"
                  >
                    <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </ActionTooltip>
              </div>
            )}
            <span className="code inline-flex h-5 items-center rounded-md px-2 text-[10px] font-semibold leading-none">{profileName}</span>
            {checklist.tag && (
              <span className="accent-pill inline-flex h-5 items-center rounded-md border px-2 text-[10px] font-semibold leading-none">{checklist.tag}</span>
            )}
          </div>
          <span className="code inline-flex h-5 shrink-0 items-center gap-1 rounded-md px-1.5 text-[10px] font-semibold leading-none">
            <ListChecks className="h-3 w-3 shrink-0" aria-hidden="true" />
            {checklist.sections.length > 0 ? `${checklist.sections.length} sec • ` : ''}{stats.done}/{stats.total}
          </span>
        </div>

        <h3 className="heading-ink line-clamp-2 text-base font-semibold leading-snug">{checklist.title}</h3>
        {checklist.note && <p className="line-clamp-2 text-xs opacity-75">{checklist.note}</p>}
      </div>

      <div className="space-y-3">
        <div>
          <div className="mb-1 flex items-center justify-between text-[11px] font-semibold">
            <span className="accent-main">{stats.pct}% checked</span>
            <span className="opacity-70">{stats.total - stats.done} left</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full border" style={{ ...BORDER, backgroundColor: 'var(--bg-mist)' }}>
            <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${stats.pct}%`, backgroundColor: 'var(--accent)' }} />
          </div>
        </div>

        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
          {confirmDel ? (
            <div className="flex items-center gap-1.5 text-xs">
              <button type="button" onClick={() => setConfirmDel(false)} className="button button--ghost px-2 py-1 text-[11px]">Cancel</button>
              <button type="button" onClick={() => onDelete(checklist.id)} className="button px-2 py-1 text-[11px]" style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)', boxShadow: 'none' }}>Delete</button>
            </div>
          ) : (
            <>
              <ActionTooltip label="Share">
                <button type="button" onClick={() => useShareUiStore.getState().openShare({ kind: 'checklist', item: checklist })} aria-label={`Share ${checklist.title}`} className="button button--ghost button--icon"><Share2 className="h-3.5 w-3.5" aria-hidden="true" /></button>
              </ActionTooltip>
              <ActionTooltip label="Export PDF">
                <button type="button" onClick={() => onExportPdf(checklist)} aria-label={`Export ${checklist.title} to PDF`} className="button button--ghost button--icon"><FileDown className="accent-main h-3.5 w-3.5" aria-hidden="true" /></button>
              </ActionTooltip>
              {!isSafeMode && (
                <>
                  <ActionTooltip label="Edit checklist">
                    <button type="button" onClick={() => onEdit(checklist)} aria-label={`Edit ${checklist.title}`} className="button button--ghost button--icon"><Pencil className="h-3.5 w-3.5" aria-hidden="true" /></button>
                  </ActionTooltip>
                  <ActionTooltip label="Delete checklist">
                    <button type="button" onClick={() => setConfirmDel(true)} aria-label={`Delete ${checklist.title}`} className="button button--ghost button--icon"><Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /></button>
                  </ActionTooltip>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
});
