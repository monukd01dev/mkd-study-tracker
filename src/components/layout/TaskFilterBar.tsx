/**
 * Sticky search and multi-filter toolbar positioned directly below AppHeader.
 * Combines search, status, priority, category, schedule mode, and Card/Row toggle.
 */

import { LayoutGrid, List, Search, X } from 'lucide-react';
import type { Category, ScheduleMode, TaskFilter, TaskLayoutMode, TaskPriority } from '../../domains/tracker/types';
import { ActionTooltip } from '../ui/ActionTooltip';

interface TaskFilterBarProps {
  readonly contextLabel: string;
  readonly activeCount: number;
  readonly totalCount: number;
  readonly categories: readonly Category[];
  readonly searchQuery: string;
  readonly statusFilter: TaskFilter;
  readonly priorityFilter: 'all' | TaskPriority;
  readonly categoryFilter: 'all' | string;
  readonly scheduleMode: ScheduleMode;
  readonly taskLayoutMode: TaskLayoutMode;
  readonly onSearchChange: (q: string) => void;
  readonly onStatusChange: (status: TaskFilter) => void;
  readonly onPriorityChange: (priority: 'all' | TaskPriority) => void;
  readonly onCategoryChange: (categoryId: 'all' | string) => void;
  readonly onSetScheduleMode: (mode: ScheduleMode) => void;
  readonly onSetTaskLayoutMode: (mode: TaskLayoutMode) => void;
}

const SCHEDULE_PILLS: readonly { id: ScheduleMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'weekday', label: 'Weekday' },
  { id: 'weekend', label: 'Weekend' },
  { id: 'all', label: 'All' },
];

const STATUS_OPTIONS: readonly { id: TaskFilter; label: string }[] = [
  { id: 'all', label: 'All Status' },
  { id: 'active', label: 'Active' },
  { id: 'revision', label: 'Needs Revision' },
  { id: 'completed', label: 'Completed' },
];

const PRIORITY_OPTIONS: readonly { id: 'all' | TaskPriority; label: string }[] = [
  { id: 'all', label: 'All Priorities' },
  { id: 'urgent', label: 'Urgent' },
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
];

export function TaskFilterBar({
  contextLabel, activeCount, totalCount, categories,
  searchQuery, statusFilter, priorityFilter, categoryFilter,
  scheduleMode, taskLayoutMode,
  onSearchChange, onStatusChange, onPriorityChange, onCategoryChange,
  onSetScheduleMode, onSetTaskLayoutMode,
}: TaskFilterBarProps) {
  return (
    <div
      className="theme-surface sticky z-30 -mx-4 space-y-2.5 border-b px-4 py-2.5 backdrop-blur-sm sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
      style={{
        top: 'var(--app-header-h, 58px)',
        backgroundColor: 'var(--oled-black)',
        borderColor: 'var(--oled-border)',
      }}
    >
      {/* Row 1: Schedule context + Schedule pills + Card/Row toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider">
          <span className="accent-main">{contextLabel}</span>
          <span className="ml-2 opacity-75">• {activeCount}/{totalCount} shown</span>
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-1" role="group" aria-label="Schedule filter mode">
            {SCHEDULE_PILLS.map((pill) => {
              const active = scheduleMode === pill.id;
              return (
                <button
                  key={pill.id} type="button" onClick={() => onSetScheduleMode(pill.id)} aria-pressed={active}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold ${active ? 'button px-2.5 py-1' : 'button button--ghost px-2.5 py-1'}`}
                  style={active ? { boxShadow: 'none' } : undefined}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <div className="flex gap-1 border-l pl-2" style={{ borderColor: 'var(--oled-border)' }} role="group" aria-label="Task layout mode">
            <ActionTooltip label="Card view">
              <button
                type="button" onClick={() => onSetTaskLayoutMode('card')} aria-pressed={taskLayoutMode === 'card'} aria-label="Card view"
                className={`button button--icon p-1.5 ${taskLayoutMode === 'card' ? '' : 'button--ghost'}`}
                style={taskLayoutMode === 'card' ? { boxShadow: 'none' } : undefined}
              >
                <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              </button>
            </ActionTooltip>
            <ActionTooltip label="Row view">
              <button
                type="button" onClick={() => onSetTaskLayoutMode('row')} aria-pressed={taskLayoutMode === 'row'} aria-label="Row view"
                className={`button button--icon p-1.5 ${taskLayoutMode === 'row' ? '' : 'button--ghost'}`}
                style={taskLayoutMode === 'row' ? { boxShadow: 'none' } : undefined}
              >
                <List className="h-4 w-4" aria-hidden="true" />
              </button>
            </ActionTooltip>
          </div>
        </div>
      </div>

      {/* Row 2: Search input + Status / Priority / Category filters */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="relative flex items-center">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-65" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search tasks, subtasks, links..."
            aria-label="Search tasks, categories, links, and subtasks"
            className="input input--search py-1.5 pl-10 pr-9 text-xs"
          />
          {searchQuery && (
            <span className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center">
              <ActionTooltip label="Clear search">
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="cursor-pointer rounded p-0.5 opacity-75 hover:opacity-100"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </ActionTooltip>
            </span>
          )}
        </div>

        <select value={statusFilter} onChange={(e) => onStatusChange(e.target.value as TaskFilter)} aria-label="Filter by status" className="input py-1.5 text-xs">
          {STATUS_OPTIONS.map((opt) => <option key={opt.id} value={opt.id}>{opt.label}</option>)}
        </select>

        <select value={priorityFilter} onChange={(e) => onPriorityChange(e.target.value as 'all' | TaskPriority)} aria-label="Filter by priority" className="input py-1.5 text-xs">
          {PRIORITY_OPTIONS.map((opt) => <option key={opt.id} value={opt.id}>{opt.label}</option>)}
        </select>

        <select value={categoryFilter} onChange={(e) => onCategoryChange(e.target.value)} aria-label="Filter by category" className="input py-1.5 text-xs">
          <option value="all">All Categories</option>
          {categories.map((cat) => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
        </select>
      </div>
    </div>
  );
}
