/**
 * Upgraded JSON Subtask & Flat 1-Level Sections Import Modal.
 * Supports Sections Only, Subtasks Only, or Both with Copy Format / Copy AI Prompt
 * (1.8s highlight + toast), Append vs. Replace mode, and live counts/duration preview.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, Check, Copy, ListPlus, Plus, Sparkles, X } from 'lucide-react';
import { copyToClipboard } from '../clipboard';
import { formatDuration } from '../metrics';
import { parseSubtasksAndSectionsJson } from '../schema';
import { countSections, flattenSectionSubtasks } from '../sectionUtils';
import { useTrackerStore } from '../store';
import type { Subtask, SubtaskSection, TaskItem, TimeFormat, ValidationIssue } from '../types';
import { IMPORT_AI_PROMPTS, IMPORT_FORMAT_EXAMPLES, type JsonImportKind } from './subtaskImportTemplates';

interface SubtaskJsonImportModalProps {
  readonly task: TaskItem | null;
  readonly timeFormat: TimeFormat;
  readonly onClose: () => void;
  readonly onImportBundle?: (taskId: string, subtasks: readonly Subtask[], sections: readonly SubtaskSection[], mode: 'append' | 'replace') => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const KINDS: readonly { readonly id: JsonImportKind; readonly label: string }[] = [
  { id: 'both', label: 'Both' }, { id: 'sections', label: 'Sections' }, { id: 'subtasks', label: 'Subtasks' },
];

export function SubtaskJsonImportModal({ task, timeFormat, onClose, onImportBundle }: SubtaskJsonImportModalProps) {
  const showToast = useTrackerStore((s) => s.showToast);
  const storeImportBundle = useTrackerStore((s) => s.importSubtaskBundle);
  const [importKind, setImportKind] = useState<JsonImportKind>('both');
  const [rawJson, setRawJson] = useState('');
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [copiedKey, setCopiedKey] = useState<'format' | 'prompt' | null>(null);
  const [submittedErrors, setSubmittedErrors] = useState<readonly ValidationIssue[]>([]);
  const reduceMotion = useReducedMotion();
  const onCloseRef = useRef(onClose); onCloseRef.current = onClose;
  const taskId = task?.id ?? null;

  useEffect(() => {
    if (!taskId) return;
    setRawJson(''); setImportKind('both'); setImportMode('append'); setCopiedKey(null); setSubmittedErrors([]);
  }, [taskId]);

  useEffect(() => {
    if (!taskId) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [taskId]);

  const handleCopy = async (key: 'format' | 'prompt', text: string, label: string) => {
    const ok = await copyToClipboard(text, label, (msg, tone) => showToast(msg, { tone }));
    if (ok) { setCopiedKey(key); window.setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 1800); }
  };

  const preview = useMemo(() => {
    if (!rawJson.trim()) return null;
    const res = parseSubtasksAndSectionsJson(rawJson);
    if (!res.ok) return { ok: false as const, errors: res.errors };
    const allSubs = [...res.data.subtasks, ...flattenSectionSubtasks(res.data.sections)];
    return {
      ok: true as const,
      subtaskCount: allSubs.length,
      sectionCount: countSections(res.data.sections),
      totalMinutes: allSubs.reduce((sum, s) => sum + s.estimatedMinutes, 0),
    };
  }, [rawJson]);

  const handleSubmit = () => {
    if (!task) return;
    const res = parseSubtasksAndSectionsJson(rawJson);
    if (!res.ok) { setSubmittedErrors(res.errors); return; }
    (onImportBundle ?? storeImportBundle)(task.id, res.data.subtasks, res.data.sections, importMode);
    onClose();
  };

  const transition = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };
  const activeErrors = submittedErrors.length > 0 ? submittedErrors : preview && !preview.ok ? preview.errors : [];

  return (
    <AnimatePresence>
      {task && (
        <motion.div initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }} transition={transition} onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs" style={{ backgroundColor: 'var(--oled-backdrop)' }}>
          <motion.div role="dialog" aria-modal="true" aria-labelledby="subtask-json-import-title" onClick={(e) => e.stopPropagation()} initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduceMotion ? undefined : { opacity: 0, y: 6, scale: 0.98 }} transition={transition} className="card card--flush flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden">
            <div className="flex shrink-0 items-center justify-between gap-3 border-b px-6 py-4" style={BORDER}>
              <div className="min-w-0">
                <div className="flex items-center gap-2"><ListPlus className="accent-main h-5 w-5 shrink-0" aria-hidden="true" /><h2 id="subtask-json-import-title" className="truncate text-lg font-semibold">Import Sections &amp; Subtasks (JSON)</h2></div>
                <p className="mt-0.5 truncate text-xs opacity-75">Target: <span className="heading-ink font-medium">{task.title}</span></p>
              </div>
              <button type="button" onClick={onClose} aria-label="Close JSON subtask import modal" className="button button--ghost button--icon"><X className="h-4 w-4" aria-hidden="true" /></button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div className="space-y-2 rounded-lg border p-3" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div role="group" aria-label="JSON import type" className="flex gap-1 rounded-lg border p-0.5" style={{ ...BORDER, backgroundColor: 'var(--oled-black)' }}>
                    {KINDS.map((k) => (
                      <button key={k.id} type="button" onClick={() => setImportKind(k.id)} aria-pressed={importKind === k.id} className={`rounded-md px-2.5 py-1 text-xs font-semibold ${importKind === k.id ? 'button px-2.5 py-1' : 'cursor-pointer opacity-75 hover:opacity-100'}`} style={importKind === k.id ? { boxShadow: 'none' } : undefined}>{k.label}</button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button type="button" onClick={() => void handleCopy('format', IMPORT_FORMAT_EXAMPLES[importKind], `${importKind} JSON format`)} className={`button button--ghost px-2.5 py-1 text-xs ${copiedKey === 'format' ? 'ring-2 ring-[var(--oled-accent)]' : ''}`} style={copiedKey === 'format' ? { borderColor: 'var(--oled-accent)' } : undefined}>
                      {copiedKey === 'format' ? <Check className="accent-main h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                      <span>{copiedKey === 'format' ? 'Copied ✓' : 'Copy Format'}</span>
                    </button>
                    <button type="button" onClick={() => void handleCopy('prompt', IMPORT_AI_PROMPTS[importKind], `${importKind} AI prompt`)} className={`button px-2.5 py-1 text-xs ${copiedKey === 'prompt' ? 'ring-2 ring-[var(--oled-focus)]' : ''}`} style={{ boxShadow: 'none' }}>
                      {copiedKey === 'prompt' ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
                      <span>{copiedKey === 'prompt' ? 'Prompt Copied ✓' : 'Copy AI Prompt'}</span>
                    </button>
                  </div>
                </div>
                <pre className="code max-h-36 overflow-auto rounded-md p-2.5 text-[11px] leading-relaxed">{IMPORT_FORMAT_EXAMPLES[importKind]}</pre>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="subtask-bundle-textarea" className="text-xs font-semibold uppercase tracking-wider">Paste JSON Payload</label>
                <div role="group" aria-label="Import mode" className="flex gap-1 rounded-lg border p-0.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                  <button type="button" onClick={() => setImportMode('append')} aria-pressed={importMode === 'append'} className={`rounded-md px-2.5 py-1 text-xs font-semibold ${importMode === 'append' ? 'button px-2.5 py-1' : 'cursor-pointer opacity-75'}`} style={importMode === 'append' ? { boxShadow: 'none' } : undefined}>Append to current</button>
                  <button type="button" onClick={() => setImportMode('replace')} aria-pressed={importMode === 'replace'} className={`rounded-md px-2.5 py-1 text-xs font-semibold ${importMode === 'replace' ? 'button px-2.5 py-1' : 'cursor-pointer opacity-75'}`} style={importMode === 'replace' ? { boxShadow: 'none' } : undefined}>Replace subtasks</button>
                </div>
              </div>

              <textarea id="subtask-bundle-textarea" value={rawJson} onChange={(e) => { setRawJson(e.target.value); if (submittedErrors.length) setSubmittedErrors([]); }} placeholder={IMPORT_FORMAT_EXAMPLES[importKind]} rows={7} spellCheck={false} className="input code resize-y text-xs leading-relaxed" />

              {preview?.ok && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                  <span className="accent-main">{preview.sectionCount} {preview.sectionCount === 1 ? 'section' : 'sections'}, {preview.subtaskCount} {preview.subtaskCount === 1 ? 'subtask' : 'subtasks'} ready</span>
                  <span className="heading-ink">Total: {formatDuration(preview.totalMinutes, timeFormat)}</span>
                </div>
              )}

              {activeErrors.length > 0 && (
                <div role="alert" className="rounded-lg border p-3" style={{ borderColor: 'var(--oled-gold)', backgroundColor: 'var(--oled-surface)' }}>
                  <div className="accent-gold flex items-center gap-2 text-xs font-semibold"><AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" /><span>Validation Error</span></div>
                  <ul className="accent-gold mt-1.5 list-disc space-y-0.5 pl-5 text-xs">{activeErrors.map((err, i) => <li key={`${err.path}-${i}`}><span className="font-mono font-semibold">{err.path}</span>: {err.message}</li>)}</ul>
                </div>
              )}
            </div>

            <div className="flex shrink-0 items-center justify-end gap-2.5 border-t px-6 py-4" style={BORDER}>
              <button type="button" onClick={onClose} className="button button--ghost text-xs">Cancel</button>
              <button type="button" onClick={handleSubmit} className="button text-xs"><Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" /><span>{importMode === 'replace' ? 'Replace & Import' : 'Append & Import'}</span></button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
