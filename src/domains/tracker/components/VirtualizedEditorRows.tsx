/**
 * Memoized flat virtualized rows for EditTaskModal (SubtaskEditorList).
 * Each sortable row declares data.containerId ('root' or sectionId) so DnD stays
 * strictly same-container while windowing unmounts offscreen rows cleanly.
 */

import { memo, useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useReducedMotion } from 'framer-motion';
import { ChevronDown, ChevronRight, GripVertical, Plus, Trash2 } from 'lucide-react';
import type { Subtask, SubtaskSection } from '../core/types';
import { MoveToMenu, type MoveTargetOption } from './MoveToMenu';
import type { SubDraft } from './taskDrafts';

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const SUB_GRID = 'grid min-w-0 flex-1 grid-cols-1 items-center gap-2 sm:grid-cols-[1.4fr_0.55fr_1.2fr]';

interface HeaderRowProps {
  readonly section: SubtaskSection;
  readonly expanded: boolean;
  readonly addingSub: boolean;
  readonly dragDisabled: boolean;
  readonly onToggleExpand: (sectionId: string) => void;
  readonly onRename: (sectionId: string, title: string) => void;
  readonly onToggleAddSub: (sectionId: string) => void;
  readonly onToggleConfirmDelete: (sectionId: string) => void;
}

export const VirtualSectionHeaderRow = memo(function VirtualSectionHeaderRow({
  section, expanded, addingSub, dragDisabled, onToggleExpand, onRename, onToggleAddSub, onToggleConfirmDelete,
}: HeaderRowProps) {
  const reduceMotion = useReducedMotion();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: section.id, disabled: dragDisabled, data: { containerId: 'root', kind: 'section' },
  });
  const style = {
    ...BORDER, backgroundColor: 'var(--oled-black)',
    transform: CSS.Transform.toString(transform), transition: reduceMotion || isDragging ? undefined : transition,
    opacity: isDragging ? 0.45 : 1, zIndex: isDragging ? 20 : undefined,
  };
  return (
    <div ref={setNodeRef} data-section-card-id={section.id} style={style} className={`mt-2 flex flex-wrap items-center gap-1.5 rounded-t-lg border px-2.5 py-2 sm:flex-nowrap ${expanded ? '' : 'rounded-b-lg'} ${isDragging ? 'ring-1 ring-[var(--oled-accent)]' : ''}`}>
      <button type="button" {...attributes} {...listeners} disabled={dragDisabled} aria-label={`Reorder section ${section.title}`} className="shrink-0 cursor-grab touch-none rounded p-1 opacity-70 hover:opacity-100 active:cursor-grabbing disabled:opacity-30"><GripVertical className="h-4 w-4" aria-hidden="true" /></button>
      <button type="button" onClick={() => onToggleExpand(section.id)} aria-expanded={expanded} aria-label={`${expanded ? 'Collapse' : 'Expand'} ${section.title}`} className="shrink-0 cursor-pointer rounded p-1 opacity-75 hover:opacity-100">{expanded ? <ChevronDown className="h-4 w-4" aria-hidden="true" /> : <ChevronRight className="h-4 w-4" aria-hidden="true" />}</button>
      <div className="min-w-0 flex-1 basis-[150px]">
        <input data-section-title-id={section.id} defaultValue={section.title} key={`${section.id}-${section.title}`} aria-label={`Section title ${section.title}`} onBlur={(e) => { const next = e.target.value.trim(); if (next && next !== section.title) onRename(section.id, next); else e.target.value = section.title; }} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} className="input py-1 text-sm font-semibold" />
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <span className="code rounded px-1.5 py-0.5 text-[11px]">{section.subtasks.length}</span>
        <button type="button" onClick={() => onToggleAddSub(section.id)} aria-pressed={addingSub} aria-label={`Add subtask to ${section.title}`} className={`px-2 py-1 text-xs ${addingSub ? 'button' : 'button button--ghost'}`} style={addingSub ? { boxShadow: 'none' } : undefined}><Plus className={`h-3.5 w-3.5 ${addingSub ? '' : 'accent-main'}`} aria-hidden="true" /><span>Item</span></button>
        <button type="button" onClick={() => onToggleConfirmDelete(section.id)} aria-label={`Delete section ${section.title}`} className="button button--ghost button--icon shrink-0"><Trash2 className="h-4 w-4" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /></button>
      </div>
    </div>
  );
});

