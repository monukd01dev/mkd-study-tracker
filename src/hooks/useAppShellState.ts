/**
 * Shallow-selected Zustand state slice consumed by App.tsx so unrelated store
 * updates (toasts, transient UI state) do not re-render the entire shell.
 */

import { useShallow } from 'zustand/react/shallow';
import { useTrackerStore } from '../domains/tracker/state/store';

export function useAppShellState() {
  return useTrackerStore(
    useShallow((s) => ({
      tasks: s.tasks, checklists: s.checklists, deletedChecklists: s.deletedChecklists,
      activeStudyTab: s.activeStudyTab, setActiveStudyTab: s.setActiveStudyTab,
      deletedTasks: s.deletedTasks, categories: s.categories, profiles: s.profiles,
      activeProfileIds: s.activeProfileIds, neonAccent: s.neonAccent, headerMottos: s.headerMottos,
      mottoRotationMode: s.mottoRotationMode, mottoIntervalMinutes: s.mottoIntervalMinutes,
      activeMottoIndex: s.activeMottoIndex, scheduleMode: s.scheduleMode,
      taskLayoutMode: s.taskLayoutMode, defaultView: s.defaultView, timeFormat: s.timeFormat,
      dateFormatPreset: s.dateFormatPreset, showNavClock: s.showNavClock, clock24h: s.clock24h,
      requireTwoStepDelete: s.requireTwoStepDelete, syncConfig: s.syncConfig,
      syncStatus: s.syncStatus, hasUnsyncedChanges: s.hasUnsyncedChanges,
      lastSyncError: s.lastSyncError, conflictData: s.conflictData,
      addTask: s.addTask, updateTask: s.updateTask, importJsonTasks: s.importJsonTasks,
      toggleSubtask: s.toggleSubtask, toggleRevision: s.toggleRevision,
      removeTask: s.removeTask, restoreTask: s.restoreTask,
      deleteTaskPermanently: s.deleteTaskPermanently, restoreChecklist: s.restoreChecklist,
      deleteChecklistPermanently: s.deleteChecklistPermanently, reorderTasks: s.reorderTasks,
      emptyTrash: s.emptyTrash, setScheduleMode: s.setScheduleMode,
      setTaskLayoutMode: s.setTaskLayoutMode, loadDemoData: s.loadDemoData,
      seedFirstRunIfNeeded: s.seedFirstRunIfNeeded, syncPull: s.syncPull,
      syncPush: s.syncPush, resolveConflict: s.resolveConflict, dismissConflict: s.dismissConflict,
    })),
  );
}
