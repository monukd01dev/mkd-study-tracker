/**
 * Memoized virtualized rows for EditChecklistModal (same-container DnD + portal MoveToPortalMenu).
 * Zero study-only fields (no duration, URL, or revision flags).
 */

import { memo, useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useReducedMotion } from 'framer-motion';
import { ChevronDown, ChevronRight, GripVertical, Plus, Trash2 } from 'lucide-react';
import { MoveToPortalMenu, type MoveTargetOption } from '../../ui/MoveToPortalMenu';
import type { ChecklistItem, ChecklistSection } from '../types';

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export const ChkSecHeaderRow = memo(function ChkSecHeaderRow({
  section, expanded, addingItem, dragDisabled, onToggleExpand, onRename, onToggleAddItem, onToggleConfirmDel,
}: {
  readonly section: ChecklistSection; readonly expanded: boolean; readonly addingItem: boolean; readonly dragDisabled: boolean;
  readonly onToggleExpand: (id: string) => void; readonly onRename: (id: string, title: string) => void;
  readonly onToggleAddItem: (id: string) => void; readonly onToggleConfirmDel: (id: string) => void;
}) {
  const reduceMotion = useReducedMotion();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id, disabled: dragDisabled, data: { containerId: 'root' } });
  const style = { ...BORDER, backgroundColor: 'var(--oled-black)', transform: CSS.Transform.toString(transform), transition: reduceMotion || isDragging ? undefined : transition, opacity: isDragging ? 0.5 : 1, zIndex: isDragging ? 20 : undefined };
  return (
    <div ref={setNodeRef} data-chk-sec-id={section.id} style={style} className={`mt-2 flex flex-wrap items-center gap-1.5 rounded-t-lg border px-2.5 py-2 sm:flex-nowrap ${expanded ? '' : 'rounded-b-lg'} ${isDragging ? 'ring-1 ring-[var(--oled-accent)]' : ''}`}>
      <button type="button" {...attributes} {...listeners} disabled={dragDisabled} aria-label={`Reorder section ${section.title}`} className="shrink-0 cursor-grab touch-none rounded p-1 opacity-70 hover:opacity-100 disabled:opacity-30"><GripVertical className="h-4 w-4" aria-hidden="true" /></button>
      <button type="button" onClick={() => onToggleExpand(section.id)} aria-expanded={expanded} aria-label={`${expanded ? 'Collapse' : 'Expand'} ${section.title}`} className="shrink-0 cursor-pointer rounded p-1 opacity-75 hover:opacity-100">{expanded ? <ChevronDown className="h-4 w-4" aria-hidden="true" /> : <ChevronRight className="h-4 w-4" aria-hidden="true" />}</button>
      <div className="min-w-0 flex-1 basis-[150px]"><input data-chk-sec-title={section.id} defaultValue={section.title} key={`${section.id}-${section.title}`} aria-label={`Section title ${section.title}`} onBlur={(e) => { const n = e.target.value.trim(); if (n && n !== section.title) onRename(section.id, n); else e.target.value = section.title; }} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} className="input py-1 text-sm font-semibold" /></div>
      <div className="flex shrink-0 items-center gap-1.5">
        <span className="code rounded px-1.5 py-0.5 text-[11px]">{section.items.length}</span>
        <button type="button" onClick={() => onToggleAddItem(section.id)} aria-pressed={addingItem} className={`px-2 py-1 text-xs ${addingItem ? 'button' : 'button button--ghost'}`} style={addingItem ? { boxShadow: 'none' } : undefined}><Plus className={`h-3.5 w-3.5 ${addingItem ? '' : 'accent-main'}`} aria-hidden="true" /><span>Item</span></button>
        <button type="button" onClick={() => onToggleConfirmDel(section.id)} aria-label={`Delete section ${section.title}`} className="button button--ghost button--icon"><Trash2 className="h-4 w-4" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /></button>
      </div>
    </div>
  );
});

