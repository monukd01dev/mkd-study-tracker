/**
 * Post-login migration trigger and modal action hook.
 * Checks users/{uid} metadata ONCE immediately after interactive Login/Signup
 * (never on page reload) and switches syncMode to 'firebase' only on explicit user action.
 */

import { useCallback } from 'react';
import { useShallow } from 'zustand/react/shallow';
import type { AuthUser } from '../../auth/services/authService';
import { useAuthStore } from '../../auth/state/useAuthStore';
import { useTrackerStore } from '../../tracker/state/store';
import { buildSyncSnapshot } from '../../tracker/sync/snapshot';
import { CLOUD_MIGRATION_COPY } from '../config/cloudMigrationCopy';
import { CLOUD_SYNC_ERRORS } from '../config/cloudSyncErrors';
import { saveSafetyBackup } from '../services/safetyVault';
import { useCloudSyncStore } from '../state/useCloudSyncStore';
import { hasBeenPromptedForMigration, markPromptedForMigration, useMigrationStore } from '../state/useMigrationStore';

/** Run a single on-demand metadata check right after an interactive Login or Signup. */
export async function triggerPostLoginCheck(user: AuthUser): Promise<void> {
  if (hasBeenPromptedForMigration(user.uid)) return;
  markPromptedForMigration(user.uid);
  const { fetchCloudMeta } = await import('../services/firestoreSyncService');
  const res = await fetchCloudMeta(user.uid);
  if (!res.ok) return;
  const hasBackup = Boolean(res.data?.lastSyncedAt);
  useMigrationStore.getState().openPrompt({
    hasBackup,
    lastSyncedAt: res.data?.lastSyncedAt ?? null,
    cloudBytes: res.data?.snapshotBytes ?? null,
  });
}

export function usePostLoginMigration() {
  const user = useAuthStore((s) => s.user);
  const setSyncMode = useCloudSyncStore((s) => s.setSyncMode);
  const markSynced = useCloudSyncStore((s) => s.markSynced);
  const bumpVaultRevision = useCloudSyncStore((s) => s.bumpVaultRevision);
  const state = useMigrationStore(useShallow((s) => ({
    open: s.open, hasBackup: s.hasBackup, lastSyncedAt: s.lastSyncedAt,
    cloudBytes: s.cloudBytes, busyAction: s.busyAction, error: s.error,
    closePrompt: s.closePrompt, setBusyAction: s.setBusyAction, setError: s.setError,
  })));

  const handlePullBackup = useCallback(async () => {
    if (!user || state.busyAction) return;
    const toast = useTrackerStore.getState().showToast;
    state.setError(null);
    state.setBusyAction('pull');
    const { pullSnapshotFromCloud } = await import('../services/firestoreSyncService');
    const fallbackPrefs = buildSyncSnapshot(useTrackerStore.getState()).preferences;
    const res = await pullSnapshotFromCloud(user.uid, fallbackPrefs, { allowMigration: true });
    state.setBusyAction(null);
    if (!res.ok) { state.setError(res.error); toast(res.error, { tone: 'warning' }); return; }
    if (!res.data) { state.closePrompt(); return; }
    saveSafetyBackup('firebase-migration', JSON.stringify(buildSyncSnapshot(useTrackerStore.getState())));
    bumpVaultRevision();
    const applied = useTrackerStore.getState().importSnapshotJson(JSON.stringify(res.data.snapshot), { skipBackup: true });
    if (!applied.ok) {
      const msg = CLOUD_SYNC_ERRORS['invalid-snapshot'];
      state.setError(msg);
      toast(msg, { tone: 'warning' });
      return;
    }
    setSyncMode('firebase');
    markSynced(res.data.pushedAt ?? new Date().toISOString(), res.data.snapshotBytes);
    toast(CLOUD_MIGRATION_COPY.common.pullSuccess, { tone: 'success' });
    state.closePrompt();
  }, [user, state, setSyncMode, markSynced, bumpVaultRevision]);

  const handlePushLocal = useCallback(async () => {
    if (!user || state.busyAction) return;
    const toast = useTrackerStore.getState().showToast;
    state.setError(null);
    state.setBusyAction('push');
    const { pushSnapshotToCloud } = await import('../services/firestoreSyncService');
    const snapshot = buildSyncSnapshot(useTrackerStore.getState());
    const res = await pushSnapshotToCloud(user, snapshot, { allowMigration: true });
    state.setBusyAction(null);
    if (!res.ok) { state.setError(res.error); toast(res.error, { tone: 'warning' }); return; }
    setSyncMode('firebase');
    markSynced(res.syncedAt, res.snapshotBytes);
    toast(CLOUD_MIGRATION_COPY.common.pushSuccess, { tone: 'success' });
    state.closePrompt();
  }, [user, state, setSyncMode, markSynced]);

  const handleDecideLater = useCallback(() => {
    useTrackerStore.getState().showToast(CLOUD_MIGRATION_COPY.common.laterToast, { tone: 'info' });
    state.closePrompt();
  }, [state]);

  return { ...state, handlePullBackup, handlePushLocal, handleDecideLater };
}
