/**
 * Collapsible search & filter toolbar placed below AppHeader.
 * Keeps search + Filters (count) always visible; expands mode-scoped filters
 * and layout toggle smoothly via AnimatePresence (instant under reduced motion).
 */

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { LayoutGrid, List, Search, SlidersHorizontal, X } from 'lucide-react';
import type {
  AppMode, Category, ReadingFormat, ReadingStatus, ScheduleMode, TaskFilter, TaskLayoutMode, TaskPriority,
} from '../../domains/tracker/core/types';
import { ActionTooltip } from '../ui/ActionTooltip';

interface TaskFilterBarProps {
  readonly appMode: AppMode; readonly contextLabel: string; readonly activeCount: number; readonly totalCount: number;
  readonly categories: readonly Category[]; readonly searchQuery: string; readonly statusFilter: TaskFilter;
  readonly priorityFilter: 'all' | TaskPriority; readonly bookStatusFilter: 'all' | ReadingStatus;
  readonly bookFormatFilter: 'all' | ReadingFormat; readonly categoryFilter: 'all' | string;
  readonly scheduleMode: ScheduleMode; readonly taskLayoutMode: TaskLayoutMode;
  readonly onSearchChange: (q: string) => void; readonly onStatusChange: (status: TaskFilter) => void;
  readonly onPriorityChange: (priority: 'all' | TaskPriority) => void;
  readonly onBookStatusChange: (status: 'all' | ReadingStatus) => void;
  readonly onBookFormatChange: (format: 'all' | ReadingFormat) => void;
  readonly onCategoryChange: (categoryId: 'all' | string) => void;
  readonly onSetScheduleMode: (mode: ScheduleMode) => void; readonly onSetTaskLayoutMode: (mode: TaskLayoutMode) => void;
}

const SCHEDULE_PILLS: readonly { id: ScheduleMode; label: string }[] = [
  { id: 'auto', label: 'Auto' }, { id: 'weekday', label: 'Weekday' }, { id: 'weekend', label: 'Weekend' }, { id: 'all', label: 'All' },
];
const STATUS_OPTIONS: readonly { id: TaskFilter; label: string }[] = [
  { id: 'all', label: 'All Status' }, { id: 'active', label: 'Active' }, { id: 'revision', label: 'Needs Revision' }, { id: 'completed', label: 'Completed' },
];
const PRIORITY_OPTIONS: readonly { id: 'all' | TaskPriority; label: string }[] = [
  { id: 'all', label: 'All Priorities' }, { id: 'urgent', label: 'Urgent' }, { id: 'high', label: 'High' }, { id: 'medium', label: 'Medium' }, { id: 'low', label: 'Low' },
];

