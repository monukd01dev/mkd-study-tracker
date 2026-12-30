/**
 * TaskDetailModal — strictly VIEW, CHECK & REORDER ONLY.
 * No + Section, Import JSON, or inline creation forms live here;
 * clicking "Edit Task" is the single entry point for editing & structure.
 */

import { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ExternalLink, Flag, Pencil, Share2, User, X } from 'lucide-react';
import { useActiveTheme } from '../../../hooks/useTheme';
import { notifySafeModeBlocked, useIsSafeMode } from '../../cloud/hooks/useIsSafeMode';
import { sanitizeBackgroundUrl } from '../core/backgroundPresets';
import { deriveBadgeStyle } from '../core/colorSystem';
import { useShareUiStore } from '../io/shareUiStore';
import { computeTaskHours, formatDuration } from '../insights/metrics';
import { computeReadingPercent, isReadingTask } from '../core/profiles';
import { flattenSectionSubtasks } from '../sections/sectionUtils';
import { useTrackerStore } from '../state/store';
import type { Category, DateFormatPreset, TaskItem, TimeFormat } from '../core/types';
import { ReadingProgressPanel } from './ReadingProgressPanel';
import { SectionTreeView } from './SectionTreeView';
import { TaskCardBackdrop } from './TaskCardBackdrop';
import { TaskDatesStrip } from './TaskDatesStrip';

