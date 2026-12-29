/**
 * Mutually exclusive Add Section bar and Import JSON drawer for SubtaskEditorList.
 * Supports top/bottom section origin, explicit × close button, live preview,
 * Copy Format / AI Prompt (1.8s highlight + toast), and smooth AnimatePresence.
 */

import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Copy, Sparkles, X } from 'lucide-react';
import { copyToClipboard } from '../core/clipboard';
import { formatDuration } from '../insights/metrics';
import { parseSubtasksAndSectionsJson } from '../core/schema';
import { countSections, flattenSectionSubtasks } from '../sections/sectionUtils';
import { useTrackerStore } from '../state/store';
import type { SubtaskSection } from '../core/types';
import { IMPORT_AI_PROMPTS, IMPORT_FORMAT_EXAMPLES, type JsonImportKind } from './subtaskImportTemplates';
import type { SubDraft } from './taskDrafts';

export type EditorPane =
  | null
  | { readonly kind: 'import-json' }
  | { readonly kind: 'add-section'; readonly origin: 'top' | 'bottom' }
  | { readonly kind: 'add-subtask'; readonly sectionId: string };

interface AddSectionBarProps {
  readonly open: boolean;
  readonly origin: 'top' | 'bottom';
  readonly onClose: () => void;
  readonly onAddSection: (title: string, origin: 'top' | 'bottom') => void;
}

interface ImportJsonDrawerProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onImportBundle: (drafts: Omit<SubDraft, 'id'>[], sections: SubtaskSection[], mode: 'append' | 'replace') => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const KINDS: readonly { readonly id: JsonImportKind; readonly label: string }[] = [
  { id: 'both', label: 'Both' }, { id: 'sections', label: 'Sections' }, { id: 'subtasks', label: 'Subtasks' },
];
const PLACEHOLDERS: Readonly<Record<JsonImportKind, string>> = {
  both: '{"sections":[{"title":"Module 1","subtasks":[...]}],"subtasks":[...]}',
  sections: '{"sections":[{"title":"Module 1","subtasks":[...]}]}  or  [{"title":"Module 1","subtasks":[...]}]',
  subtasks: '[{"title":"Lecture 1","durationMinutes":35,"url":"https://..."}]',
};

