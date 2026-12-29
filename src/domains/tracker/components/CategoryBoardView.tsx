/**
 * Mode-isolated Categories Board with exclusive accordion and independent
 * Card/Row toggle. Reader mode displays only Reader genres & BookCards.
 */

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, ChevronUp, FolderKanban, LayoutGrid, List } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import { useActiveTheme } from '../../../hooks/useTheme';
import { deriveBadgeStyle, deriveThemeAccent } from '../core/colorSystem';
import { computeTaskHours, formatDuration } from '../insights/metrics';
import { filterCategoriesByMode } from '../core/profiles';
import { isTaskCompleted, sortTasksCompletedLast } from '../state/taskOrdering';
import type { AppMode, Category, DateFormatPreset, TaskItem, TaskLayoutMode, TimeFormat } from '../core/types';
import { BookCard } from './BookCard';
import { TaskCard } from './TaskCard';
import { TaskRow } from './TaskRow';

interface CategoryBoardViewProps {
  readonly appMode: AppMode;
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
  appMode, tasks, categories, timeFormat, dateFormatPreset, taskLayoutMode,
  onOpenDetail, onEditTask, onOpenAppendSubtasks, onToggleSubtask, onToggleRevision, onRemoveTask,
}: CategoryBoardViewProps) {
  const theme = useActiveTheme();
  const reduceMotion = useReducedMotion();
  const isReader = appMode === 'reader';
  const modeCats = filterCategoriesByMode(categories, appMode);
  const [boardLayoutMode, setBoardLayoutMode] = useState<TaskLayoutMode>(taskLayoutMode);
  const [expandedCategoryId, setExpandedCategoryId] = useState<string | null>(
    () => modeCats.find((c) => tasks.some((t) => t.categoryId === c.id))?.id ?? modeCats[0]?.id ?? null,
  );

  const overallDone = tasks.filter(isTaskCompleted).length;
  const overallHours = computeTaskHours(tasks);
  const totalPagesRead = tasks.reduce((s, t) => s + (t.reading?.currentPage ?? 0), 0);
  const totalPagesAll = tasks.reduce((s, t) => s + (t.reading?.totalPages ?? 0), 0);
  const listClass = boardLayoutMode === 'row'
    ? 'flex flex-col gap-3'
    : isReader ? 'grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4' : 'grid grid-cols-1 gap-5 md:grid-cols-2';
  const transition = reduceMotion ? { duration: 0 } : { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const };

  const renderItem = (task: TaskItem, cat: Category) => {
    const props = { task, category: cat, timeFormat, dateFormatPreset, onEditTask, onOpenAppendSubtasks, onToggleSubtask, onToggleRevision, onRemoveTask };
    if (boardLayoutMode === 'row') return <TaskRow key={task.id} {...props} onOpenDetail={onOpenDetail} />;
    return isReader ? <BookCard key={task.id} task={task} category={cat} onOpenDetail={onOpenDetail} /> : <TaskCard key={task.id} {...props} onOpenDetail={onOpenDetail} />;
  };

  return (
    <section aria-label={isReader ? 'Reader genres board' : 'Study categories board'} className="space-y-5">
      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <FolderKanban className="accent-main h-5 w-5" aria-hidden="true" />
            <h2 className="text-xl font-semibold">{isReader ? 'Reader Categories' : 'Study Categories'}</h2>
            <span className="code rounded-md px-2 py-0.5 text-xs">{modeCats.length}</span>
          </div>
          <div className="flex items-center gap-1" role="group" aria-label="Categories board layout mode">
            <ActionTooltip label="Board card view"><button type="button" onClick={() => setBoardLayoutMode('card')} aria-pressed={boardLayoutMode === 'card'} aria-label="Board card view" className={`button button--icon p-1.5 ${boardLayoutMode === 'card' ? '' : 'button--ghost'}`} style={boardLayoutMode === 'card' ? { boxShadow: 'none' } : undefined}><LayoutGrid className="h-4 w-4" aria-hidden="true" /></button></ActionTooltip>
            <ActionTooltip label="Board row view"><button type="button" onClick={() => setBoardLayoutMode('row')} aria-pressed={boardLayoutMode === 'row'} aria-label="Board row view" className={`button button--icon p-1.5 ${boardLayoutMode === 'row' ? '' : 'button--ghost'}`} style={boardLayoutMode === 'row' ? { boxShadow: 'none' } : undefined}><List className="h-4 w-4" aria-hidden="true" /></button></ActionTooltip>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="theme-surface rounded-lg border p-3" style={{ ...BORDER, backgroundColor: 'var(--bg-mist)' }}>
            <p className="text-shy text-[11px] font-semibold uppercase tracking-wider">{isReader ? 'Books Finished' : 'Tasks Done'}</p>
            <p className="accent-main mt-1 text-lg font-bold">{overallDone} / {tasks.length}</p>
          </div>
          <div className="theme-surface rounded-lg border p-3" style={{ ...BORDER, backgroundColor: 'var(--bg-mist)' }}>
            <p className="text-shy text-[11px] font-semibold uppercase tracking-wider">{isReader ? 'Pages Read' : 'Time Done'}</p>
            <p className="heading-ink mt-1 text-lg font-bold">{isReader ? `${totalPagesRead}` : formatDuration(Math.round(overallHours.completed * 60), timeFormat)}</p>
          </div>
          <div className="theme-surface rounded-lg border p-3" style={{ ...BORDER, backgroundColor: 'var(--bg-mist)' }}>
            <p className="text-shy text-[11px] font-semibold uppercase tracking-wider">{isReader ? 'Pages Left' : 'Time Left'}</p>
            <p className="heading-ink mt-1 text-lg font-bold">{isReader ? `${Math.max(0, totalPagesAll - totalPagesRead)}` : formatDuration(Math.round(overallHours.remaining * 60), timeFormat)}</p>
          </div>
        </div>
      </div>

      {modeCats.map((cat) => {
        const isOpen = expandedCategoryId === cat.id;
        const catItems = sortTasksCompletedLast(tasks.filter((t) => t.categoryId === cat.id));
        const doneCount = catItems.filter(isTaskCompleted).length;
        const hrs = computeTaskHours(catItems);
        const pct = isReader
          ? (() => { const tot = catItems.reduce((s, t) => s + (t.reading?.totalPages ?? 0), 0); const cur = catItems.reduce((s, t) => s + (t.reading?.currentPage ?? 0), 0); return tot > 0 ? Math.min(100, Math.round((cur / tot) * 100)) : 0; })()
          : (hrs.total > 0 ? Math.min(100, Math.round((hrs.completed / hrs.total) * 100)) : catItems.length > 0 ? Math.round((doneCount / catItems.length) * 100) : 0);

        const catAccent = deriveThemeAccent(cat.color, theme).accent;
        const catBadge = deriveBadgeStyle(cat.color, theme);
        return (
          <div key={cat.id} className="space-y-3">
            <button
              type="button" onClick={() => setExpandedCategoryId((prev) => (prev === cat.id ? null : cat.id))} aria-expanded={isOpen}
              className="theme-surface flex w-full cursor-pointer flex-col gap-3 rounded-xl border p-4 text-left sm:flex-row sm:items-center sm:justify-between"
              style={{ borderColor: isOpen ? catBadge.borderColor : 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)', boxShadow: 'var(--shadow-card)' }}
            >
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: catAccent }} aria-hidden="true" />
                <h3 className="text-base font-semibold">{cat.name}</h3>
                <span className="rounded-md border px-2 py-0.5 text-xs font-semibold" style={catBadge}>{doneCount} / {catItems.length} {isReader ? 'books' : 'done'}</span>
              </div>
              <div className="flex items-center gap-3 text-xs font-medium">
                <div className="flex items-center gap-2">
                  <div className="h-2 w-24 overflow-hidden rounded-full border" style={{ ...BORDER, backgroundColor: 'var(--bg-mist)' }}><div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: catAccent }} /></div>
                  <span className="heading-ink">{pct}%</span>
                </div>
                {isOpen ? <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" /> : <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />}
              </div>
            </button>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div key={`${cat.id}-panel`} initial={reduceMotion ? false : { opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -6 }} transition={transition}>
                  {catItems.length === 0 ? (
                    <p className="rounded-lg border border-dashed px-4 py-5 text-center text-xs opacity-70" style={BORDER}>No {isReader ? 'books' : 'tasks'} in {cat.name} yet.</p>
                  ) : (
                    <div className={listClass}><AnimatePresence mode="popLayout">{catItems.map((t) => renderItem(t, cat))}</AnimatePresence></div>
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
