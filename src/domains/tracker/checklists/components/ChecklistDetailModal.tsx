/**
 * View, Check, Reorder & Export modal for Checklists.
 * Features binary section checkboxes, Expand/Collapse All, Reset Checks,
 * isolated same-container @dnd-kit reordering, portal MoveToPortalMenu, and windowed sections.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { closestCenter, DndContext, type DragEndEvent, DragOverlay, type DragStartEvent, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronsDownUp, ChevronsUpDown, FileDown, Folder, GripVertical, Pencil, RotateCcw, Share2, X } from 'lucide-react';
import { useVisibleWindow } from '../../../../hooks/useVisibleWindow';
import { notifySafeModeBlocked, useIsSafeMode } from '../../../cloud/hooks/useIsSafeMode';
import { useShareUiStore } from '../../io/shareUiStore';
import { getProfileName } from '../../state/profileGuards';
import { resolveMoveTargets } from '../../sections/sectionMath';
import { useTrackerStore } from '../../state/store';
import { buildTimelineEntries } from '../../sections/timelineUtils';
import { restrictToVerticalAxis } from '../../ui/dndModifiers';
import { countChecklistStats } from '../schema';
import type { Checklist } from '../types';
import { ChecklistDetailItemRow, ChecklistDetailSectionBlock } from './ChecklistDetailRows';

const BORDER = { borderColor: 'var(--oled-border)' } as const;

interface ChecklistDetailModalProps {
  readonly checklist: Checklist | null;
  readonly onClose: () => void;
  readonly onEdit: (checklist: Checklist) => void;
  readonly onExportPdf: (checklist: Checklist) => void;
}

export function ChecklistDetailModal({ checklist, onClose, onEdit, onExportPdf }: ChecklistDetailModalProps) {
  const profiles = useTrackerStore((s) => s.profiles);
  const toggleItem = useTrackerStore((s) => s.toggleChecklistItem);
  const toggleSectionDone = useTrackerStore((s) => s.toggleChecklistSectionDone);
  const resetChecks = useTrackerStore((s) => s.resetChecklistChecks);
  const reorderRoot = useTrackerStore((s) => s.reorderChecklistRoot);
  const reorderInner = useTrackerStore((s) => s.reorderChecklistSectionItems);
  const moveItem = useTrackerStore((s) => s.moveChecklistItem);

  const reduceMotion = useReducedMotion();
  const isSafeMode = useIsSafeMode();
  const onCloseRef = useRef(onClose); onCloseRef.current = onClose;
  const [collapsedIds, setCollapsedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const cid = checklist?.id ?? null;
  const stats = checklist ? countChecklistStats(checklist) : { done: 0, total: 0, pct: 0 };
  useEffect(() => {
    if (!cid || !checklist) return;
    setCollapsedIds(new Set(stats.total > 40 ? checklist.sections.map((s) => s.id) : checklist.sections.filter((s) => s.collapsed).map((s) => s.id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cid]);
  useEffect(() => {
    if (!cid) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [cid]);

  const entries = useMemo(() => (checklist ? buildTimelineEntries(checklist.sections, checklist.items, checklist.timelineOrder) : []), [checklist]);
  const { visibleCount, hasMore, sentinelRef, showAll } = useVisibleWindow(entries.length, 16, 12);
  const visibleEntries = useMemo(() => entries.slice(0, visibleCount), [entries, visibleCount]);
  const visibleIds = useMemo(() => visibleEntries.map((e) => e.id), [visibleEntries]);
  const activeEntry = activeDragId ? visibleEntries.find((e) => e.id === activeDragId) ?? null : null;
  const moveTargets = useMemo(() => (checklist ? resolveMoveTargets(checklist.sections) : []), [checklist]);
  const handleToggleCollapse = useCallback((id: string) => setCollapsedIds((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; }), []);
  const handleToggleItem = useCallback((itemId: string) => { if (isSafeMode) { notifySafeModeBlocked(); return; } if (cid) toggleItem(cid, itemId); }, [isSafeMode, cid, toggleItem]);
  const handleToggleAll = useCallback((secId: string, v: boolean) => { if (isSafeMode) { notifySafeModeBlocked(); return; } if (cid) toggleSectionDone(cid, secId, v); }, [isSafeMode, cid, toggleSectionDone]);
  const handleMoveTo = useCallback((itemId: string, targetSecId: string | null) => { if (isSafeMode) { notifySafeModeBlocked(); return; } if (cid) moveItem(cid, itemId, targetSecId); }, [isSafeMode, cid, moveItem]);
  const handleReorderInner = useCallback((secId: string, aid: string, oid: string) => { if (isSafeMode) { notifySafeModeBlocked(); return; } if (cid) reorderInner(cid, secId, aid, oid); }, [isSafeMode, cid, reorderInner]);
  const anim = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };
  const allCollapsed = Boolean(checklist && checklist.sections.length > 0 && checklist.sections.every((s) => collapsedIds.has(s.id)));

  return (
    <AnimatePresence>
      {checklist && (
        <motion.div initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }} transition={anim} onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs" style={{ backgroundColor: 'var(--oled-backdrop)' }}>
          <motion.div role="dialog" aria-modal="true" aria-label={checklist.title} onClick={(e) => e.stopPropagation()} initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduceMotion ? undefined : { opacity: 0, y: 8, scale: 0.98 }} transition={anim} className="card card--flush flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden">
            <div className="flex shrink-0 items-start justify-between gap-3 border-b px-6 py-4" style={BORDER}>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="code rounded px-2 py-0.5 text-[10px] font-semibold">{getProfileName(profiles, checklist.profileId)}</span>
                  {checklist.tag && <span className="accent-pill rounded border px-2 py-0.5 text-[10px] font-semibold">{checklist.tag}</span>}
                </div>
                <h2 className="text-xl font-bold leading-snug">{checklist.title}</h2>
                {checklist.note && <p className="text-xs opacity-75">{checklist.note}</p>}
              </div>
              <button type="button" onClick={onClose} aria-label="Close checklist" className="button button--ghost button--icon shrink-0"><X className="h-4 w-4" aria-hidden="true" /></button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                  <span className="accent-main">{stats.done}/{stats.total} checked ({stats.pct}%)</span>
                  <div className="flex items-center gap-1.5">
                    {checklist.sections.length > 0 && <button type="button" onClick={() => setCollapsedIds(allCollapsed ? new Set() : new Set(checklist.sections.map((s) => s.id)))} className="button button--ghost px-2 py-0.5 text-[11px]">{allCollapsed ? <ChevronsUpDown className="h-3 w-3" aria-hidden="true" /> : <ChevronsDownUp className="h-3 w-3" aria-hidden="true" />}<span>{allCollapsed ? 'Expand All' : 'Collapse All'}</span></button>}
                    {stats.done > 0 && !isSafeMode && <button type="button" onClick={() => resetChecks(checklist.id)} className="button button--ghost px-2 py-0.5 text-[11px]"><RotateCcw className="h-3 w-3" aria-hidden="true" /><span>Reset</span></button>}
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full border" style={{ ...BORDER, backgroundColor: 'var(--bg-mist)' }}><div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${stats.pct}%`, backgroundColor: 'var(--accent)' }} /></div>
              </div>

              {entries.length === 0 ? <p className="py-6 text-center text-xs opacity-70">Empty checklist — click <strong>Edit</strong> below to add items, sections, or import JSON.</p> : (
                <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[restrictToVerticalAxis]} onDragStart={(e: DragStartEvent) => { if (!isSafeMode) setActiveDragId(String(e.active.id)); }} onDragCancel={() => setActiveDragId(null)} onDragEnd={(e: DragEndEvent) => { setActiveDragId(null); if (!isSafeMode && e.over && e.active.id !== e.over.id && visibleIds.includes(String(e.active.id)) && visibleIds.includes(String(e.over.id))) reorderRoot(checklist.id, String(e.active.id), String(e.over.id)); }}>
                  <SortableContext items={visibleIds} strategy={verticalListSortingStrategy}>
                    <div className="space-y-2">
                      {visibleEntries.map((entry) => entry.kind === 'section' ? (
                        <ChecklistDetailSectionBlock key={entry.id} section={entry.item} collapsed={collapsedIds.has(entry.id)} moveTargets={moveTargets} onToggleCollapse={handleToggleCollapse} onToggleAll={handleToggleAll} onToggleItem={handleToggleItem} onMoveTo={handleMoveTo} onReorderInner={handleReorderInner} />
                      ) : (
                        <ul key={entry.id} className="rounded-lg border" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}><ChecklistDetailItemRow item={entry.item} sectionId={null} moveTargets={moveTargets} dragDisabled={isSafeMode || entries.length < 2} onToggle={handleToggleItem} onMoveTo={handleMoveTo} /></ul>
                      ))}
                    </div>
                  </SortableContext>
                  {typeof document !== 'undefined' && createPortal(
                    <DragOverlay zIndex={80} modifiers={[restrictToVerticalAxis]} dropAnimation={{ duration: 140, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}>
                      {activeEntry && (
                        <div className="flex items-center gap-2 rounded-lg border-2 px-3 py-2 text-xs font-semibold shadow-2xl" style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>
                          <GripVertical className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                          {activeEntry.kind === 'section' ? <><Folder className="accent-main h-3.5 w-3.5" aria-hidden="true" /><span className="max-w-[260px] truncate">{activeEntry.item.title}</span><span className="code rounded px-1.5 py-0.5 text-[10px]">{activeEntry.item.items.length} items</span></> : <span className="max-w-[280px] truncate">{activeEntry.item.text}</span>}
                        </div>
                      )}
                    </DragOverlay>,
                    document.body,
                  )}
                </DndContext>
              )}
              {hasMore && <div ref={sentinelRef} className="flex items-center justify-center gap-2 py-2 text-xs"><span className="opacity-65">Showing {visibleCount} of {entries.length}</span><button type="button" onClick={showAll} className="button button--ghost px-2.5 py-1 text-xs">Load All</button></div>}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t px-6 py-4" style={BORDER}>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => onExportPdf(checklist)} className="button button--ghost text-xs"><FileDown className="accent-main h-3.5 w-3.5" aria-hidden="true" /><span>Export PDF</span></button>
                <button type="button" onClick={() => useShareUiStore.getState().openShare({ kind: 'checklist', item: checklist })} aria-label="Share" className="button button--ghost text-xs"><Share2 className="h-3.5 w-3.5" aria-hidden="true" /><span>Share</span></button>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={onClose} className="button button--ghost text-xs">Close</button>
                {!isSafeMode && <button type="button" onClick={() => { onClose(); onEdit(checklist); }} className="button text-xs"><Pencil className="h-3.5 w-3.5" aria-hidden="true" /><span>Edit</span></button>}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
