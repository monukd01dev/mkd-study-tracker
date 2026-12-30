/**
 * Compact poster-style TaskCard (no inline subtasks).
 * Theme-aware gradient presets switch cleanly in light/dark mode; custom HTTPS
 * images keep a dark scrim for WCAG AA contrast. Click opens TaskDetailModal.
 */

import { memo } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useReducedMotion } from 'framer-motion';
import { ExternalLink, Flag, GripVertical, ListChecks, Pencil, Share2, Trash2, User } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import { useIsSafeMode } from '../../cloud/hooks/useIsSafeMode';
import { useActiveTheme } from '../../../hooks/useTheme';
import { sanitizeBackgroundUrl } from '../core/backgroundPresets';
import { deriveBadgeStyle } from '../core/colorSystem';
import { useShareUiStore } from '../io/shareUiStore';
import { computeTaskHours, formatDuration } from '../insights/metrics';
import { computeReadingPercent, isReadingTask } from '../core/profiles';
import { useTrackerStore } from '../state/store';
import type { Category, DateFormatPreset, TaskItem, TaskPriority, TimeFormat } from '../core/types';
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

const PRIORITY_DARK: Readonly<Record<TaskPriority, string>> = {
  urgent: '#d8b4fe', high: '#fde047', medium: '#60a5fa', low: '#cbd5e1',
};

