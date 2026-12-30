/**
 * Zustand state store with strict profile/mode ownership guards,
 * Recycle Bin, categories, rotating mottos, toast notices, and Gist sync.
 */

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { SAFE_MODE_COPY } from '../../cloud/config/safeModeCopy';
import { createSafeLocalStorage, isPersistenceLocked } from '../../cloud/services/persistenceLock';
import { buildResetProfilePatch } from '../io/jsonPackActions';
import { type ChecklistSlice, createChecklistSlice } from '../checklists/checklistSlice';
import { normalizeChecklists, normalizeDeletedChecklists } from '../checklists/schema';
import { normalizeThemeMode, type ColorTheme } from '../core/colorSystem';
import { DEFAULT_CATEGORIES, DEFAULT_HEADER_MOTTO, DEFAULT_NEON_ACCENT, inferCategoryMode, LEGACY_HARSH_ACCENT, migrateCategoriesMode, normalizeHexColor, slugifyCategory } from '../core/defaults';
import { clampMottoInterval } from '../core/mottoSelector';
import { createToast, getProfileName, resolveTargetProfileId } from './profileGuards';
import { DEFAULT_PROFILES, getActiveAppMode, getProfileMode, isReadingTask, migrateTasksToProfiles, normalizeActiveProfileIds, normalizeProfiles } from '../core/profiles';
import { createProfileSlice, type ProfileSlice } from './profileSlice';
import { createSectionSlice, type SectionSlice } from '../sections/sectionSlice';
import { migrateTaskSections } from '../sections/sectionUtils';
import { parseBulkTasksJson, parseTaskItem } from '../core/schema';
import { buildDemoTrackerSeed } from '../seed/seedData';
import { applyAppendSubtasks, applyRemoveCategory, applyToggleRevision, applyToggleSubtask, mergeCategories, mergeTasksById, moveSubtaskById, moveTaskById } from './storeReducers';
import { createSyncSlice, DEFAULT_SYNC_CONFIG, type SyncSlice } from '../sync/syncSlice';
import type { AppMode, AppView, Category, DateFormatPreset, DeletedTask, MottoRotationMode, ParseResult, ScheduleMode, Subtask, TaskFilter, TaskItem, TaskLayoutMode, TimeFormat } from '../core/types';

export interface TrackerState extends SyncSlice, ProfileSlice, SectionSlice, ChecklistSlice {
  readonly tasks: readonly TaskItem[]; readonly deletedTasks: readonly DeletedTask[]; readonly categories: readonly Category[];
  readonly neonAccent: string; readonly headerMottos: readonly string[]; readonly mottoRotationMode: MottoRotationMode;
  readonly mottoIntervalMinutes: number; readonly activeMottoIndex: number; readonly scheduleMode: ScheduleMode;
  readonly taskLayoutMode: TaskLayoutMode; readonly defaultView: AppView; readonly timeFormat: TimeFormat;
  readonly dateFormatPreset: DateFormatPreset; readonly showNavClock: boolean; readonly clock24h: boolean;
  readonly requireTwoStepDelete: boolean; readonly themeMode: ColorTheme; readonly hasSeededInitialData: boolean; readonly activeFilter: TaskFilter;

