/**
 * Compact date metadata strip shared by TaskCard and TaskRow.
 * Shows Start, Due (amber warning if overdue & incomplete), and Done dates; omits empties.
 */

import { AlertTriangle, Calendar, CheckCircle2 } from 'lucide-react';
import { formatDisplayDate, getTaskDoneDate, isOverdueDate } from '../core/dateFormat';
import type { DateFormatPreset, TaskItem } from '../core/types';

interface TaskDatesStripProps {
  readonly task: TaskItem;
  readonly dateFormatPreset: DateFormatPreset;
  readonly compact?: boolean;
}

const BORDER = { borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-mist)' } as const;

export function TaskDatesStrip({ task, dateFormatPreset, compact = false }: TaskDatesStripProps) {
  const startLabel = task.startDate ? formatDisplayDate(task.startDate, dateFormatPreset) : '';
  const dueLabel = task.targetEndDate ? formatDisplayDate(task.targetEndDate, dateFormatPreset) : '';
  const doneIso = getTaskDoneDate(task);
  const doneLabel = doneIso ? formatDisplayDate(doneIso, dateFormatPreset) : '';
  const overdue = isOverdueDate(task.targetEndDate, task.completed);

  if (!startLabel && !dueLabel && !doneLabel) return null;
  const textSize = compact ? 'text-[11px]' : 'text-xs';

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${textSize}`}>
      {startLabel && (
        <span className="text-shy inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium" style={BORDER}>
          <Calendar className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
          <span>Start: {startLabel}</span>
        </span>
      )}
      {dueLabel && (
        <span
          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 ${overdue ? 'accent-gold font-semibold' : 'text-shy font-medium'}`}
          style={overdue ? { borderColor: 'var(--oled-gold)', backgroundColor: 'var(--bg-mist)' } : BORDER}
        >
          {overdue
            ? <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
            : <Calendar className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />}
          <span>{overdue ? `Overdue: ${dueLabel}` : `Due: ${dueLabel}`}</span>
        </span>
      )}
      {doneLabel && (
        <span className="accent-main inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-medium" style={BORDER}>
          <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>Done: {doneLabel}</span>
        </span>
      )}
    </div>
  );
}

