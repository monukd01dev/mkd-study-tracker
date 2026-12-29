/**
 * Unified mobile-first JSON Quick-Create modal (Drop / Select File / Paste JSON).
 * Auto-detects task-share, book-share, checklist-share (plus raw task/book JSON),
 * enforces hard Reader vs. Study isolation, regenerates IDs, and routes to active profile.
 */

import { type DragEvent, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, Check, Copy, FileJson, Plus, Sparkles, Upload, X } from 'lucide-react';
import { copyToClipboard } from '../core/clipboard';
import { getProfileName, resolveTargetProfileId } from '../state/profileGuards';
import { getActiveAppMode } from '../core/profiles';
import { useTrackerStore } from '../state/store';
import { materializeSharedItem, parseSharedItemJson, summarizeSharePack } from './shareItemSchema';

interface QuickImportItemModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const STUDY_FORMAT = JSON.stringify({ schemaVersion: 1, packType: 'task-share', item: { title: 'Sample Course', instructor: 'Mentor', category: 'playlist', priority: 'medium', sections: [{ title: 'Module 1', subtasks: [{ title: 'Intro Lecture', durationMinutes: 30 }] }], subtasks: [] } }, null, 2);
const BOOK_FORMAT = JSON.stringify({ schemaVersion: 1, packType: 'book-share', item: { title: 'Clean Code', category: 'tech', reading: { author: 'Robert C. Martin', totalPages: 464, currentPage: 0, format: 'book', status: 'queued' }, subtasks: [] } }, null, 2);
const PROMPT_TMPL = (isReader: boolean) => isReader
  ? 'Convert this book list/info into ONLY raw JSON matching {"schemaVersion":1,"packType":"book-share","item":{"title":"...","reading":{"author":"...","totalPages":300,"currentPage":0,"format":"book","status":"queued"},"subtasks":[]}}. No markdown fences.'
  : 'Convert this text into ONLY raw JSON matching either {"schemaVersion":1,"packType":"task-share","item":{"title":"...","sections":[{"title":"...","subtasks":[{"title":"...","durationMinutes":30}]}],"subtasks":[]}} OR {"schemaVersion":1,"packType":"checklist-share","item":{"title":"...","sections":[{"title":"...","items":[{"text":"...","checked":false}]}],"items":[]}}. No markdown fences.';

