/**
 * Upcoming schedule view filtering incomplete tasks with start/end dates
 * and sorting by priority followed by nearest deadline.
 */

import { CalendarClock, ListPlus, Pencil } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import { useActiveTheme } from '../../../hooks/useTheme';
import { deriveBadgeStyle } from '../core/colorSystem';
import { computeTaskHours, formatDuration, getUpcomingTasks } from '../insights/metrics';
import type { Category, TaskItem, TaskPriority, TimeFormat } from '../core/types';

interface UpcomingSectionProps {
  readonly tasks: readonly TaskItem[];
  readonly categories: readonly Category[];
  readonly timeFormat: TimeFormat;
  readonly onEditTask: (task: TaskItem) => void;
  readonly onOpenAppendSubtasks: (task: TaskItem) => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const PRIORITY_COLOR: Readonly<Record<TaskPriority, string>> = {
  urgent: 'var(--oled-purple)',
  high: 'var(--oled-gold)',
  medium: 'var(--oled-blue)',
  low: 'var(--oled-text)',
};

export function UpcomingSection({
  tasks, categories, timeFormat, onEditTask, onOpenAppendSubtasks,
}: UpcomingSectionProps) {
  const theme = useActiveTheme();
  const upcoming = getUpcomingTasks(tasks);
  const catMap = new Map(categories.map((c) => [c.id, c]));

  return (
    <section aria-label="Upcoming scheduled tasks" className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <CalendarClock className="accent-blue h-5 w-5" aria-hidden="true" />
          <h2 className="text-xl font-semibold">Upcoming Queue</h2>
        </div>
        <span className="code rounded-md px-2.5 py-1 text-xs">{upcoming.length} scheduled</span>
      </div>

      {upcoming.length === 0 ? (
        <div className="card flex flex-col items-center p-10 text-center">
          <CalendarClock className="accent-gold mb-3 h-7 w-7" aria-hidden="true" />
          <h3 className="text-lg font-semibold">No Upcoming Deadlines</h3>
          <p className="mt-1 max-w-md text-sm">
            Set a start date or target end date on any task to see it prioritized here.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {upcoming.map((task) => {
            const cat = catMap.get(task.categoryId);
            const badgeStyle = deriveBadgeStyle(cat?.color ?? '#38bdf8', theme);
            const remMin = Math.round(computeTaskHours(task).remaining * 60);
            return (
              <li key={task.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md border px-2 py-0.5 text-xs font-semibold uppercase" style={{ ...BORDER, backgroundColor: 'var(--bg-mist)', color: PRIORITY_COLOR[task.priority] }}>
                      {task.priority}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold" style={badgeStyle}>
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: badgeStyle.color }} aria-hidden="true" />
                      {cat?.name ?? task.category}
                    </span>
                    <span className="code rounded px-2 py-0.5 text-xs">
                      {task.startDate ?? 'TBD'} → {task.targetEndDate ?? 'TBD'}
                    </span>
                  </div>
                  <h3 className="mt-2 truncate text-base font-semibold">{task.title}</h3>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <span className="accent-main text-xs font-semibold">{formatDuration(remMin, timeFormat)} left</span>
                  <ActionTooltip label="Add subtasks (JSON)">
                    <button type="button" onClick={() => onOpenAppendSubtasks(task)} aria-label={`Add JSON subtasks to ${task.title}`} className="button button--ghost button--icon">
                      <ListPlus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </ActionTooltip>
                  <ActionTooltip label="Edit task">
                    <button type="button" onClick={() => onEditTask(task)} aria-label={`Edit task ${task.title}`} className="button button--ghost button--icon">
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </ActionTooltip>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