  resolveTargetProfileId: (explicitProfileId?: string, requiredMode?: AppMode) => string | null;
  addTask: (input: unknown) => ParseResult<TaskItem>; updateTask: (taskId: string, updated: TaskItem) => void;
  importJsonTasks: (rawJson: string) => ParseResult<TaskItem[]>; appendSubtasksFromJson: (taskId: string, subtasks: readonly Subtask[]) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void; toggleRevision: (taskId: string, subtaskId?: string) => void;
  removeTask: (taskId: string) => void; restoreTask: (taskId: string) => void; deleteTaskPermanently: (taskId: string) => void;
  reorderTasks: (activeId: string, overId: string) => void; reorderSubtasks: (taskId: string, activeId: string, overId: string) => void;
  emptyTrash: () => void; replaceAllTasks: (tasks: readonly TaskItem[]) => void;
  addCategory: (name: string, color: string, mode?: AppMode) => Category | null; updateCategory: (id: string, patch: { name?: string; color?: string }) => void;
  removeCategory: (id: string, reassignToId?: string) => boolean; setNeonAccent: (hex: string) => void; addHeaderMotto: (text: string) => void;
  removeHeaderMotto: (index: number) => void; setMottoRotationMode: (mode: MottoRotationMode) => void; setMottoIntervalMinutes: (minutes: number) => void;
  setActiveMottoIndex: (index: number) => void; resetHeaderMottos: () => void; setScheduleMode: (mode: ScheduleMode) => void;
  setTaskLayoutMode: (mode: TaskLayoutMode) => void; setDefaultView: (view: AppView) => void; setTimeFormat: (format: TimeFormat) => void;
  setDateFormatPreset: (preset: DateFormatPreset) => void; setShowNavClock: (show: boolean) => void; setClock24h: (use24h: boolean) => void;
  setRequireTwoStepDelete: (enabled: boolean) => void; setThemeMode: (mode: ColorTheme) => void; setActiveFilter: (filter: TaskFilter) => void;
  loadDemoData: (mode?: 'replace' | 'merge') => void; seedFirstRunIfNeeded: () => void; clearAllTasks: () => void; resetSingleProfile: (profileId: string, mode: 'clear' | 'progress-only') => void; applyPackPatch: (patch: Partial<TrackerState>, toastMsg: string) => void; resetTracker: () => void;
}

const DEFAULT_MOTTOS: readonly string[] = [DEFAULT_HEADER_MOTTO];
const DEFAULT_PREFS = {
  neonAccent: DEFAULT_NEON_ACCENT, headerMottos: DEFAULT_MOTTOS, mottoRotationMode: 'daily' as MottoRotationMode,
  mottoIntervalMinutes: 15, activeMottoIndex: 0, scheduleMode: 'auto' as ScheduleMode, taskLayoutMode: 'card' as TaskLayoutMode,
  defaultView: 'tasks' as AppView, timeFormat: 'base60' as TimeFormat, dateFormatPreset: 'ddd_d_mmm_yyyy' as DateFormatPreset,
  showNavClock: false, clock24h: false, requireTwoStepDelete: true, themeMode: normalizeThemeMode(typeof window !== 'undefined' ? (() => { try { return window.localStorage.getItem('nb-tracker-theme'); } catch { return 'dark'; } })() : 'dark'), hasSeededInitialData: false, activeFilter: 'all' as TaskFilter,
};
const dirtyFlag = (s: TrackerState) => (s.syncConfig.provider === 'github-gist' ? { hasUnsyncedChanges: true } : {});
const ownsTask = (s: TrackerState, task: TaskItem | undefined): boolean => Boolean(task?.profileId && s.activeProfileIds.includes(task.profileId));

