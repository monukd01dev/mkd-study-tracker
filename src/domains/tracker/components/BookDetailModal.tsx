/**
 * Dedicated Book Detail Modal with +1/+5/+10 page controls, direct page editor,
 * status/format selector, optional chapter checklist, and reading notes/quotes.
 */

import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BookOpen, Pencil, Share2, Trash2, X } from 'lucide-react';
import { sanitizeBackgroundUrl } from '../core/backgroundPresets';
import { notifySafeModeBlocked, useIsSafeMode } from '../../cloud/hooks/useIsSafeMode';
import { useShareUiStore } from '../io/shareUiStore';
import { computeReadingPercent } from '../core/profiles';
import { resolveBookStatus } from '../insights/readingInsights';
import { useTrackerStore } from '../state/store';
import type { ReadingFormat, ReadingProgress, ReadingStatus, TaskItem, TimeFormat } from '../core/types';
import { SubtaskList } from './SubtaskList';
import { TaskCardBackdrop } from './TaskCardBackdrop';

interface BookDetailModalProps {
  readonly task: TaskItem | null;
  readonly timeFormat: TimeFormat;
  readonly onClose: () => void;
  readonly onEditBook: (book: TaskItem) => void;
  readonly onRemoveTask: (taskId: string) => void;
  readonly onToggleSubtask: (taskId: string, subtaskId: string) => void;
  readonly onToggleRevision: (taskId: string, subtaskId?: string) => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const STATUSES: readonly { id: ReadingStatus; label: string }[] = [
  { id: 'queued', label: 'Queued' }, { id: 'reading', label: 'Reading' }, { id: 'finished', label: 'Finished' },
];
const FORMATS: readonly { id: ReadingFormat; label: string }[] = [
  { id: 'book', label: 'Book' }, { id: 'ebook', label: 'E-Book' }, { id: 'audiobook', label: 'Audiobook' },
];

export function BookDetailModal({
  task, timeFormat, onClose, onEditBook, onRemoveTask, onToggleSubtask, onToggleRevision,
}: BookDetailModalProps) {
  const updateTaskReading = useTrackerStore((s) => s.updateTaskReading);
  const isSafeMode = useIsSafeMode();
  const reduceMotion = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!task) return;
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); prevFocusRef.current?.focus(); };
  }, [task, onClose]);

  const reading = task?.reading;
  const current = reading?.currentPage ?? 0;
  const total = reading?.totalPages ?? 0;
  const status = task ? resolveBookStatus(task) : 'queued';
  const format = reading?.format ?? 'book';
  const pct = computeReadingPercent(reading);
  const transition = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };

  const patch = (next: Partial<ReadingProgress>) => {
    if (!task) return;
    if (isSafeMode) { notifySafeModeBlocked(); return; }
    updateTaskReading(task.id, {
      currentPage: next.currentPage ?? current,
      totalPages: next.totalPages ?? total,
      author: next.author !== undefined ? next.author : reading?.author,
      format: next.format ?? format,
      status: next.status ?? status,
      notes: next.notes !== undefined ? next.notes : reading?.notes,
    });
  };

  return (
    <AnimatePresence>
      {task && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={transition} onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs" style={{ backgroundColor: 'var(--oled-backdrop)' }}
        >
          <motion.div
            role="dialog" aria-modal="true" aria-labelledby="book-detail-title"
            onClick={(e) => e.stopPropagation()}
            initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduceMotion ? undefined : { opacity: 0, y: 8, scale: 0.98 }}
            transition={transition} className="card card--flush flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden"
          >
            {/* Cover Banner Header (shrink-0 prevents title clipping) */}
            <div data-poster={sanitizeBackgroundUrl(task.backgroundUrl) ? 'image' : 'preset'} className="relative shrink-0 overflow-hidden border-b px-6 py-5" style={BORDER}>
              <TaskCardBackdrop taskId={task.id} categoryId={task.categoryId} backgroundUrl={task.backgroundUrl} backgroundPresetId={task.backgroundPresetId} />
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="poster-chip inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase"><BookOpen className="h-3 w-3" aria-hidden="true" />{format}</span>
                    <span className="poster-chip rounded-md border px-2 py-0.5 text-[11px] font-semibold capitalize">{status}</span>
                  </div>
                  <h2 id="book-detail-title" className="text-xl font-bold leading-snug sm:text-2xl" style={{ color: 'var(--poster-fg)' }}>{task.title}</h2>
                  {reading?.author && <p className="text-sm font-medium" style={{ color: 'var(--poster-muted)' }}>by {reading.author}</p>}
                </div>
                <button ref={closeRef} type="button" onClick={onClose} aria-label="Close book details" className="poster-chip shrink-0 cursor-pointer rounded-md border p-1.5 hover:opacity-85"><X className="h-4 w-4" aria-hidden="true" /></button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {/* Progress Bar + Quick Page Increments */}
              <div className="space-y-3 rounded-lg border p-4" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                  <span className="accent-main">Page {current} / {total || '—'} ({pct}%)</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[1, 5, 10].map((inc) => (
                      <button key={inc} type="button" onClick={() => patch({ currentPage: current + inc })} aria-label={`Add ${inc} page${inc > 1 ? 's' : ''}`} className="button button--ghost px-2.5 py-1 text-xs font-semibold">+{inc}</button>
                    ))}
                    {current > 0 && <button type="button" onClick={() => patch({ currentPage: current - 1 })} aria-label="Subtract 1 page" className="button button--ghost px-2.5 py-1 text-xs opacity-75">-1</button>}
                  </div>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full border" style={{ ...BORDER, backgroundColor: 'var(--oled-black)' }}>
                  <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${pct}%`, backgroundColor: 'var(--oled-accent)' }} />
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div><label htmlFor="bd-cur" className="mb-1 block text-[11px] font-semibold uppercase">Current</label><input id="bd-cur" type="number" min={0} max={total > 0 ? total : undefined} value={current} onChange={(e) => patch({ currentPage: Number(e.target.value) })} className="input py-1.5 text-xs" /></div>
                  <div><label htmlFor="bd-tot" className="mb-1 block text-[11px] font-semibold uppercase">Total Pages</label><input id="bd-tot" type="number" min={0} value={total} onChange={(e) => patch({ totalPages: Number(e.target.value) })} className="input py-1.5 text-xs" /></div>
                  <div><label htmlFor="bd-status" className="mb-1 block text-[11px] font-semibold uppercase">Status</label><select id="bd-status" value={status} onChange={(e) => patch({ status: e.target.value as ReadingStatus })} className="input py-1.5 text-xs">{STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></div>
                  <div><label htmlFor="bd-format" className="mb-1 block text-[11px] font-semibold uppercase">Format</label><select id="bd-format" value={format} onChange={(e) => patch({ format: e.target.value as ReadingFormat })} className="input py-1.5 text-xs">{FORMATS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select></div>
                </div>
              </div>

              {/* Reading Notes & Quotes */}
              <div className="space-y-1.5">
                <label htmlFor="bd-notes" className="block text-xs font-semibold uppercase tracking-wider">Notes &amp; Quotes</label>
                <textarea
                  id="bd-notes" rows={3} value={reading?.notes ?? ''} onChange={(e) => patch({ notes: e.target.value })}
                  placeholder="Jot down favorite quotes, key takeaways, or page bookmarks..."
                  className="input resize-y text-xs"
                />
              </div>

              {/* Optional Chapter Checklist */}
              {task.subtasks.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider">Chapters ({task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length})</h3>
                  <SubtaskList taskId={task.id} subtasks={task.subtasks} expanded timeFormat={timeFormat} onToggleSubtask={(tid, sid) => (isSafeMode ? notifySafeModeBlocked() : onToggleSubtask(tid, sid))} onToggleRevision={(tid, sid) => (isSafeMode ? notifySafeModeBlocked() : onToggleRevision(tid, sid))} />
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t px-6 py-4" style={BORDER}>
              <div className="flex items-center gap-2">
                {!isSafeMode && (
                  <button type="button" onClick={() => { onClose(); onRemoveTask(task.id); }} className="button button--ghost text-xs">
                    <Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /><span>Delete</span>
                  </button>
                )}
                <button type="button" onClick={() => useShareUiStore.getState().openShare({ kind: 'book', item: task })} aria-label="Share" className="button button--ghost text-xs">
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" /><span>Share</span>
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={onClose} className="button button--ghost text-xs">Close</button>
                {!isSafeMode && <button type="button" onClick={() => { onClose(); onEditBook(task); }} className="button text-xs"><Pencil className="h-3.5 w-3.5" aria-hidden="true" /><span>Edit Book</span></button>}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
