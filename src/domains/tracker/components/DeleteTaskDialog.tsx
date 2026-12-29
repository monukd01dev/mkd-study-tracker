/**
 * Accessible 2-step delete confirmation dialog preventing accidental deletions.
 * Step 1 confirms intent; Step 2 requires explicit final confirmation.
 */

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import type { TaskItem } from '../core/types';

interface DeleteTaskDialogProps {
  readonly task: TaskItem | null;
  readonly permanent?: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: (taskId: string) => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function DeleteTaskDialog({ task, permanent = false, onCancel, onConfirm }: DeleteTaskDialogProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!task) return;
    setStep(1);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [task, onCancel]);

  const transition = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <AnimatePresence>
      {task && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={transition} onClick={onCancel}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs" style={{ backgroundColor: 'var(--oled-backdrop)' }}
        >
          <motion.div
            role="alertdialog" aria-modal="true" aria-labelledby="delete-dialog-title"
            onClick={(e) => e.stopPropagation()}
            initial={reduceMotion ? false : { opacity: 0, scale: 0.97, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, scale: 0.97, y: 6 }}
            transition={transition} className="card w-full max-w-md space-y-4 p-0"
          >
            <div className="flex items-center justify-between gap-2 border-b px-5 py-4" style={BORDER}>
              <div className="flex items-center gap-2">
                <AlertTriangle className="accent-gold h-5 w-5 shrink-0" aria-hidden="true" />
                <h2 id="delete-dialog-title" className="text-base font-semibold">
                  {step === 1 ? (permanent ? 'Step 1 of 2: Delete Forever?' : 'Step 1 of 2: Move to Bin?') : 'Step 2 of 2: Confirm Delete'}
                </h2>
              </div>
              <button type="button" onClick={onCancel} aria-label="Cancel delete" className="button button--ghost button--icon">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2 px-5 text-sm">
              <p className="heading-ink font-semibold">{task.title}</p>
              {step === 1 ? (
                <p>
                  {permanent
                    ? 'This will permanently erase this task and all its subtasks. This cannot be undone.'
                    : `This task (${task.subtasks.length} ${task.subtasks.length === 1 ? 'subtask' : 'subtasks'}) will move to your Recycle Bin, where you can restore it later.`}
                </p>
              ) : (
                <p className="accent-gold font-medium">
                  {permanent
                    ? 'Final check: click "Confirm Delete" to permanently remove it.'
                    : 'Final check: click "Confirm Delete" to move it to the Recycle Bin.'}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t px-5 py-4" style={BORDER}>
              <button type="button" onClick={onCancel} className="button button--ghost text-xs">Cancel</button>
              {step === 1 ? (
                <button
                  type="button" onClick={() => setStep(2)} className="button text-xs"
                  style={{ backgroundColor: 'var(--oled-gold)', color: 'var(--gold-fg)', boxShadow: 'none' }}
                >
                  Continue
                </button>
              ) : (
                <button
                  type="button" onClick={() => onConfirm(task.id)} className="button text-xs"
                  style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)', boxShadow: 'none' }}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Confirm Delete</span>
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

