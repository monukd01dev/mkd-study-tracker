/**
 * Manual on-click Cloud sync hook (Firestore) with live 900 KB size meter.
 * Dynamically imports firestoreSyncService so Firebase Firestore stays in vendor-firebase.
 * ZERO onSnapshot listeners, timers, or automatic background writes.
 */

import { useCallback, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useAuthStore } from '../../auth/state/useAuthStore';
import { useTrackerStore } from '../../tracker/state/store';
import { buildSyncSnapshot } from '../../tracker/sync/snapshot';
import { CLOUD_SYNC_LABELS } from '../config/cloudSyncCopy';
import { CLOUD_SYNC_ERRORS } from '../config/cloudSyncErrors';
import { RESILIENCE_COPY } from '../config/resilienceCopy';
import { SAFE_MODE_COPY } from '../config/safeModeCopy';
import { isPersistenceLocked } from '../services/persistenceLock';
import { saveSafetyBackup } from '../services/safetyVault';
import { useCloudSyncStore } from '../state/useCloudSyncStore';
import { useOnlineStatus } from '../../../hooks/useOnlineStatus';

export const CLOUD_MAX_BYTES = 900 * 1024;
export const CLOUD_MAX_KB = 900;

/** Format byte size rounded up to integer KB for compact UI meters. */
export const bytesToKb = (bytes: number): number => Math.max(0, Math.ceil(bytes / 1024));

