/**
 * Compact Row View representation of a task with category color pill, priority,
 * dates, base-60 progress summary, and expandable 60fps SubtaskList accordion.
 */

import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, ChevronUp, Flag, ListPlus, Pencil, Trash2 } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import { computeTaskHours, formatDuration } from '../metrics';
import type { Category, DateFormatPreset, TaskItem, TaskPriority, TimeFormat } from '../types';
import { SubtaskList } from './SubtaskList';
import { TaskDatesStrip } from './TaskDatesStrip';

interface TaskRowProps {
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

export function TaskRow({
  task, category, timeFormat, dateFormatPreset, onEditTask, onOpenAppendSubtasks,
  onToggleSubtask, onToggleRevision, onRemoveTask,
}: TaskRowProps) {
  const [expanded, setExpanded] = useState(false);
  const reduceMotion = useReducedMotion();
  const hours = computeTaskHours(task);
  const doneMin = Math.round(hours.completed * 60);
  const remMin = Math.round(hours.remaining * 60);
  const doneCount = task.subtasks.filter((s) => s.completed).length;
  const catColor = category?.color ?? 'var(--oled-blue)';
  const catLabel = category?.name ?? task.category;
  const transition = reduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <motion.article
      layout={!reduceMotion}
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
      transition={transition}
      className="card p-4"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Expand trigger + Title + Badges */}
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <ActionTooltip label={expanded ? 'Collapse subtasks' : 'Expand subtasks'}>
            <button
              type="button" onClick={() => setExpanded((p) => !p)} aria-expanded={expanded}
              aria-label={expanded ? `Collapse subtasks for ${task.title}` : `Expand subtasks for ${task.title}`}
              className="button button--ghost button--icon mt-0.5 shrink-0"
            >
              {expanded ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          </ActionTooltip>

          <div className="min-w-0 flex-1">
            <h2 className={`truncate text-base font-semibold ${task.completed ? 'line-through opacity-60' : ''}`}>
              {task.title}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold" style={{ borderColor: catColor, color: catColor }}>
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: catColor }} aria-hidden="true" />
                {catLabel}
              </span>
              <span className="rounded-md border px-2 py-0.5 text-[11px] font-semibold uppercase" style={{ ...BORDER, color: PRIORITY_COLOR[task.priority] }}>
                {task.priority}
              </span>
              <span className="rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize" style={BORDER}>
                {task.scheduleType ?? 'anytime'}
              </span>
              {task.revisionCount > 0 && (
                <span className="accent-gold rounded-md border px-2 py-0.5 text-[11px] font-semibold" style={BORDER}>↻ {task.revisionCount}</span>
              )}
              <TaskDatesStrip task={task} dateFormatPreset={dateFormatPreset} compact />
            </div>
          </div>
        </div>

        {/* Right: Duration summary + Action controls */}
        <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
          <div className="flex items-center gap-2 text-xs font-medium">
            <span className="accent-main">{formatDuration(doneMin, timeFormat)}</span>
            <span className="opacity-60">/</span>
            <span>{formatDuration(remMin, timeFormat)} left</span>
            <span className="code rounded px-2 py-0.5 text-[11px]">{doneCount}/{task.subtasks.length}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <ActionTooltip label="Add subtasks (JSON)">
              <button type="button" onClick={() => onOpenAppendSubtasks(task)} aria-label={`Add JSON subtasks to ${task.title}`} className="button button--ghost button--icon">
                <ListPlus className="accent-main h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </ActionTooltip>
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
      </div>

      <SubtaskList
        taskId={task.id} subtasks={task.subtasks} expanded={expanded} timeFormat={timeFormat}
        onToggleSubtask={onToggleSubtask} onToggleRevision={onToggleRevision}
      />
    </motion.article>
  );
}

