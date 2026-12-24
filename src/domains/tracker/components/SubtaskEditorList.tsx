/**
 * High-performance sortable subtask editor list for Add/Edit Task modal.
 * Includes drag-and-drop reordering, top & bottom + Add Row buttons,
 * inline JSON Import (append/replace), memoized rows, and progressive rendering.
 */

import { useMemo, useState } from 'react';
import {
  closestCenter, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { AlertTriangle, FileJson, Plus } from 'lucide-react';
import { parseSubtasksJson } from '../schema';
import { SortableSubtaskEditorRow } from './SortableSubtaskEditorRow';
import type { SubDraft } from './taskDrafts';

interface SubtaskEditorListProps {
  readonly subtasks: readonly SubDraft[];
  readonly onAddRow: () => void;
  readonly onUpdateRow: (id: number, patch: Partial<SubDraft>) => void;
  readonly onRemoveRow: (id: number) => void;
  readonly onReorderRows: (activeId: number, overId: number) => void;
  readonly onImportSubtasks: (incoming: Omit<SubDraft, 'id'>[], mode: 'append' | 'replace') => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const WINDOW_STEP = 40;

export function SubtaskEditorList({
  subtasks, onAddRow, onUpdateRow, onRemoveRow, onReorderRows, onImportSubtasks,
}: SubtaskEditorListProps) {
  const [showJson, setShowJson] = useState(false);
  const [rawJson, setRawJson] = useState('');
  const [jsonError, setJsonError] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(WINDOW_STEP);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const visibleRows = subtasks.length > visibleLimit ? subtasks.slice(0, visibleLimit) : subtasks;
  const visibleIds = useMemo(() => visibleRows.map((s) => s.id), [visibleRows]);
  const hiddenCount = Math.max(0, subtasks.length - visibleRows.length);
  const dragDisabled = visibleRows.length < 2;

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) onReorderRows(Number(active.id), Number(over.id));
  };

  const handleImport = (mode: 'append' | 'replace') => {
    const parsed = parseSubtasksJson(rawJson);
    if (!parsed.ok) {
      setJsonError(parsed.errors.map((e) => `${e.path}: ${e.message}`).join(' • '));
      return;
    }
    const drafts: Omit<SubDraft, 'id'>[] = parsed.data.map((s) => ({
      origId: s.id, title: s.title,
      minutes: s.estimatedMinutes > 0 ? String(s.estimatedMinutes) : '',
      url: s.url ?? '', completed: s.completed, completedAt: s.completedAt,
      needsRevision: s.needsRevision, sessionMinutes: s.sessionMinutes,
      revisionCount: s.revisionCount, revisedAt: s.revisedAt, notes: s.notes,
    }));
    onImportSubtasks(drafts, mode);
    setRawJson('');
    setJsonError('');
    setShowJson(false);
    setVisibleLimit(Math.max(WINDOW_STEP, mode === 'replace' ? drafts.length : subtasks.length + drafts.length));
  };

  const handleAdd = () => {
    onAddRow();
    if (subtasks.length >= visibleLimit) setVisibleLimit(subtasks.length + 1);
  };

  return (
    <div className="space-y-3 rounded-lg border p-4" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider">Subtasks (Minutes) • {subtasks.length}</span>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => { setShowJson((p) => !p); setJsonError(''); }} className="button button--ghost px-2.5 py-1 text-xs">
            <FileJson className="accent-blue h-3.5 w-3.5" aria-hidden="true" />
            <span>Import JSON</span>
          </button>
          <button type="button" onClick={handleAdd} className="button button--ghost px-2.5 py-1 text-xs">
            <Plus className="accent-main h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Row</span>
          </button>
        </div>
      </div>

      {/* Inline JSON Subtask Import Panel */}
      {showJson && (
        <div className="space-y-2 rounded-lg border p-3" style={{ ...BORDER, backgroundColor: 'var(--oled-black)' }}>
          <textarea
            rows={5}
            value={rawJson}
            onChange={(e) => { setRawJson(e.target.value); setJsonError(''); }}
            placeholder='[{"title":"Intro","durationMinutes":25,"url":"https://..."}] or {"subtasks":[...]}'
            aria-label="Subtasks JSON payload"
            spellCheck={false}
            className="input code resize-y text-xs"
          />
          {jsonError && (
            <p role="alert" className="accent-gold inline-flex items-center gap-1.5 text-xs">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{jsonError}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => handleImport('replace')} className="button button--ghost px-2.5 py-1 text-xs">Replace Rows</button>
            <button type="button" onClick={() => handleImport('append')} className="button px-2.5 py-1 text-xs">Append Rows</button>
          </div>
        </div>
      )}

      {/* Sortable Memoized Subtask Rows */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={visibleIds} strategy={verticalListSortingStrategy}>
          <div className="space-y-1.5">
            {visibleRows.map((s) => (
              <SortableSubtaskEditorRow
                key={s.id}
                sub={s}
                dragDisabled={dragDisabled}
                onUpdate={onUpdateRow}
                onRemove={onRemoveRow}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {hiddenCount > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <button type="button" onClick={() => setVisibleLimit((n) => n + WINDOW_STEP)} className="button button--ghost px-3 py-1 text-xs">
            Show {Math.min(WINDOW_STEP, hiddenCount)} more ({hiddenCount} hidden)
          </button>
          <button type="button" onClick={() => setVisibleLimit(subtasks.length)} className="button button--ghost px-3 py-1 text-xs">
            Show all
          </button>
        </div>
      )}

      {/* Bottom + Add Row button (no scrolling back up for 100+ items) */}
      <div className="flex justify-end border-t pt-2.5" style={BORDER}>
        <button type="button" onClick={handleAdd} className="button button--ghost px-2.5 py-1 text-xs">
          <Plus className="accent-main h-3.5 w-3.5" aria-hidden="true" />
          <span>Add Row</span>
        </button>
      </div>
    </div>
  );
}
