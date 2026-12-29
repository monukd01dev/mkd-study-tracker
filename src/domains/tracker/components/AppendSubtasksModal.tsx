/**
 * Compact modal for appending JSON-defined subtasks to a specific existing task.
 * Displays live count and base-60/decimal total duration preview before appending.
 */

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, ListPlus, Plus, X } from 'lucide-react';
import { formatDuration } from '../insights/metrics';
import { parseSubtasksJson } from '../core/schema';
import type { Subtask, TaskItem, TimeFormat, ValidationIssue } from '../core/types';

interface AppendSubtasksModalProps {
  readonly task: TaskItem | null;
  readonly timeFormat: TimeFormat;
  readonly onClose: () => void;
  readonly onAppend: (taskId: string, subtasks: readonly Subtask[]) => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

const SAMPLE_SUBTASKS = JSON.stringify(
  [
    { title: 'Consistent hashing', durationMinutes: 45, url: 'https://youtube.com' },
    { title: 'Rate limiting deep dive', hours: 1.25 },
  ],
  null,
  2,
);

export function AppendSubtasksModal({ task, timeFormat, onClose, onAppend }: AppendSubtasksModalProps) {
  const [rawJson, setRawJson] = useState('');
  const [submittedErrors, setSubmittedErrors] = useState<readonly ValidationIssue[]>([]);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!task) return;
    setRawJson('');
    setSubmittedErrors([]);
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [task, onClose]);

  const preview = useMemo(() => {
    if (!rawJson.trim()) return null;
    const res = parseSubtasksJson(rawJson);
    if (!res.ok) return { ok: false as const, errors: res.errors };
    const totalMinutes = res.data.reduce((sum, s) => sum + s.estimatedMinutes, 0);
    return { ok: true as const, count: res.data.length, totalMinutes, data: res.data };
  }, [rawJson]);

  const handleAppend = () => {
    if (!task) return;
    const res = parseSubtasksJson(rawJson);
    if (!res.ok) { setSubmittedErrors(res.errors); return; }
    onAppend(task.id, res.data);
    onClose();
  };

  const transition = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };
  const activeErrors = submittedErrors.length > 0 ? submittedErrors : preview && !preview.ok ? preview.errors : [];

  return (
    <AnimatePresence>
      {task && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={transition} onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs" style={{ backgroundColor: 'var(--oled-backdrop)' }}
        >
          <motion.div
            role="dialog" aria-modal="true" aria-labelledby="append-subtasks-title"
            onClick={(e) => e.stopPropagation()}
            initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduceMotion ? undefined : { opacity: 0, y: 6, scale: 0.98 }}
            transition={transition} className="card flex max-h-[90vh] w-full max-w-xl flex-col p-0"
          >
            <div className="flex items-center justify-between gap-3 border-b px-6 py-4" style={BORDER}>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <ListPlus className="accent-main h-5 w-5 shrink-0" aria-hidden="true" />
                  <h2 id="append-subtasks-title" className="truncate text-lg font-semibold">Add Subtasks (JSON)</h2>
                </div>
                <p className="mt-0.5 truncate text-xs">Appending to: <span className="heading-ink font-medium">{task.title}</span></p>
              </div>
              <button type="button" onClick={onClose} aria-label="Close append subtasks modal" className="button button--ghost button--icon">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="mb-2 flex items-center justify-between gap-2">
                <label htmlFor="append-subtasks-textarea" className="text-xs font-semibold uppercase tracking-wider">
                  Subtask object or array (`durationMinutes` or `hours`)
                </label>
                <button
                  type="button"
                  onClick={() => { setRawJson(SAMPLE_SUBTASKS); setSubmittedErrors([]); }}
                  className="button button--ghost px-2.5 py-1 text-xs"
                >
                  Load Sample
                </button>
              </div>

              <textarea
                id="append-subtasks-textarea"
                value={rawJson}
                onChange={(e) => { setRawJson(e.target.value); if (submittedErrors.length) setSubmittedErrors([]); }}
                placeholder={SAMPLE_SUBTASKS}
                rows={8}
                spellCheck={false}
                className="input code resize-y text-xs leading-relaxed sm:text-sm"
              />

              {preview?.ok && (
                <div className="mt-3 flex items-center justify-between rounded-lg border px-3.5 py-2.5 text-xs font-semibold" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                  <span className="accent-main">{preview.count} {preview.count === 1 ? 'subtask' : 'subtasks'} ready</span>
                  <span className="heading-ink">Total: {formatDuration(preview.totalMinutes, timeFormat)}</span>
                </div>
              )}

              {activeErrors.length > 0 && (
                <div role="alert" className="mt-3 rounded-lg border p-3" style={{ borderColor: 'var(--oled-gold)', backgroundColor: 'var(--oled-surface)' }}>
                  <div className="accent-gold flex items-center gap-2 text-xs font-semibold">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Validation Error</span>
                  </div>
                  <ul className="accent-gold mt-1.5 list-disc space-y-0.5 pl-5 text-xs">
                    {activeErrors.map((err, i) => (
                      <li key={`${err.path}-${i}`}><span className="font-mono font-semibold">{err.path}</span>: {err.message}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 border-t px-6 py-4" style={BORDER}>
              <button type="button" onClick={onClose} className="button button--ghost text-sm">Cancel</button>
              <button type="button" onClick={handleAppend} className="button text-sm">
                <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                <span>Append Subtasks</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

