/**
 * Compact Row View matching TaskCard interaction parity (modal-only subtasks).
 * Supports @dnd-kit drag handle, progress bar, doc link, and opens TaskDetailModal.
 */

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useReducedMotion } from 'framer-motion';
import { ExternalLink, Flag, GripVertical, ListChecks, Pencil, Share2, Trash2 } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import { useIsSafeMode } from '../../cloud/hooks/useIsSafeMode';
import { useActiveTheme } from '../../../hooks/useTheme';
import { deriveBadgeStyle } from '../core/colorSystem';
import { useShareUiStore } from '../io/shareUiStore';
import { computeTaskHours, formatDuration } from '../insights/metrics';
import { computeReadingPercent, isReadingTask } from '../core/profiles';
import { useTrackerStore } from '../state/store';
import type { Category, DateFormatPreset, TaskItem, TaskPriority, TimeFormat } from '../core/types';
import { TaskDatesStrip } from './TaskDatesStrip';

interface TaskRowProps {
  readonly task: TaskItem;
  readonly category?: Category;
  readonly timeFormat: TimeFormat;
  readonly dateFormatPreset: DateFormatPreset;
  readonly enableDrag?: boolean;
  readonly onOpenDetail: (task: TaskItem) => void;
  readonly onEditTask: (task: TaskItem) => void;
  readonly onOpenAppendSubtasks: (task: TaskItem) => void;
  readonly onToggleSubtask: (taskId: string, subtaskId: string) => void;
  readonly onToggleRevision: (taskId: string, subtaskId?: string) => void;
  readonly onRemoveTask: (taskId: string) => void;
}

const BORDER = { borderColor: 'var(--border-subtle)' } as const;
const PRIORITY_COLOR: Readonly<Record<TaskPriority, string>> = {
  urgent: 'var(--oled-purple)', high: 'var(--oled-gold)', medium: 'var(--text-supporting)', low: 'var(--text-shy)',
};