export function QuickImportItemModal({ isOpen, onClose }: QuickImportItemModalProps) {
  const profiles = useTrackerStore((s) => s.profiles);
  const activeProfileIds = useTrackerStore((s) => s.activeProfileIds);
  const addTask = useTrackerStore((s) => s.addTask);
  const addChecklist = useTrackerStore((s) => s.addChecklist);
  const showToast = useTrackerStore((s) => s.showToast);
  const reduceMotion = useReducedMotion();
  const fileRef = useRef<HTMLInputElement>(null);

  const appMode = getActiveAppMode(profiles, activeProfileIds);
  const isReader = appMode === 'reader';

  const [rawJson, setRawJson] = useState('');
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState<'format' | 'prompt' | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setRawJson(''); setError(''); setCopied(null); setDragging(false);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isOpen, onClose]);

  const preview = useMemo(() => {
    if (!rawJson.trim()) return null;
    const res = parseSharedItemJson(rawJson);
    if (!res.ok) return { ok: false as const, message: res.errors.map((e) => `${e.path}: ${e.message}`).join(' • ') };
    const pt = res.data.packType;
    if (isReader && pt !== 'book-share') return { ok: false as const, message: `Cannot import ${pt} in Book Reader mode. Switch to a Study profile.` };
    if (!isReader && pt === 'book-share') return { ok: false as const, message: 'Cannot import a Book pack in Study mode. Switch to a Book Reader profile.' };
    return { ok: true as const, pack: res.data, label: summarizeSharePack(res.data) };
  }, [rawJson, isReader]);

  const loadFile = async (file: File | undefined) => {
    if (!file) return;
    try { setRawJson(await file.text()); setError(''); } catch { setError('Could not read file.'); }
  };

  const handleCopy = async (key: 'format' | 'prompt', text: string, label: string) => {
    const ok = await copyToClipboard(text, label, (msg, tone) => showToast(msg, { tone }));
    if (ok) { setCopied(key); window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 1800); }
  };

  const handleImport = () => {
    if (!preview?.ok) {
      const msg = preview && !preview.ok ? preview.message : 'Paste or drop a valid JSON pack first.';
      setError(msg); showToast(msg, { tone: 'warning' }); return;
    }
    const targetId = resolveTargetProfileId(profiles, activeProfileIds, undefined, appMode);
    if (!targetId) { setError('No active profile available.'); return; }
    const pName = getProfileName(profiles, targetId);
    const materialized = materializeSharedItem(preview.pack, targetId);
    if (materialized.packType === 'checklist-share') {
      const created = addChecklist({ title: materialized.item.title, tag: materialized.item.tag, note: materialized.item.note, sections: materialized.item.sections, items: materialized.item.items, profileId: targetId });
      if (created) showToast(`Added "${created.title}" to ${pName}`, { profileName: pName, mode: 'study', tone: 'success' });
    } else {
      const res = addTask(materialized.item);
      if (!res.ok) { setError(res.errors.map((e) => e.message).join(' • ')); return; }
      showToast(`Added "${res.data.title}" to ${pName}`, { profileName: pName, mode: appMode, tone: 'success' });
    }
    onClose();
  };

  const anim = reduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={anim} onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center p-0 backdrop-blur-xs sm:items-center sm:p-4"
          style={{ backgroundColor: 'var(--oled-backdrop)' }}
        >
          <motion.div
            role="dialog" aria-modal="true" aria-label="Quick import from JSON"
            onClick={(e) => e.stopPropagation()}
            initial={reduceMotion ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: 16 }}
            transition={anim}
            className="card card--flush flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-b-none rounded-t-2xl sm:rounded-xl"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b px-5 py-4" style={BORDER}>
              <div className="flex min-w-0 items-center gap-2">
                <FileJson className="accent-main h-5 w-5 shrink-0" aria-hidden="true" />
                <h2 className="truncate text-base font-semibold">Import {isReader ? 'Book' : 'Task / Checklist'} JSON</h2>
              </div>
              <button type="button" onClick={onClose} aria-label="Close quick import" className="button button--ghost button--icon min-h-10 min-w-10"><X className="h-4 w-4" aria-hidden="true" /></button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {/* Drag & Drop + Select File */}
              <div
                onDragOver={(e: DragEvent) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e: DragEvent) => { e.preventDefault(); setDragging(false); void loadFile(e.dataTransfer.files?.[0]); }}
                onClick={() => fileRef.current?.click()}
                role="button" tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileRef.current?.click(); } }}
                className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed p-4 text-center"
                style={{ borderColor: dragging ? 'var(--oled-accent)' : 'var(--oled-hover-border)', backgroundColor: dragging ? 'rgba(var(--oled-accent-rgb), 0.1)' : 'var(--oled-surface)' }}
              >
                <Upload className="accent-main h-5 w-5" aria-hidden="true" />
                <span className="text-xs font-semibold">Drop a .json file here or tap to browse</span>
                <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => void loadFile(e.target.files?.[0])} />
              </div>

              {/* Paste JSON + Copy Format / AI Prompt */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="quick-import-area" className="text-xs font-semibold uppercase tracking-wider">Or Paste JSON</label>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => void handleCopy('format', isReader ? BOOK_FORMAT : STUDY_FORMAT, 'JSON format')} className={`button button--ghost min-h-9 px-2.5 py-1 text-[11px] ${copied === 'format' ? 'ring-2 ring-[var(--oled-accent)]' : ''}`}>
                      {copied === 'format' ? <Check className="accent-main h-3 w-3" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}<span>{copied === 'format' ? 'Copied ✓' : 'Copy Format'}</span>
                    </button>
                    <button type="button" onClick={() => void handleCopy('prompt', PROMPT_TMPL(isReader), 'AI prompt')} className="button min-h-9 px-2.5 py-1 text-[11px]" style={{ boxShadow: 'none' }}>
                      {copied === 'prompt' ? <Check className="h-3 w-3" aria-hidden="true" /> : <Sparkles className="h-3 w-3" aria-hidden="true" />}<span>{copied === 'prompt' ? 'Prompt Copied ✓' : 'AI Prompt'}</span>
                    </button>
                  </div>
                </div>
                <textarea id="quick-import-area" rows={6} value={rawJson} onChange={(e) => { setRawJson(e.target.value); setError(''); }} placeholder={isReader ? BOOK_FORMAT : STUDY_FORMAT} spellCheck={false} className="input code resize-y text-xs" />
              </div>

              {preview?.ok && (
                <div className="rounded-lg border px-3.5 py-2.5 text-xs font-semibold" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                  <span className="accent-main">Ready: </span><span className="heading-ink">{preview.label}</span>
                </div>
              )}

              {(error || (preview && !preview.ok)) && (
                <div role="alert" className="accent-gold flex items-start gap-2 rounded-lg border p-2.5 text-xs" style={{ borderColor: 'var(--oled-gold)', backgroundColor: 'var(--oled-surface)' }}>
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span>{error || (preview && !preview.ok ? preview.message : '')}</span>
                </div>
              )}
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2 border-t px-5 py-3.5" style={BORDER}>
              <button type="button" onClick={onClose} className="button button--ghost min-h-10 text-xs">Cancel</button>
              <button type="button" onClick={handleImport} className="button min-h-10 text-xs"><Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" /><span>Import &amp; Create</span></button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
