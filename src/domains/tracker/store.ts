/**
 * Zustand state store for tasks, Recycle Bin, categories, rotating mottos,
 * date/clock prefs, and delete safety preferences.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_CATEGORIES, DEFAULT_HEADER_MOTTO, DEFAULT_NEON_ACCENT, normalizeHexColor, slugifyCategory } from './defaults';
import { clampMottoInterval } from './mottoSelector';
import { parseBulkTasksJson, parseTaskItem } from './schema';
import { buildDemoTrackerSeed } from './seedData';
import { applyAppendSubtasks, applyToggleRevision, applyToggleSubtask, mergeCategories, mergeTasksById } from './storeReducers';
import type {
  AppView, Category, DateFormatPreset, DeletedTask, MottoRotationMode, ParseResult,
  ScheduleMode, Subtask, SyncStatus, TaskFilter, TaskItem, TaskLayoutMode, TimeFormat,
} from './types';

export interface TrackerState {
  readonly tasks: readonly TaskItem[];
  readonly deletedTasks: readonly DeletedTask[];
  readonly categories: readonly Category[];
  readonly neonAccent: string;
  readonly headerMottos: readonly string[];
  readonly mottoRotationMode: MottoRotationMode;
  readonly mottoIntervalMinutes: number;
  readonly activeMottoIndex: number;
  readonly scheduleMode: ScheduleMode;
  readonly taskLayoutMode: TaskLayoutMode;
  readonly defaultView: AppView;
  readonly timeFormat: TimeFormat;
  readonly dateFormatPreset: DateFormatPreset;
  readonly showNavClock: boolean;
  readonly clock24h: boolean;
  readonly requireTwoStepDelete: boolean;
  readonly activeFilter: TaskFilter;
  readonly syncStatus: SyncStatus;
  readonly lastSyncedAt: string | null;
  readonly syncError: string | null;

  addTask: (input: unknown) => ParseResult<TaskItem>;
  updateTask: (taskId: string, updated: TaskItem) => void;
  importJsonTasks: (rawJson: string) => ParseResult<TaskItem[]>;
  appendSubtasksFromJson: (taskId: string, subtasks: readonly Subtask[]) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  toggleRevision: (taskId: string, subtaskId?: string) => void;
  removeTask: (taskId: string) => void;
  restoreTask: (taskId: string) => void;
  deleteTaskPermanently: (taskId: string) => void;
  emptyTrash: () => void;
  replaceAllTasks: (tasks: readonly TaskItem[]) => void;
  addCategory: (name: string, color: string) => Category | null;
  updateCategory: (id: string, patch: { name?: string; color?: string }) => void;
  removeCategory: (id: string) => boolean;
  setNeonAccent: (hex: string) => void; addHeaderMotto: (text: string) => void; removeHeaderMotto: (index: number) => void;
  setMottoRotationMode: (mode: MottoRotationMode) => void; setMottoIntervalMinutes: (minutes: number) => void;
  setActiveMottoIndex: (index: number) => void; resetHeaderMottos: () => void; setScheduleMode: (mode: ScheduleMode) => void;
  setTaskLayoutMode: (mode: TaskLayoutMode) => void; setDefaultView: (view: AppView) => void; setTimeFormat: (format: TimeFormat) => void;
  setDateFormatPreset: (preset: DateFormatPreset) => void; setShowNavClock: (show: boolean) => void; setClock24h: (use24h: boolean) => void;
  setRequireTwoStepDelete: (enabled: boolean) => void; setActiveFilter: (filter: TaskFilter) => void;
  setSyncStatus: (status: SyncStatus, error?: string | null) => void; loadDemoData: (mode?: 'replace' | 'merge') => void;
  clearAllTasks: () => void; resetTracker: () => void;
}

const DEFAULT_MOTTOS: readonly string[] = [DEFAULT_HEADER_MOTTO];
const DEFAULT_PREFS = {
  neonAccent: DEFAULT_NEON_ACCENT, headerMottos: DEFAULT_MOTTOS, mottoRotationMode: 'daily' as MottoRotationMode,
  mottoIntervalMinutes: 15, activeMottoIndex: 0, scheduleMode: 'auto' as ScheduleMode, taskLayoutMode: 'card' as TaskLayoutMode,
  defaultView: 'tasks' as AppView, timeFormat: 'base60' as TimeFormat, dateFormatPreset: 'ddd_d_mmm_yyyy' as DateFormatPreset,
  showNavClock: false, clock24h: false, requireTwoStepDelete: true, activeFilter: 'all' as TaskFilter,
};

export const useTrackerStore = create<TrackerState>()(
  persist(
    (set, get) => ({
      tasks: [], deletedTasks: [], categories: DEFAULT_CATEGORIES, ...DEFAULT_PREFS, syncStatus: 'idle', lastSyncedAt: null, syncError: null,

      addTask: (input) => {
        const parsed = parseTaskItem(input, 'task');
        if (!parsed.ok) return parsed;
        set((s) => ({ tasks: mergeTasksById(s.tasks, [parsed.data]) }));
        return parsed;
      },
      updateTask: (taskId, updated) => set((s) => ({
        tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, ...updated, id: t.id, createdAt: t.createdAt, updatedAt: new Date().toISOString() } : t)),
      })),
      importJsonTasks: (rawJson) => {
        const parsed = parseBulkTasksJson(rawJson);
        if (!parsed.ok) return parsed;
        set((s) => ({ tasks: mergeTasksById(s.tasks, parsed.data) }));
        return parsed;
      },
      appendSubtasksFromJson: (taskId, incoming) => {
        if (!incoming.length) return;
        set((s) => ({ tasks: s.tasks.map((t) => (t.id === taskId ? applyAppendSubtasks(t, incoming, new Date().toISOString()) : t)) }));
      },
      toggleSubtask: (taskId, subtaskId) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === taskId ? applyToggleSubtask(t, subtaskId, new Date().toISOString()) : t)) })),
      toggleRevision: (taskId, subtaskId) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === taskId ? applyToggleRevision(t, subtaskId, new Date().toISOString()) : t)) })),

      removeTask: (taskId) => set((s) => {
        const target = s.tasks.find((t) => t.id === taskId);
        return target ? { tasks: s.tasks.filter((t) => t.id !== taskId), deletedTasks: [{ ...target, deletedAt: new Date().toISOString() }, ...s.deletedTasks] } : s;
      }),
      restoreTask: (taskId) => set((s) => {
        const target = s.deletedTasks.find((t) => t.id === taskId);
        if (!target) return s;
        const { deletedAt: _d, ...restored } = target;
        return { deletedTasks: s.deletedTasks.filter((t) => t.id !== taskId), tasks: mergeTasksById(s.tasks, [restored]) };
      }),
      deleteTaskPermanently: (taskId) => set((s) => ({ deletedTasks: s.deletedTasks.filter((t) => t.id !== taskId) })),
      emptyTrash: () => set({ deletedTasks: [] }),
      replaceAllTasks: (tasks) => set({ tasks: [...tasks] }),

      addCategory: (name, color) => {
        const clean = name.trim();
        if (!clean) return null;
        const base = slugifyCategory(clean);
        const existing = new Set(get().categories.map((c) => c.id));
        const id = existing.has(base) ? `${base}-${Date.now().toString(36).slice(-4)}` : base;
        const created: Category = { id, name: clean, color: normalizeHexColor(color) };
        set((s) => ({ categories: [...s.categories, created] }));
        return created;
      },
      updateCategory: (id, patch) => set((s) => ({
        categories: s.categories.map((c) => (c.id === id ? { ...c, ...(patch.name?.trim() ? { name: patch.name.trim() } : {}), ...(patch.color ? { color: normalizeHexColor(patch.color, c.color) } : {}) } : c)),
      })),
      removeCategory: (id) => {
        const { tasks, categories } = get();
        if (id === 'general' || tasks.some((t) => t.categoryId === id)) return false;
        const target = categories.find((c) => c.id === id);
        if (!target || target.isDefault) return false;
        set({ categories: categories.filter((c) => c.id !== id) });
        return true;
      },
      setNeonAccent: (hex) => set({ neonAccent: normalizeHexColor(hex, DEFAULT_NEON_ACCENT) }),
      addHeaderMotto: (text) => { const clean = text.trim(); if (clean) set((s) => (s.headerMottos.includes(clean) ? s : { headerMottos: [...s.headerMottos, clean] })); },
      removeHeaderMotto: (index) => set((s) => {
        if (s.headerMottos.length <= 1) return s;
        const next = s.headerMottos.filter((_, i) => i !== index);
        return { headerMottos: next, activeMottoIndex: Math.min(s.activeMottoIndex, next.length - 1) };
      }),
      setMottoRotationMode: (mottoRotationMode) => set({ mottoRotationMode }),
      setMottoIntervalMinutes: (minutes) => set({ mottoIntervalMinutes: clampMottoInterval(minutes) }),
      setActiveMottoIndex: (index) => set((s) => ({ activeMottoIndex: Math.max(0, Math.min(s.headerMottos.length - 1, Math.trunc(index))) })),
      resetHeaderMottos: () => set({ headerMottos: DEFAULT_MOTTOS, activeMottoIndex: 0, mottoRotationMode: 'daily', mottoIntervalMinutes: 15 }),
      setScheduleMode: (scheduleMode) => set({ scheduleMode }),
      setTaskLayoutMode: (taskLayoutMode) => set({ taskLayoutMode }),
      setDefaultView: (defaultView) => set({ defaultView }),
      setTimeFormat: (timeFormat) => set({ timeFormat }),
      setDateFormatPreset: (dateFormatPreset) => set({ dateFormatPreset }),
      setShowNavClock: (showNavClock) => set({ showNavClock }),
      setClock24h: (clock24h) => set({ clock24h }),
      setRequireTwoStepDelete: (requireTwoStepDelete) => set({ requireTwoStepDelete }),
      setActiveFilter: (activeFilter) => set({ activeFilter }),
      setSyncStatus: (syncStatus, error = null) => set((s) => ({ syncStatus, syncError: syncStatus === 'error' ? error : null, lastSyncedAt: syncStatus === 'synced' ? new Date().toISOString() : s.lastSyncedAt })),
      loadDemoData: (mode = 'replace') => {
        const seed = buildDemoTrackerSeed();
        set((s) => ({ categories: mergeCategories(s.categories, seed.categories), tasks: mode === 'merge' ? mergeTasksById(s.tasks, seed.tasks) : seed.tasks, headerMottos: Array.from(new Set([...s.headerMottos, ...seed.headerMottos])) }));
      },
      clearAllTasks: () => set({ tasks: [] }),
      resetTracker: () => set({ tasks: [], deletedTasks: [], categories: DEFAULT_CATEGORIES, ...DEFAULT_PREFS }),
    }),
    {
      name: 'kd-tracker-store',
      version: 4,
      migrate: (persisted) => {
        const raw = (persisted ?? {}) as Record<string, unknown>;
        if (!Array.isArray(raw.headerMottos) || raw.headerMottos.length === 0) { raw.headerMottos = [typeof raw.headerMotto === 'string' && raw.headerMotto.trim() ? raw.headerMotto.trim() : DEFAULT_HEADER_MOTTO]; delete raw.headerMotto; }
        if (!Array.isArray(raw.deletedTasks)) raw.deletedTasks = [];
        if (typeof raw.requireTwoStepDelete !== 'boolean') raw.requireTwoStepDelete = true;
        if (!raw.dateFormatPreset) raw.dateFormatPreset = 'ddd_d_mmm_yyyy';
        if (typeof raw.showNavClock !== 'boolean') raw.showNavClock = false;
        if (typeof raw.clock24h !== 'boolean') raw.clock24h = false;
        return raw;
      },
    },
  ),
);
