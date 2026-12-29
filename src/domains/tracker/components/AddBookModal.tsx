/**
 * Focused Add Book modal tailored for the Book Reader profile.
 * Captures Title, Author, Total/Current Pages, Format, Status, Cover URL/Preset, and optional chapters.
 */

import { type FormEvent, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, BookOpen, Plus, Trash2, X } from 'lucide-react';
import { filterCategoriesByMode } from '../core/profiles';
import { useTrackerStore } from '../state/store';
import type { ParseResult, ReadingFormat, ReadingStatus, TaskItem } from '../core/types';
import { BackgroundPickerField } from './BackgroundPickerField';

interface AddBookModalProps {
  readonly isOpen: boolean;
  readonly profileId: string;
  readonly onClose: () => void;
  readonly onAddTask: (input: unknown) => ParseResult<TaskItem>;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function AddBookModal({ isOpen, profileId, onClose, onAddTask }: AddBookModalProps) {
  const categories = useTrackerStore((s) => s.categories);
  const readerCats = filterCategoriesByMode(categories, 'reader');
  const [categoryId, setCategoryId] = useState(readerCats[0]?.id ?? 'reader-general');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [totalPages, setTotalPages] = useState('300');
  const [currentPage, setCurrentPage] = useState('0');
  const [format, setFormat] = useState<ReadingFormat>('book');
  const [status, setStatus] = useState<ReadingStatus>('queued');
  const [coverUrl, setCoverUrl] = useState('');
  const [presetId, setPresetId] = useState('midnight-cobalt');
  const [chapters, setChapters] = useState<string[]>([]);
  const [chapterDraft, setChapterDraft] = useState('');
  const [error, setError] = useState('');
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const addChapter = () => {
    const clean = chapterDraft.trim();
    if (!clean) return;
    setChapters((p) => [...p, clean]);
    setChapterDraft('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setError('Book title is required.'); return; }
    const tot = Math.max(0, Math.floor(Number(totalPages) || 0));
    const cur = tot > 0 ? Math.min(tot, Math.max(0, Math.floor(Number(currentPage) || 0))) : Math.max(0, Math.floor(Number(currentPage) || 0));
    const cat = readerCats.find((c) => c.id === categoryId);
    const res = onAddTask({
      title: title.trim(),
      category: cat?.name.toLowerCase() ?? 'general', categoryId: cat?.id ?? 'reader-general', profileId,
      priority: 'medium', scheduleType: 'anytime',
      ...(coverUrl.trim() ? { backgroundUrl: coverUrl.trim() } : {}),
      ...(presetId ? { backgroundPresetId: presetId } : {}),
      reading: { currentPage: cur, totalPages: tot, ...(author.trim() ? { author: author.trim() } : {}), format, status },
      subtasks: chapters.map((c) => ({ title: c, estimatedMinutes: 25 })),
    });
    if (!res.ok) { setError(res.errors.map((x) => x.message).join(' • ')); return; }
    setTitle(''); setAuthor(''); setTotalPages('300'); setCurrentPage('0');
    setCoverUrl(''); setChapters([]); setChapterDraft(''); onClose();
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
          <motion.form
            role="dialog" aria-modal="true" aria-labelledby="add-book-title"
            onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()}
            initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduceMotion ? undefined : { opacity: 0, y: 6, scale: 0.98 }}
            transition={transition} className="card card--flush flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b px-6 py-4" style={BORDER}>
              <div className="flex items-center gap-2"><BookOpen className="accent-gold h-5 w-5" aria-hidden="true" /><h2 id="add-book-title" className="text-lg font-semibold">Add Book</h2></div>
              <button type="button" onClick={onClose} aria-label="Close add book modal" className="button button--ghost button--icon"><X className="h-4 w-4" aria-hidden="true" /></button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div><label htmlFor="ab-title" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Title *</label><input id="ab-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Clean Architecture" className="input text-sm" /></div>
                <div><label htmlFor="ab-author" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Author</label><input id="ab-author" value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="e.g., Robert C. Martin" className="input text-sm" /></div>
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Reader category">
                {readerCats.map((cat) => (
                  <button key={cat.id} type="button" onClick={() => setCategoryId(cat.id)} aria-pressed={categoryId === cat.id} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold" style={{ borderColor: categoryId === cat.id ? cat.color : 'var(--oled-border)', backgroundColor: 'var(--oled-surface)', color: categoryId === cat.id ? 'var(--oled-heading)' : 'var(--oled-text)' }}>
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }} aria-hidden="true" /><span>{cat.name}</span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div><label htmlFor="ab-total" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Total Pages</label><input id="ab-total" type="number" min={0} value={totalPages} onChange={(e) => setTotalPages(e.target.value)} className="input text-xs" /></div>
                <div><label htmlFor="ab-cur" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Current</label><input id="ab-cur" type="number" min={0} value={currentPage} onChange={(e) => setCurrentPage(e.target.value)} className="input text-xs" /></div>
                <div><label htmlFor="ab-fmt" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Format</label><select id="ab-fmt" value={format} onChange={(e) => setFormat(e.target.value as ReadingFormat)} className="input text-xs"><option value="book">Book</option><option value="ebook">E-Book</option><option value="audiobook">Audiobook</option></select></div>
                <div><label htmlFor="ab-status" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Status</label><select id="ab-status" value={status} onChange={(e) => setStatus(e.target.value as ReadingStatus)} className="input text-xs"><option value="queued">Queued</option><option value="reading">Reading</option><option value="finished">Finished</option></select></div>
              </div>

              <BackgroundPickerField taskId="new-book" categoryId="reading" backgroundUrl={coverUrl} backgroundPresetId={presetId} onChangeUrl={setCoverUrl} onChangePreset={setPresetId} onReset={() => { setCoverUrl(''); setPresetId('midnight-cobalt'); }} />

              <div className="space-y-2 rounded-lg border p-3.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                <span className="block text-xs font-semibold uppercase tracking-wider">Chapters (Optional)</span>
                <div className="flex gap-2">
                  <input value={chapterDraft} onChange={(e) => setChapterDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addChapter(); } }} placeholder="Add chapter title..." aria-label="Chapter title" className="input flex-1 text-xs" />
                  <button type="button" onClick={addChapter} className="button button--ghost px-3 py-1.5 text-xs"><Plus className="h-3.5 w-3.5" aria-hidden="true" />Add</button>
                </div>
                {chapters.length > 0 && (
                  <ul className="space-y-1 pt-1">
                    {chapters.map((ch, idx) => (
                      <li key={`${idx}-${ch}`} className="flex items-center justify-between rounded border px-2.5 py-1 text-xs" style={BORDER}>
                        <span className="truncate">{ch}</span>
                        <button type="button" onClick={() => setChapters((p) => p.filter((_, i) => i !== idx))} aria-label={`Remove ${ch}`} className="cursor-pointer opacity-75 hover:opacity-100"><Trash2 className="h-3 w-3" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /></button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {error && <p role="alert" className="accent-gold inline-flex items-center gap-1.5 text-xs font-medium"><AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{error}</p>}
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2.5 border-t px-6 py-4" style={BORDER}>
              <button type="button" onClick={onClose} className="button button--ghost text-xs">Cancel</button>
              <button type="submit" className="button text-xs"><Plus className="h-4 w-4" aria-hidden="true" /><span>Add Book</span></button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
