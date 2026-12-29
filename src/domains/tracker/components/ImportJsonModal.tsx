/**
 * Modal for validating and bulk-importing tasks from JSON text.
 * Accepts a single task object, an array of tasks, or a `{ tasks: [...] }` envelope.
 */

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, FileJson, Upload, X } from 'lucide-react';
import { parseBulkTasksJson } from '../core/schema';
import type { ParseResult, TaskItem, ValidationIssue } from '../core/types';

interface ImportJsonModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onImport: (rawJson: string) => ParseResult<TaskItem[]>;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

const SAMPLE_JSON = JSON.stringify(
  [
    {
      title: 'React Performance Playlist',
      category: 'playlist',
      priority: 'high',
      resources: [{ label: 'Course Docs', url: 'https://react.dev', type: 'docs' }],
      subtasks: [
        { title: 'Memoization basics', estimatedMinutes: 30, url: 'https://react.dev' },
        { title: 'Profiling renders', estimatedMinutes: 45 },
      ],
    },
  ],
  null,
  2,
);

export function ImportJsonModal({ isOpen, onClose, onImport }: ImportJsonModalProps) {
  const [rawJson, setRawJson] = useState('');
  const [errors, setErrors] = useState<readonly ValidationIssue[]>([]);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleClose = () => { setErrors([]); onClose(); };

  const handleValidateAndImport = () => {
    const check = parseBulkTasksJson(rawJson);
    if (!check.ok) { setErrors(check.errors); return; }
    const result = onImport(rawJson);
    if (!result.ok) { setErrors(result.errors); return; }
    setRawJson('');
    setErrors([]);
    onClose();
  };

  const transition = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={transition}
          onClick={handleClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
          style={{ backgroundColor: 'var(--oled-backdrop)' }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="import-json-title"
            initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 6, scale: 0.98 }}
            transition={transition}
            onClick={(e) => e.stopPropagation()}
            className="card flex max-h-[90vh] w-full max-w-2xl flex-col p-0"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 border-b px-6 py-4" style={BORDER}>
              <div className="flex items-center gap-2.5">
                <FileJson className="accent-blue h-5 w-5" aria-hidden="true" />
                <h2 id="import-json-title" className="text-xl font-semibold">Import JSON Tasks</h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close import modal"
                className="button button--ghost button--icon"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="json-import-textarea" className="text-xs font-semibold uppercase tracking-wider">
                  Paste single task object or array of tasks
                </label>
                <button
                  type="button"
                  onClick={() => { setRawJson(SAMPLE_JSON); setErrors([]); }}
                  className="button button--ghost px-2.5 py-1 text-xs"
                >
                  Load Sample
                </button>
              </div>

              <textarea
                id="json-import-textarea"
                value={rawJson}
                onChange={(e) => { setRawJson(e.target.value); if (errors.length) setErrors([]); }}
                placeholder={SAMPLE_JSON}
                rows={11}
                spellCheck={false}
                className="input code resize-y text-xs leading-relaxed sm:text-sm"
              />

              {errors.length > 0 && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border p-3.5"
                  style={{ borderColor: 'var(--oled-gold)', backgroundColor: 'var(--oled-surface)' }}
                >
                  <div className="accent-gold flex items-center gap-2 text-sm font-semibold">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Validation Failed ({errors.length})</span>
                  </div>
                  <ul className="accent-gold mt-2 list-disc space-y-1 pl-5 text-xs">
                    {errors.map((err, idx) => (
                      <li key={`${err.path}-${idx}`}>
                        <span className="font-mono font-semibold">{err.path}</span>: {err.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-end gap-3 border-t px-6 py-4" style={BORDER}>
              <button type="button" onClick={handleClose} className="button button--ghost text-sm">Cancel</button>
              <button type="button" onClick={handleValidateAndImport} className="button text-sm">
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>Validate &amp; Import</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
