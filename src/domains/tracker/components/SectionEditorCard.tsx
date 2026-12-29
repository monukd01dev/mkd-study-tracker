/**
 * Draggable, expandable 1-level section editor card inside SubtaskEditorList.
 * Owns its own isolated inner DndContext (same-section reorder only).
 * Cross-section moves use explicit MoveToMenu.
 */

import { memo, useEffect, useMemo, useState } from 'react';
import { closestCenter, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, ChevronRight, GripVertical, Plus, Trash2 } from 'lucide-react';
import type { Subtask, SubtaskSection } from '../core/types';
import type { MoveTargetOption } from './MoveToMenu';
import { SectionSubtaskEditorRow } from './SectionSubtaskEditorRow';

interface SectionEditorCardProps {
  readonly section: SubtaskSection;
  readonly moveTargets: readonly MoveTargetOption[];
  readonly addingSub: boolean;
  readonly onToggleAddSub: () => void;
  readonly onCloseAddSub: () => void;
  readonly onMoveSubtaskOut: (fromSectionId: string, sub: Subtask, targetSectionId: string | null) => void;
  readonly onUpdateSection: (next: SubtaskSection) => void;
  readonly onDeleteSection: (mode: 'promote' | 'cascade') => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export const SectionEditorCard = memo(function SectionEditorCard({
  section, moveTargets, addingSub, onToggleAddSub, onCloseAddSub, onMoveSubtaskOut, onUpdateSection, onDeleteSection,
}: SectionEditorCardProps) {
  const reduceMotion = useReducedMotion();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  const innerSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const [expanded, setExpanded] = useState(!section.collapsed && section.subtasks.length <= 25);
  const [confirmDelSec, setConfirmDelSec] = useState(false);
  const [confirmDelSubId, setConfirmDelSubId] = useState<string | null>(null);
  const [subTitle, setSubTitle] = useState('');
  const [subMin, setSubMin] = useState('25');
  const [subUrl, setSubUrl] = useState('');

  useEffect(() => { if (addingSub) { setExpanded(true); setConfirmDelSec(false); } }, [addingSub]);

  const subIds = useMemo(() => section.subtasks.map((s) => s.id), [section.subtasks]);
  const skipAnim = Boolean(reduceMotion || isDragging || section.subtasks.length > 25);
  const anim = skipAnim ? { duration: 0 } : { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const };
  const style = {
    ...BORDER, backgroundColor: 'var(--oled-black)',
    transform: CSS.Transform.toString(transform), transition: reduceMotion || isDragging ? undefined : transition,
    opacity: isDragging ? 0.4 : 1, zIndex: isDragging ? 20 : undefined,
  };

  const handleInnerDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = section.subtasks.findIndex((s) => s.id === active.id);
    const to = section.subtasks.findIndex((s) => s.id === over.id);
    if (from !== -1 && to !== -1) onUpdateSection({ ...section, subtasks: arrayMove([...section.subtasks], from, to) });
  };
  const updateSub = (subId: string, patch: Partial<Subtask>) => {
    onUpdateSection({ ...section, subtasks: section.subtasks.map((s) => (s.id === subId ? { ...s, ...patch } : s)) });
  };
  const removeSub = (subId: string) => {
    onUpdateSection({ ...section, subtasks: section.subtasks.filter((s) => s.id !== subId) });
    setConfirmDelSubId(null);
  };
  const handleAddSub = () => {
    const clean = subTitle.trim(); if (!clean) return;
    const mins = Number(subMin);
    const id = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? `sub_${crypto.randomUUID().slice(0, 8)}` : `sub_${Date.now().toString(36)}`;
    const created: Subtask = { id, title: clean, estimatedMinutes: Number.isFinite(mins) && mins >= 0 ? Math.round(mins) : 0, completed: false, completedAt: null, needsRevision: false, ...(subUrl.trim() ? { url: subUrl.trim() } : {}) };
    onUpdateSection({ ...section, subtasks: [...section.subtasks, created] });
    setSubTitle(''); setSubMin('25'); setSubUrl(''); onCloseAddSub(); setExpanded(true);
  };

  const renderBody = () => (
    <div className="space-y-2 p-3">
      <AnimatePresence initial={false}>
        {addingSub && (
          <motion.div key="add-form" initial={skipAnim ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={skipAnim ? undefined : { opacity: 0, height: 0 }} transition={anim} className="overflow-hidden">
            <div className="space-y-2 rounded-lg border p-2.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
              <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[1.4fr_0.55fr_1.2fr]">
                <input value={subTitle} onChange={(e) => setSubTitle(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddSub(); } }} placeholder="Subtask title" aria-label="New section subtask title" className="input text-sm" autoFocus />
                <input type="number" min="0" step="1" value={subMin} onChange={(e) => setSubMin(e.target.value)} placeholder="Min" aria-label="Duration minutes" className="input text-sm" />
                <input value={subUrl} onChange={(e) => setSubUrl(e.target.value)} placeholder="Video/Link URL" aria-label="Optional URL" className="input text-sm" />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button type="button" onClick={() => { setSubTitle(''); setSubMin('25'); setSubUrl(''); onCloseAddSub(); }} className="button button--ghost px-3 py-1 text-xs">Cancel</button>
                <button type="button" onClick={handleAddSub} className="button px-3 py-1 text-xs" style={{ boxShadow: 'none' }}>Add Subtask</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {section.subtasks.length === 0 && !addingSub ? (
        <p className="py-1.5 text-center text-xs opacity-60">Empty section — click + Item or use Move to on a subtask.</p>
      ) : (
        <DndContext sensors={innerSensors} collisionDetection={closestCenter} onDragEnd={handleInnerDragEnd}>
          <SortableContext items={subIds} strategy={verticalListSortingStrategy}>
            <div className="space-y-1.5">
              {section.subtasks.map((sub) => (
                <SectionSubtaskEditorRow
                  key={sub.id} secId={section.id} sub={sub} dragDisabled={section.subtasks.length < 2}
                  moveTargets={moveTargets} confirmDelete={confirmDelSubId === sub.id}
                  onUpdate={(patch) => updateSub(sub.id, patch)}
                  onMoveTo={(targetId) => onMoveSubtaskOut(section.id, sub, targetId)}
                  onRequestDelete={() => setConfirmDelSubId(sub.id)}
                  onConfirmDelete={() => removeSub(sub.id)}
                  onCancelDelete={() => setConfirmDelSubId(null)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );

  return (
    <div ref={setNodeRef} data-section-card-id={section.id} style={style} className={`cv-auto min-w-0 rounded-lg border ${isDragging ? 'ring-1 ring-[var(--oled-accent)]' : ''}`}>
      <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-2.5 sm:flex-nowrap">
        <button type="button" {...attributes} {...listeners} aria-label={`Reorder section ${section.title}`} className="shrink-0 cursor-grab touch-none rounded p-1 opacity-70 hover:opacity-100 active:cursor-grabbing"><GripVertical className="h-4 w-4" aria-hidden="true" /></button>
        <button type="button" onClick={() => setExpanded((p) => !p)} aria-expanded={expanded} aria-label={`${expanded ? 'Collapse' : 'Expand'} ${section.title}`} className="shrink-0 cursor-pointer rounded p-1 opacity-75 hover:opacity-100">{expanded ? <ChevronDown className="h-4 w-4" aria-hidden="true" /> : <ChevronRight className="h-4 w-4" aria-hidden="true" />}</button>
        <div className="min-w-0 flex-1 basis-[150px]">
          <input data-section-title-id={section.id} defaultValue={section.title} key={`${section.id}-${section.title}`} aria-label={`Section title ${section.title}`} onBlur={(e) => { const next = e.target.value.trim(); if (next && next !== section.title) onUpdateSection({ ...section, title: next }); else e.target.value = section.title; }} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} className="input py-1.5 text-sm font-semibold" />
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="code rounded px-1.5 py-0.5 text-[11px]">{section.subtasks.length}</span>
          <button type="button" onClick={onToggleAddSub} aria-pressed={addingSub} aria-label={`Add subtask to ${section.title}`} className={`px-2.5 py-1 text-xs ${addingSub ? 'button' : 'button button--ghost'}`} style={addingSub ? { boxShadow: 'none' } : undefined}><Plus className={`h-3.5 w-3.5 ${addingSub ? '' : 'accent-main'}`} aria-hidden="true" /><span>Item</span></button>
          <button type="button" onClick={() => setConfirmDelSec((p) => !p)} aria-label={`Delete section ${section.title}`} className="button button--ghost button--icon shrink-0"><Trash2 className="h-4 w-4" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /></button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {confirmDelSec && (
          <motion.div key="confirm-del" initial={reduceMotion ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={reduceMotion ? undefined : { opacity: 0, height: 0 }} transition={anim} className="overflow-hidden border-t" style={{ borderColor: 'color-mix(in srgb, var(--oled-danger) 35%, var(--oled-border))', backgroundColor: 'color-mix(in srgb, var(--oled-danger) 8%, var(--oled-surface))' }}>
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
              <span className="heading-ink font-medium">Delete &quot;{section.title}&quot;?</span>
              <div className="flex flex-wrap gap-1.5">
                {section.subtasks.length > 0 && <button type="button" onClick={() => { onDeleteSection('promote'); setConfirmDelSec(false); }} className="button button--ghost px-2.5 py-1 text-xs">Move to Ungrouped &amp; Delete</button>}
                <button type="button" onClick={() => { onDeleteSection('cascade'); setConfirmDelSec(false); }} className="button px-2.5 py-1 text-xs" style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)', boxShadow: 'none' }}>Confirm Delete</button>
                <button type="button" onClick={() => setConfirmDelSec(false)} className="cursor-pointer px-2 opacity-75 hover:opacity-100">Cancel</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {skipAnim ? (
        expanded && <div className="border-t" style={BORDER}>{renderBody()}</div>
      ) : (
        <AnimatePresence initial={false}>
          {expanded && <motion.div key="body" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={anim} className="overflow-hidden border-t" style={BORDER}>{renderBody()}</motion.div>}
        </AnimatePresence>
      )}
    </div>
  );
});