export function TaskFilterBar({
  appMode, contextLabel, activeCount, totalCount, categories,
  searchQuery, statusFilter, priorityFilter, bookStatusFilter, bookFormatFilter, categoryFilter,
  scheduleMode, taskLayoutMode,
  onSearchChange, onStatusChange, onPriorityChange, onBookStatusChange, onBookFormatChange, onCategoryChange,
  onSetScheduleMode, onSetTaskLayoutMode,
}: TaskFilterBarProps) {
  const [expanded, setExpanded] = useState(false);
  const reduceMotion = useReducedMotion();
  const isReader = appMode === 'reader';

  const activeFilterCount = isReader
    ? (bookStatusFilter !== 'all' ? 1 : 0) + (bookFormatFilter !== 'all' ? 1 : 0) + (categoryFilter !== 'all' ? 1 : 0)
    : (statusFilter !== 'all' ? 1 : 0) + (priorityFilter !== 'all' ? 1 : 0) + (categoryFilter !== 'all' ? 1 : 0) + (scheduleMode !== 'auto' ? 1 : 0);

  const resetFilters = () => {
    onCategoryChange('all');
    if (isReader) { onBookStatusChange('all'); onBookFormatChange('all'); }
    else { onStatusChange('all'); onPriorityChange('all'); onSetScheduleMode('auto'); }
  };

  const transition = reduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div
      className="theme-surface sticky z-20 -mx-4 border-b px-4 py-2.5 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
      style={{ top: 'var(--app-header-h, 58px)', backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-subtle)' }}
    >
      {/* Always-visible compact row: Search + Filters toggle (+ count) */}
      <div className="flex items-center gap-2">
        <div className="relative flex min-w-0 flex-1 items-center">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-65" aria-hidden="true" />
          <input
            type="search" value={searchQuery} onChange={(e) => onSearchChange(e.target.value)}
            placeholder={isReader ? 'Search books, authors, notes...' : 'Search tasks, subtasks, links...'}
            aria-label={isReader ? 'Search books, authors, genres, and notes' : 'Search tasks, categories, links, and subtasks'}
            className="input input--search py-1.5 pl-10 pr-9 text-xs"
            style={{ backgroundColor: 'var(--bg-surface)' }}
          />
          {searchQuery && (
            <span className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center">
              <ActionTooltip label="Clear search"><button type="button" onClick={() => onSearchChange('')} aria-label="Clear search" className="cursor-pointer rounded p-0.5 opacity-75 hover:opacity-100"><X className="h-3.5 w-3.5" aria-hidden="true" /></button></ActionTooltip>
            </span>
          )}
        </div>

        <span className="hidden shrink-0 text-[11px] font-semibold uppercase tracking-wider opacity-75 lg:inline">
          <span className="accent-main">{contextLabel}</span> • {activeCount}/{totalCount}
        </span>

        <button
          type="button" onClick={() => setExpanded((p) => !p)} aria-expanded={expanded} aria-controls="filter-bar-drawer"
          className={`shrink-0 px-3 py-1.5 text-xs ${expanded || activeFilterCount > 0 ? 'button px-3 py-1.5' : 'button button--ghost px-3 py-1.5'}`}
          style={expanded || activeFilterCount > 0 ? { boxShadow: 'none' } : undefined}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
        </button>
      </div>

      {/* Collapsible Filter Drawer */}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            id="filter-bar-drawer"
            initial={reduceMotion ? false : { opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={reduceMotion ? undefined : { opacity: 0, height: 0 }}
            transition={transition}
            className="overflow-hidden"
          >
            <div className="mt-2.5 space-y-2.5 border-t pt-2.5" style={{ borderColor: 'var(--oled-border)' }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                {!isReader ? (
                  <div className="flex flex-wrap gap-1" role="group" aria-label="Schedule filter mode">
                    {SCHEDULE_PILLS.map((pill) => {
                      const active = scheduleMode === pill.id;
                      return (
                        <button key={pill.id} type="button" onClick={() => onSetScheduleMode(pill.id)} aria-pressed={active} className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold ${active ? 'button px-2.5 py-1' : 'button button--ghost px-2.5 py-1'}`} style={active ? { boxShadow: 'none' } : undefined}>
                          {pill.label}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <span className="text-[11px] font-semibold uppercase tracking-wider opacity-75">
                    <span className="accent-main">{contextLabel}</span> • {activeCount}/{totalCount} shown
                  </span>
                )}

                <div className="flex items-center gap-2">
                  {activeFilterCount > 0 && (
                    <button type="button" onClick={resetFilters} className="accent-main cursor-pointer text-xs font-semibold hover:underline">Clear filters</button>
                  )}
                  <div className="flex gap-1 border-l pl-2" style={{ borderColor: 'var(--oled-border)' }} role="group" aria-label="Layout mode">
                    <ActionTooltip label={isReader ? 'Bookshelf view' : 'Card view'}>
                      <button type="button" onClick={() => onSetTaskLayoutMode('card')} aria-pressed={taskLayoutMode === 'card'} aria-label={isReader ? 'Bookshelf view' : 'Card view'} className={`button button--icon p-1.5 ${taskLayoutMode === 'card' ? '' : 'button--ghost'}`} style={taskLayoutMode === 'card' ? { boxShadow: 'none' } : undefined}><LayoutGrid className="h-4 w-4" aria-hidden="true" /></button>
                    </ActionTooltip>
                    <ActionTooltip label="Row view">
                      <button type="button" onClick={() => onSetTaskLayoutMode('row')} aria-pressed={taskLayoutMode === 'row'} aria-label="Row view" className={`button button--icon p-1.5 ${taskLayoutMode === 'row' ? '' : 'button--ghost'}`} style={taskLayoutMode === 'row' ? { boxShadow: 'none' } : undefined}><List className="h-4 w-4" aria-hidden="true" /></button>
                    </ActionTooltip>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {isReader ? (
                  <>
                    <select value={bookStatusFilter} onChange={(e) => onBookStatusChange(e.target.value as 'all' | ReadingStatus)} aria-label="Filter by reading status" className="input py-1.5 text-xs">
                      <option value="all">All Status</option><option value="queued">Queued</option><option value="reading">Reading</option><option value="finished">Finished</option>
                    </select>
                    <select value={bookFormatFilter} onChange={(e) => onBookFormatChange(e.target.value as 'all' | ReadingFormat)} aria-label="Filter by book format" className="input py-1.5 text-xs">
                      <option value="all">All Formats</option><option value="book">Book</option><option value="ebook">eBook</option><option value="audiobook">Audiobook</option>
                    </select>
                  </>
                ) : (
                  <>
                    <select value={statusFilter} onChange={(e) => onStatusChange(e.target.value as TaskFilter)} aria-label="Filter by status" className="input py-1.5 text-xs">
                      {STATUS_OPTIONS.map((opt) => <option key={opt.id} value={opt.id}>{opt.label}</option>)}
                    </select>
                    <select value={priorityFilter} onChange={(e) => onPriorityChange(e.target.value as 'all' | TaskPriority)} aria-label="Filter by priority" className="input py-1.5 text-xs">
                      {PRIORITY_OPTIONS.map((opt) => <option key={opt.id} value={opt.id}>{opt.label}</option>)}
                    </select>
                  </>
                )}

                <select value={categoryFilter} onChange={(e) => onCategoryChange(e.target.value)} aria-label={isReader ? 'Filter by reader genre' : 'Filter by study category'} className="input py-1.5 text-xs">
                  <option value="all">{isReader ? 'All Genres' : 'All Categories'}</option>
                  {categories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                </select>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
