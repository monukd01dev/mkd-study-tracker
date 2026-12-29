/**
 * Dedicated Edit Book Modal strictly for Book Reader mode.
 * Never shares state or handlers with AddTaskModal / EditTaskModal.
 */

import { type FormEvent, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, BookOpen, Plus, Save, Trash2, X } from 'lucide-react';
import { filterCategoriesByMode } from '../core/profiles';
import { useTrackerStore } from '../state/store';
import type { Category, ReadingFormat, ReadingStatus, TaskItem } from '../core/types';
import { BackgroundPickerField } from './BackgroundPickerField';

interface EditBookModalProps {
  readonly book: TaskItem | null;
  readonly categories: readonly Category[];
  readonly onClose: () => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function EditBookModal({ book, categories, onClose }: EditBookModalProps) {
  const updateTask = useTrackerStore((s) => s.updateTask);
  const readerCats = filterCategoriesByMode(categories, 'reader');

  const [title, setTitle] = useState(''); const [author, setAuthor] = useState('');
  const [categoryId, setCategoryId] = useState('reader-general');
  const [totalPages, setTotalPages] = useState('0'); const [currentPage, setCurrentPage] = useState('0');
  const [format, setFormat] = useState<ReadingFormat>('book'); const [status, setStatus] = useState<ReadingStatus>('queued');
  const [coverUrl, setCoverUrl] = useState(''); const [presetId, setPresetId] = useState('');
  const [notes, setNotes] = useState(''); const [chapters, setChapters] = useState<readonly TaskItem['subtasks'][number][]>([]);
  const [chapterDraft, setChapterDraft] = useState(''); const [error, setError] = useState('');
  const reduceMotion = useReducedMotion();
  const onCloseRef = useRef(onClose); onCloseRef.current = onClose;
  const bookId = book?.id ?? null;

  useEffect(() => {
    if (!book) return;
    setTitle(book.title); setAuthor(book.reading?.author ?? '');
    setCategoryId(readerCats.some((c) => c.id === book.categoryId) ? book.categoryId : (readerCats[0]?.id ?? 'reader-general'));
    setTotalPages(String(book.reading?.totalPages ?? 0)); setCurrentPage(String(book.reading?.currentPage ?? 0));
    setFormat(book.reading?.format ?? 'book'); setStatus(book.reading?.status ?? 'queued');
    setCoverUrl(book.backgroundUrl ?? ''); setPresetId(book.backgroundPresetId ?? '');
    setNotes(book.reading?.notes ?? ''); setChapters(book.subtasks); setChapterDraft(''); setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookId]);

  useEffect(() => {
    if (!bookId) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [bookId]);

  const addChapter = () => {
    const clean = chapterDraft.trim(); if (!clean) return;
    setChapters((p) => [...p, { id: `ch_${Date.now().toString(36)}_${p.length}`, title: clean, estimatedMinutes: 25, completed: false, completedAt: null, needsRevision: false }]);
    setChapterDraft('');
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault(); if (!book) return;
    if (!title.trim()) { setError('Book title is required.'); return; }
    if (coverUrl.trim() && !/^https:\/\//i.test(coverUrl.trim())) { setError('Cover URL must use https://'); return; }
    const tot = Math.max(0, Math.floor(Number(totalPages) || 0));
    const cur = tot > 0 ? Math.min(tot, Math.max(0, Math.floor(Number(currentPage) || 0))) : Math.max(0, Math.floor(Number(currentPage) || 0));
    const cat = readerCats.find((c) => c.id === categoryId);
    const done = tot > 0 && cur >= tot;
    const finalStatus: ReadingStatus = done ? 'finished' : (status === 'finished' && !done ? 'reading' : status);
    const now = new Date().toISOString();

    updateTask(book.id, {
      id: book.id, title: title.trim(), description: book.description,
      category: cat?.name.toLowerCase() ?? 'general', categoryId: cat?.id ?? 'reader-general',
      profileId: book.profileId, priority: book.priority, scheduleType: 'anytime',
      ...(coverUrl.trim() ? { backgroundUrl: coverUrl.trim() } : {}),
      ...(presetId.trim() ? { backgroundPresetId: presetId.trim() } : {}),
      estimatedHours: 0, completed: done, completedAt: done ? (book.completedAt ?? now) : null,
      needsRevision: book.needsRevision, revisedAt: book.revisedAt, revisionCount: book.revisionCount,
      tags: book.tags, resources: book.resources, subtasks: chapters, createdAt: book.createdAt, updatedAt: now,
      reading: {
        currentPage: cur, totalPages: tot, format, status: finalStatus,
        ...(author.trim() ? { author: author.trim() } : {}), ...(notes ? { notes } : {}),
        ...(book.reading?.dailyLog ? { dailyLog: book.reading.dailyLog } : {}),
      },
    });
    onClose();
  };

  const transition = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <AnimatePresence>
      {book && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={transition} onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs" style={{ backgroundColor: 'var(--oled-backdrop)' }}
        >
          <motion.form
            role="dialog" aria-modal="true" aria-labelledby="edit-book-title"
            onSubmit={handleSave} onClick={(e) => e.stopPropagation()}
            initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduceMotion ? undefined : { opacity: 0, y: 6, scale: 0.98 }}
            transition={transition} className="card card--flush flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b px-6 py-4" style={BORDER}>
              <div className="flex items-center gap-2"><BookOpen className="accent-gold h-5 w-5" aria-hidden="true" /><h2 id="edit-book-title" className="text-lg font-semibold">Edit Book</h2></div>
              <button type="button" onClick={onClose} aria-label="Close edit book modal" className="button button--ghost button--icon"><X className="h-4 w-4" aria-hidden="true" /></button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div><label htmlFor="eb-title" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Title *</label><input id="eb-title" value={title} onChange={(e) => setTitle(e.target.value)} className="input text-sm" /></div>
                <div><label htmlFor="eb-author" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Author</label><input id="eb-author" value={author} onChange={(e) => setAuthor(e.target.value)} className="input text-sm" /></div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider">Reader Category</span>
                <div className="flex flex-wrap gap-2">
                  {readerCats.map((cat) => (
                    <button key={cat.id} type="button" onClick={() => setCategoryId(cat.id)} aria-pressed={categoryId === cat.id} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold" style={{ borderColor: categoryId === cat.id ? cat.color : 'var(--oled-border)', backgroundColor: 'var(--oled-surface)', color: categoryId === cat.id ? 'var(--oled-heading)' : 'var(--oled-text)' }}>
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cat.color }} aria-hidden="true" /><span>{cat.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div><label htmlFor="eb-cur" className="mb-1 block text-xs font-semibold uppercase">Current</label><input id="eb-cur" type="number" min={0} value={currentPage} onChange={(e) => setCurrentPage(e.target.value)} className="input text-xs" /></div>
                <div><label htmlFor="eb-tot" className="mb-1 block text-xs font-semibold uppercase">Total Pages</label><input id="eb-tot" type="number" min={0} value={totalPages} onChange={(e) => setTotalPages(e.target.value)} className="input text-xs" /></div>
                <div><label htmlFor="eb-fmt" className="mb-1 block text-xs font-semibold uppercase">Format</label><select id="eb-fmt" value={format} onChange={(e) => setFormat(e.target.value as ReadingFormat)} className="input text-xs"><option value="book">Book</option><option value="ebook">eBook</option><option value="audiobook">Audiobook</option></select></div>
                <div><label htmlFor="eb-status" className="mb-1 block text-xs font-semibold uppercase">Status</label><select id="eb-status" value={status} onChange={(e) => setStatus(e.target.value as ReadingStatus)} className="input text-xs"><option value="queued">Queued</option><option value="reading">Reading</option><option value="finished">Finished</option></select></div>
              </div>

              <BackgroundPickerField taskId={book.id} categoryId={categoryId} backgroundUrl={coverUrl} backgroundPresetId={presetId} onChangeUrl={setCoverUrl} onChangePreset={setPresetId} onReset={() => { setCoverUrl(''); setPresetId(''); }} />

              <div><label htmlFor="eb-notes" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Notes &amp; Quotes</label><textarea id="eb-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="input resize-y text-xs" /></div>

              <div className="space-y-2 rounded-lg border p-3.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                <span className="block text-xs font-semibold uppercase tracking-wider">Chapters ({chapters.length})</span>
                <div className="flex gap-2">
                  <input value={chapterDraft} onChange={(e) => setChapterDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addChapter(); } }} placeholder="Add chapter..." aria-label="Add chapter title" className="input flex-1 text-xs" />
                  <button type="button" onClick={addChapter} className="button button--ghost px-3 py-1.5 text-xs"><Plus className="h-3.5 w-3.5" aria-hidden="true" />Add</button>
                </div>
                {chapters.length > 0 && (
                  <ul className="space-y-1 pt-1">
                    {chapters.map((ch) => (
                      <li key={ch.id} className="flex items-center justify-between rounded border px-2.5 py-1 text-xs" style={BORDER}>
                        <span className="truncate">{ch.title}</span>
                        <button type="button" onClick={() => setChapters((p) => p.filter((x) => x.id !== ch.id))} aria-label={`Remove ${ch.title}`} className="cursor-pointer opacity-75 hover:opacity-100"><Trash2 className="h-3 w-3" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /></button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {error && <p role="alert" className="accent-gold inline-flex items-center gap-1.5 text-xs font-medium"><AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{error}</p>}
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2.5 border-t px-6 py-4" style={BORDER}>
              <button type="button" onClick={onClose} className="button button--ghost text-xs">Cancel</button>
              <button type="submit" className="button text-xs"><Save className="h-4 w-4" aria-hidden="true" /><span>Save Book</span></button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
