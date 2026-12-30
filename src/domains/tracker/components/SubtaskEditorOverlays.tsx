/**
 * Compact DragOverlay preview + animated two-step Clear All confirmation bar
 * for SubtaskEditorList. Keeps SubtaskEditorList cleanly under 180 lines.
 */

import { createPortal } from 'react-dom';
import { DragOverlay } from '@dnd-kit/core';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Folder, GripVertical } from 'lucide-react';
import type { Subtask, SubtaskSection } from '../core/types';
import { restrictToVerticalAxis } from '../ui/dndModifiers';
import type { SubDraft } from './taskDrafts';

interface ClearAllConfirmBarProps {
  readonly open: boolean;
  readonly sectionCount: number;
  readonly subtaskCount: number;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export function ClearAllConfirmBar({ open, sectionCount, subtaskCount, onCancel, onConfirm }: ClearAllConfirmBarProps) {
  const reduceMotion = useReducedMotion();
  const anim = reduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          key="clear-all"
          initial={reduceMotion ? false : { opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={reduceMotion ? undefined : { opacity: 0, height: 0 }}
          transition={anim}
          className="overflow-hidden"
        >
          <div
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs"
            style={{
              borderColor: 'color-mix(in srgb, var(--oled-danger) 40%, var(--oled-border))',
              backgroundColor: 'color-mix(in srgb, var(--oled-danger) 10%, var(--oled-black))',
            }}
          >
            <span className="heading-ink font-medium">
              Clear All? Removes {sectionCount} {sectionCount === 1 ? 'section' : 'sections'} &amp; {subtaskCount} {subtaskCount === 1 ? 'subtask' : 'subtasks'} from this task.
            </span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={onCancel} className="button button--ghost px-2.5 py-1 text-xs">Cancel</button>
              <button type="button" onClick={onConfirm} className="button px-2.5 py-1 text-xs" style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)', boxShadow: 'none' }}>Confirm Clear</button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface EditorDragOverlayProps {
  readonly dragSec: SubtaskSection | null;
  readonly dragRootSub: SubDraft | null;
  readonly dragSecSub: Subtask | null;
}

export function EditorDragOverlay({ dragSec, dragRootSub, dragSecSub }: EditorDragOverlayProps) {
  if (typeof document === 'undefined') return null;
  return createPortal(
    <DragOverlay zIndex={80} modifiers={[restrictToVerticalAxis]} dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}>
      {dragSec && (
        <div
          className="flex items-center gap-2 rounded-lg border-2 px-3 py-2 text-xs font-semibold shadow-2xl"
          style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }}
        >
          <GripVertical className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
          <Folder className="accent-main h-3.5 w-3.5" aria-hidden="true" />
          <span className="max-w-[260px] truncate">{dragSec.title}</span>
          <span className="code rounded px-1.5 py-0.5 text-[10px]">{dragSec.subtasks.length} items</span>
        </div>
      )}
      {(dragRootSub || dragSecSub) && (
        <div
          className="flex items-center gap-2 rounded-lg border-2 px-3 py-2 text-xs font-semibold shadow-2xl"
          style={{ borderColor: 'var(--accent)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-primary)' }}
        >
          <GripVertical className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
          <span className="max-w-[280px] truncate">{dragRootSub ? (dragRootSub.title || 'Untitled subtask') : dragSecSub?.title}</span>
        </div>
      )}
    </DragOverlay>,
    document.body,
  );
}