interface TaskDetailModalProps {
  readonly task: TaskItem | null;
  readonly category?: Category;
  readonly timeFormat: TimeFormat;
  readonly dateFormatPreset: DateFormatPreset;
  readonly onClose: () => void;
  readonly onEditTask: (task: TaskItem) => void;
  readonly onOpenAppendSubtasks?: (task: TaskItem) => void;
  readonly onToggleSubtask: (taskId: string, subtaskId: string) => void;
  readonly onToggleRevision: (taskId: string, subtaskId?: string) => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function TaskDetailModal({
  task, category, timeFormat, dateFormatPreset, onClose, onEditTask, onToggleSubtask, onToggleRevision,
}: TaskDetailModalProps) {
  const reduceMotion = useReducedMotion();
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!task) return;
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); prevFocusRef.current?.focus(); };
  }, [task, onClose]);

  const theme = useActiveTheme();
  const isSafeMode = useIsSafeMode();
  const guardSub = (taskId: string, subId: string) => (isSafeMode ? notifySafeModeBlocked() : onToggleSubtask(taskId, subId));
  const guardRev = (taskId: string, subId?: string) => (isSafeMode ? notifySafeModeBlocked() : onToggleRevision(taskId, subId));
  const profiles = useTrackerStore((s) => s.profiles);
  const updateTaskReading = useTrackerStore((s) => s.updateTaskReading);
  const readingMode = task ? isReadingTask(task, profiles) : false;
  const hours = task ? computeTaskHours(task) : { completed: 0, remaining: 0, total: 0 };
  const pct = readingMode && task?.reading?.totalPages
    ? computeReadingPercent(task.reading)
    : (hours.total > 0 ? Math.min(100, Math.round((hours.completed / hours.total) * 100)) : task?.completed ? 100 : 0);
  const allTaskSubs = task ? [...task.subtasks, ...flattenSectionSubtasks(task.sections)] : [];
  const doneCount = allTaskSubs.filter((s) => s.completed).length;
  const catColor = category?.color ?? '#38bdf8';
  const hasImage = Boolean(task && sanitizeBackgroundUrl(task.backgroundUrl));
  const badgeStyle = deriveBadgeStyle(catColor, hasImage ? 'dark' : theme);
  const transition = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <AnimatePresence>
      {task && (
        <motion.div initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }} transition={transition} onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs" style={{ backgroundColor: 'var(--oled-backdrop)' }}>
          <motion.div role="dialog" aria-modal="true" aria-labelledby="task-detail-title" onClick={(e) => e.stopPropagation()} initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduceMotion ? undefined : { opacity: 0, y: 8, scale: 0.98 }} transition={transition} className="card card--flush flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden">
            {/* Poster Banner Header */}
            <div data-poster={sanitizeBackgroundUrl(task.backgroundUrl) ? 'image' : 'preset'} className="relative shrink-0 overflow-hidden border-b px-6 py-5" style={BORDER}>
              <TaskCardBackdrop taskId={task.id} categoryId={task.categoryId} backgroundUrl={task.backgroundUrl} backgroundPresetId={task.backgroundPresetId} />
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-semibold" style={badgeStyle}>
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: badgeStyle.color }} aria-hidden="true" />
                      {category?.name ?? task.category}
                    </span>
                    <span className="poster-chip rounded-md border px-2 py-0.5 text-xs font-semibold uppercase">{task.priority}</span>
                    <span className="poster-chip rounded-md border px-2 py-0.5 text-xs capitalize">{task.scheduleType}</span>
                  </div>
                  <h2 id="task-detail-title" className="text-xl font-bold leading-snug sm:text-2xl" style={{ color: 'var(--poster-fg)' }}>{task.title}</h2>
                  {task.instructor && <p className="inline-flex items-center gap-1.5 text-xs font-medium opacity-90" style={{ color: 'var(--poster-muted)' }}><User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span>{task.instructor}</span></p>}
                  <div style={{ color: 'var(--poster-muted)' }}><TaskDatesStrip task={task} dateFormatPreset={dateFormatPreset} compact /></div>
                </div>
                <button ref={closeBtnRef} type="button" onClick={onClose} aria-label="Close task details" className="poster-chip shrink-0 cursor-pointer rounded-md border p-1.5 hover:opacity-85"><X className="h-4 w-4" aria-hidden="true" /></button>
              </div>
            </div>

            {/* Scrollable View/Check/Reorder Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              {task.description && <p className="text-sm">{task.description}</p>}
              {readingMode && !isSafeMode && <ReadingProgressPanel reading={task.reading} onChange={(next) => updateTaskReading(task.id, next)} />}

              {task.resources.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {task.resources.map((r) => (
                    <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer" className="accent-main inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium hover:underline" style={{ ...BORDER, backgroundColor: 'var(--bg-mist)' }}>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" /><span>{r.label}</span>
                    </a>
                  ))}
                </div>
              )}

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                  <span className="accent-main">{formatDuration(Math.round(hours.completed * 60), timeFormat)} Done ({pct}%)</span>
                  <span>{formatDuration(Math.round(hours.remaining * 60), timeFormat)} Left</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full border" style={{ ...BORDER, backgroundColor: 'var(--bg-mist)' }}>
                  <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }} />
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider">Subtasks &amp; Sections ({doneCount}/{allTaskSubs.length})</h3>
                {(task.sections?.length || task.subtasks.length) ? (
                  <SectionTreeView
                    taskId={task.id} sections={task.sections ?? []} rootSubtasks={task.subtasks}
                    timelineOrder={task.timelineOrder}
                    timeFormat={timeFormat} onToggleSubtask={guardSub} onToggleRevision={guardRev}
                  />
                ) : (
                  <p className="text-xs opacity-75">No subtasks yet. Click <strong>Edit Task</strong> below to add sections, rows, or import JSON.</p>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t px-6 py-4" style={BORDER}>
              <div className="flex flex-wrap items-center gap-2">
                {!isSafeMode && (
                  <button type="button" onClick={() => onToggleRevision(task.id)} className="button button--ghost text-xs">
                    <Flag className={`h-3.5 w-3.5 ${task.needsRevision ? 'accent-gold' : ''}`} aria-hidden="true" />
                    <span>{task.needsRevision ? 'Clear Revision Flag' : 'Flag for Revision'}</span>
                  </button>
                )}
                <button type="button" onClick={() => useShareUiStore.getState().openShare({ kind: 'task', item: task })} aria-label="Share" className="button button--ghost text-xs">
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" /><span>Share</span>
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={onClose} className="button button--ghost text-xs">Close</button>
                {!isSafeMode && (
                  <button type="button" onClick={() => { onClose(); onEditTask(task); }} className="button text-xs">
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" /><span>Edit Task</span>
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
