/**
 * Bulk Import Books (JSON) modal tailored for Book Reader mode.
 * Accepts an array or { books: [...] } of { title, author?, totalPages, currentPage?, status?, format?, coverUrl? }.
 */

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, FileJson, X } from 'lucide-react';
import type { ParseResult, TaskItem } from '../core/types';

interface ImportBooksJsonModalProps {
  readonly isOpen: boolean;
  readonly profileId: string;
  readonly onClose: () => void;
  readonly onAddTask: (input: unknown) => ParseResult<TaskItem>;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const PLACEHOLDER = '[{"title":"Meditations","author":"Marcus Aurelius","totalPages":254,"currentPage":40,"status":"reading","format":"book"}]';

export function ImportBooksJsonModal({ isOpen, profileId, onClose, onAddTask }: ImportBooksJsonModalProps) {
  const [raw, setRaw] = useState('');
  const [error, setError] = useState('');
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const handleImport = () => {
    setError('');
    if (!raw.trim()) { setError('Paste a JSON array of books first.'); return; }
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch (e) { setError(`Invalid JSON: ${e instanceof Error ? e.message : 'parse error'}`); return; }
    const list = Array.isArray(parsed)
      ? parsed
      : (parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).books)
          ? (parsed as Record<string, unknown>).books as unknown[]
          : [parsed]);
    if (list.length === 0) { setError('No books found in JSON.'); return; }

    let added = 0;
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!b || typeof b !== 'object' || Array.isArray(b)) { setError(`books[${i}] must be an object.`); return; }
      const r = b as Record<string, unknown>;
      const title = typeof r.title === 'string' ? r.title.trim() : '';
      if (!title) { setError(`books[${i}].title is required.`); return; }
      const totalPages = Math.max(0, Math.floor(Number(r.totalPages) || 0));
      const currentPage = Math.max(0, Math.floor(Number(r.currentPage) || 0));
      const coverUrl = typeof r.coverUrl === 'string' && r.coverUrl.trim() ? r.coverUrl.trim() : undefined;
      const res = onAddTask({
        title, category: 'reading', categoryId: 'reading', profileId, priority: 'medium', scheduleType: 'anytime',
        ...(coverUrl ? { backgroundUrl: coverUrl } : {}),
        reading: {
          currentPage, totalPages,
          ...(typeof r.author === 'string' && r.author.trim() ? { author: r.author.trim() } : {}),
          ...(typeof r.format === 'string' ? { format: r.format } : {}),
          ...(typeof r.status === 'string' ? { status: r.status } : {}),
        },
        subtasks: [],
      });
      if (!res.ok) { setError(`books[${i}]: ${res.errors[0]?.message ?? 'Invalid book.'}`); return; }
      added += 1;
    }
    if (added > 0) { setRaw(''); onClose(); }
  };

  const transition = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={transition} onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs" style={{ backgroundColor: 'var(--oled-backdrop)' }}
        >
          <motion.div
            role="dialog" aria-modal="true" aria-labelledby="import-books-title"
            onClick={(e) => e.stopPropagation()}
            initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduceMotion ? undefined : { opacity: 0, y: 6, scale: 0.98 }}
            transition={transition} className="card card--flush flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b px-6 py-4" style={BORDER}>
              <div className="flex items-center gap-2"><FileJson className="accent-gold h-5 w-5" aria-hidden="true" /><h2 id="import-books-title" className="text-lg font-semibold">Import Books (JSON)</h2></div>
              <button type="button" onClick={onClose} aria-label="Close import books modal" className="button button--ghost button--icon"><X className="h-4 w-4" aria-hidden="true" /></button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-6">
              <p className="text-xs opacity-80">Paste an array of books with <code className="code rounded px-1">title</code>, <code className="code rounded px-1">totalPages</code>, and optional <code className="code rounded px-1">author</code>, <code className="code rounded px-1">currentPage</code>, <code className="code rounded px-1">status</code>, <code className="code rounded px-1">format</code>, and <code className="code rounded px-1">coverUrl</code>.</p>
              <textarea rows={8} value={raw} onChange={(e) => { setRaw(e.target.value); setError(''); }} placeholder={PLACEHOLDER} spellCheck={false} aria-label="Books JSON payload" className="input code resize-y text-xs" />
              {error && <p role="alert" className="accent-gold inline-flex items-center gap-1.5 text-xs font-medium"><AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{error}</p>}
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2.5 border-t px-6 py-4" style={BORDER}>
              <button type="button" onClick={onClose} className="button button--ghost text-xs">Cancel</button>
              <button type="button" onClick={handleImport} className="button text-xs">Import Books</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