export function useCloudSync() {
  const isOnline = useOnlineStatus();
  const user = useAuthStore((s) => s.user);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const {
    syncMode, lastSyncedAt, hasUnsavedChanges, cloudBytes, isPushing, isPulling, isCheckingMeta, lastError, confirmPullOpen,
    setSyncMode, setMeta, markSynced, bumpVaultRevision, setPushing, setPulling, setCheckingMeta, setError, setConfirmPullOpen,
  } = useCloudSyncStore(useShallow((s) => ({
    syncMode: s.syncMode, lastSyncedAt: s.lastSyncedAt, hasUnsavedChanges: s.hasUnsavedChanges, cloudBytes: s.cloudBytes,
    isPushing: s.isPushing, isPulling: s.isPulling, isCheckingMeta: s.isCheckingMeta,
    lastError: s.lastError, confirmPullOpen: s.confirmPullOpen,
    setSyncMode: s.setSyncMode, setMeta: s.setMeta, markSynced: s.markSynced, bumpVaultRevision: s.bumpVaultRevision,
    setPushing: s.setPushing, setPulling: s.setPulling, setCheckingMeta: s.setCheckingMeta,
    setError: s.setError, setConfirmPullOpen: s.setConfirmPullOpen,
  })));

  const dataSlice = useTrackerStore(useShallow((s) => ({
    tasks: s.tasks, checklists: s.checklists, deletedChecklists: s.deletedChecklists,
    deletedTasks: s.deletedTasks, categories: s.categories, profiles: s.profiles,
    activeProfileIds: s.activeProfileIds, neonAccent: s.neonAccent, headerMottos: s.headerMottos,
    scheduleMode: s.scheduleMode, taskLayoutMode: s.taskLayoutMode, themeMode: s.themeMode,
  })));

  const localBytes = useMemo(() => {
    try {
      const snap = buildSyncSnapshot(useTrackerStore.getState());
      return new Blob([JSON.stringify({ snapshot: snap, schemaVersion: 1 })]).size;
    } catch {
      return 0;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataSlice]);

  const handlePush = useCallback(async () => {
    const toast = useTrackerStore.getState().showToast;
    if (isPersistenceLocked()) { toast(SAFE_MODE_COPY.readOnlyBlocked, { tone: 'warning' }); return; }
    if (useCloudSyncStore.getState().syncMode !== 'firebase') { toast(RESILIENCE_COPY.firebaseModeInactiveError, { tone: 'warning' }); return; }
    if (!isOnline) { toast(RESILIENCE_COPY.offlineSyncToast, { tone: 'warning' }); return; }
    if (!user) { openAuthModal('login'); return; }
    if (isPushing || isPulling) return;
    setError(null); setPushing(true);
    const { pushSnapshotToCloud } = await import('../services/firestoreSyncService');
    const res = await pushSnapshotToCloud(user, buildSyncSnapshot(useTrackerStore.getState()));
    setPushing(false);
    if (!res.ok) { setError(res.error); toast(res.error, { tone: 'warning' }); return; }
    markSynced(res.syncedAt, res.snapshotBytes);
    toast(`${CLOUD_SYNC_LABELS.pushSuccess} (${bytesToKb(res.snapshotBytes)} ${CLOUD_SYNC_LABELS.sizeUnit})`, { tone: 'success' });
  }, [isOnline, user, openAuthModal, isPushing, isPulling, setError, setPushing, markSynced]);

  const requestPull = useCallback(() => {
    const toast = useTrackerStore.getState().showToast;
    if (isPersistenceLocked()) { toast(SAFE_MODE_COPY.readOnlyBlocked, { tone: 'warning' }); return; }
    if (useCloudSyncStore.getState().syncMode !== 'firebase') { toast(RESILIENCE_COPY.firebaseModeInactiveError, { tone: 'warning' }); return; }
    if (!isOnline) { toast(RESILIENCE_COPY.offlineSyncToast, { tone: 'warning' }); return; }
    if (!user) { openAuthModal('login'); return; }
    setConfirmPullOpen(true);
  }, [isOnline, user, openAuthModal, setConfirmPullOpen]);

  const cancelPull = useCallback(() => setConfirmPullOpen(false), [setConfirmPullOpen]);

  const confirmPull = useCallback(async () => {
    const toast = useTrackerStore.getState().showToast;
    if (isPersistenceLocked()) { setConfirmPullOpen(false); toast(SAFE_MODE_COPY.readOnlyBlocked, { tone: 'warning' }); return; }
    if (useCloudSyncStore.getState().syncMode !== 'firebase') { setConfirmPullOpen(false); toast(RESILIENCE_COPY.firebaseModeInactiveError, { tone: 'warning' }); return; }
    if (!isOnline) { setConfirmPullOpen(false); toast(RESILIENCE_COPY.offlineSyncToast, { tone: 'warning' }); return; }
    if (!user) { setConfirmPullOpen(false); openAuthModal('login'); return; }
    setConfirmPullOpen(false); setError(null); setPulling(true);
    const { pullSnapshotFromCloud } = await import('../services/firestoreSyncService');
    const res = await pullSnapshotFromCloud(user.uid, buildSyncSnapshot(useTrackerStore.getState()).preferences);
    setPulling(false);
    if (!res.ok) { setError(res.error); toast(res.error, { tone: 'warning' }); return; }
    if (!res.data) { toast(CLOUD_SYNC_LABELS.noBackupFound, { tone: 'info' }); return; }
    saveSafetyBackup('firebase-pull', JSON.stringify(buildSyncSnapshot(useTrackerStore.getState())));
    bumpVaultRevision();
    const applied = useTrackerStore.getState().importSnapshotJson(JSON.stringify(res.data.snapshot), { skipBackup: true });
    if (!applied.ok) { const msg = CLOUD_SYNC_ERRORS['invalid-snapshot']; setError(msg); toast(msg, { tone: 'warning' }); return; }
    markSynced(res.data.pushedAt ?? new Date().toISOString(), res.data.snapshotBytes);
    toast(`${CLOUD_SYNC_LABELS.pullSuccess} (${bytesToKb(res.data.snapshotBytes)} ${CLOUD_SYNC_LABELS.sizeUnit})`, { tone: 'success' });
  }, [isOnline, user, openAuthModal, setConfirmPullOpen, setError, setPulling, markSynced, bumpVaultRevision]);

  const refreshMeta = useCallback(async () => {
    if (!user || isCheckingMeta || !isOnline) return;
    setCheckingMeta(true); setError(null);
    const { fetchCloudMeta } = await import('../services/firestoreSyncService');
    const res = await fetchCloudMeta(user.uid);
    setCheckingMeta(false);
    if (!res.ok) { setError(res.error); return; }
    if (res.data) setMeta({ lastSyncedAt: res.data.lastSyncedAt, cloudBytes: res.data.snapshotBytes });
  }, [isOnline, user, isCheckingMeta, setCheckingMeta, setError, setMeta]);

  return {
    isOnline, syncMode, setSyncMode, user, openAuthModal,
    isPushing, isPulling, isCheckingMeta, lastError, lastSyncedAt, hasUnsavedChanges,
    cloudBytes, localBytes, maxBytes: CLOUD_MAX_BYTES,
    confirmPullOpen, requestPull, confirmPull, cancelPull, handlePush, refreshMeta,
  };
}
