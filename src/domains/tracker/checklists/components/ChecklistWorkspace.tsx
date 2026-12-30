/**
 * Profile-isolated Checklists workspace (strictly Study mode).
 * Supports sortable card grid (disabled in Safe Mode or while searching) with
 * portaled DragOverlay (z-[80]) and CSS.Translate cards.
 */

import { Suspense, useDeferredValue, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { closestCenter, DndContext, type DragEndEvent, DragOverlay, type DragStartEvent, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { rectSortingStrategy, SortableContext, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { FileJson, GripVertical, ListChecks, Plus, Search, X } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { LazyChunkBoundary } from '../../../../components/ui/LazyChunkBoundary';
import { useIsSafeMode } from '../../../cloud/hooks/useIsSafeMode';
import { getProfileName } from '../../state/profileGuards';
import { useTrackerStore } from '../../state/store';
import { LazyChecklistDetailModal, LazyEditChecklistModal, LazyExportChecklistPdfModal, LazyQuickImportItemModal } from '../../ui/lazyViews';
import { countChecklistStats } from '../schema';
import type { Checklist } from '../types';
import { ChecklistCard } from './ChecklistCard';

export function ChecklistWorkspace() {
  const isSafeMode = useIsSafeMode();
  const { checklists, profiles, activeProfileIds, deleteChecklist, reorderChecklists } = useTrackerStore(useShallow((s) => ({
    checklists: s.checklists, profiles: s.profiles, activeProfileIds: s.activeProfileIds,
    deleteChecklist: s.deleteChecklist, reorderChecklists: s.reorderChecklists,
  })));
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<Checklist | null>(null);
  const [pdfTarget, setPdfTarget] = useState<Checklist | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);

  const scoped = useMemo(() => checklists.filter((c) => activeProfileIds.includes(c.profileId)), [checklists, activeProfileIds]);
  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    if (!q) return scoped;
    return scoped.filter((c) =>
      c.title.toLowerCase().includes(q)
      || (c.tag?.toLowerCase().includes(q) ?? false)
      || (c.note?.toLowerCase().includes(q) ?? false)
      || c.items.some((i) => i.text.toLowerCase().includes(q))
      || c.sections.some((s) => s.title.toLowerCase().includes(q) || s.items.some((i) => i.text.toLowerCase().includes(q))),
    );
  }, [scoped, deferredQuery]);

  const canDrag = !isSafeMode && deferredQuery.trim().length === 0 && filtered.length > 1;
  const filteredIds = useMemo(() => filtered.map((c) => c.id), [filtered]);
  const activeChecklist = activeDragId ? filtered.find((c) => c.id === activeDragId) ?? null : null;
  const activeStats = activeChecklist ? countChecklistStats(activeChecklist) : null;
  const detailChecklist = useMemo(() => (detailId ? scoped.find((c) => c.id === detailId) ?? null : null), [detailId, scoped]);

  const openCreate = () => { setEditing(null); setEditOpen(true); };
  const openEdit = (c: Checklist) => { setEditing(c); setEditOpen(true); };
  const handleDragStart = (e: DragStartEvent) => { if (canDrag) setActiveDragId(String(e.active.id)); };
  const handleDragEnd = (e: DragEndEvent) => {
    setActiveDragId(null);
    if (canDrag && e.over && e.active.id !== e.over.id && filteredIds.includes(String(e.active.id)) && filteredIds.includes(String(e.over.id))) {
      reorderChecklists(String(e.active.id), String(e.over.id));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[220px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-60" aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search checklists, tags, items..." aria-label="Search checklists" className="input input--search py-2 text-xs" />
          {query && <button type="button" onClick={() => setQuery('')} aria-label="Clear checklist search" className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-0.5 opacity-70 hover:opacity-100"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>}
        </div>
        {!isSafeMode && (
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={() => setImportOpen(true)} className="button button--ghost min-h-10 text-xs"><FileJson className="accent-blue h-3.5 w-3.5" aria-hidden="true" /><span>Import JSON</span></button>
            <button type="button" onClick={openCreate} className="button min-h-10 text-xs"><Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" /><span>New Checklist</span></button>
          </div>
        )}
      </div>

      {scoped.length === 0 ? (
        <section aria-label="Empty checklists" className="card mx-auto flex max-w-xl flex-col items-center p-10 text-center sm:p-12">
          <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl border" style={{ backgroundColor: 'var(--oled-surface)', borderColor: 'var(--oled-border)' }}><ListChecks className="accent-main h-7 w-7" aria-hidden="true" /></span>
          <h2 className="text-2xl font-semibold">No Checklists Yet</h2>
          <p className="mt-2 max-w-md text-sm opacity-80">Create reusable flat checklists for exams, releases, packing, or routines — scoped cleanly to the active study profile and exportable as Dark or Light PDF.</p>
          {!isSafeMode && <button type="button" onClick={openCreate} className="button mt-6 text-sm"><Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" /><span>Create Checklist</span></button>}
        </section>
      ) : filtered.length === 0 ? (
        <div className="card p-8 text-center"><p className="heading-ink text-base font-semibold">No matching checklists</p><p className="mt-1 text-xs opacity-75">Try clearing your search query.</p></div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragCancel={() => setActiveDragId(null)} onDragEnd={handleDragEnd}>
          <SortableContext items={filteredIds} strategy={rectSortingStrategy}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((c) => (
                <ChecklistCard key={c.id} checklist={c} profileName={getProfileName(profiles, c.profileId)} enableDrag={canDrag} onOpen={(item) => setDetailId(item.id)} onEdit={openEdit} onExportPdf={setPdfTarget} onDelete={(id) => { if (detailId === id) setDetailId(null); deleteChecklist(id); }} />
              ))}
            </div>
          </SortableContext>
          {typeof document !== 'undefined' && createPortal(
            <DragOverlay zIndex={80} dropAnimation={{ duration: 140, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}>
              {activeChecklist && activeStats && (
                <div className="flex w-72 flex-col gap-2 rounded-xl border-2 p-4 text-xs shadow-2xl" style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold"><GripVertical className="h-3.5 w-3.5 opacity-70" aria-hidden="true" /><span className="code rounded px-1.5 py-0.5 text-[10px]">{getProfileName(profiles, activeChecklist.profileId)}</span></span>
                    <span className="code rounded px-1.5 py-0.5 text-[10px] font-semibold">{activeStats.done}/{activeStats.total}</span>
                  </div>
                  <p className="heading-ink line-clamp-2 text-sm font-semibold">{activeChecklist.title}</p>
                  <span className="accent-main text-[11px] font-semibold">{activeStats.pct}% checked</span>
                </div>
              )}
            </DragOverlay>,
            document.body,
          )}
        </DndContext>
      )}

      <LazyChunkBoundary resetKey={`${detailId ?? ''}-${editOpen}-${pdfTarget?.id ?? ''}-${importOpen}`} onErrorReset={() => { setDetailId(null); setEditOpen(false); setPdfTarget(null); setImportOpen(false); }}>
        <Suspense fallback={null}>
          {detailChecklist && <LazyChecklistDetailModal checklist={detailChecklist} onClose={() => setDetailId(null)} onEdit={openEdit} onExportPdf={setPdfTarget} />}
          {editOpen && <LazyEditChecklistModal isOpen editingChecklist={editing} onClose={() => setEditOpen(false)} />}
          {pdfTarget && <LazyExportChecklistPdfModal checklist={pdfTarget} onClose={() => setPdfTarget(null)} />}
          {importOpen && <LazyQuickImportItemModal isOpen defaultKind="checklist" onClose={() => setImportOpen(false)} onImported={() => setQuery('')} />}
        </Suspense>
      </LazyChunkBoundary>
    </div>
  );
}
