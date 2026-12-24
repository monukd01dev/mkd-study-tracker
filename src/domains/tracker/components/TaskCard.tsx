/**
 * Compact poster-style OLED TaskCard (no inline subtasks).
 * Supports @dnd-kit sortable drag handle, safe image/preset backdrop with scrim,
 * and opens TaskDetailModal when the card body is clicked.
 */

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useReducedMotion } from 'framer-motion';
import { ExternalLink, Flag, GripVertical, ListChecks, Pencil, Trash2 } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import { computeTaskHours, formatDuration } from '../metrics';
import type { Category, DateFormatPreset, TaskItem, TaskPriority, TimeFormat } from '../types';
import { TaskCardBackdrop } from './TaskCardBackdrop';
import { TaskDatesStrip } from './TaskDatesStrip';

interface TaskCardProps {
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

const PRIORITY_COLOR: Readonly<Record<TaskPriority, string>> = {
  urgent: '#d8b4fe', high: '#fde047', medium: '#60a5fa', low: '#cbd5e1',
};
const GLASS_BORDER = { borderColor: 'rgba(255, 255, 255, 0.16)' } as const;

export function TaskCard({
  task, category, timeFormat, dateFormatPreset, enableDrag = false,
  onOpenDetail, onEditTask, onToggleRevision, onRemoveTask,
}: TaskCardProps) {
  const reduceMotion = useReducedMotion();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id, disabled: !enableDrag,
  });

  const hours = computeTaskHours(task);
  const doneMin = Math.round(hours.completed * 60);
  const remMin = Math.round(hours.remaining * 60);
  const pct = hours.total > 0 ? Math.min(100, Math.round((hours.completed / hours.total) * 100)) : task.completed ? 100 : 0;
  const doneCount = task.subtasks.filter((s) => s.completed).length;
  const catColor = category?.color ?? '#60a5fa';
  const catLabel = category?.name ?? task.category;
  const primaryLink = task.resources[0];

  const cardStyle = {
    transform: CSS.Transform.toString(transform),
    transition: reduceMotion ? undefined : transition,
    opacity: isDragging ? 0.85 : 1,
    zIndex: isDragging ? 30 : undefined,
    borderColor: isDragging ? 'var(--oled-accent)' : 'rgba(255, 255, 255, 0.14)',
  };

  return (
    <article
      ref={setNodeRef}
      style={cardStyle}
      role="button"
      tabIndex={0}
      aria-label={`Open details for ${task.title}`}
      onClick={() => onOpenDetail(task)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpenDetail(task); }
      }}
      className={`group relative flex min-h-[208px] cursor-pointer flex-col justify-between overflow-hidden rounded-xl border p-5 text-white transition-[border-color,box-shadow,transform] duration-150 hover:border-white/35 focus-visible:outline-2 focus-visible:outline-offset-2 sm:min-h-[224px] ${!isDragging && !reduceMotion ? 'hover:-translate-y-0.5 active:scale-[0.99]' : ''}`}
    >
      <TaskCardBackdrop
        taskId={task.id} categoryId={task.categoryId}
        backgroundUrl={task.backgroundUrl} backgroundPresetId={task.backgroundPresetId}
      />

      {/* Top Row: Badges + Drag Handle + Actions */}
      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-md border bg-black/55 px-2 py-0.5 text-[11px] font-semibold backdrop-blur-xs" style={{ borderColor: catColor, color: '#ffffff' }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: catColor }} aria-hidden="true" />
            {catLabel}
          </span>
          <span className="rounded-md border bg-black/55 px-2 py-0.5 text-[11px] font-semibold uppercase" style={{ ...GLASS_BORDER, color: PRIORITY_COLOR[task.priority] }}>
            {task.priority}
          </span>
          <span className="rounded-md border bg-black/55 px-2 py-0.5 text-[11px] font-medium capitalize text-slate-200" style={GLASS_BORDER}>
            {task.scheduleType ?? 'anytime'}
          </span>
          {task.revisionCount > 0 && (
            <span className="rounded-md border bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-amber-300" style={GLASS_BORDER}>↻ {task.revisionCount}</span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
          {enableDrag && (
            <ActionTooltip label="Reorder task">
              <button
                type="button" {...attributes} {...listeners}
                aria-label={`Reorder task ${task.title}`}
                className="cursor-grab touch-none rounded-md border bg-black/55 p-1.5 text-slate-200 hover:bg-black/80 active:cursor-grabbing"
                style={GLASS_BORDER}
              >
                <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </ActionTooltip>
          )}
          <ActionTooltip label="Edit task">
            <button type="button" onClick={() => onEditTask(task)} aria-label={`Edit task ${task.title}`} className="cursor-pointer rounded-md border bg-black/55 p-1.5 text-slate-100 hover:bg-black/80" style={GLASS_BORDER}>
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </ActionTooltip>
          <ActionTooltip label={task.needsRevision ? 'Clear revision flag' : 'Flag for revision'}>
            <button
              type="button" onClick={() => onToggleRevision(task.id)}
              aria-label={task.needsRevision ? `Clear revision flag for ${task.title}` : `Flag ${task.title} for revision`}
              aria-pressed={task.needsRevision}
              className={`cursor-pointer rounded-md border bg-black/55 p-1.5 hover:bg-black/80 ${task.needsRevision ? 'text-amber-300' : 'text-slate-100'}`}
              style={{ borderColor: task.needsRevision ? '#ffd700' : 'rgba(255,255,255,0.16)' }}
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </ActionTooltip>
          <ActionTooltip label="Delete task">
            <button type="button" onClick={() => onRemoveTask(task.id)} aria-label={`Delete task ${task.title}`} className="cursor-pointer rounded-md border bg-black/55 p-1.5 text-red-400 hover:bg-black/80" style={GLASS_BORDER}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </ActionTooltip>
        </div>
      </div>

      {/* Middle: Title + Dates */}
      <div className="relative z-10 my-4 space-y-2.5">
        <h2 className={`line-clamp-2 text-lg font-bold leading-snug text-white ${task.completed ? 'line-through opacity-75' : ''}`}>
          {task.title}
        </h2>
        <div className="text-slate-200"><TaskDatesStrip task={task} dateFormatPreset={dateFormatPreset} compact /></div>
      </div>

      {/* Bottom: Progress Bar + Counts + Primary Doc Link */}
      <div className="relative z-10 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <span style={{ color: '#4ade80' }}>{formatDuration(doneMin, timeFormat)} Done</span>
            <span className="text-slate-300">{formatDuration(remMin, timeFormat)} Left</span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-md border bg-black/55 px-2 py-0.5 text-[11px] text-slate-100" style={GLASS_BORDER}>
            <ListChecks className="h-3 w-3" style={{ color: '#4ade80' }} aria-hidden="true" />
            {doneCount}/{task.subtasks.length}
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${task.title} progress`}>
          <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${pct}%`, backgroundColor: 'var(--oled-accent)' }} />
        </div>

        {primaryLink && (
          <div className="pt-0.5" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
            <a
              href={primaryLink.url} target="_blank" rel="noopener noreferrer"
              className="inline-flex max-w-full items-center gap-1.5 rounded-md border bg-black/55 px-2.5 py-1 text-[11px] font-medium text-sky-300 hover:underline"
              style={GLASS_BORDER}
            >
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{primaryLink.label}</span>
            </a>
          </div>
        )}
      </div>
    </article>
  );
}
