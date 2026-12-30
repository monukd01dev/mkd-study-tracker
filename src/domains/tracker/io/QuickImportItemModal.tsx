/**
 * Unified mobile-first JSON Quick-Create modal (Drop / Select File / Paste JSON).
 * Context-aware for Task, Checklist, and Book JSON formats via defaultKind + switch.
 */

import { type DragEvent, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, Check, Copy, FileJson, Plus, Sparkles, Upload, X } from 'lucide-react';
import { copyToClipboard } from '../core/clipboard';
import { getActiveAppMode } from '../core/profiles';
import { getProfileName, resolveTargetProfileId } from '../state/profileGuards';
import { useTrackerStore } from '../state/store';
import { QUICK_IMPORT_COPY, QUICK_IMPORT_FORMATS, QUICK_IMPORT_PROMPTS, type QuickImportKind } from './quickImportTemplates';
import { materializeSharedItem, parseSharedItemJson, summarizeSharePack } from './shareItemSchema';

interface QuickImportItemModalProps {
  readonly isOpen: boolean;
  readonly defaultKind?: QuickImportKind;
  readonly onClose: () => void;
  readonly onImported?: (kind: 'task' | 'book' | 'checklist') => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function QuickImportItemModal({ isOpen, defaultKind = 'task', onClose, onImported }: QuickImportItemModalProps) {
  const profiles = useTrackerStore((s) => s.profiles);
  const activeProfileIds = useTrackerStore((s) => s.activeProfileIds);
  const addTask = useTrackerStore((s) => s.addTask);
  const addChecklist = useTrackerStore((s) => s.addChecklist);
  const showToast = useTrackerStore((s) => s.showToast);
  const reduceMotion = useReducedMotion();
  const fileRef = useRef<HTMLInputElement>(null);

  const appMode = getActiveAppMode(profiles, activeProfileIds);
  const isReader = appMode === 'reader';
  const [kind, setKind] = useState<QuickImportKind>(defaultKind);
  const [rawJson, setRawJson] = useState('');
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState<'format' | 'prompt' | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setKind(defaultKind); setRawJson(''); setError(''); setCopied(null); setDragging(false);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isOpen, defaultKind, onClose]);

  const activeTemplateKey = isReader ? 'book' : kind;
  const formatText = QUICK_IMPORT_FORMATS[activeTemplateKey];
  const promptText = QUICK_IMPORT_PROMPTS[activeTemplateKey];
  const heading = isReader ? QUICK_IMPORT_COPY.titleBook : kind === 'checklist' ? QUICK_IMPORT_COPY.titleChecklist : QUICK_IMPORT_COPY.titleTask;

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
    try { setRawJson(await file.text()); setError(''); } catch { setError(QUICK_IMPORT_COPY.readFileError); }
  };

  const handleCopy = async (key: 'format' | 'prompt', text: string, label: string) => {
    const ok = await copyToClipboard(text, label, (msg, tone) => showToast(msg, { tone }));
    if (ok) { setCopied(key); window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 1800); }
  };

  const handleImport = () => {
    if (!preview?.ok) {
      const msg = preview && !preview.ok ? preview.message : QUICK_IMPORT_COPY.emptyError;
      setError(msg); showToast(msg, { tone: 'warning' }); return;
    }
    const targetId = resolveTargetProfileId(profiles, activeProfileIds, undefined, appMode);
    if (!targetId) { setError(QUICK_IMPORT_COPY.noProfileError); return; }
    const pName = getProfileName(profiles, targetId);
    const materialized = materializeSharedItem(preview.pack, targetId);

    if (materialized.packType === 'checklist-share') {
      const created = addChecklist({ title: materialized.item.title, tag: materialized.item.tag, note: materialized.item.note, sections: materialized.item.sections, items: materialized.item.items, timelineOrder: materialized.item.timelineOrder, profileId: targetId });
      if (!created) { setError(QUICK_IMPORT_COPY.noStudyProfileError); return; }
      const msg = defaultKind === 'task' ? QUICK_IMPORT_COPY.movedToChecklistsHint : `${QUICK_IMPORT_COPY.importedChecklist}: "${created.title}"`;
      showToast(msg, { profileName: pName, mode: 'study', tone: defaultKind === 'task' ? 'info' : 'success' });
      onImported?.('checklist');
    } else {
      const res = addTask(materialized.item);
      if (!res.ok) { setError(res.errors.map((e) => e.message).join(' • ')); return; }
      const isBook = materialized.packType === 'book-share';
      const mismatchToTask = !isBook && defaultKind === 'checklist';
      const msg = isBook ? `${QUICK_IMPORT_COPY.importedBook}: "${res.data.title}"` : mismatchToTask ? QUICK_IMPORT_COPY.movedToTasksHint : `${QUICK_IMPORT_COPY.importedTask}: "${res.data.title}"`;
      showToast(msg, { profileName: pName, mode: appMode, tone: mismatchToTask ? 'info' : 'success' });
      onImported?.(isBook ? 'book' : 'task');
    }
    onClose();
  };

  const anim = reduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }} transition={anim} onClick={onClose} className="fixed inset-0 z-50 flex items-end justify-center p-0 backdrop-blur-xs sm:items-center sm:p-4" style={{ backgroundColor: 'var(--oled-backdrop)' }}>
          <motion.div role="dialog" aria-modal="true" aria-label={QUICK_IMPORT_COPY.modalAria} onClick={(e) => e.stopPropagation()} initial={reduceMotion ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: 16 }} transition={anim} className="card card--flush flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-b-none rounded-t-2xl sm:rounded-xl">
            <div className="flex shrink-0 items-center justify-between gap-3 border-b px-5 py-4" style={BORDER}>
              <div className="flex min-w-0 items-center gap-2"><FileJson className="accent-main h-5 w-5 shrink-0" aria-hidden="true" /><h2 className="truncate text-base font-semibold">{heading}</h2></div>
              <button type="button" onClick={onClose} aria-label="Close quick import" className="button button--ghost button--icon min-h-10 min-w-10"><X className="h-4 w-4" aria-hidden="true" /></button>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {!isReader && (
                <div role="group" aria-label={QUICK_IMPORT_COPY.kindGroupAria} className="grid grid-cols-2 gap-1.5 rounded-xl border p-1" style={{ ...BORDER, backgroundColor: 'var(--bg-mist)' }}>
                  <button type="button" aria-pressed={kind === 'task'} onClick={() => setKind('task')} className={`min-h-9 rounded-lg text-xs font-semibold ${kind === 'task' ? 'button' : 'button button--ghost border-transparent'}`} style={kind === 'task' ? { boxShadow: 'none' } : undefined}>{QUICK_IMPORT_COPY.taskLabel}</button>
                  <button type="button" aria-pressed={kind === 'checklist'} onClick={() => setKind('checklist')} className={`min-h-9 rounded-lg text-xs font-semibold ${kind === 'checklist' ? 'button' : 'button button--ghost border-transparent'}`} style={kind === 'checklist' ? { boxShadow: 'none' } : undefined}>{QUICK_IMPORT_COPY.checklistLabel}</button>
                </div>
              )}
              <div onDragOver={(e: DragEvent) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e: DragEvent) => { e.preventDefault(); setDragging(false); void loadFile(e.dataTransfer.files?.[0]); }} onClick={() => fileRef.current?.click()} role="button" tabIndex={0} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileRef.current?.click(); } }} className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed p-4 text-center" style={{ borderColor: dragging ? 'var(--oled-accent)' : 'var(--oled-hover-border)', backgroundColor: dragging ? 'rgba(var(--oled-accent-rgb), 0.1)' : 'var(--oled-surface)' }}>
                <Upload className="accent-main h-5 w-5" aria-hidden="true" /><span className="text-xs font-semibold">{QUICK_IMPORT_COPY.dropHint}</span>
                <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => void loadFile(e.target.files?.[0])} />
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="quick-import-area" className="text-xs font-semibold uppercase tracking-wider">{QUICK_IMPORT_COPY.pasteLabel}</label>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => void handleCopy('format', formatText, `${activeTemplateKey} JSON format`)} className={`button button--ghost min-h-9 px-2.5 py-1 text-[11px] ${copied === 'format' ? 'ring-2 ring-[var(--oled-accent)]' : ''}`}>{copied === 'format' ? <Check className="accent-main h-3 w-3" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}<span>{copied === 'format' ? QUICK_IMPORT_COPY.copiedFormat : QUICK_IMPORT_COPY.copyFormat}</span></button>
                    <button type="button" onClick={() => void handleCopy('prompt', promptText, `${activeTemplateKey} AI prompt`)} className="button min-h-9 px-2.5 py-1 text-[11px]" style={{ boxShadow: 'none' }}>{copied === 'prompt' ? <Check className="h-3 w-3" aria-hidden="true" /> : <Sparkles className="h-3 w-3" aria-hidden="true" />}<span>{copied === 'prompt' ? QUICK_IMPORT_COPY.copiedPrompt : QUICK_IMPORT_COPY.aiPrompt}</span></button>
                  </div>
                </div>
                <textarea id="quick-import-area" rows={6} value={rawJson} onChange={(e) => { setRawJson(e.target.value); setError(''); }} placeholder={formatText} spellCheck={false} className="input code resize-y text-xs" />
              </div>
              {preview?.ok && <div className="rounded-lg border px-3.5 py-2.5 text-xs font-semibold" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}><span className="accent-main">Ready: </span><span className="heading-ink">{preview.label}</span></div>}
              {(error || (preview && !preview.ok)) && <div role="alert" className="accent-gold flex items-start gap-2 rounded-lg border p-2.5 text-xs" style={{ borderColor: 'var(--oled-gold)', backgroundColor: 'var(--oled-surface)' }}><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span>{error || (preview && !preview.ok ? preview.message : '')}</span></div>}
            </div>
            <div className="flex shrink-0 items-center justify-end gap-2 border-t px-5 py-3.5" style={BORDER}>
              <button type="button" onClick={onClose} className="button button--ghost min-h-10 text-xs">{QUICK_IMPORT_COPY.cancelButton}</button>
              <button type="button" onClick={handleImport} className="button min-h-10 text-xs"><Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" /><span>{QUICK_IMPORT_COPY.importButton}</span></button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
