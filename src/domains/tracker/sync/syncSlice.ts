/**
 * Zustand slice for BYOK Private GitHub Gist sync (strictly manual, zero auto-pull).
 * Every Gist call refuses to execute unless syncMode === 'gist'.
 */

import { normalizeChecklists, normalizeDeletedChecklists } from '../checklists/schema';
import { RESILIENCE_COPY } from '../../cloud/config/resilienceCopy'; import { SAFE_MODE_COPY } from '../../cloud/config/safeModeCopy'; import { isPersistenceLocked, runWithSuppressedEditTracking } from '../../cloud/services/persistenceLock';
import { saveSafetyBackup } from '../../cloud/services/safetyVault'; import { useCloudSyncStore } from '../../cloud/state/useCloudSyncStore';
import { createToast } from '../state/profileGuards'; import { getProfileMode, migrateTasksToProfiles, normalizeActiveProfileIds, normalizeProfiles } from '../core/profiles';
import { pullGist, pushGist } from './gistAdapter'; import { buildConflictPayload, buildSyncSnapshot, parseSyncSnapshot, smartMergeSnapshots } from './snapshot';
import { migrateTokenMode, readToken } from './tokenVault'; import type { ConflictPayload, ConflictStrategy, SyncConfig, SyncSnapshot, SyncStatus, TokenStorageMode } from './types';
import type { TrackerState } from '../state/store';

export const DEFAULT_SYNC_CONFIG: SyncConfig = {
  provider: 'none', gistId: '', tokenStorageMode: 'session', autoPullOnOpen: false,
};

export interface SyncSlice {
  readonly syncConfig: SyncConfig; readonly syncStatus: SyncStatus; readonly hasUnsyncedChanges: boolean;
  readonly lastSyncError: string | null; readonly lastSyncCorsBlocked: boolean; readonly conflictData: ConflictPayload | null;
  setSyncConfig: (patch: Partial<SyncConfig>) => void; setTokenStorageMode: (mode: TokenStorageMode) => void;
  syncPull: (opts?: { silent?: boolean }) => Promise<{ ok: boolean; error?: string }>;
  syncPush: (force?: boolean) => Promise<{ ok: boolean; conflict?: boolean; corsBlocked?: boolean; error?: string }>;
  resolveConflict: (strategy: ConflictStrategy) => Promise<void>; dismissConflict: () => void;
  exportSnapshotJson: () => string;
  importSnapshotJson: (raw: string, opts?: { skipBackup?: boolean; allowInSafeMode?: boolean }) => { ok: true } | { ok: false; error: string };
}

const applySnap = (snap: SyncSnapshot, fallbackCats: TrackerState['categories'], fallbackProfiles: TrackerState['profiles']): Partial<TrackerState> => {
  const profiles = snap.profiles?.length ? normalizeProfiles(snap.profiles) : fallbackProfiles;
  const activeProfileIds = normalizeActiveProfileIds(snap.activeProfileIds, profiles);
  const fallbackStudyId = profiles.find((p) => getProfileMode(p) === 'study')?.id ?? profiles[0]?.id;
  return {
    tasks: migrateTasksToProfiles(snap.tasks, fallbackStudyId ?? ''), deletedTasks: snap.deletedTasks,
    categories: snap.categories.length > 0 ? snap.categories : fallbackCats,
    checklists: snap.checklists ? normalizeChecklists(snap.checklists, fallbackStudyId) : [],
    deletedChecklists: snap.deletedChecklists ? normalizeDeletedChecklists(snap.deletedChecklists) : [],
    profiles, activeProfileIds, ...snap.preferences,
  };
};

const isGistModeActive = (): boolean => useCloudSyncStore.getState().syncMode === 'gist';