export function AddSectionInlineBar({ open, origin, onClose, onAddSection }: AddSectionBarProps) {
  const reduceMotion = useReducedMotion();
  const [secDraft, setSecDraft] = useState('');
  const anim = reduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const };

  const submit = () => {
    const clean = secDraft.trim();
    if (!clean) return;
    onAddSection(clean, origin);
    setSecDraft('');
    onClose();
  };

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          key={`add-section-${origin}`}
          initial={reduceMotion ? false : { opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={reduceMotion ? undefined : { opacity: 0, height: 0 }}
          transition={anim}
          className="overflow-hidden"
        >
          <div className="grid grid-cols-1 items-center gap-2 rounded-lg border p-3 sm:grid-cols-[1fr_auto]" style={{ ...BORDER, backgroundColor: 'var(--oled-black)' }}>
            <input
              value={secDraft} onChange={(e) => setSecDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } }}
              placeholder={`New section title (${origin === 'top' ? 'added at start' : 'added at end'})`}
              aria-label="New section title" className="input text-sm" autoFocus
            />
            <div className="flex items-center justify-end gap-2">
              <button type="button" onClick={() => { setSecDraft(''); onClose(); }} className="button button--ghost px-3 py-1.5 text-xs">Cancel</button>
              <button type="button" onClick={submit} className="button px-3 py-1.5 text-xs" style={{ boxShadow: 'none' }}>Add Section</button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ImportJsonDrawer({ open, onClose, onImportBundle }: ImportJsonDrawerProps) {
  const showToast = useTrackerStore((s) => s.showToast);
  const timeFormat = useTrackerStore((s) => s.timeFormat);
  const reduceMotion = useReducedMotion();
  const [importKind, setImportKind] = useState<JsonImportKind>('both');
  const [rawJson, setRawJson] = useState('');
  const [jsonError, setJsonError] = useState('');
  const [copied, setCopied] = useState<'format' | 'prompt' | null>(null);
  const anim = reduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const };

  const preview = useMemo(() => {
    if (!rawJson.trim()) return null;
    const res = parseSubtasksAndSectionsJson(rawJson);
    if (!res.ok) return { ok: false as const, error: res.errors.map((e) => `${e.path}: ${e.message}`).join(' • ') };
    const sectionSubs = flattenSectionSubtasks(res.data.sections);
    const totalMinutes = [...res.data.subtasks, ...sectionSubs].reduce((sum, s) => sum + s.estimatedMinutes, 0);
    return { ok: true as const, sections: countSections(res.data.sections), subtasks: res.data.subtasks.length + sectionSubs.length, totalMinutes };
  }, [rawJson]);

  const handleCopy = async (key: 'format' | 'prompt', text: string, label: string) => {
    const ok = await copyToClipboard(text, label, (msg, tone) => showToast(msg, { tone }));
    if (ok) { setCopied(key); window.setTimeout(() => setCopied((c) => (c === key ? null : c)), 1800); }
  };

  const handleImport = (mode: 'append' | 'replace') => {
    const parsed = parseSubtasksAndSectionsJson(rawJson);
    if (!parsed.ok) { setJsonError(parsed.errors.map((e) => `${e.path}: ${e.message}`).join(' • ')); return; }
    const drafts: Omit<SubDraft, 'id'>[] = parsed.data.subtasks.map((s) => ({
      origId: s.id, title: s.title, minutes: s.estimatedMinutes > 0 ? String(s.estimatedMinutes) : '',
      url: s.url ?? '', completed: s.completed, completedAt: s.completedAt, needsRevision: s.needsRevision,
      sessionMinutes: s.sessionMinutes, revisionCount: s.revisionCount, revisedAt: s.revisedAt, notes: s.notes,
    }));
    onImportBundle(drafts, [...parsed.data.sections], mode);
    setRawJson(''); setJsonError(''); onClose();
  };

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          key="import-json-drawer"
          initial={reduceMotion ? false : { opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={reduceMotion ? undefined : { opacity: 0, height: 0 }}
          transition={anim}
          className="overflow-hidden"
        >
          <div className="space-y-2.5 rounded-lg border p-3" style={{ ...BORDER, backgroundColor: 'var(--oled-black)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div role="group" aria-label="JSON import type" className="flex gap-1 rounded-lg border p-0.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                {KINDS.map((k) => (
                  <button key={k.id} type="button" onClick={() => setImportKind(k.id)} aria-pressed={importKind === k.id} className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${importKind === k.id ? 'button px-2.5 py-1' : 'cursor-pointer opacity-75 hover:opacity-100'}`} style={importKind === k.id ? { boxShadow: 'none' } : undefined}>{k.label}</button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => void handleCopy('format', IMPORT_FORMAT_EXAMPLES[importKind], `${importKind} JSON format`)} className={`button button--ghost px-2 py-1 text-[11px] ${copied === 'format' ? 'ring-2 ring-[var(--oled-accent)]' : ''}`}>
                  {copied === 'format' ? <Check className="accent-main h-3 w-3" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
                  <span>{copied === 'format' ? 'Copied ✓' : 'Copy Format'}</span>
                </button>
                <button type="button" onClick={() => void handleCopy('prompt', IMPORT_AI_PROMPTS[importKind], `${importKind} AI prompt`)} className="button px-2 py-1 text-[11px]" style={{ boxShadow: 'none' }}>
                  {copied === 'prompt' ? <Check className="h-3 w-3" aria-hidden="true" /> : <Sparkles className="h-3 w-3" aria-hidden="true" />}
                  <span>{copied === 'prompt' ? 'Prompt Copied ✓' : 'Copy AI Prompt'}</span>
                </button>
                <button type="button" onClick={onClose} aria-label="Close Import JSON panel" className="button button--ghost button--icon shrink-0"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>
              </div>
            </div>
            <textarea rows={5} value={rawJson} onChange={(e) => { setRawJson(e.target.value); setJsonError(''); }} placeholder={PLACEHOLDERS[importKind]} aria-label="Subtasks and sections JSON payload" spellCheck={false} className="input code resize-y text-xs" autoFocus />
            {preview?.ok && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-1.5 text-[11px] font-semibold" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                <span className="accent-main">{preview.sections} {preview.sections === 1 ? 'section' : 'sections'}, {preview.subtasks} {preview.subtasks === 1 ? 'subtask' : 'subtasks'} ready</span>
                <span className="heading-ink">{formatDuration(preview.totalMinutes, timeFormat)}</span>
              </div>
            )}
            {(jsonError || (preview && !preview.ok)) && <p role="alert" className="accent-gold text-xs font-medium">{jsonError || (preview && !preview.ok ? preview.error : '')}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => handleImport('replace')} className="button button--ghost px-2.5 py-1 text-xs">Replace</button>
              <button type="button" onClick={() => handleImport('append')} className="button px-2.5 py-1 text-xs" style={{ boxShadow: 'none' }}>Append</button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
