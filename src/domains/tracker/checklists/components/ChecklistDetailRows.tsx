/**
 * Memoized view/check/reorder rows for ChecklistDetailModal.
 * Each section owns an isolated inner DndContext (same-container reorder only).
 */

import { memo, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { closestCenter, DndContext, type DragEndEvent, DragOverlay, type DragStartEvent, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useReducedMotion } from 'framer-motion';
import { ChevronDown, ChevronRight, GripVertical } from 'lucide-react';
import { computeFlatSectionStats } from '../../sections/sectionMath';
import { useIsSafeMode } from '../../../cloud/hooks/useIsSafeMode';
import { restrictToVerticalAxis } from '../../ui/dndModifiers';
import { MoveToPortalMenu, type MoveTargetOption } from '../../ui/MoveToPortalMenu';
import type { ChecklistItem, ChecklistSection } from '../types';

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export const ChecklistDetailItemRow = memo(function ChecklistDetailItemRow({
  item, sectionId, moveTargets, dragDisabled, onToggle, onMoveTo,
}: {
  readonly item: ChecklistItem; readonly sectionId: string | null;
  readonly moveTargets: readonly MoveTargetOption[]; readonly dragDisabled: boolean;
  readonly onToggle: (itemId: string) => void;
  readonly onMoveTo: (itemId: string, targetSectionId: string | null) => void;
}) {
  const reduceMotion = useReducedMotion();
  const isSafeMode = useIsSafeMode();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id, disabled: dragDisabled || isSafeMode });
  const style = { transform: CSS.Translate.toString(transform), transition: reduceMotion || isDragging ? undefined : transition, opacity: isDragging ? 0.3 : 1, zIndex: isDragging ? 20 : undefined };
  return (
    <li ref={setNodeRef} style={style} className={`flex items-center gap-2 px-2.5 py-2 ${isDragging ? 'rounded-md bg-[var(--oled-surface)] ring-1 ring-[var(--oled-accent)]' : ''}`}>
      {!isSafeMode && <button type="button" {...attributes} {...listeners} disabled={dragDisabled} aria-label={`Reorder ${item.text}`} className={`shrink-0 rounded p-0.5 touch-none ${dragDisabled ? 'cursor-default opacity-25' : 'cursor-grab opacity-60 hover:opacity-100 active:cursor-grabbing'}`}><GripVertical className="h-3.5 w-3.5" aria-hidden="true" /></button>}
      <input type="checkbox" checked={item.checked} onChange={() => onToggle(item.id)} aria-label={`Mark ${item.text} ${item.checked ? 'unchecked' : 'checked'}`} className="oled-checkbox" />
      <span className={`min-w-0 flex-1 text-sm leading-snug ${item.checked ? 'line-through opacity-55' : 'heading-ink'}`}>{item.text}</span>
      {!isSafeMode && <MoveToPortalMenu itemTitle={item.text} currentSectionId={sectionId} sections={moveTargets} onMoveTo={(targetId) => onMoveTo(item.id, targetId)} />}
    </li>
  );
});

export const ChecklistDetailSectionBlock = memo(function ChecklistDetailSectionBlock({
  section, collapsed, moveTargets, onToggleCollapse, onToggleAll, onToggleItem, onMoveTo, onReorderInner,
}: {
  readonly section: ChecklistSection; readonly collapsed: boolean; readonly moveTargets: readonly MoveTargetOption[];
  readonly onToggleCollapse: (id: string) => void; readonly onToggleAll: (id: string, checked: boolean) => void;
  readonly onToggleItem: (itemId: string) => void; readonly onMoveTo: (itemId: string, targetSecId: string | null) => void;
  readonly onReorderInner: (secId: string, aid: string, oid: string) => void;
}) {
  const reduceMotion = useReducedMotion();
  const isSafeMode = useIsSafeMode();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id, disabled: isSafeMode });
  const innerSensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const stats = useMemo(() => computeFlatSectionStats(section.items, (i) => i.checked), [section.items]);
  const ids = useMemo(() => section.items.map((i) => i.id), [section.items]);
  const [innerDragId, setInnerDragId] = useState<string | null>(null);
  const activeInner = innerDragId ? section.items.find((i) => i.id === innerDragId) ?? null : null;
  const style = { ...BORDER, backgroundColor: 'var(--oled-surface)', transform: CSS.Translate.toString(transform), transition: reduceMotion || isDragging ? undefined : transition, opacity: isDragging ? 0.3 : 1 };

  return (
    <div ref={setNodeRef} style={style} className="rounded-lg border">
      <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-2">
        {!isSafeMode && <button type="button" {...attributes} {...listeners} aria-label={`Reorder section ${section.title}`} className="cursor-grab touch-none rounded p-0.5 opacity-60 hover:opacity-100 active:cursor-grabbing"><GripVertical className="h-3.5 w-3.5" aria-hidden="true" /></button>}
        <button type="button" onClick={() => onToggleCollapse(section.id)} aria-expanded={!collapsed} aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${section.title}`} className="cursor-pointer rounded p-0.5 opacity-75 hover:opacity-100">{collapsed ? <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}</button>
        <input type="checkbox" checked={stats.allDone} onChange={() => onToggleAll(section.id, !stats.allDone)} aria-label={`Mark all in ${section.title} ${stats.allDone ? 'unchecked' : 'checked'}`} className="oled-checkbox h-4 w-4" />
        <span className="heading-ink min-w-0 flex-1 truncate text-xs font-semibold sm:text-sm">{section.title}</span>
        <span className="code shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold">{stats.doneCount}/{stats.totalCount}</span>
      </div>
      {!collapsed && section.items.length > 0 && (
        <div className="border-t px-2.5 py-2" style={BORDER}>
          <DndContext sensors={innerSensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]} onDragStart={(e: DragStartEvent) => { if (!isSafeMode) setInnerDragId(String(e.active.id)); }} onDragCancel={() => setInnerDragId(null)} onDragEnd={(e: DragEndEvent) => { setInnerDragId(null); if (!isSafeMode && e.over && e.active.id !== e.over.id) onReorderInner(section.id, String(e.active.id), String(e.over.id)); }}>
            <SortableContext items={ids} strategy={verticalListSortingStrategy}>
              <ul className="divide-y rounded-md border" style={{ ...BORDER, backgroundColor: 'var(--oled-black)' }}>
                {section.items.map((it) => <ChecklistDetailItemRow key={it.id} item={it} sectionId={section.id} moveTargets={moveTargets} dragDisabled={isSafeMode || section.items.length < 2} onToggle={onToggleItem} onMoveTo={onMoveTo} />)}
              </ul>
            </SortableContext>
            {typeof document !== 'undefined' && createPortal(
              <DragOverlay zIndex={80} modifiers={[restrictToVerticalAxis]} dropAnimation={{ duration: 140, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}>
                {activeInner && <div className="flex items-center gap-2 rounded-lg border-2 px-3 py-2 text-xs font-semibold shadow-2xl" style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }}><GripVertical className="h-3.5 w-3.5 opacity-70" aria-hidden="true" /><span className="max-w-[280px] truncate">{activeInner.text}</span></div>}
              </DragOverlay>,
              document.body,
            )}
          </DndContext>
        </div>
      )}
    </div>
  );
});
