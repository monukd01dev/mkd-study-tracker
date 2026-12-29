/**
 * Profile-isolated Checklists workspace (rendered strictly in Study mode).
 * Zero study-only controls (no duration filters, priorities, or YouTube import).
 */

import { useMemo, useState } from 'react';
import { FileJson, ListChecks, Plus, Search, X } from 'lucide-react';
import { QuickImportItemModal } from '../../io/QuickImportItemModal';
import { getProfileName } from '../../state/profileGuards';
import { useTrackerStore } from '../../state/store';
import type { Checklist } from '../types';
import { ChecklistCard } from './ChecklistCard';
import { ChecklistDetailModal } from './ChecklistDetailModal';
import { EditChecklistModal } from './EditChecklistModal';
import { ExportChecklistPdfModal } from './ExportChecklistPdfModal';

export function ChecklistWorkspace() {
  const checklists = useTrackerStore((s) => s.checklists);
  const profiles = useTrackerStore((s) => s.profiles);
  const activeProfileIds = useTrackerStore((s) => s.activeProfileIds);
  const deleteChecklist = useTrackerStore((s) => s.deleteChecklist);

  const [query, setQuery] = useState('');
  const [detailId, setDetailId] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<Checklist | null>(null);
  const [pdfTarget, setPdfTarget] = useState<Checklist | null>(null);
  const [importOpen, setImportOpen] = useState(false);

  const scoped = useMemo(
    () => checklists.filter((c) => activeProfileIds.includes(c.profileId)),
    [checklists, activeProfileIds],
  );
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return scoped;
    return scoped.filter((c) =>
      c.title.toLowerCase().includes(q)
      || (c.tag?.toLowerCase().includes(q) ?? false)
      || (c.note?.toLowerCase().includes(q) ?? false)
      || c.items.some((i) => i.text.toLowerCase().includes(q))
      || c.sections.some((s) => s.title.toLowerCase().includes(q) || s.items.some((i) => i.text.toLowerCase().includes(q))),
    );
  }, [scoped, query]);

  const detailChecklist = useMemo(
    () => (detailId ? scoped.find((c) => c.id === detailId) ?? null : null),
    [detailId, scoped],
  );

  const openCreate = () => { setEditing(null); setEditOpen(true); };
  const openEdit = (c: Checklist) => { setEditing(c); setEditOpen(true); };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative min-w-[220px] flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-60" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search checklists, tags, items..."
            aria-label="Search checklists"
            className="input input--search py-2 text-xs"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Clear checklist search" className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-0.5 opacity-70 hover:opacity-100">
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={() => setImportOpen(true)} className="button button--ghost min-h-10 text-xs">
            <FileJson className="accent-blue h-3.5 w-3.5" aria-hidden="true" /><span>Import JSON</span>
          </button>
          <button type="button" onClick={openCreate} className="button min-h-10 text-xs">
            <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" /><span>New Checklist</span>
          </button>
        </div>
      </div>

      {scoped.length === 0 ? (
        <section aria-label="Empty checklists" className="card mx-auto flex max-w-xl flex-col items-center p-10 text-center sm:p-12">
          <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl border" style={{ backgroundColor: 'var(--oled-surface)', borderColor: 'var(--oled-border)' }}>
            <ListChecks className="accent-main h-7 w-7" aria-hidden="true" />
          </span>
          <h2 className="text-2xl font-semibold">No Checklists Yet</h2>
          <p className="mt-2 max-w-md text-sm opacity-80">Create reusable flat checklists for exams, releases, packing, or routines — scoped cleanly to the active study profile and exportable as Dark or Light PDF.</p>
          <button type="button" onClick={openCreate} className="button mt-6 text-sm">
            <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
            <span>Create Checklist</span>
          </button>
        </section>
      ) : filtered.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="heading-ink text-base font-semibold">No matching checklists</p>
          <p className="mt-1 text-xs opacity-75">Try clearing your search query.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => (
            <ChecklistCard
              key={c.id}
              checklist={c}
              profileName={getProfileName(profiles, c.profileId)}
              onOpen={(item) => setDetailId(item.id)}
              onEdit={openEdit}
              onExportPdf={setPdfTarget}
              onDelete={(id) => { if (detailId === id) setDetailId(null); deleteChecklist(id); }}
            />
          ))}
        </div>
      )}

      <ChecklistDetailModal checklist={detailChecklist} onClose={() => setDetailId(null)} onEdit={openEdit} onExportPdf={setPdfTarget} />
      <EditChecklistModal isOpen={editOpen} editingChecklist={editing} onClose={() => setEditOpen(false)} />
      <ExportChecklistPdfModal checklist={pdfTarget} onClose={() => setPdfTarget(null)} />
      <QuickImportItemModal isOpen={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
}