export const useTrackerStore = create<TrackerState>()(
  persist(
    (set, get) => ({
      tasks: [], deletedTasks: [], categories: DEFAULT_CATEGORIES, ...DEFAULT_PREFS,
      ...createSyncSlice(set, get), ...createProfileSlice(set, get), ...createSectionSlice(set, get), ...createChecklistSlice(set, get),

      resolveTargetProfileId: (explicitId, requiredMode) => resolveTargetProfileId(get().profiles, get().activeProfileIds, explicitId, requiredMode),

      addTask: (input) => {
        const s = get();
        const mode = getActiveAppMode(s.profiles, s.activeProfileIds);
        const parsed = parseTaskItem(input, 'task');
        if (!parsed.ok) return parsed;
        const targetId = resolveTargetProfileId(s.profiles, s.activeProfileIds, parsed.data.profileId, parsed.data.reading ? 'reader' : mode);
        if (!targetId) return { ok: false, errors: [{ path: 'profileId', message: 'Selected profile does not match the active mode.' }] };
        const created: TaskItem = { ...parsed.data, profileId: targetId }; const pName = getProfileName(s.profiles, targetId); const itemMode: AppMode = created.reading ? 'reader' : 'study';
        const msg = created.sourcePlaylistId ? `Imported "${created.title}" (${created.subtasks.length} subtasks) into ${pName}` : `Added "${created.title}" into ${pName}`;
        set((cur) => ({ tasks: mergeTasksById(cur.tasks, [created]), lastToast: createToast(msg, { profileName: pName, mode: itemMode }), ...dirtyFlag(cur) })); return { ok: true, data: created };
      },

      updateTask: (taskId, updated) => set((s) => {
        const existing = s.tasks.find((t) => t.id === taskId); if (!existing || !ownsTask(s, existing)) return s;
        const pName = getProfileName(s.profiles, existing.profileId);
        return { tasks: s.tasks.map((t) => (t.id === taskId ? { ...updated, id: t.id, profileId: t.profileId, createdAt: t.createdAt, updatedAt: new Date().toISOString() } : t)), lastToast: createToast(`Saved changes to "${updated.title}"`, { profileName: pName, mode: existing.reading ? 'reader' : 'study', tone: 'success' }), ...dirtyFlag(s) };
      }),

      importJsonTasks: (rawJson) => {
        const s = get();
        const mode = getActiveAppMode(s.profiles, s.activeProfileIds);
        const targetId = resolveTargetProfileId(s.profiles, s.activeProfileIds, undefined, mode);
        if (!targetId) return { ok: false, errors: [{ path: 'profileId', message: 'No active profile available for import.' }] };
        const parsed = parseBulkTasksJson(rawJson); if (!parsed.ok) return parsed;
        const stamped = parsed.data.map((t) => ({ ...t, profileId: resolveTargetProfileId(s.profiles, s.activeProfileIds, t.profileId, mode) ?? targetId })); const pName = getProfileName(s.profiles, targetId);
        set((cur) => ({ tasks: mergeTasksById(cur.tasks, stamped), lastToast: createToast(`Imported ${stamped.length} ${stamped.length === 1 ? 'item' : 'items'} into ${pName}`, { profileName: pName, mode }), ...dirtyFlag(cur) })); return { ok: true, data: stamped };
      },

      appendSubtasksFromJson: (taskId, incoming) => { if (incoming.length) set((s) => ({ tasks: s.tasks.map((t) => (t.id === taskId && ownsTask(s, t) ? applyAppendSubtasks(t, incoming, new Date().toISOString()) : t)), ...dirtyFlag(s) })); },
      toggleSubtask: (tid, sid) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === tid && ownsTask(s, t) ? applyToggleSubtask(t, sid, new Date().toISOString()) : t)), ...dirtyFlag(s) })),
      toggleRevision: (tid, sid) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === tid && ownsTask(s, t) ? applyToggleRevision(t, sid, new Date().toISOString()) : t)), ...dirtyFlag(s) })),
      removeTask: (tid) => set((s) => { const target = s.tasks.find((t) => t.id === tid); if (!target || !ownsTask(s, target)) return s; const pName = getProfileName(s.profiles, target.profileId); return { tasks: s.tasks.filter((t) => t.id !== tid), deletedTasks: [{ ...target, deletedAt: new Date().toISOString() }, ...s.deletedTasks], lastToast: createToast(`Moved "${target.title}" to Bin`, { profileName: pName, mode: isReadingTask(target, s.profiles) ? 'reader' : 'study', tone: 'info' }), ...dirtyFlag(s) }; }),
      restoreTask: (tid) => set((s) => { const target = s.deletedTasks.find((t) => t.id === tid); if (!target) return s; const activeMode = getActiveAppMode(s.profiles, s.activeProfileIds); const itemMode: AppMode = isReadingTask(target, s.profiles) ? 'reader' : 'study'; if (itemMode !== activeMode) return s; const { deletedAt: _d, ...restored } = target; const pName = getProfileName(s.profiles, target.profileId); return { deletedTasks: s.deletedTasks.filter((t) => t.id !== tid), tasks: mergeTasksById(s.tasks, [restored]), lastToast: createToast(`Restored "${target.title}" to ${pName}`, { profileName: pName, mode: itemMode, tone: 'success' }), ...dirtyFlag(s) }; }),
      deleteTaskPermanently: (tid) => set((s) => ({ deletedTasks: s.deletedTasks.filter((t) => t.id !== tid), ...dirtyFlag(s) })),
      reorderTasks: (a, b) => set((s) => (!ownsTask(s, s.tasks.find((t) => t.id === a)) || !ownsTask(s, s.tasks.find((t) => t.id === b)) ? s : { tasks: moveTaskById(s.tasks, a, b), ...dirtyFlag(s) })),
      reorderSubtasks: (tid, a, b) => set((s) => ({ tasks: s.tasks.map((t) => (t.id === tid && ownsTask(s, t) ? moveSubtaskById(t, a, b, new Date().toISOString()) : t)), ...dirtyFlag(s) })),
      emptyTrash: () => set((s) => {
        const activeMode = getActiveAppMode(s.profiles, s.activeProfileIds);
        const keepTasks = s.deletedTasks.filter((t) => !(t.profileId && s.activeProfileIds.includes(t.profileId) && (isReadingTask(t, s.profiles) ? 'reader' : 'study') === activeMode));
        const keepChk = activeMode === 'study' ? s.deletedChecklists.filter((c) => !s.activeProfileIds.includes(c.profileId)) : s.deletedChecklists;
        return { deletedTasks: keepTasks, deletedChecklists: keepChk, lastToast: createToast(`Emptied ${activeMode === 'reader' ? 'Bookshelf' : 'Study'} Bin`, { tone: 'info' }), ...dirtyFlag(s) };
      }), replaceAllTasks: (tasks) => set((s) => ({ tasks: [...tasks], ...dirtyFlag(s) })),

      addCategory: (name, color, mode) => {
        const s = get(); const resolvedMode = mode ?? getActiveAppMode(s.profiles, s.activeProfileIds);
        const clean = name.trim(); if (!clean) return null; const base = slugifyCategory(clean);
        const existing = new Set(s.categories.map((c) => c.id));
        const id = existing.has(base) ? `${base}-${Date.now().toString(36).slice(-4)}` : base;
        const created: Category = { id, name: clean, color: normalizeHexColor(color), mode: resolvedMode };
        set((cur) => ({ categories: [...cur.categories, created], ...dirtyFlag(cur) })); return created;
      },
      updateCategory: (id, patch) => set((s) => {
        const activeMode = getActiveAppMode(s.profiles, s.activeProfileIds);
        return { categories: s.categories.map((c) => (c.id === id && inferCategoryMode(c) === activeMode ? { ...c, ...(patch.name?.trim() ? { name: patch.name.trim() } : {}), ...(patch.color ? { color: normalizeHexColor(patch.color, c.color) } : {}) } : c)), ...dirtyFlag(s) };
      }),
      removeCategory: (id, reassignToId) => {
        const s = get(); const target = s.categories.find((c) => c.id === id);
        if (!target || inferCategoryMode(target) !== getActiveAppMode(s.profiles, s.activeProfileIds)) return false;
        const res = applyRemoveCategory(s.categories, s.tasks, s.deletedTasks, id, reassignToId);
        if (!res) return false; set((cur) => ({ ...res, ...dirtyFlag(cur) })); return true;
      },

      setNeonAccent: (hex) => set((s) => ({ neonAccent: normalizeHexColor(hex, DEFAULT_NEON_ACCENT), ...dirtyFlag(s) })),
      addHeaderMotto: (text) => { const clean = text.trim(); if (clean) set((s) => (s.headerMottos.includes(clean) ? s : { headerMottos: [...s.headerMottos, clean], ...dirtyFlag(s) })); },
      removeHeaderMotto: (index) => set((s) => { if (s.headerMottos.length <= 1) return s; const next = s.headerMottos.filter((_, i) => i !== index); return { headerMottos: next, activeMottoIndex: Math.min(s.activeMottoIndex, next.length - 1), ...dirtyFlag(s) }; }),
      setMottoRotationMode: (mottoRotationMode) => set((s) => ({ mottoRotationMode, ...dirtyFlag(s) })),
      setMottoIntervalMinutes: (minutes) => set((s) => ({ mottoIntervalMinutes: clampMottoInterval(minutes), ...dirtyFlag(s) })),
      setActiveMottoIndex: (index) => set((s) => ({ activeMottoIndex: Math.max(0, Math.min(s.headerMottos.length - 1, Math.trunc(index))), ...dirtyFlag(s) })),
      resetHeaderMottos: () => set((s) => ({ headerMottos: DEFAULT_MOTTOS, activeMottoIndex: 0, mottoRotationMode: 'daily', mottoIntervalMinutes: 15, ...dirtyFlag(s) })),
      setScheduleMode: (scheduleMode) => set((s) => ({ scheduleMode, ...dirtyFlag(s) })), setTaskLayoutMode: (taskLayoutMode) => set((s) => ({ taskLayoutMode, ...dirtyFlag(s) })),
      setDefaultView: (defaultView) => set((s) => ({ defaultView, ...dirtyFlag(s) })), setTimeFormat: (timeFormat) => set((s) => ({ timeFormat, ...dirtyFlag(s) })),
      setDateFormatPreset: (dateFormatPreset) => set((s) => ({ dateFormatPreset, ...dirtyFlag(s) })), setShowNavClock: (showNavClock) => set((s) => ({ showNavClock, ...dirtyFlag(s) })),
      setClock24h: (clock24h) => set((s) => ({ clock24h, ...dirtyFlag(s) })), setRequireTwoStepDelete: (requireTwoStepDelete) => set((s) => ({ requireTwoStepDelete, ...dirtyFlag(s) })),
      setThemeMode: (themeMode) => set((s) => ({ themeMode: normalizeThemeMode(themeMode), ...dirtyFlag(s) })),
      setActiveFilter: (activeFilter) => set({ activeFilter }),
      loadDemoData: (mode = 'replace') => { if (isPersistenceLocked()) { set({ lastToast: createToast(SAFE_MODE_COPY.readOnlyBlocked, { tone: 'warning' }) }); return; } const seed = buildDemoTrackerSeed(); set((s) => ({ categories: mergeCategories(s.categories, seed.categories), tasks: mode === 'merge' ? mergeTasksById(s.tasks, seed.tasks) : seed.tasks, checklists: mode === 'merge' ? [...s.checklists.filter((c) => !seed.checklists.some((x) => x.id === c.id)), ...seed.checklists] : seed.checklists, headerMottos: Array.from(new Set([...s.headerMottos, ...seed.headerMottos])), hasSeededInitialData: true, lastToast: createToast(`Loaded demo data (${mode})`, { tone: 'success' }), ...dirtyFlag(s) })); },
      seedFirstRunIfNeeded: () => { if (isPersistenceLocked()) return; const s = get(); if (s.hasSeededInitialData) return; if (s.tasks.length > 0) { set({ hasSeededInitialData: true }); return; } const seed = buildDemoTrackerSeed(); set((cur) => ({ categories: mergeCategories(cur.categories, seed.categories), tasks: seed.tasks, checklists: seed.checklists, headerMottos: Array.from(new Set([...cur.headerMottos, ...seed.headerMottos])), hasSeededInitialData: true })); },
      resetSingleProfile: (pid, mode) => { if (isPersistenceLocked()) { set({ lastToast: createToast(SAFE_MODE_COPY.readOnlyBlocked, { tone: 'warning' }) }); return; } const res = buildResetProfilePatch(get(), pid, mode); if (!res) return; set((s) => ({ ...res.patch, lastToast: createToast(mode === 'clear' ? `Cleared all items in ${res.profileName}` : `Reset progress in ${res.profileName}`, { profileName: res.profileName, tone: 'info' }), ...dirtyFlag(s) })); },
      applyPackPatch: (patch, toastMsg) => { if (isPersistenceLocked()) { set({ lastToast: createToast(SAFE_MODE_COPY.readOnlyBlocked, { tone: 'warning' }) }); return; } set((s) => ({ ...patch, lastToast: createToast(toastMsg, { tone: 'success' }), ...dirtyFlag(s) })); },
      clearAllTasks: () => { if (isPersistenceLocked()) { set({ lastToast: createToast(SAFE_MODE_COPY.readOnlyBlocked, { tone: 'warning' }) }); return; } set((s) => ({ tasks: [], hasSeededInitialData: true, ...dirtyFlag(s) })); }, resetTracker: () => { if (isPersistenceLocked()) { set({ lastToast: createToast(SAFE_MODE_COPY.readOnlyBlocked, { tone: 'warning' }) }); return; } set((s) => ({ tasks: [], checklists: [], deletedChecklists: [], deletedTasks: [], categories: DEFAULT_CATEGORIES, profiles: DEFAULT_PROFILES, activeProfileIds: [DEFAULT_PROFILES[0].id], activeStudyTab: 'tasks', ...DEFAULT_PREFS, hasSeededInitialData: true, ...dirtyFlag(s) })); },
    }),
    {
      name: 'kd-tracker-store', version: 11, storage: createJSONStorage(createSafeLocalStorage),
      partialize: (s) => ({
        tasks: s.tasks, checklists: s.checklists, deletedChecklists: s.deletedChecklists, deletedTasks: s.deletedTasks, categories: s.categories, profiles: s.profiles, activeProfileIds: s.activeProfileIds, neonAccent: s.neonAccent,
        headerMottos: s.headerMottos, mottoRotationMode: s.mottoRotationMode, mottoIntervalMinutes: s.mottoIntervalMinutes, activeMottoIndex: s.activeMottoIndex,
        scheduleMode: s.scheduleMode, taskLayoutMode: s.taskLayoutMode, defaultView: s.defaultView, timeFormat: s.timeFormat, dateFormatPreset: s.dateFormatPreset,
        showNavClock: s.showNavClock, clock24h: s.clock24h, requireTwoStepDelete: s.requireTwoStepDelete, themeMode: s.themeMode, hasSeededInitialData: s.hasSeededInitialData,
        syncConfig: s.syncConfig, hasUnsyncedChanges: s.hasUnsyncedChanges,
      }),
      migrate: (persisted) => {
        const raw = (persisted ?? {}) as Record<string, unknown>;
        if (!Array.isArray(raw.headerMottos) || raw.headerMottos.length === 0) { raw.headerMottos = [typeof raw.headerMotto === 'string' && raw.headerMotto.trim() ? raw.headerMotto.trim() : DEFAULT_HEADER_MOTTO]; delete raw.headerMotto; }
        if (!Array.isArray(raw.deletedTasks)) raw.deletedTasks = []; if (typeof raw.requireTwoStepDelete !== 'boolean') raw.requireTwoStepDelete = true;
        if (!raw.dateFormatPreset) raw.dateFormatPreset = 'ddd_d_mmm_yyyy'; if (typeof raw.showNavClock !== 'boolean') raw.showNavClock = false;
        if (typeof raw.neonAccent === 'string' && raw.neonAccent.trim().toUpperCase() === LEGACY_HARSH_ACCENT) raw.neonAccent = DEFAULT_NEON_ACCENT;
        if (typeof raw.clock24h !== 'boolean') raw.clock24h = false; raw.themeMode = raw.themeMode ? normalizeThemeMode(raw.themeMode) : DEFAULT_PREFS.themeMode; if (!raw.syncConfig || typeof raw.syncConfig !== 'object') raw.syncConfig = DEFAULT_SYNC_CONFIG;
        if (typeof raw.hasUnsyncedChanges !== 'boolean') raw.hasUnsyncedChanges = false;
        const profiles = normalizeProfiles(raw.profiles); raw.profiles = profiles; raw.activeProfileIds = normalizeActiveProfileIds(raw.activeProfileIds, profiles);
        const fallbackStudyId = profiles.find((p) => getProfileMode(p) === 'study')?.id ?? profiles[0]?.id;
        raw.checklists = normalizeChecklists(raw.checklists, fallbackStudyId); raw.deletedChecklists = normalizeDeletedChecklists(raw.deletedChecklists);
        if (Array.isArray(raw.categories)) raw.categories = migrateCategoriesMode(raw.categories as Category[]);
        if (Array.isArray(raw.tasks)) raw.tasks = migrateTasksToProfiles(raw.tasks as TaskItem[], profiles[0].id).map(migrateTaskSections); return raw;
      },
    },
  ),
);