export function createSyncSlice(
  set: (partial: Partial<TrackerState> | ((s: TrackerState) => Partial<TrackerState>)) => void,
  get: () => TrackerState,
): SyncSlice {
  const getCreds = () => {
    const { provider, gistId, tokenStorageMode } = get().syncConfig;
    const token = readToken(tokenStorageMode);
    return provider === 'github-gist' && gistId.trim() && token ? { gistId, token } : null;
  };
  const guardGist = () => (isPersistenceLocked() ? SAFE_MODE_COPY.readOnlyBlocked : !isGistModeActive() ? RESILIENCE_COPY.gistModeInactiveError : typeof navigator !== 'undefined' && navigator.onLine === false ? RESILIENCE_COPY.offlineSyncToast : null);

  return {
    syncConfig: DEFAULT_SYNC_CONFIG, syncStatus: 'idle', hasUnsyncedChanges: false, lastSyncError: null, lastSyncCorsBlocked: false, conflictData: null,

    setSyncConfig: (patch) => set((s) => ({ syncConfig: { ...s.syncConfig, ...patch, autoPullOnOpen: false } })),
    setTokenStorageMode: (mode) => { migrateTokenMode(get().syncConfig.tokenStorageMode, mode); set((s) => ({ syncConfig: { ...s.syncConfig, tokenStorageMode: mode } })); },

    syncPull: async (opts) => {
      const blocked = guardGist(); if (blocked) return { ok: false, error: blocked };
      const creds = getCreds();
      if (!creds) { const msg = 'Configure Gist ID and Personal Access Token first.'; if (!opts?.silent) set({ syncStatus: 'error', lastSyncError: msg }); return { ok: false, error: msg }; }
      set({ syncStatus: 'pulling', lastSyncError: null, conflictData: null });
      const res = await pullGist(creds.gistId, creds.token, buildSyncSnapshot(get()).preferences, get().syncConfig.fileName);
      if (!res.ok) { set({ syncStatus: 'error', lastSyncError: res.error }); return { ok: false, error: res.error }; }
      saveSafetyBackup('gist-pull', JSON.stringify(buildSyncSnapshot(get()))); useCloudSyncStore.getState().bumpVaultRevision();
      const syncedIso = res.remoteUpdatedAt ?? new Date().toISOString();
      runWithSuppressedEditTracking(() => set((s) => ({
        ...applySnap(res.snapshot, s.categories, s.profiles), syncStatus: 'synced', hasUnsyncedChanges: false, lastSyncError: null, conflictData: null,
        syncConfig: { ...s.syncConfig, fileName: res.resolvedFileName, remoteRevision: res.remoteRevision, lastSyncedAt: syncedIso, autoPullOnOpen: false },
        lastToast: createToast('Pulled latest snapshot from GitHub Gist', { tone: 'info' }),
      })));
      useCloudSyncStore.getState().markSynced(syncedIso);
      return { ok: true };
    },

    syncPush: async (force = false) => {
      const blocked = guardGist(); if (blocked) return { ok: false, error: blocked };
      const creds = getCreds();
      if (!creds) { const msg = 'Configure Gist ID and Personal Access Token first.'; set({ syncStatus: 'error', lastSyncError: msg }); return { ok: false, error: msg }; }
      set({ syncStatus: 'pushing', lastSyncError: null, lastSyncCorsBlocked: false });
      const localSnap = buildSyncSnapshot(get()); const { remoteRevision, fileName, relayUrl } = get().syncConfig;
      const res = await pushGist(creds.gistId, creds.token, localSnap, force ? undefined : remoteRevision, force, fileName, relayUrl);
      if (!res.ok) {
        if (res.conflict) {
          let { remoteSnapshot: remoteSnap, remoteRevision: remoteRev, remoteUpdatedAt } = res;
          if (!remoteSnap) { const h = await pullGist(creds.gistId, creds.token, localSnap.preferences, fileName); if (h.ok) { remoteSnap = h.snapshot; remoteRev = remoteRev || h.remoteRevision; remoteUpdatedAt = remoteUpdatedAt || h.remoteUpdatedAt; } }
          set({ syncStatus: 'conflict', conflictData: buildConflictPayload(localSnap, remoteSnap, remoteRev, remoteUpdatedAt, res.message), lastSyncError: null, lastSyncCorsBlocked: false });
          return { ok: false, conflict: true };
        }
        set({ syncStatus: 'error', lastSyncError: res.error, lastSyncCorsBlocked: Boolean(res.corsBlocked) });
        return { ok: false, corsBlocked: res.corsBlocked, error: res.error };
      }
      const syncedIso = res.remoteUpdatedAt ?? new Date().toISOString();
      set((s) => ({
        syncStatus: 'synced', hasUnsyncedChanges: false, lastSyncError: null, lastSyncCorsBlocked: false, conflictData: null,
        syncConfig: { ...s.syncConfig, fileName: res.resolvedFileName, remoteRevision: res.remoteRevision, lastSyncedAt: syncedIso, autoPullOnOpen: false },
        lastToast: createToast('Synced changes to GitHub Gist', { tone: 'success' }),
      }));
      useCloudSyncStore.getState().markSynced(syncedIso);
      return { ok: true };
    },

    resolveConflict: async (strategy) => {
      if (guardGist()) return;
      const conflict = get().conflictData;
      if (!conflict) return;
      if (strategy === 'keep-local') { set({ conflictData: null }); await get().syncPush(true); return; }
      if (strategy === 'use-remote') {
        if (!conflict.remoteSnapshot) { await get().syncPull(); return; }
        saveSafetyBackup('gist-pull', JSON.stringify(buildSyncSnapshot(get())));
        useCloudSyncStore.getState().bumpVaultRevision();
        const syncedIso = conflict.remoteUpdatedAt ?? new Date().toISOString();
        runWithSuppressedEditTracking(() => set((s) => ({ ...applySnap(conflict.remoteSnapshot!, s.categories, s.profiles), syncStatus: 'synced', hasUnsyncedChanges: false, conflictData: null, lastSyncError: null, syncConfig: { ...s.syncConfig, remoteRevision: conflict.remoteRevision, lastSyncedAt: syncedIso, autoPullOnOpen: false } })));
        useCloudSyncStore.getState().markSynced(syncedIso);
        return;
      }
      let remoteSnap = conflict.remoteSnapshot; let remoteRev = conflict.remoteRevision;
      if (!remoteSnap) {
        const creds = getCreds(); if (!creds) { set({ syncStatus: 'error', lastSyncError: 'Missing Gist credentials.' }); return; }
        const pulled = await pullGist(creds.gistId, creds.token, conflict.localSnapshot.preferences, get().syncConfig.fileName);
        if (!pulled.ok) { set({ syncStatus: 'error', lastSyncError: pulled.error }); return; }
        remoteSnap = pulled.snapshot; remoteRev = remoteRev || pulled.remoteRevision;
      }
      saveSafetyBackup('gist-pull', JSON.stringify(buildSyncSnapshot(get())));
      useCloudSyncStore.getState().bumpVaultRevision();
      const merged = smartMergeSnapshots(conflict.localSnapshot, remoteSnap);
      set((s) => ({ ...applySnap(merged, s.categories, s.profiles), syncStatus: 'idle', hasUnsyncedChanges: true, conflictData: null, lastSyncError: null, syncConfig: { ...s.syncConfig, remoteRevision: remoteRev } }));
    },

    dismissConflict: () => set({ conflictData: null, syncStatus: 'idle' }),
    exportSnapshotJson: () => JSON.stringify(buildSyncSnapshot(get()), null, 2),
    importSnapshotJson: (raw, opts) => {
      if (isPersistenceLocked() && !opts?.allowInSafeMode) return { ok: false, error: SAFE_MODE_COPY.readOnlyBlocked };
      const parsed = parseSyncSnapshot(raw, buildSyncSnapshot(get()).preferences);
      if (!parsed.ok) return { ok: false, error: parsed.error };
      if (!opts?.skipBackup) { saveSafetyBackup('json-import', JSON.stringify(buildSyncSnapshot(get()))); useCloudSyncStore.getState().bumpVaultRevision(); }
      runWithSuppressedEditTracking(() => set((s) => ({ ...applySnap(parsed.data, s.categories, s.profiles), ...(s.syncConfig.provider === 'github-gist' ? { hasUnsyncedChanges: true } : {}) })));
      return { ok: true };
    },
  };
}
