/**
 * Dedicated Categories Board with an exclusive accordion (one open at a time)
 * and an independent local Card/Row toggle that does not mutate the Tasks page.
 */

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, ChevronUp, Flag, FolderKanban, LayoutGrid, List } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import { computeTaskHours, formatDuration } from '../metrics';
import { isTaskCompleted, sortTasksCompletedLast } from '../taskOrdering';
import type { Category, DateFormatPreset, TaskItem, TaskLayoutMode, TimeFormat } from '../types';
import { TaskCard } from './TaskCard';
import { TaskRow } from './TaskRow';

interface CategoryBoardViewProps {
  readonly tasks: readonly TaskItem[];
  readonly categories: readonly Category[];
  readonly timeFormat: TimeFormat;
  readonly dateFormatPreset: DateFormatPreset;
  readonly taskLayoutMode: TaskLayoutMode;
  readonly onOpenDetail: (task: TaskItem) => void;
  readonly onEditTask: (task: TaskItem) => void;
  readonly onOpenAppendSubtasks: (task: TaskItem) => void;
  readonly onToggleSubtask: (taskId: string, subtaskId: string) => void;
  readonly onToggleRevision: (taskId: string, subtaskId?: string) => void;
  readonly onRemoveTask: (taskId: string) => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function CategoryBoardView({
  tasks, categories, timeFormat, dateFormatPreset, taskLayoutMode,
  onOpenDetail, onEditTask, onOpenAppendSubtasks, onToggleSubtask, onToggleRevision, onRemoveTask,
}: CategoryBoardViewProps) {
  const reduceMotion = useReducedMotion();
  // Independent local layout state (initialized once; never writes back to Zustand store).
  const [boardLayoutMode, setBoardLayoutMode] = useState<TaskLayoutMode>(taskLayoutMode);
  // Exclusive accordion: defaults to first non-empty category or null.
  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>(
    () => categories.find((c) => tasks.some((t) => t.categoryId === c.id))?.id ?? null,
  );

  const overallDone = tasks.filter(isTaskCompleted).length;
  const overallHours = computeTaskHours(tasks);
  const overallRevs = tasks.reduce((sum, t) => sum + (t.needsRevision ? 1 : 0) + t.subtasks.filter((s) => s.needsRevision).length, 0);
  const listClass = boardLayoutMode === 'row' ? 'flex flex-col gap-3' : 'grid grid-cols-1 gap-5 md:grid-cols-2';
  const transition = reduceMotion ? { duration: 0 } : { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const };

  const toggleCategory = (id: string) => {
    setExpandedCategoryId((prev) => (prev === id ? null : id));
  };

  const renderTask = (task: TaskItem, cat: Category) => {
    const props = {
      task, category: cat, timeFormat, dateFormatPreset,
      onEditTask, onOpenAppendSubtasks, onToggleSubtask, onToggleRevision, onRemoveTask,
    };
    return boardLayoutMode === 'row' ? <TaskRow key={task.id} {...props} onOpenDetail={onOpenDetail} /> : <TaskCard key={task.id} {...props} onOpenDetail={onOpenDetail} />;
  };

  return (
    <section aria-label="Category board" className="space-y-5">
      {/* Header + Independent Card/Row Toggle + Overall Summary Strip */}
      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <FolderKanban className="accent-main h-5 w-5" aria-hidden="true" />
            <h2 className="text-xl font-semibold">Categories Board</h2>
            <span className="code rounded-md px-2 py-0.5 text-xs">{categories.length}</span>
          </div>

          <div className="flex items-center gap-1" role="group" aria-label="Categories board layout mode">
            <ActionTooltip label="Board card view">
              <button
                type="button" onClick={() => setBoardLayoutMode('card')} aria-pressed={boardLayoutMode === 'card'} aria-label="Board card view"
                className={`button button--icon p-1.5 ${boardLayoutMode === 'card' ? '' : 'button--ghost'}`}
                style={boardLayoutMode === 'card' ? { boxShadow: 'none' } : undefined}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              </button>
            </ActionTooltip>
            <ActionTooltip label="Board row view">
              <button
                type="button" onClick={() => setBoardLayoutMode('row')} aria-pressed={boardLayoutMode === 'row'} aria-label="Board row view"
                className={`button button--icon p-1.5 ${boardLayoutMode === 'row' ? '' : 'button--ghost'}`}
                style={boardLayoutMode === 'row' ? { boxShadow: 'none' } : undefined}
              >
                <List className="h-4 w-4" aria-hidden="true" />
              </button>
            </ActionTooltip>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="theme-surface rounded-lg border p-3" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
            <p className="text-[11px] font-semibold uppercase tracking-wider">Tasks Done</p>
            <p className="accent-main mt-1 text-lg font-bold">{overallDone} / {tasks.length}</p>
          </div>
          <div className="theme-surface rounded-lg border p-3" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
            <p className="text-[11px] font-semibold uppercase tracking-wider">Time Done</p>
            <p className="accent-blue mt-1 text-lg font-bold">{formatDuration(Math.round(overallHours.completed * 60), timeFormat)}</p>
          </div>
          <div className="theme-surface rounded-lg border p-3" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
            <p className="text-[11px] font-semibold uppercase tracking-wider">Time Left</p>
            <p className="heading-ink mt-1 text-lg font-bold">{formatDuration(Math.round(overallHours.remaining * 60), timeFormat)}</p>
          </div>
          <div className="theme-surface rounded-lg border p-3" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
            <p className="text-[11px] font-semibold uppercase tracking-wider">Revisions</p>
            <p className="accent-gold mt-1 text-lg font-bold">{overallRevs}</p>
          </div>
        </div>
      </div>

      {/* Exclusive Category Accordion Sections */}
      {categories.map((cat) => {
        const isOpen = expandedCategoryId === cat.id;
        const catTasks = sortTasksCompletedLast(tasks.filter((t) => t.categoryId === cat.id));
        const doneCount = catTasks.filter(isTaskCompleted).length;
        const hrs = computeTaskHours(catTasks);
        const pct = hrs.total > 0 ? Math.min(100, Math.round((hrs.completed / hrs.total) * 100)) : catTasks.length > 0 ? Math.round((doneCount / catTasks.length) * 100) : 0;
        const revs = catTasks.reduce((sum, t) => sum + (t.needsRevision ? 1 : 0) + t.subtasks.filter((s) => s.needsRevision).length, 0);

        return (
          <div key={cat.id} className="space-y-3">
            <button
              type="button"
              onClick={() => toggleCategory(cat.id)}
              aria-expanded={isOpen}
              className="theme-surface flex w-full cursor-pointer flex-col gap-3 rounded-xl border p-4 text-left sm:flex-row sm:items-center sm:justify-between"
              style={{ borderColor: isOpen ? cat.color : 'var(--oled-border)', backgroundColor: 'var(--oled-surface)' }}
            >
              <div className="flex items-center gap-2.5">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: cat.color }} aria-hidden="true" />
                <h3 className="text-base font-semibold">{cat.name}</h3>
                <span className="code rounded px-2 py-0.5 text-xs">{doneCount} / {catTasks.length} done</span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-24 overflow-hidden rounded-full border" style={{ ...BORDER, backgroundColor: 'var(--oled-black)' }} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${cat.name} progress`}>
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: cat.color }} />
                  </div>
                  <span className="heading-ink">{pct}%</span>
                </div>
                <span className="accent-main">{formatDuration(Math.round(hrs.completed * 60), timeFormat)} done</span>
                <span>{formatDuration(Math.round(hrs.remaining * 60), timeFormat)} left</span>
                {revs > 0 && <span className="accent-gold inline-flex items-center gap-1"><Flag className="h-3 w-3" aria-hidden="true" />{revs}</span>}
                {isOpen ? <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" /> : <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />}
              </div>
            </button>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  key={`${cat.id}-panel`}
                  initial={reduceMotion ? false : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={transition}
                >
                  {catTasks.length === 0 ? (
                    <p className="rounded-lg border border-dashed px-4 py-5 text-center text-xs opacity-70" style={BORDER}>
                      No tasks assigned to {cat.name} yet.
                    </p>
                  ) : (
                    <div className={listClass}>
                      <AnimatePresence mode="popLayout">{catTasks.map((t) => renderTask(t, cat))}</AnimatePresence>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </section>
  );
}
