/**
 * Virtualized interleaved 1-level section + subtask editor (AddTaskModal / EditTaskModal).
 * Flattens entries via projectEditorVirtualRows + useWindowedRows so 300+ subtask tasks
 * mount only visible rows + overscan. Strict same-container DnD + portal MoveToMenu.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { closestCenter, type CollisionDetection, DndContext, type DragEndEvent, type DragStartEvent, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useReducedMotion } from 'framer-motion';
import { ChevronsDownUp, ChevronsUpDown, FileJson, FolderPlus, Plus, Trash2 } from 'lucide-react';
import { useWindowedRows } from '../../../hooks/useWindowedRows';
import { createSectionNode, deleteSection, flattenSectionSubtasks } from '../sections/sectionUtils';
import { useTrackerStore } from '../state/store';
import { moveTimelineRef } from '../sections/timelineUtils';
import type { Subtask, SubtaskSection, TimelineRef } from '../core/types';
import { projectEditorVirtualRows } from '../sections/virtualRows';
import type { MoveTargetOption } from './MoveToMenu';
import { moveDraftToSection, moveSectionSubToTarget, subtaskToDraftOmitId } from './subtaskEditorHelpers';
import { ClearAllConfirmBar, EditorDragOverlay } from './SubtaskEditorOverlays';
import { AddSectionInlineBar, type EditorPane, ImportJsonDrawer } from './SubtaskEditorPanels';
import type { SubDraft } from './taskDrafts';
import { VirtualRootSubtaskRow, VirtualSectionAddBar, VirtualSectionConfirmDeleteBar, VirtualSectionHeaderRow, VirtualSectionSubtaskRow } from './VirtualizedEditorRows';

interface SubtaskEditorListProps {
  readonly subtasks: readonly SubDraft[];
  readonly sections: readonly SubtaskSection[];
  readonly timelineOrder: readonly TimelineRef[];
  readonly onChangeSections: (next: SubtaskSection[]) => void;
  readonly onChangeTimeline: (next: TimelineRef[]) => void;
  readonly onClearAll: () => void;
  readonly onAddRow: () => void;
  readonly onUpdateRow: (id: number, patch: Partial<SubDraft>) => void;
  readonly onRemoveRow: (id: number) => void;
  readonly onImportSubtasks: (incoming: Omit<SubDraft, 'id'>[], mode: 'append' | 'replace') => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const sameContainerCollision: CollisionDetection = (args) => {
  const activeContainer = args.active.data.current?.containerId;
  if (!activeContainer) return closestCenter(args);
  return closestCenter({ ...args, droppableContainers: args.droppableContainers.filter((c) => c.data.current?.containerId === activeContainer) });
};

export function SubtaskEditorList({
  subtasks, sections, timelineOrder, onChangeSections, onChangeTimeline, onClearAll, onAddRow, onUpdateRow, onRemoveRow, onImportSubtasks,
}: SubtaskEditorListProps) {
  const showToast = useTrackerStore((s) => s.showToast);
  const reduceMotion = useReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);
  const [activePane, setActivePane] = useState<EditorPane>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmDelSecId, setConfirmDelSecId] = useState<string | null>(null);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [focusSecId, setFocusSecId] = useState<string | null>(null);
  const totalSubs = useMemo(() => subtasks.length + flattenSectionSubtasks(sections).length, [subtasks.length, sections]);
  const [collapsedIds, setCollapsedIds] = useState<ReadonlySet<string>>(() => new Set(totalSubs > 40 ? sections.map((s) => s.id) : sections.filter((s) => s.collapsed).map((s) => s.id)));

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const moveTargets = useMemo<MoveTargetOption[]>(() => sections.map((s) => ({ id: s.id, title: s.title })), [sections]);
  const projection = useMemo(() => projectEditorVirtualRows({
    sections, subtasks, timelineOrder, collapsedSectionIds: collapsedIds,
    addingInSectionId: activePane?.kind === 'add-subtask' ? activePane.sectionId : null,
    confirmDeleteSectionId: confirmDelSecId,
  }), [sections, subtasks, timelineOrder, collapsedIds, activePane, confirmDelSecId]);
  const { startIdx, endIdx, topSpacer, bottomSpacer, scrollToIndex } = useWindowedRows({ listRef, offsets: projection.offsets, totalHeight: projection.totalHeight, overscan: 10 });
  const visibleRows = useMemo(() => projection.rows.slice(startIdx, endIdx), [projection.rows, startIdx, endIdx]);
  const visibleSortableIds = useMemo(() => visibleRows.map((r) => ('sortableId' in r ? r.sortableId : '')).filter(Boolean), [visibleRows]);
  const isEmpty = sections.length === 0 && subtasks.length === 0; const allCollapsed = sections.length > 0 && sections.every((s) => collapsedIds.has(s.id));

  useEffect(() => {
    if (!activePane && !confirmClear) return;
    const onKey = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; e.preventDefault(); e.stopImmediatePropagation(); if (confirmClear) setConfirmClear(false); else setActivePane(null); };
    window.addEventListener('keydown', onKey, true); return () => window.removeEventListener('keydown', onKey, true);
  }, [activePane, confirmClear]);
  useEffect(() => {
    if (!focusSecId) return; const idx = projection.rows.findIndex((r) => r.kind === 'sectionHeader' && r.section.id === focusSecId);
    if (idx !== -1) scrollToIndex(idx, reduceMotion ? 'auto' : 'smooth'); const id = focusSecId; setFocusSecId(null);
    window.requestAnimationFrame(() => (listRef.current?.querySelector(`[data-section-title-id="${id}"]`) as HTMLInputElement | null)?.focus());
  }, [focusSecId, projection.rows, scrollToIndex, reduceMotion]);

  const toggleExpand = useCallback((id: string) => setCollapsedIds((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; }), []);
  const toggleAddSub = useCallback((id: string) => { setConfirmClear(false); setConfirmDelSecId(null); setCollapsedIds((p) => { const n = new Set(p); n.delete(id); return n; }); setActivePane((p) => (p?.kind === 'add-subtask' && p.sectionId === id ? null : { kind: 'add-subtask', sectionId: id })); }, []);
  const renameSec = useCallback((id: string, title: string) => onChangeSections(sections.map((s) => (s.id === id ? { ...s, title } : s))), [sections, onChangeSections]);
  const updateSecSub = useCallback((secId: string, subId: string, patch: Partial<Subtask>) => onChangeSections(sections.map((s) => (s.id === secId ? { ...s, subtasks: s.subtasks.map((x) => (x.id === subId ? { ...x, ...patch } : x)) } : s))), [sections, onChangeSections]);
  const deleteSecSub = useCallback((secId: string, subId: string) => onChangeSections(sections.map((s) => (s.id === secId ? { ...s, subtasks: s.subtasks.filter((x) => x.id !== subId) } : s))), [sections, onChangeSections]);
  const addSecSub = useCallback((secId: string, title: string, minutes: number, url: string) => {
    const id = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? `sub_${crypto.randomUUID().slice(0, 8)}` : `sub_${Date.now().toString(36)}`;
    const sub: Subtask = { id, title, estimatedMinutes: minutes, completed: false, completedAt: null, needsRevision: false, ...(url ? { url } : {}) };
    onChangeSections(sections.map((s) => (s.id === secId ? { ...s, collapsed: false, subtasks: [...s.subtasks, sub] } : s))); setActivePane(null);
  }, [sections, onChangeSections]);

  const handleAddSection = (clean: string, origin: 'top' | 'bottom') => {
    const node = createSectionNode(clean, origin === 'top' ? 0 : sections.length);
    const curOrder = projection.rootSortableIds.map((id) => (id.startsWith('draft:') ? { kind: 'subtask' as const, id } : { kind: 'section' as const, id }));
    onChangeSections(origin === 'top' ? [node, ...sections] : [...sections, node]);
    onChangeTimeline(origin === 'top' ? [{ kind: 'section', id: node.id }, ...curOrder] : [...curOrder, { kind: 'section', id: node.id }]);
    setFocusSecId(node.id); showToast(`Added section "${clean}" at ${origin === 'top' ? 'top' : 'bottom'}`, { tone: 'success' });
  };
  const handleDeleteSection = useCallback((secId: string, mode: 'promote' | 'cascade') => {
    const sec = sections.find((s) => s.id === secId); if (!sec) return;
    const res = deleteSection(sections, secId, mode); onChangeSections(res.sections); setConfirmDelSecId(null);
    onChangeTimeline(timelineOrder.filter((r) => !(r.kind === 'section' && r.id === secId)));
    if (activePane?.kind === 'add-subtask' && activePane.sectionId === secId) setActivePane(null);
    if (mode === 'promote' && res.promotedSubtasks.length > 0) { onImportSubtasks(res.promotedSubtasks.map(subtaskToDraftOmitId), 'append'); showToast(`Deleted "${sec.title}" & moved ${res.promotedSubtasks.length} items to Ungrouped`, { tone: 'info' }); }
    else showToast(`Deleted section "${sec.title}"`, { tone: 'info' });
  }, [sections, timelineOrder, activePane, onChangeSections, onChangeTimeline, onImportSubtasks, showToast]);
  const handleMoveRoot = useCallback((draftId: number, targetId: string | null) => {
    const res = moveDraftToSection(draftId, targetId, subtasks, sections); if (!res) return;
    onRemoveRow(draftId); onChangeSections(res.sections); showToast(`Moved "${res.title}" to ${res.targetName}`, { tone: 'success' });
  }, [subtasks, sections, onRemoveRow, onChangeSections, showToast]);
  const handleMoveSecSub = useCallback((secId: string, sub: Subtask, targetId: string | null) => {
    const res = moveSectionSubToTarget(secId, sub, targetId, sections); if (!res) return;
    onChangeSections(res.sections); if (res.promoteToRoot) onImportSubtasks([subtaskToDraftOmitId(sub)], 'append');
    showToast(`Moved "${sub.title}" to ${res.targetName}`, { tone: 'success' });
  }, [sections, onChangeSections, onImportSubtasks, showToast]);
  const handleImportBundle = (drafts: Omit<SubDraft, 'id'>[], incoming: SubtaskSection[], mode: 'append' | 'replace') => {
    if (drafts.length > 0 || mode === 'replace') onImportSubtasks(drafts, mode);
    if (incoming.length > 0 || mode === 'replace') { onChangeSections(mode === 'replace' ? incoming : [...sections, ...incoming]); if (mode === 'replace') onChangeTimeline(incoming.map((s) => ({ kind: 'section' as const, id: s.id }))); }
    showToast(`Imported ${incoming.length} sections, ${drafts.length} subtasks`, { tone: 'success' });
  };
  const handleDragStart = (e: DragStartEvent) => setActiveDragId(String(e.active.id));
  const handleDragEnd = (e: DragEndEvent) => {
    setActiveDragId(null); const { active, over } = e; if (!over || active.id === over.id) return;
    const ac = active.data.current?.containerId as string | undefined; if (!ac || ac !== over.data.current?.containerId) return;
    if (ac === 'root') {
      const curOrder = projection.rootSortableIds.map((id) => (id.startsWith('draft:') ? { kind: 'subtask' as const, id } : { kind: 'section' as const, id }));
      onChangeTimeline(moveTimelineRef(curOrder, String(active.id), String(over.id)));
    } else {
      const aSub = String(active.id).split(':').slice(2).join(':'); const oSub = String(over.id).split(':').slice(2).join(':');
      onChangeSections(sections.map((s) => { if (s.id !== ac) return s; const f = s.subtasks.findIndex((x) => x.id === aSub); const t = s.subtasks.findIndex((x) => x.id === oSub); return f === -1 || t === -1 ? s : { ...s, subtasks: arrayMove([...s.subtasks], f, t) }; }));
    }
  };
  const isTopAdd = activePane?.kind === 'add-section' && activePane.origin === 'top'; const isBottomAdd = activePane?.kind === 'add-section' && activePane.origin === 'bottom';
  const dragSec = activeDragId ? sections.find((s) => s.id === activeDragId) ?? null : null;
  const dragRootSub = !dragSec && activeDragId?.startsWith('draft:') ? subtasks.find((s) => s.id === Number(activeDragId.slice(6))) ?? null : null;
  const dragSecSub = !dragSec && !dragRootSub && activeDragId?.startsWith('vsecsub:') ? (() => { const [, sid, ...rest] = activeDragId.split(':'); const subId = rest.join(':'); return sections.find((s) => s.id === sid)?.subtasks.find((x) => x.id === subId) ?? null; })() : null;

  return (
    <div className="space-y-3 rounded-lg border p-4" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider">Sections ({sections.length}) &amp; Subtasks ({totalSubs})</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {sections.length > 0 && <button type="button" onClick={() => setCollapsedIds(allCollapsed ? new Set() : new Set(sections.map((s) => s.id)))} className="button button--ghost px-2 py-1 text-xs">{allCollapsed ? <ChevronsUpDown className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronsDownUp className="h-3.5 w-3.5" aria-hidden="true" />}<span>{allCollapsed ? 'Expand' : 'Collapse'}</span></button>}
          <button type="button" onClick={() => { setConfirmClear(false); setActivePane((p) => (p?.kind === 'add-section' && p.origin === 'top' ? null : { kind: 'add-section', origin: 'top' })); }} aria-pressed={isTopAdd} className={`px-2.5 py-1 text-xs ${isTopAdd ? 'button' : 'button button--ghost'}`} style={isTopAdd ? { boxShadow: 'none' } : undefined}><FolderPlus className="h-3.5 w-3.5" aria-hidden="true" /><span>Add Section</span></button>
          <button type="button" onClick={() => { setConfirmClear(false); setActivePane((p) => (p?.kind === 'import-json' ? null : { kind: 'import-json' })); }} aria-pressed={activePane?.kind === 'import-json'} className={`px-2.5 py-1 text-xs ${activePane?.kind === 'import-json' ? 'button' : 'button button--ghost'}`} style={activePane?.kind === 'import-json' ? { boxShadow: 'none' } : undefined}><FileJson className="h-3.5 w-3.5" aria-hidden="true" /><span>Import JSON</span></button>
          <button type="button" onClick={() => { setActivePane(null); setConfirmClear(false); onAddRow(); }} className="button button--ghost px-2.5 py-1 text-xs"><Plus className="accent-main h-3.5 w-3.5" aria-hidden="true" /><span>Add Row</span></button>
          <button type="button" disabled={isEmpty} onClick={() => { setActivePane(null); setConfirmClear((p) => !p); }} className="button button--ghost px-2.5 py-1 text-xs disabled:opacity-35"><Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /><span>Clear All</span></button>
        </div>
      </div>

      <ClearAllConfirmBar open={confirmClear} sectionCount={sections.length} subtaskCount={subtasks.length} onCancel={() => setConfirmClear(false)} onConfirm={() => { onClearAll(); setActivePane(null); setConfirmClear(false); showToast('Cleared all sections & subtasks', { tone: 'info' }); }} />
      <AddSectionInlineBar open={isTopAdd} origin="top" onClose={() => setActivePane(null)} onAddSection={handleAddSection} />
      <ImportJsonDrawer open={activePane?.kind === 'import-json'} onClose={() => setActivePane(null)} onImportBundle={handleImportBundle} />

      <div ref={listRef}>
        <DndContext sensors={sensors} collisionDetection={sameContainerCollision} onDragStart={handleDragStart} onDragEnd={handleDragEnd} onDragCancel={() => setActiveDragId(null)}>
          {projection.rows.length === 0 ? <p className="rounded-lg border border-dashed py-5 text-center text-xs opacity-65" style={BORDER}>No sections or subtasks yet — add a section, row, or import JSON.</p> : (
            <SortableContext items={visibleSortableIds} strategy={verticalListSortingStrategy}>
              {topSpacer > 0 && <div style={{ height: `${topSpacer}px` }} aria-hidden="true" />}
              {visibleRows.map((row) => row.kind === 'sectionHeader' ? <VirtualSectionHeaderRow key={row.key} section={row.section} expanded={row.expanded} addingSub={activePane?.kind === 'add-subtask' && activePane.sectionId === row.section.id} dragDisabled={projection.rootSortableIds.length < 2} onToggleExpand={toggleExpand} onRename={renameSec} onToggleAddSub={toggleAddSub} onToggleConfirmDelete={(id) => setConfirmDelSecId((c) => (c === id ? null : id))} /> : row.kind === 'sectionConfirmDelete' ? <VirtualSectionConfirmDeleteBar key={row.key} section={row.section} onDelete={handleDeleteSection} onCancel={() => setConfirmDelSecId(null)} /> : row.kind === 'sectionAddBar' ? <VirtualSectionAddBar key={row.key} sectionId={row.sectionId} onAdd={addSecSub} onCancel={() => setActivePane(null)} /> : row.kind === 'sectionEmpty' ? <p key={row.key} className="rounded-b-lg border-x border-b py-2.5 text-center text-xs opacity-60" style={{ ...BORDER, backgroundColor: 'var(--oled-black)' }}>Empty section — click + Item or use Move to on a subtask.</p> : row.kind === 'sectionSubtaskRow' ? <VirtualSectionSubtaskRow key={row.key} sortableId={row.sortableId} sectionId={row.sectionId} sub={row.sub} dragDisabled={row.dragDisabled} moveTargets={moveTargets} onUpdate={updateSecSub} onMoveTo={handleMoveSecSub} onDelete={deleteSecSub} /> : <VirtualRootSubtaskRow key={row.key} sortableId={row.sortableId} sub={row.sub} dragDisabled={row.dragDisabled} moveTargets={moveTargets} onUpdate={onUpdateRow} onMoveTo={handleMoveRoot} onRemove={onRemoveRow} />)}
              {bottomSpacer > 0 && <div style={{ height: `${bottomSpacer}px` }} aria-hidden="true" />}
            </SortableContext>
          )}
          <EditorDragOverlay dragSec={dragSec} dragRootSub={dragRootSub} dragSecSub={dragSecSub} />
        </DndContext>
      </div>

      <AddSectionInlineBar open={isBottomAdd} origin="bottom" onClose={() => setActivePane(null)} onAddSection={handleAddSection} />
      <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-2.5" style={BORDER}>
        <button type="button" onClick={() => { setConfirmClear(false); setActivePane((p) => (p?.kind === 'add-section' && p.origin === 'bottom' ? null : { kind: 'add-section', origin: 'bottom' })); }} aria-pressed={isBottomAdd} className={`px-2.5 py-1 text-xs ${isBottomAdd ? 'button' : 'button button--ghost'}`} style={isBottomAdd ? { boxShadow: 'none' } : undefined}><FolderPlus className="h-3.5 w-3.5" aria-hidden="true" /><span>Add Section</span></button>
        <button type="button" onClick={() => { setActivePane(null); setConfirmClear(false); onAddRow(); }} className="button button--ghost px-2.5 py-1 text-xs"><Plus className="accent-main h-3.5 w-3.5" aria-hidden="true" /><span>Add Row</span></button>
      </div>
    </div>
  );
}