export const VirtualSectionConfirmDeleteBar = memo(function VirtualSectionConfirmDeleteBar({
  section, onDelete, onCancel,
}: { readonly section: SubtaskSection; readonly onDelete: (id: string, mode: 'promote' | 'cascade') => void; readonly onCancel: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-x border-b px-3 py-2 text-xs" style={{ borderColor: 'color-mix(in srgb, var(--oled-danger) 35%, var(--oled-border))', backgroundColor: 'color-mix(in srgb, var(--oled-danger) 10%, var(--oled-surface))' }}>
      <span className="heading-ink font-medium">Delete &quot;{section.title}&quot;?</span>
      <div className="flex flex-wrap gap-1.5">
        {section.subtasks.length > 0 && <button type="button" onClick={() => onDelete(section.id, 'promote')} className="button button--ghost px-2.5 py-1 text-xs">Move to Ungrouped &amp; Delete</button>}
        <button type="button" onClick={() => onDelete(section.id, 'cascade')} className="button px-2.5 py-1 text-xs" style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)', boxShadow: 'none' }}>Confirm Delete</button>
        <button type="button" onClick={onCancel} className="cursor-pointer px-2 opacity-75 hover:opacity-100">Cancel</button>
      </div>
    </div>
  );
});

export const VirtualSectionAddBar = memo(function VirtualSectionAddBar({
  sectionId, onAdd, onCancel,
}: { readonly sectionId: string; readonly onAdd: (sectionId: string, title: string, minutes: number, url: string) => void; readonly onCancel: () => void }) {
  const [title, setTitle] = useState(''); const [min, setMin] = useState('25'); const [url, setUrl] = useState('');
  const submit = () => { const clean = title.trim(); if (!clean) return; onAdd(sectionId, clean, Math.max(0, Math.round(Number(min) || 0)), url.trim()); setTitle(''); setMin('25'); setUrl(''); };
  return (
    <div className="border-x border-b p-2.5" style={{ ...BORDER, backgroundColor: 'var(--oled-black)' }}>
      <div className="space-y-2 rounded-lg border p-2.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
        <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[1.4fr_0.55fr_1.2fr]">
          <input value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }} placeholder="Subtask title" aria-label="New section subtask title" className="input text-sm" autoFocus />
          <input type="number" min="0" step="1" value={min} onChange={(e) => setMin(e.target.value)} placeholder="Min" aria-label="Duration minutes" className="input text-sm" />
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Video/Link URL" aria-label="Optional URL" className="input text-sm" />
        </div>
        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={onCancel} className="button button--ghost px-3 py-1 text-xs">Cancel</button>
          <button type="button" onClick={submit} className="button px-3 py-1 text-xs" style={{ boxShadow: 'none' }}>Add Subtask</button>
        </div>
      </div>
    </div>
  );
});

export const VirtualSectionSubtaskRow = memo(function VirtualSectionSubtaskRow({
  sortableId, sectionId, sub, dragDisabled, moveTargets, onUpdate, onMoveTo, onDelete,
}: {
  readonly sortableId: string; readonly sectionId: string; readonly sub: Subtask; readonly dragDisabled: boolean;
  readonly moveTargets: readonly MoveTargetOption[];
  readonly onUpdate: (sectionId: string, subId: string, patch: Partial<Subtask>) => void;
  readonly onMoveTo: (sectionId: string, sub: Subtask, targetSectionId: string | null) => void;
  readonly onDelete: (sectionId: string, subId: string) => void;
}) {
  const reduceMotion = useReducedMotion();
  const [confirmDel, setConfirmDel] = useState(false);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: sortableId, disabled: dragDisabled, data: { containerId: sectionId, kind: 'sec-sub' },
  });
  const style = {
    ...BORDER, backgroundColor: isDragging ? 'var(--oled-surface)' : 'var(--oled-black)',
    transform: CSS.Transform.toString(transform), transition: reduceMotion || isDragging ? undefined : transition,
    opacity: isDragging ? 0.55 : 1, zIndex: isDragging ? 20 : undefined,
  };
  return (
    <div ref={setNodeRef} style={style} className={`flex items-center gap-2 border-x border-b px-2.5 py-1.5 ${isDragging ? 'ring-1 ring-[var(--oled-accent)]' : ''}`}>
      <button type="button" {...attributes} {...listeners} disabled={dragDisabled} aria-label={`Reorder subtask ${sub.title || 'row'}`} className={`shrink-0 rounded p-1.5 touch-none ${dragDisabled ? 'cursor-default opacity-30' : 'cursor-grab opacity-65 hover:opacity-100 active:cursor-grabbing'}`}><GripVertical className="h-4 w-4" aria-hidden="true" /></button>
      <div className={SUB_GRID}>
        <input value={sub.title} onChange={(e) => onUpdate(sectionId, sub.id, { title: e.target.value })} placeholder="Subtask title" aria-label="Subtask title" className="input text-sm" />
        <input type="number" min="0" step="1" value={sub.estimatedMinutes || ''} onChange={(e) => onUpdate(sectionId, sub.id, { estimatedMinutes: Math.max(0, Math.round(Number(e.target.value) || 0)) })} placeholder="Min" aria-label="Subtask minutes" className="input text-sm" />
        <input value={sub.url ?? ''} onChange={(e) => onUpdate(sectionId, sub.id, { url: e.target.value.trim() || undefined })} placeholder="Video/Link URL" aria-label="Subtask URL" className="input text-sm" />
      </div>
      {confirmDel ? (
        <div className="flex shrink-0 items-center gap-1 text-[10px]">
          <button type="button" onClick={() => { setConfirmDel(false); onDelete(sectionId, sub.id); }} className="button px-2 py-1 text-[10px]" style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)', boxShadow: 'none' }}>Confirm</button>
          <button type="button" onClick={() => setConfirmDel(false)} className="cursor-pointer px-1 opacity-75 hover:opacity-100">Cancel</button>
        </div>
      ) : (
        <div className="flex shrink-0 items-center gap-1">
          <MoveToMenu itemTitle={sub.title} currentSectionId={sectionId} sections={moveTargets} onMoveTo={(targetId) => onMoveTo(sectionId, sub, targetId)} />
          <button type="button" onClick={() => setConfirmDel(true)} aria-label={`Delete ${sub.title}`} className="button button--ghost button--icon shrink-0"><Trash2 className="h-4 w-4" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );
});