export const ChkSecAddBar = memo(function ChkSecAddBar({
  sectionId, onAdd, onCancel,
}: { readonly sectionId: string; readonly onAdd: (secId: string, text: string) => void; readonly onCancel: () => void }) {
  const [text, setText] = useState('');
  const submit = () => { const clean = text.trim(); if (!clean) return; onAdd(sectionId, clean); setText(''); };
  return (
    <div className="grid grid-cols-1 items-center gap-2 border-x border-b p-2.5 sm:grid-cols-[1fr_auto]" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
      <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }} placeholder="Checklist item text..." aria-label="New checklist item" className="input text-sm" autoFocus />
      <div className="flex items-center justify-end gap-1.5">
        <button type="button" onClick={onCancel} className="button button--ghost px-2.5 py-1 text-xs">Cancel</button>
        <button type="button" onClick={submit} className="button px-2.5 py-1 text-xs" style={{ boxShadow: 'none' }}>Add</button>
      </div>
    </div>
  );
});

export const ChkSecConfirmDelBar = memo(function ChkSecConfirmDelBar({
  section, onDelete, onCancel,
}: { readonly section: ChecklistSection; readonly onDelete: (id: string, mode: 'promote' | 'cascade') => void; readonly onCancel: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-x border-b px-3 py-2 text-xs" style={{ borderColor: 'color-mix(in srgb, var(--oled-danger) 35%, var(--oled-border))', backgroundColor: 'color-mix(in srgb, var(--oled-danger) 10%, var(--oled-surface))' }}>
      <span className="heading-ink font-medium">Delete &quot;{section.title}&quot;?</span>
      <div className="flex flex-wrap gap-1.5">
        {section.items.length > 0 && <button type="button" onClick={() => onDelete(section.id, 'promote')} className="button button--ghost px-2.5 py-1 text-xs">Move to Ungrouped &amp; Delete</button>}
        <button type="button" onClick={() => onDelete(section.id, 'cascade')} className="button px-2.5 py-1 text-xs" style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)', boxShadow: 'none' }}>Confirm</button>
        <button type="button" onClick={onCancel} className="cursor-pointer px-2 opacity-75">Cancel</button>
      </div>
    </div>
  );
});

export const ChkItemEditorRow = memo(function ChkItemEditorRow({
  sortableId, sectionId, item, dragDisabled, moveTargets, onUpdate, onMoveTo, onDelete,
}: {
  readonly sortableId: string; readonly sectionId: string | null; readonly item: ChecklistItem; readonly dragDisabled: boolean;
  readonly moveTargets: readonly MoveTargetOption[];
  readonly onUpdate: (sectionId: string | null, itemId: string, text: string) => void;
  readonly onMoveTo: (itemId: string, targetSectionId: string | null) => void;
  readonly onDelete: (sectionId: string | null, itemId: string) => void;
}) {
  const reduceMotion = useReducedMotion();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: sortableId, disabled: dragDisabled, data: { containerId: sectionId ?? 'root' } });
  const style = { ...BORDER, backgroundColor: sectionId ? 'var(--oled-black)' : undefined, transform: CSS.Transform.toString(transform), transition: reduceMotion || isDragging ? undefined : transition, opacity: isDragging ? 0.5 : 1, zIndex: isDragging ? 20 : undefined };
  return (
    <div ref={setNodeRef} style={style} className={`flex items-center gap-2 ${sectionId ? 'border-x border-b px-2.5 py-1.5' : 'mt-1.5 rounded-lg border border-transparent p-1'} ${isDragging ? 'ring-1 ring-[var(--oled-accent)]' : ''}`}>
      <button type="button" {...attributes} {...listeners} disabled={dragDisabled} aria-label={`Reorder ${item.text || 'item'}`} className={`shrink-0 rounded p-1.5 touch-none ${dragDisabled ? 'cursor-default opacity-30' : 'cursor-grab opacity-65 hover:opacity-100'}`}><GripVertical className="h-4 w-4" aria-hidden="true" /></button>
      <input value={item.text} onChange={(e) => onUpdate(sectionId, item.id, e.target.value)} placeholder="Checklist item text..." aria-label="Checklist item text" className="input min-w-0 flex-1 text-sm" />
      <div className="flex shrink-0 items-center gap-1">
        {moveTargets.length > 0 && <MoveToPortalMenu itemTitle={item.text} currentSectionId={sectionId} sections={moveTargets} onMoveTo={(targetId) => onMoveTo(item.id, targetId)} />}
        <button type="button" onClick={() => onDelete(sectionId, item.id)} aria-label={`Remove ${item.text || 'item'}`} className="button button--ghost button--icon"><Trash2 className="h-4 w-4" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /></button>
      </div>
    </div>
  );
});
