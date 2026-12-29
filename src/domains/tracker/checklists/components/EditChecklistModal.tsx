/**
 * Create / Edit Checklist modal with windowed virtualized rows (useWindowedRows),
 * mutually exclusive panes (top/bottom Add Section, + Item, Import JSON),
 * isolated same-container @dnd-kit, portal MoveToPortalMenu, and safe Clear All.
 */

import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { closestCenter, type CollisionDetection, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { FileJson, FolderPlus, Plus, Save, Trash2, X } from 'lucide-react';
import { useWindowedRows } from '../../../../hooks/useWindowedRows';
import { JsonPromptImportModal } from '../../io/JsonPromptImportModal';
import { moveItemBetweenContainers, reorderById, resolveMoveTargets } from '../../sections/sectionMath';
import { useTrackerStore } from '../../state/store';
import { moveTimelineRef } from '../../sections/timelineUtils';
import type { TimelineRef } from '../../core/types';
import { CHECKLIST_AI_PROMPTS, CHECKLIST_FORMAT_EXAMPLES } from '../checklistTemplates';
import { projectChecklistVirtualRows } from '../checklistVirtualRows';
import { makeChecklistId, parseChecklistBundleJson } from '../schema';
import type { Checklist, ChecklistItem, ChecklistSection } from '../types';
import { ChkItemEditorRow, ChkSecAddBar, ChkSecConfirmDelBar, ChkSecHeaderRow } from './ChecklistEditorRows';

interface EditChecklistModalProps {
  readonly isOpen: boolean;
  readonly editingChecklist: Checklist | null;
  readonly onClose: () => void;
}

type ChkPane = null | { kind: 'add-section'; origin: 'top' | 'bottom' } | { kind: 'add-item'; sectionId: string };

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const scopedCollision: CollisionDetection = (args) => {
  const c = args.active.data.current?.containerId;
  return c ? closestCenter({ ...args, droppableContainers: args.droppableContainers.filter((d) => d.data.current?.containerId === c) }) : closestCenter(args);
};

export function EditChecklistModal({ isOpen, editingChecklist, onClose }: EditChecklistModalProps) {
  const addChecklist = useTrackerStore((s) => s.addChecklist);
  const updateChecklist = useTrackerStore((s) => s.updateChecklist);
  const showToast = useTrackerStore((s) => s.showToast);
  const reduceMotion = useReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose); onCloseRef.current = onClose;

  const [title, setTitle] = useState(''); const [tag, setTag] = useState(''); const [note, setNote] = useState('');
  const [sections, setSections] = useState<ChecklistSection[]>([]); const [items, setItems] = useState<ChecklistItem[]>([]);
  const [order, setOrder] = useState<TimelineRef[]>([]); const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set());
  const [pane, setPane] = useState<ChkPane>(null); const [secDraft, setSecDraft] = useState('');
  const [confirmClear, setConfirmClear] = useState(false); const [confirmDelSecId, setConfirmDelSecId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false); const [error, setError] = useState('');
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const editId = editingChecklist?.id ?? null;

  useEffect(() => {
    if (!isOpen) return;
    if (editingChecklist) {
      setTitle(editingChecklist.title); setTag(editingChecklist.tag ?? ''); setNote(editingChecklist.note ?? '');
      setSections([...editingChecklist.sections]); setItems([...editingChecklist.items]); setOrder(editingChecklist.timelineOrder ? [...editingChecklist.timelineOrder] : []);
      const total = editingChecklist.items.length + editingChecklist.sections.reduce((s, x) => s + x.items.length, 0);
      setCollapsed(new Set(total > 40 ? editingChecklist.sections.map((s) => s.id) : editingChecklist.sections.filter((s) => s.collapsed).map((s) => s.id)));
    } else { setTitle(''); setTag(''); setNote(''); setSections([]); setItems([{ id: makeChecklistId('citem'), text: '', checked: false }]); setOrder([]); setCollapsed(new Set()); }
    setPane(null); setSecDraft(''); setConfirmClear(false); setConfirmDelSecId(null); setImportOpen(false); setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key !== 'Escape' || importOpen) return; if (pane || confirmClear) { e.preventDefault(); e.stopImmediatePropagation(); setPane(null); setConfirmClear(false); } else onCloseRef.current(); };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, pane, confirmClear, importOpen]);

  const moveTargets = useMemo(() => resolveMoveTargets(sections), [sections]);
  const projection = useMemo(() => projectChecklistVirtualRows({
    sections, items, order, collapsed, addingInSectionId: pane?.kind === 'add-item' ? pane.sectionId : null, confirmDelSecId,
  }), [sections, items, order, collapsed, pane, confirmDelSecId]);

  const { startIdx, endIdx, topSpacer, bottomSpacer } = useWindowedRows({ listRef, offsets: projection.offsets, totalHeight: projection.totalH, overscan: 10 });
  const visibleRows = projection.rows.slice(startIdx, endIdx);
  const sortableIds = visibleRows.map((r) => ('sid' in r ? r.sid : '')).filter(Boolean);

  const submitSection = (origin: 'top' | 'bottom') => {
    const clean = secDraft.trim(); if (!clean) return;
    const node: ChecklistSection = { id: makeChecklistId('csec'), title: clean, collapsed: false, items: [] };
    const curOrder = projection.rootIds.map((id) => (sections.some((s) => s.id === id) ? { kind: 'section' as const, id } : { kind: 'subtask' as const, id }));
    setSections((p) => (origin === 'top' ? [node, ...p] : [...p, node]));
    setOrder(origin === 'top' ? [{ kind: 'section', id: node.id }, ...curOrder] : [...curOrder, { kind: 'section', id: node.id }]);
    setSecDraft(''); setPane(null); showToast(`Added section "${clean}"`, { tone: 'success' });
  };
  const addRootItem = () => { const it: ChecklistItem = { id: makeChecklistId('citem'), text: '', checked: false }; setItems((p) => [...p, it]); setOrder((o) => [...o, { kind: 'subtask', id: it.id }]); setPane(null); };
  const updateItemText = useCallback((secId: string | null, itemId: string, text: string) => { if (secId) setSections((p) => p.map((s) => (s.id === secId ? { ...s, items: s.items.map((i) => (i.id === itemId ? { ...i, text } : i)) } : s))); else setItems((p) => p.map((i) => (i.id === itemId ? { ...i, text } : i))); }, []);
  const deleteItem = useCallback((secId: string | null, itemId: string) => { if (secId) setSections((p) => p.map((s) => (s.id === secId ? { ...s, items: s.items.filter((i) => i.id !== itemId) } : s))); else { setItems((p) => p.filter((i) => i.id !== itemId)); setOrder((o) => o.filter((r) => !(r.kind === 'subtask' && r.id === itemId))); } }, []);
  const moveItemTo = useCallback((itemId: string, targetSecId: string | null) => {
    const moved = moveItemBetweenContainers(sections, items, itemId, targetSecId); if (!moved) return;
    setSections(moved.sections); setItems(moved.rootItems); showToast(`Moved "${moved.moved.text || 'item'}" to ${moved.targetTitle}`, { tone: 'success' });
  }, [sections, items, showToast]);
  const handleDeleteSec = useCallback((secId: string, mode: 'promote' | 'cascade') => {
    const target = sections.find((s) => s.id === secId); if (!target) return;
    setSections((p) => p.filter((s) => s.id !== secId)); setOrder((o) => o.filter((r) => !(r.kind === 'section' && r.id === secId))); setConfirmDelSecId(null);
    if (mode === 'promote' && target.items.length > 0) setItems((p) => [...p, ...target.items]);
    showToast(`Deleted section "${target.title}"`, { tone: 'info' });
  }, [sections, showToast]);
  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e; if (!over || active.id === over.id) return;
    const c = active.data.current?.containerId as string | undefined; if (!c || c !== over.data.current?.containerId) return;
    if (c === 'root') setOrder(moveTimelineRef(projection.rootIds.map((id) => (sections.some((s) => s.id === id) ? { kind: 'section' as const, id } : { kind: 'subtask' as const, id })), String(active.id), String(over.id)));
    else { const aId = String(active.id).split(':').slice(2).join(':'); const oId = String(over.id).split(':').slice(2).join(':'); setSections((p) => p.map((s) => (s.id === c ? { ...s, items: reorderById(s.items, aId, oId) } : s))); }
  };
  const handleSave = (e: FormEvent) => {
    e.preventDefault(); const cleanTitle = title.trim(); if (!cleanTitle) { setError('Checklist title is required.'); return; }
    const cleanItems = items.filter((i) => i.text.trim()).map((i) => ({ ...i, text: i.text.trim() }));
    const cleanSecs = sections.map((s) => ({ ...s, items: s.items.filter((i) => i.text.trim()).map((i) => ({ ...i, text: i.text.trim() })) }));
    if (editingChecklist) updateChecklist(editingChecklist.id, { title: cleanTitle, ...(tag.trim() ? { tag: tag.trim() } : {}), ...(note.trim() ? { note: note.trim() } : {}), sections: cleanSecs, items: cleanItems, timelineOrder: order });
    else addChecklist({ title: cleanTitle, tag, note, sections: cleanSecs, items: cleanItems });
    onClose();
  };

  const anim = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };
  const isTopAdd = pane?.kind === 'add-section' && pane.origin === 'top';
  const isBottomAdd = pane?.kind === 'add-section' && pane.origin === 'bottom';

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }} transition={anim} onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs" style={{ backgroundColor: 'var(--oled-backdrop)' }}>
            <motion.form noValidate role="dialog" aria-modal="true" aria-label={editingChecklist ? 'Edit Checklist' : 'New Checklist'} onSubmit={handleSave} onClick={(e) => e.stopPropagation()} initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduceMotion ? undefined : { opacity: 0, y: 6, scale: 0.98 }} transition={anim} className="card card--flush flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden">
              <div className="flex shrink-0 items-center justify-between gap-3 border-b px-6 py-4" style={BORDER}><h2 className="text-xl font-semibold">{editingChecklist ? 'Edit Checklist' : 'New Checklist'}</h2><button type="button" onClick={onClose} aria-label="Close checklist modal" className="button button--ghost button--icon"><X className="h-4 w-4" aria-hidden="true" /></button></div>
              <div className="flex-1 space-y-4 overflow-y-auto p-6">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.5fr_1fr]">
                  <div><label htmlFor="chk-title" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Title *</label><input id="chk-title" value={title} onChange={(e) => { setTitle(e.target.value); setError(''); }} placeholder="e.g., Pre-Exam Checklist" className="input text-sm" /></div>
                  <div><label htmlFor="chk-tag" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Tag (optional)</label><input id="chk-tag" value={tag} onChange={(e) => setTag(e.target.value)} placeholder="e.g., Release, Packing" className="input text-sm" /></div>
                </div>
                <div><label htmlFor="chk-note" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Note (optional)</label><textarea id="chk-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Short context shown on the card & PDF header..." className="input resize-y text-sm" /></div>
                <div className="space-y-3 rounded-lg border p-4" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider">Sections ({sections.length}) &amp; Items ({items.length + sections.reduce((s, x) => s + x.items.length, 0)})</span>
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" onClick={() => { setConfirmClear(false); setPane((p) => (p?.kind === 'add-section' && p.origin === 'top' ? null : { kind: 'add-section', origin: 'top' })); }} className={`px-2.5 py-1 text-xs ${isTopAdd ? 'button' : 'button button--ghost'}`} style={isTopAdd ? { boxShadow: 'none' } : undefined}><FolderPlus className="h-3.5 w-3.5" aria-hidden="true" /><span>Add Section</span></button>
                      <button type="button" onClick={() => { setPane(null); setConfirmClear(false); setImportOpen(true); }} className="button button--ghost px-2.5 py-1 text-xs"><FileJson className="h-3.5 w-3.5" aria-hidden="true" /><span>Import JSON</span></button>
                      <button type="button" onClick={addRootItem} className="button button--ghost px-2.5 py-1 text-xs"><Plus className="accent-main h-3.5 w-3.5" aria-hidden="true" /><span>Add Item</span></button>
                      <button type="button" disabled={sections.length === 0 && items.length === 0} onClick={() => { setPane(null); setConfirmClear((p) => !p); }} className="button button--ghost px-2.5 py-1 text-xs disabled:opacity-35"><Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /><span>Clear All</span></button>
                    </div>
                  </div>
                  {confirmClear && <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs" style={{ borderColor: 'color-mix(in srgb, var(--oled-danger) 40%, var(--oled-border))' }}><span className="heading-ink font-medium">Clear all sections &amp; items?</span><div className="flex gap-2"><button type="button" onClick={() => setConfirmClear(false)} className="button button--ghost px-2.5 py-1 text-xs">Cancel</button><button type="button" onClick={() => { setSections([]); setItems([]); setOrder([]); setConfirmClear(false); setPane(null); showToast('Cleared checklist items', { tone: 'info' }); }} className="button px-2.5 py-1 text-xs" style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)', boxShadow: 'none' }}>Confirm</button></div></div>}
                  {isTopAdd && <div className="grid grid-cols-1 gap-2 rounded-lg border p-2.5 sm:grid-cols-[1fr_auto]" style={{ ...BORDER, backgroundColor: 'var(--oled-black)' }}><input value={secDraft} onChange={(e) => setSecDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submitSection('top'); } }} placeholder="New section title (top)" className="input text-sm" autoFocus /><div className="flex justify-end gap-1.5"><button type="button" onClick={() => setPane(null)} className="button button--ghost px-2.5 py-1 text-xs">Cancel</button><button type="button" onClick={() => submitSection('top')} className="button px-2.5 py-1 text-xs" style={{ boxShadow: 'none' }}>Add</button></div></div>}
                  <div ref={listRef}>
                    <DndContext sensors={sensors} collisionDetection={scopedCollision} onDragEnd={handleDragEnd}>
                      <SortableContext items={sortableIds} strategy={verticalListSortingStrategy}>
                        {topSpacer > 0 && <div style={{ height: `${topSpacer}px` }} aria-hidden="true" />}
                        {visibleRows.map((r) => r.kind === 'hdr' ? <ChkSecHeaderRow key={r.key} section={r.section} expanded={r.expanded} addingItem={pane?.kind === 'add-item' && pane.sectionId === r.section.id} dragDisabled={projection.rootIds.length < 2} onToggleExpand={(id) => setCollapsed((p) => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; })} onRename={(id, t) => setSections((p) => p.map((s) => (s.id === id ? { ...s, title: t } : s)))} onToggleAddItem={(id) => { setCollapsed((p) => { const n = new Set(p); n.delete(id); return n; }); setPane((cur) => (cur?.kind === 'add-item' && cur.sectionId === id ? null : { kind: 'add-item', sectionId: id })); }} onToggleConfirmDel={(id) => setConfirmDelSecId((c) => (c === id ? null : id))} /> : r.kind === 'del' ? <ChkSecConfirmDelBar key={r.key} section={r.section} onDelete={handleDeleteSec} onCancel={() => setConfirmDelSecId(null)} /> : r.kind === 'add' ? <ChkSecAddBar key={r.key} sectionId={r.sectionId} onAdd={(sid, txt) => { const it: ChecklistItem = { id: makeChecklistId('citem'), text: txt, checked: false }; setSections((p) => p.map((s) => (s.id === sid ? { ...s, items: [...s.items, it] } : s))); setPane(null); }} onCancel={() => setPane(null)} /> : <ChkItemEditorRow key={r.key} sortableId={r.sid} sectionId={r.sectionId} item={r.item} dragDisabled={r.dragDisabled} moveTargets={moveTargets} onUpdate={updateItemText} onMoveTo={moveItemTo} onDelete={deleteItem} />)}
                        {bottomSpacer > 0 && <div style={{ height: `${bottomSpacer}px` }} aria-hidden="true" />}
                      </SortableContext>
                    </DndContext>
                  </div>
                  {isBottomAdd && <div className="grid grid-cols-1 gap-2 rounded-lg border p-2.5 sm:grid-cols-[1fr_auto]" style={{ ...BORDER, backgroundColor: 'var(--oled-black)' }}><input value={secDraft} onChange={(e) => setSecDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submitSection('bottom'); } }} placeholder="New section title (bottom)" className="input text-sm" autoFocus /><div className="flex justify-end gap-1.5"><button type="button" onClick={() => setPane(null)} className="button button--ghost px-2.5 py-1 text-xs">Cancel</button><button type="button" onClick={() => submitSection('bottom')} className="button px-2.5 py-1 text-xs" style={{ boxShadow: 'none' }}>Add</button></div></div>}
                  <div className="flex justify-end gap-2 border-t pt-2.5" style={BORDER}>
                    <button type="button" onClick={() => { setConfirmClear(false); setPane((p) => (p?.kind === 'add-section' && p.origin === 'bottom' ? null : { kind: 'add-section', origin: 'bottom' })); }} className="button button--ghost px-2.5 py-1 text-xs"><FolderPlus className="h-3.5 w-3.5" aria-hidden="true" /><span>Add Section</span></button>
                    <button type="button" onClick={addRootItem} className="button button--ghost px-2.5 py-1 text-xs"><Plus className="accent-main h-3.5 w-3.5" aria-hidden="true" /><span>Add Item</span></button>
                  </div>
                </div>
                {error && <p role="alert" className="accent-gold text-xs font-semibold">{error}</p>}
              </div>
              <div className="flex shrink-0 items-center justify-end gap-3 border-t px-6 py-4" style={{ ...BORDER, backgroundColor: 'var(--oled-black)' }}>
                <button type="button" onClick={onClose} className="button button--ghost text-sm">Cancel</button>
                <button type="submit" className="button text-sm"><Save className="h-4 w-4" aria-hidden="true" /><span>{editingChecklist ? 'Save Changes' : 'Create Checklist'}</span></button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
      <JsonPromptImportModal isOpen={importOpen} heading="Import Checklist (JSON)" targetLabel={title || 'New Checklist'} itemPluralLabel="Items" formats={CHECKLIST_FORMAT_EXAMPLES} prompts={CHECKLIST_AI_PROMPTS} parse={parseChecklistBundleJson} summarize={(d) => ({ primary: `${d.sections.length} sections, ${d.items.length + d.sections.reduce((s, x) => s + x.items.length, 0)} items ready` })} onApply={(d, mode) => { const nextS = mode === 'replace' ? [...d.sections] : [...sections, ...d.sections]; const nextI = mode === 'replace' ? [...d.items] : [...items, ...d.items]; setSections(nextS); setItems(nextI); if (mode === 'replace') setOrder([]); showToast(`Imported ${d.sections.length} sections & ${d.items.length + d.sections.reduce((s, x) => s + x.items.length, 0)} items`, { tone: 'success' }); }} onClose={() => setImportOpen(false)} />
    </>
  );
}