export const VirtualRootSubtaskRow = memo(function VirtualRootSubtaskRow({
  sortableId, sub, dragDisabled, moveTargets, onUpdate, onMoveTo, onRemove,
}: {
  readonly sortableId: string; readonly sub: SubDraft; readonly dragDisabled: boolean;
  readonly moveTargets: readonly MoveTargetOption[];
  readonly onUpdate: (id: number, patch: Partial<SubDraft>) => void;
  readonly onMoveTo: (draftId: number, targetSectionId: string | null) => void;
  readonly onRemove: (id: number) => void;
}) {
  const reduceMotion = useReducedMotion();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: sortableId, disabled: dragDisabled, data: { containerId: 'root', kind: 'root-sub' },
  });
  const style = {
    borderColor: isDragging ? 'var(--oled-accent)' : 'transparent',
    backgroundColor: isDragging ? 'var(--oled-black)' : undefined,
    transform: CSS.Transform.toString(transform), transition: reduceMotion || isDragging ? undefined : transition,
    opacity: isDragging ? 0.5 : 1, zIndex: isDragging ? 20 : undefined,
  };
  return (
    <div ref={setNodeRef} style={style} className={`mt-1.5 flex items-center gap-2 rounded-lg border p-1 ${isDragging ? 'shadow-lg' : ''}`}>
      <button type="button" {...attributes} {...listeners} disabled={dragDisabled} aria-label={`Reorder subtask ${sub.title || 'row'}`} className={`shrink-0 rounded p-1.5 touch-none ${dragDisabled ? 'cursor-default opacity-30' : 'cursor-grab opacity-70 hover:opacity-100 active:cursor-grabbing'}`}><GripVertical className="h-4 w-4" aria-hidden="true" /></button>
      <div className={SUB_GRID}>
        <input value={sub.title} onChange={(e) => onUpdate(sub.id, { title: e.target.value })} placeholder="Subtask title" aria-label="Subtask title" className="input text-sm" />
        <input type="number" min="0" step="1" value={sub.minutes} onChange={(e) => onUpdate(sub.id, { minutes: e.target.value })} placeholder="Min" aria-label="Subtask duration in minutes" className="input text-sm" />
        <input value={sub.url} onChange={(e) => onUpdate(sub.id, { url: e.target.value })} placeholder="Video/Link URL" aria-label="Subtask link URL" className="input text-sm" />
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {moveTargets.length > 0 && <MoveToMenu itemTitle={sub.title} currentSectionId={null} sections={moveTargets} onMoveTo={(targetId) => onMoveTo(sub.id, targetId)} />}
        <button type="button" onClick={() => onRemove(sub.id)} aria-label="Remove subtask row" className="button button--ghost button--icon shrink-0"><Trash2 className="h-4 w-4" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /></button>
      </div>
    </div>
  );
});
