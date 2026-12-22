/**
 * Expandable OLED task card using the shared 60fps SubtaskList accordion.
 */

import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, ChevronUp, ExternalLink, Flag, ListPlus, Pencil, Trash2 } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import { computeTaskHours, formatDuration } from '../metrics';
import type { Category, DateFormatPreset, TaskItem, TaskPriority, TimeFormat } from '../types';
import { SubtaskList } from './SubtaskList';
import { TaskDatesStrip } from './TaskDatesStrip';

interface TaskCardProps {
  readonly task: TaskItem;
  readonly category?: Category;
  readonly timeFormat: TimeFormat;
  readonly dateFormatPreset: DateFormatPreset;
  readonly onEditTask: (task: TaskItem) => void;
  readonly onOpenAppendSubtasks: (task: TaskItem) => void;
  readonly onToggleSubtask: (taskId: string, subtaskId: string) => void;
  readonly onToggleRevision: (taskId: string, subtaskId?: string) => void;
  readonly onRemoveTask: (taskId: string) => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const PRIORITY_COLOR: Readonly<Record<TaskPriority, string>> = {
  urgent: 'var(--oled-purple)', high: 'var(--oled-gold)', medium: 'var(--oled-blue)', low: 'var(--oled-text)',
};

export function TaskCard({
  task, category, timeFormat, dateFormatPreset, onEditTask, onOpenAppendSubtasks,
  onToggleSubtask, onToggleRevision, onRemoveTask,
}: TaskCardProps) {
  const [expanded, setExpanded] = useState(true);
  const reduceMotion = useReducedMotion();
  const hours = computeTaskHours(task);
  const doneMin = Math.round(hours.completed * 60);
  const remMin = Math.round(hours.remaining * 60);
  const pct = hours.total > 0 ? Math.min(100, Math.round((hours.completed / hours.total) * 100)) : task.completed ? 100 : 0;
  const doneCount = task.subtasks.filter((s) => s.completed).length;
  const catColor = category?.color ?? 'var(--oled-blue)';
  const catLabel = category?.name ?? task.category;
  const transition = reduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <motion.article
      layout={!reduceMotion}
      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? undefined : { opacity: 0, scale: 0.98 }}
      transition={transition}
      className="card flex flex-col justify-between"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold" style={{ borderColor: catColor, color: catColor }}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: catColor }} aria-hidden="true" />
              {catLabel}
            </span>
            <span className="rounded-md border px-2 py-0.5 text-xs font-semibold uppercase" style={{ ...BORDER, color: PRIORITY_COLOR[task.priority] }}>
              {task.priority}
            </span>
            <span className="rounded-md border px-2 py-0.5 text-xs font-medium capitalize" style={BORDER}>
              {task.scheduleType ?? 'anytime'}
            </span>
            {task.revisionCount > 0 && (
              <span className="accent-gold rounded-md border px-2 py-0.5 text-xs font-semibold" style={BORDER} title="Revision count">
                ↻ {task.revisionCount}
              </span>
            )}
            {task.completed && <span className="accent-main rounded-md border px-2 py-0.5 text-xs font-semibold" style={BORDER}>Done</span>}
            {task.needsRevision && <span className="accent-gold rounded-md border px-2 py-0.5 text-xs font-semibold" style={BORDER}>Revise</span>}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <ActionTooltip label="Edit task">
              <button type="button" onClick={() => onEditTask(task)} aria-label={`Edit task ${task.title}`} className="button button--ghost button--icon">
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </ActionTooltip>
            <ActionTooltip label={task.needsRevision ? 'Clear revision flag' : 'Flag for revision'}>
              <button
                type="button" onClick={() => onToggleRevision(task.id)}
                aria-label={task.needsRevision ? `Clear revision flag for ${task.title}` : `Flag ${task.title} for revision`}
                aria-pressed={task.needsRevision} className="button button--ghost button--icon"
                style={task.needsRevision ? { borderColor: 'var(--oled-gold)' } : undefined}
              >
                <Flag className={`h-3.5 w-3.5 ${task.needsRevision ? 'accent-gold' : ''}`} aria-hidden="true" />
              </button>
            </ActionTooltip>
            <ActionTooltip label="Delete task">
              <button type="button" onClick={() => onRemoveTask(task.id)} aria-label={`Delete task ${task.title}`} className="button button--ghost button--icon">
                <Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
              </button>
            </ActionTooltip>
          </div>
        </div>

        <h2 className={`mt-3.5 text-lg font-semibold leading-snug sm:text-xl ${task.completed ? 'line-through opacity-60' : ''}`}>{task.title}</h2>
        <div className="mt-2">
          <TaskDatesStrip task={task} dateFormatPreset={dateFormatPreset} />
        </div>
        {task.description && <p className="mt-1.5 text-sm">{task.description}</p>}

        {task.resources.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {task.resources.map((res) => (
              <a
                key={res.id} href={res.url} target="_blank" rel="noopener noreferrer"
                className="theme-surface accent-blue inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium hover:underline"
                style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}
              >
                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="max-w-[180px] truncate">{res.label}</span>
              </a>
            ))}
          </div>
        )}

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
            <span className="accent-main">{formatDuration(doneMin, timeFormat)} Done</span>
            <span>{formatDuration(remMin, timeFormat)} Left</span>
          </div>
          <div
            className="theme-surface h-2 w-full overflow-hidden rounded-full border"
            style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}
            role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${task.title} progress`}
          >
            <motion.div className="h-full rounded-full" initial={false} animate={{ width: `${pct}%` }} transition={reduceMotion ? { duration: 0 } : { duration: 0.2 }} style={{ backgroundColor: 'var(--oled-accent)' }} />
          </div>
        </div>
      </div>

      <div className="mt-4 border-t pt-3" style={BORDER}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          {task.subtasks.length > 0 ? (
            <button type="button" onClick={() => setExpanded((p) => !p)} aria-expanded={expanded} className="inline-flex cursor-pointer items-center gap-1.5 py-1 text-xs font-semibold uppercase tracking-wider">
              <span>Subtasks ({doneCount}/{task.subtasks.length})</span>
              {expanded ? <ChevronUp className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}
            </button>
          ) : (
            <span className="text-xs opacity-70">No subtasks yet</span>
          )}
          <button type="button" onClick={() => onOpenAppendSubtasks(task)} className="button button--ghost px-2.5 py-1 text-xs" aria-label={`Add JSON subtasks to ${task.title}`}>
            <ListPlus className="accent-main h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Subtasks (JSON)</span>
          </button>
        </div>

        <SubtaskList
          taskId={task.id} subtasks={task.subtasks} expanded={expanded} timeFormat={timeFormat}
          onToggleSubtask={onToggleSubtask} onToggleRevision={onToggleRevision}
        />
      </div>
    </motion.article>
  );
}