export const TaskCard = memo(function TaskCard({
  task, category, timeFormat, dateFormatPreset, enableDrag = false,
  onOpenDetail, onEditTask, onToggleRevision, onRemoveTask,
}: TaskCardProps) {
  const reduceMotion = useReducedMotion();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id, disabled: !enableDrag,
  });

  const theme = useActiveTheme();
  const isSafeMode = useIsSafeMode();
  const profiles = useTrackerStore((s) => s.profiles);
  const readingMode = isReadingTask(task, profiles);
  const hours = computeTaskHours(task); const doneMin = Math.round(hours.completed * 60); const remMin = Math.round(hours.remaining * 60);
  const pct = readingMode && task.reading?.totalPages ? computeReadingPercent(task.reading) : (hours.total > 0 ? Math.min(100, Math.round((hours.completed / hours.total) * 100)) : task.completed ? 100 : 0);
  const doneCount = task.subtasks.filter((s) => s.completed).length;
  const catColor = category?.color ?? '#60a5fa';
  const catLabel = category?.name ?? task.category;
  const primaryLink = task.resources[0];
  const hasImage = Boolean(sanitizeBackgroundUrl(task.backgroundUrl));
  const badgeStyle = deriveBadgeStyle(catColor, hasImage ? 'dark' : theme);

  const cardStyle = { transform: CSS.Transform.toString(transform), transition: reduceMotion ? undefined : transition, opacity: isDragging ? 0.85 : 1, zIndex: isDragging ? 15 : undefined, borderColor: isDragging ? 'var(--accent)' : 'var(--poster-card-border)', boxShadow: 'var(--shadow-card)' };

  return (
    <article
      ref={setNodeRef}
      style={cardStyle}
      data-poster={hasImage ? 'image' : 'preset'}
      role="button"
      tabIndex={0}
      aria-label={`Open details for ${task.title}`}
      onClick={() => onOpenDetail(task)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpenDetail(task); } }}
      className={`group relative isolate flex min-h-[208px] cursor-pointer flex-col justify-between overflow-hidden rounded-xl border p-5 transition-[border-color,box-shadow,transform] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 sm:min-h-[224px] ${!isDragging && !reduceMotion ? 'hover:-translate-y-0.5 active:scale-[0.99]' : ''}`}
    >
      <TaskCardBackdrop taskId={task.id} categoryId={task.categoryId} backgroundUrl={task.backgroundUrl} backgroundPresetId={task.backgroundPresetId} />

      {/* Top Row: Badges + Drag Handle + Actions */}
      <div className="relative z-[1] flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold backdrop-blur-xs" style={badgeStyle}><span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: badgeStyle.color }} aria-hidden="true" />{catLabel}</span>
          <span className="poster-chip rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase opacity-80" style={hasImage ? { color: PRIORITY_DARK[task.priority] } : { color: 'var(--poster-muted)' }}>{task.priority}</span>
          <span className="poster-chip rounded-md border px-2 py-0.5 text-[10px] font-medium capitalize opacity-75" style={{ color: 'var(--poster-muted)' }}>{task.scheduleType ?? 'anytime'}</span>
          {task.revisionCount > 0 && (
            <span className="poster-chip rounded-md border px-2 py-0.5 text-[11px] font-semibold" style={{ color: 'var(--poster-rev)' }}>↻ {task.revisionCount}</span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
          {enableDrag && (
            <ActionTooltip label="Reorder task">
              <button
                type="button" {...attributes} {...listeners}
                aria-label={`Reorder task ${task.title}`}
                className="poster-chip cursor-grab touch-none rounded-md border p-1.5 hover:opacity-85 active:cursor-grabbing"
              >
                <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </ActionTooltip>
          )}
          <ActionTooltip label="Share">
            <button type="button" onClick={() => useShareUiStore.getState().openShare({ kind: 'task', item: task })} aria-label={`Share ${task.title}`} className="poster-chip cursor-pointer rounded-md border p-1.5 hover:opacity-85">
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </ActionTooltip>
          {!isSafeMode && (<>
          <ActionTooltip label="Edit task">
            <button type="button" onClick={() => onEditTask(task)} aria-label={`Edit task ${task.title}`} className="poster-chip cursor-pointer rounded-md border p-1.5 hover:opacity-85">
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </ActionTooltip>
          <ActionTooltip label={task.needsRevision ? 'Clear revision flag' : 'Flag for revision'}>
            <button
              type="button" onClick={() => onToggleRevision(task.id)}
              aria-label={task.needsRevision ? `Clear revision flag for ${task.title}` : `Flag ${task.title} for revision`}
              aria-pressed={task.needsRevision}
              className="poster-chip cursor-pointer rounded-md border p-1.5 hover:opacity-85"
              style={task.needsRevision ? { borderColor: 'var(--poster-rev)', color: 'var(--poster-rev)' } : undefined}
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </ActionTooltip>
          <ActionTooltip label="Delete task">
            <button type="button" onClick={() => onRemoveTask(task.id)} aria-label={`Delete task ${task.title}`} className="poster-chip cursor-pointer rounded-md border p-1.5 hover:opacity-85" style={{ color: hasImage ? '#f87171' : 'var(--oled-danger)' }}>
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </ActionTooltip>
          </>)}
        </div>
      </div>

      {/* Middle: Title + Dates */}
      <div className="relative z-[1] my-4 space-y-2">
        <h2 className={`line-clamp-2 text-lg font-bold leading-snug ${task.completed ? 'line-through opacity-75' : ''}`} style={{ color: 'var(--poster-fg)' }}>{task.title}</h2>
        {task.instructor && <p className="inline-flex items-center gap-1.5 text-xs font-medium opacity-90" style={{ color: 'var(--poster-muted)' }}><User className="h-3 w-3 shrink-0" aria-hidden="true" /><span className="truncate">{task.instructor}</span></p>}
        <div style={{ color: 'var(--poster-muted)' }}><TaskDatesStrip task={task} dateFormatPreset={dateFormatPreset} compact /></div>
      </div>

      {/* Bottom: Progress Bar + Counts + Primary Doc Link */}
      <div className="relative z-[1] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <div className="flex items-center gap-2">
            {readingMode ? (
              <><span style={{ color: 'var(--poster-done)' }}>Page {task.reading?.currentPage ?? 0} / {task.reading?.totalPages ?? 0}</span>{task.reading?.author && <span className="truncate opacity-80" style={{ color: 'var(--poster-muted)' }}>• {task.reading.author}</span>}</>
            ) : (
              <><span style={{ color: 'var(--poster-done)' }}>{formatDuration(doneMin, timeFormat)} Done</span><span style={{ color: 'var(--poster-muted)' }}>{formatDuration(remMin, timeFormat)} Left</span></>
            )}
          </div>
          <span className="poster-chip inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px]">
            <ListChecks className="h-3 w-3" style={{ color: 'var(--poster-done)' }} aria-hidden="true" />
            {doneCount}/{task.subtasks.length}
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--poster-track)' }} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${task.title} progress`}>
          <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }} />
        </div>

        {primaryLink && (
          <div className="pt-0.5" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
            <a
              href={primaryLink.url} target="_blank" rel="noopener noreferrer"
              className="poster-chip inline-flex max-w-full items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium hover:underline"
              style={{ color: 'var(--poster-link)' }}
            >
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span className="truncate">{primaryLink.label}</span>
            </a>
          </div>
        )}
      </div>
    </article>
  );
});
