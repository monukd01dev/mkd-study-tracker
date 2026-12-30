/**
 * Lightweight subscriber tracking local tracker edits (tasks, checklists, books,
 * sections, profiles, categories, prefs) without polluting store.ts.
 */

import { useTrackerStore } from '../../tracker/state/store';
import { useCloudSyncStore } from '../state/useCloudSyncStore';
import { isPersistenceLocked } from './persistenceLock';

let suppressNextEdit = false;

/** Temporarily suppress edit tracking when applying a pulled cloud snapshot. */
export function runWithSuppressedEditTracking<T>(fn: () => T): T {
  suppressNextEdit = true;
  try {
    return fn();
  } finally {
    suppressNextEdit = false;
  }
}

/** Attach a single store subscription marking lastLocalEditAt on content mutations. */
export function initLocalEditTracker(): () => void {
  return useTrackerStore.subscribe((state, prev) => {
    if (suppressNextEdit || isPersistenceLocked()) return;
    const changed =
      state.tasks !== prev.tasks
      || state.checklists !== prev.checklists
      || state.deletedTasks !== prev.deletedTasks
      || state.deletedChecklists !== prev.deletedChecklists
      || state.categories !== prev.categories
      || state.profiles !== prev.profiles
      || state.headerMottos !== prev.headerMottos
      || state.neonAccent !== prev.neonAccent
      || state.scheduleMode !== prev.scheduleMode
      || state.taskLayoutMode !== prev.taskLayoutMode
      || state.themeMode !== prev.themeMode;
    if (changed) useCloudSyncStore.getState().markLocalEdit();
  });
}
