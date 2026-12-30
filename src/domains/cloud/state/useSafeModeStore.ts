/**
 * Non-persisted (in-memory only) Zustand store for Read-Only Safe Mode previews.
 * Entering Safe Mode ALWAYS locks localStorage persistence before hydrating history,
 * so live browser data is never touched and hard reload boots back into live data.
 */

import { create } from 'zustand';
import { formatDisplayDate, formatDisplayTime } from '../../tracker/core/dateFormat';
import { useTrackerStore } from '../../tracker/state/store';
import { buildSyncSnapshot, parseSyncSnapshot } from '../../tracker/sync/snapshot';
import { SAFE_MODE_COPY } from '../config/safeModeCopy';
import { setPersistenceLocked } from '../services/persistenceLock';
import { listSafetyBackups, readSafetyBackupJson } from '../services/safetyVault';

export interface ActiveBackupMeta {
  readonly id: string;
  readonly createdAt: number;
  readonly reason: string;
}

interface SafeModeState {
  readonly isSafeMode: boolean;
  readonly activeBackupMeta: ActiveBackupMeta | null;
  readonly liveStateBackupJson: string | null;
  enterSafeMode: (backupId: string) => boolean;
  exitSafeMode: () => void;
}

export const useSafeModeStore = create<SafeModeState>()((set, get) => ({
  isSafeMode: false,
  activeBackupMeta: null,
  liveStateBackupJson: null,

  enterSafeMode: (backupId: string): boolean => {
    const tracker = useTrackerStore.getState();
    const toast = tracker.showToast;
    const entry = listSafetyBackups().find((item) => item.id === backupId);
    const rawJson = readSafetyBackupJson(backupId);
    if (!entry || !rawJson) {
      toast(SAFE_MODE_COPY.loadFailed, { tone: 'warning' });
      return false;
    }
    const prefs = buildSyncSnapshot(tracker).preferences;
    const parsed = parseSyncSnapshot(rawJson, prefs);
    if (!parsed.ok) {
      toast(SAFE_MODE_COPY.loadFailed, { tone: 'warning' });
      return false;
    }

    // Preserve exact live state on first entry so switching snapshots stays lossless.
    const liveJson = get().isSafeMode
      ? get().liveStateBackupJson
      : JSON.stringify(buildSyncSnapshot(tracker));

    // Lock persistence BEFORE hydrating the historical snapshot into memory.
    setPersistenceLocked(true);
    set({
      isSafeMode: true,
      liveStateBackupJson: liveJson,
      activeBackupMeta: {
        id: entry.id,
        createdAt: Date.parse(entry.createdAt) || Date.now(),
        reason: entry.reason,
      },
    });

    const applied = useTrackerStore.getState().importSnapshotJson(rawJson, { skipBackup: true, allowInSafeMode: true });
    if (!applied.ok) {
      // Roll back cleanly if hydration fails unexpectedly.
      if (!get().liveStateBackupJson || liveJson !== get().liveStateBackupJson) {
        setPersistenceLocked(false);
        set({ isSafeMode: false, activeBackupMeta: null, liveStateBackupJson: null });
      }
      toast(SAFE_MODE_COPY.loadFailed, { tone: 'warning' });
      return false;
    }

    const label = `${formatDisplayDate(entry.createdAt, tracker.dateFormatPreset)} • ${formatDisplayTime(new Date(entry.createdAt), tracker.clock24h)}`;
    useTrackerStore.getState().showToast(`${SAFE_MODE_COPY.enteredPrefix} ${label}`, { tone: 'info' });
    return true;
  },

  exitSafeMode: (): void => {
    const { isSafeMode, liveStateBackupJson } = get();
    if (!isSafeMode) return;
    if (liveStateBackupJson) {
      useTrackerStore.getState().importSnapshotJson(liveStateBackupJson, { skipBackup: true, allowInSafeMode: true });
    }
    set({ isSafeMode: false, activeBackupMeta: null, liveStateBackupJson: null });
    setPersistenceLocked(false);
    useTrackerStore.getState().showToast(SAFE_MODE_COPY.exitedToast, { tone: 'success' });
  },
}));
