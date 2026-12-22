/**
 * Shared 60fps accordion subtask list used by both TaskCard and TaskRow.
 * Column order: Checkbox -> Title (with tooltip) -> Link -> Duration -> Revision.
 */

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ExternalLink, Flag } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import { formatDuration } from '../metrics';
import type { Subtask, TimeFormat } from '../types';
import { SubtaskTitleTooltip } from './SubtaskTitleTooltip';

interface SubtaskListProps {
  readonly taskId: string;
  readonly subtasks: readonly Subtask[];
  readonly expanded: boolean;
  readonly timeFormat: TimeFormat;
  readonly onToggleSubtask: (taskId: string, subtaskId: string) => void;
  readonly onToggleRevision: (taskId: string, subtaskId?: string) => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function SubtaskList({
  taskId, subtasks, expanded, timeFormat, onToggleSubtask, onToggleRevision,
}: SubtaskListProps) {
  const reduceMotion = useReducedMotion();
  const transition = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div className="accordion" data-open={expanded} aria-hidden={!expanded}>
      <div className="accordion__inner">
        {subtasks.length > 0 && (
          <ul
            className="theme-surface mt-2.5 divide-y rounded-lg border"
            style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}
          >
            <AnimatePresence initial={false} mode="popLayout">
              {subtasks.map((sub) => (
                <motion.li
                  key={sub.id}
                  layout={!reduceMotion}
                  initial={reduceMotion ? false : { opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                  transition={transition}
                  className="flex items-center justify-between gap-2 px-3 py-2"
                  style={BORDER}
                >
                  {/* 1. Completion checkbox */}
                  <input
                    type="checkbox"
                    checked={sub.completed}
                    disabled={!expanded}
                    onChange={() => onToggleSubtask(taskId, sub.id)}
                    aria-label={`Mark ${sub.title} ${sub.completed ? 'incomplete' : 'complete'}`}
                    className="oled-checkbox"
                  />

                  {/* 2. Truncated title with responsive hover/focus tooltip */}
                  <SubtaskTitleTooltip title={sub.title} completed={sub.completed} />

                  {/* 3. Resource link FIRST -> 4. Duration (base-60) -> 5. Revision toggle */}
                  <div className="flex shrink-0 items-center gap-1.5">
                    {sub.url && (
                      <ActionTooltip label="Open link" disabled={!expanded}>
                        <a
                          href={sub.url} target="_blank" rel="noopener noreferrer" tabIndex={expanded ? 0 : -1}
                          aria-label={`Open link for ${sub.title}`} className="accent-blue rounded p-1 hover:opacity-80"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      </ActionTooltip>
                    )}
                    <span className="code rounded px-2 py-0.5 text-xs">
                      {formatDuration(sub.estimatedMinutes, timeFormat)}
                    </span>
                    <ActionTooltip label={sub.needsRevision ? 'Clear revision flag' : 'Flag for revision'} disabled={!expanded}>
                      <button
                        type="button" tabIndex={expanded ? 0 : -1} onClick={() => onToggleRevision(taskId, sub.id)}
                        aria-label={sub.needsRevision ? `Clear revision flag for ${sub.title}` : `Flag ${sub.title} for revision`}
                        aria-pressed={sub.needsRevision} className={`cursor-pointer rounded p-1 hover:opacity-80 ${sub.needsRevision ? 'accent-gold' : ''}`}
                      >
                        <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </ActionTooltip>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </div>
  );
}