export function TaskRow({
  task, category, timeFormat, dateFormatPreset, enableDrag = false,
  onOpenDetail, onEditTask, onToggleRevision, onRemoveTask,
}: TaskRowProps) {
  const reduceMotion = useReducedMotion();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id, disabled: !enableDrag,
  });

  const theme = useActiveTheme();
  const isSafeMode = useIsSafeMode();
  const profiles = useTrackerStore((s) => s.profiles);
  const readingMode = isReadingTask(task, profiles);
  const hours = computeTaskHours(task);
  const doneMin = Math.round(hours.completed * 60);
  const remMin = Math.round(hours.remaining * 60);
  const pct = readingMode && task.reading?.totalPages
    ? computeReadingPercent(task.reading)
    : (hours.total > 0 ? Math.min(100, Math.round((hours.completed / hours.total) * 100)) : task.completed ? 100 : 0);
  const doneCount = task.subtasks.filter((s) => s.completed).length;
  const catColor = category?.color ?? '#38bdf8';
  const badgeStyle = deriveBadgeStyle(catColor, theme);
  const catLabel = category?.name ?? task.category;
  const primaryLink = task.resources[0];

  const rowStyle = {
    transform: CSS.Transform.toString(transform),
    transition: reduceMotion ? undefined : transition,
    opacity: isDragging ? 0.85 : 1,
    zIndex: isDragging ? 30 : undefined,
    borderColor: isDragging ? 'var(--accent)' : undefined,
  };

  return (
    <article
      ref={setNodeRef}
      style={rowStyle}
      role="button"
      tabIndex={0}
      aria-label={`Open details for ${task.title}`}
      onClick={() => onOpenDetail(task)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpenDetail(task); }
      }}
      className="card cursor-pointer p-4 transition-[border-color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Optional Drag Handle + Title + Metadata Badges */}
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          {enableDrag && (
            <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} className="mt-0.5 shrink-0">
              <ActionTooltip label="Reorder task">
                <button
                  type="button" {...attributes} {...listeners}
                  aria-label={`Reorder task ${task.title}`}
                  className="button button--ghost button--icon cursor-grab touch-none active:cursor-grabbing"
                >
                  <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </ActionTooltip>
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-1.5">
            <h2 className={`truncate text-base font-semibold ${task.completed ? 'line-through opacity-60' : ''}`}>
              {task.title}
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold" style={badgeStyle}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: badgeStyle.color }} aria-hidden="true" />
                {catLabel}
              </span>
              <span className="rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase" style={{ ...BORDER, backgroundColor: 'var(--bg-mist)', color: PRIORITY_COLOR[task.priority] }}>
                {task.priority}
              </span>
              <span className="text-shy rounded-md border px-2 py-0.5 text-[10px] font-medium capitalize" style={{ ...BORDER, backgroundColor: 'var(--bg-mist)' }}>
                {task.scheduleType ?? 'anytime'}
              </span>
              {task.revisionCount > 0 && (
                <span className="accent-gold rounded-md border px-2 py-0.5 text-[10px] font-semibold" style={{ ...BORDER, backgroundColor: 'var(--bg-mist)' }}>↻ {task.revisionCount}</span>
              )}
              <TaskDatesStrip task={task} dateFormatPreset={dateFormatPreset} compact />
              {primaryLink && (
                <a
                  href={primaryLink.url} target="_blank" rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}
                  className="text-shy inline-flex max-w-[180px] items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium hover:text-[var(--accent)] hover:underline"
                  style={{ ...BORDER, backgroundColor: 'var(--bg-mist)' }}
                >
                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span className="truncate">{primaryLink.label}</span>
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Right: Progress bar + Duration + Subtask Count + Actions */}
        <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
          <div className="flex flex-col items-start gap-1 sm:items-end">
            <div className="flex items-center gap-2 text-xs font-medium">
              {readingMode ? (
                <span className="accent-main">Page {task.reading?.currentPage ?? 0} / {task.reading?.totalPages ?? 0} ({pct}%)</span>
              ) : (
                <><span className="accent-main">{formatDuration(doneMin, timeFormat)}</span><span className="opacity-50">/</span><span>{formatDuration(remMin, timeFormat)} left</span></>
              )}
              <span className="code inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px]">
                <ListChecks className="accent-main h-3 w-3" aria-hidden="true" />
                {doneCount}/{task.subtasks.length}
              </span>
            </div>
            <div className="h-1.5 w-36 overflow-hidden rounded-full border" style={{ ...BORDER, backgroundColor: 'var(--bg-mist)' }} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${task.title} progress`}>
              <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }} />
            </div>
          </div>

          <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
            <ActionTooltip label="Share">
              <button type="button" onClick={() => useShareUiStore.getState().openShare({ kind: readingMode ? 'book' : 'task', item: task })} aria-label={`Share ${task.title}`} className="button button--ghost button--icon"><Share2 className="h-3.5 w-3.5" aria-hidden="true" /></button>
            </ActionTooltip>
            {!isSafeMode && (<>
              <ActionTooltip label="Edit task"><button type="button" onClick={() => onEditTask(task)} aria-label={`Edit task ${task.title}`} className="button button--ghost button--icon"><Pencil className="h-3.5 w-3.5" aria-hidden="true" /></button></ActionTooltip>
              <ActionTooltip label={task.needsRevision ? 'Clear revision flag' : 'Flag for revision'}><button type="button" onClick={() => onToggleRevision(task.id)} aria-label={task.needsRevision ? `Clear revision flag for ${task.title}` : `Flag ${task.title} for revision`} aria-pressed={task.needsRevision} className="button button--ghost button--icon" style={task.needsRevision ? { borderColor: 'var(--oled-gold)' } : undefined}><Flag className={`h-3.5 w-3.5 ${task.needsRevision ? 'accent-gold' : ''}`} aria-hidden="true" /></button></ActionTooltip>
              <ActionTooltip label="Delete task"><button type="button" onClick={() => onRemoveTask(task.id)} aria-label={`Delete task ${task.title}`} className="button button--ghost button--icon"><Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /></button></ActionTooltip>
            </>)}
          </div>
        </div>
      </div>
    </article>
  );
}
