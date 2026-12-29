/**
 * Zustand slice encapsulating BYOK Private GitHub Gist sync state and actions.
 * Keeps transient sync status out of localStorage via store partialization.
 */

import { normalizeChecklists, normalizeDeletedChecklists } from '../checklists/schema';
import { createToast } from '../state/profileGuards';
import { migrateTasksToProfiles, normalizeActiveProfileIds, normalizeProfiles } from '../core/profiles';
import { pullGist, pushGist } from './gistAdapter';
import { buildConflictPayload, buildSyncSnapshot, parseSyncSnapshot, smartMergeSnapshots } from './snapshot';
import { migrateTokenMode, readToken } from './tokenVault';
import type { ConflictPayload, ConflictStrategy, SyncConfig, SyncSnapshot, SyncStatus, TokenStorageMode } from './types';
import type { TrackerState } from '../state/store';

export const DEFAULT_SYNC_CONFIG: SyncConfig = {
  provider: 'none', gistId: '', tokenStorageMode: 'session', autoPullOnOpen: true,
};

export interface SyncSlice {
  readonly syncConfig: SyncConfig;
  readonly syncStatus: SyncStatus;
  readonly hasUnsyncedChanges: boolean;
  readonly lastSyncError: string | null;
  readonly lastSyncCorsBlocked: boolean;
  readonly conflictData: ConflictPayload | null;
  setSyncConfig: (patch: Partial<SyncConfig>) => void;
  setTokenStorageMode: (mode: TokenStorageMode) => void;
  syncPull: (opts?: { silent?: boolean }) => Promise<{ ok: boolean; error?: string }>;
  syncPush: (force?: boolean) => Promise<{ ok: boolean; conflict?: boolean; corsBlocked?: boolean; error?: string }>;
  resolveConflict: (strategy: ConflictStrategy) => Promise<void>;
  dismissConflict: () => void;
  exportSnapshotJson: () => string;
  importSnapshotJson: (raw: string) => { ok: true } | { ok: false; error: string };
}

const applySnap = (snap: SyncSnapshot, fallbackCats: TrackerState['categories'], fallbackProfiles: TrackerState['profiles']): Partial<TrackerState> => {
  const profiles = snap.profiles?.length ? normalizeProfiles(snap.profiles) : fallbackProfiles;
  const fallbackId = profiles[0]?.id ?? 'gate';
  const activeProfileIds = normalizeActiveProfileIds(snap.activeProfileIds, profiles);
  return {
    tasks: migrateTasksToProfiles(snap.tasks, fallbackId), deletedTasks: snap.deletedTasks,
    categories: snap.categories.length > 0 ? snap.categories : fallbackCats,
    checklists: snap.checklists ? normalizeChecklists(snap.checklists) : [],
    deletedChecklists: snap.deletedChecklists ? normalizeDeletedChecklists(snap.deletedChecklists) : [],
    profiles, activeProfileIds, ...snap.preferences,
  };
};

export function createSyncSlice(
  set: (partial: Partial<TrackerState> | ((s: TrackerState) => Partial<TrackerState>)) => void,
  get: () => TrackerState,
): SyncSlice {
  const getCreds = () => {
    const { provider, gistId, tokenStorageMode } = get().syncConfig;
    const token = readToken(tokenStorageMode);
    if (provider !== 'github-gist' || !gistId.trim() || !token) return null;
    return { gistId, token };
  };

  return {
    syncConfig: DEFAULT_SYNC_CONFIG, syncStatus: 'idle', hasUnsyncedChanges: false, lastSyncError: null, lastSyncCorsBlocked: false, conflictData: null,

    setSyncConfig: (patch) => set((s) => ({ syncConfig: { ...s.syncConfig, ...patch } })),
    setTokenStorageMode: (mode) => {
      migrateTokenMode(get().syncConfig.tokenStorageMode, mode);
      set((s) => ({ syncConfig: { ...s.syncConfig, tokenStorageMode: mode } }));
    },

    syncPull: async (opts) => {
      const creds = getCreds();
      if (!creds) {
        const msg = 'Configure Gist ID and Personal Access Token first.';
        if (!opts?.silent) set({ syncStatus: 'error', lastSyncError: msg });
        return { ok: false, error: msg };
      }
      set({ syncStatus: 'pulling', lastSyncError: null, conflictData: null });
      const res = await pullGist(creds.gistId, creds.token, buildSyncSnapshot(get()).preferences, get().syncConfig.fileName);
      if (!res.ok) { set({ syncStatus: 'error', lastSyncError: res.error }); return { ok: false, error: res.error }; }
      set((s) => ({
        ...applySnap(res.snapshot, s.categories, s.profiles), syncStatus: 'synced', hasUnsyncedChanges: false,
        lastSyncError: null, conflictData: null,
        syncConfig: { ...s.syncConfig, fileName: res.resolvedFileName, remoteRevision: res.remoteRevision, lastSyncedAt: res.remoteUpdatedAt ?? new Date().toISOString() },
        lastToast: createToast('Pulled latest snapshot from GitHub Gist', { tone: 'info' }),
      }));
      return { ok: true };
    },

    syncPush: async (force = false) => {
      const creds = getCreds();
      if (!creds) {
        const msg = 'Configure Gist ID and Personal Access Token first.';
        set({ syncStatus: 'error', lastSyncError: msg });
        return { ok: false, error: msg };
      }
      set({ syncStatus: 'pushing', lastSyncError: null, lastSyncCorsBlocked: false });
      const localSnap = buildSyncSnapshot(get());
      const { remoteRevision, fileName, relayUrl } = get().syncConfig;
      const res = await pushGist(creds.gistId, creds.token, localSnap, force ? undefined : remoteRevision, force, fileName, relayUrl);
      if (!res.ok) {
        if (res.conflict) {
          let remoteSnap = res.remoteSnapshot;
          let remoteRev = res.remoteRevision;
          let remoteUpdatedAt = res.remoteUpdatedAt;
          if (!remoteSnap) {
            const hydrated = await pullGist(creds.gistId, creds.token, localSnap.preferences, fileName);
            if (hydrated.ok) {
              remoteSnap = hydrated.snapshot;
              remoteRev = remoteRev || hydrated.remoteRevision;
              remoteUpdatedAt = remoteUpdatedAt || hydrated.remoteUpdatedAt;
            }
          }
          set({
            syncStatus: 'conflict',
            conflictData: buildConflictPayload(localSnap, remoteSnap, remoteRev, remoteUpdatedAt, res.message),
            lastSyncError: null,
            lastSyncCorsBlocked: false,
          });
          return { ok: false, conflict: true };
        }
        set({ syncStatus: 'error', lastSyncError: res.error, lastSyncCorsBlocked: Boolean(res.corsBlocked) });
        return { ok: false, corsBlocked: res.corsBlocked, error: res.error };
      }
      set((s) => ({
        syncStatus: 'synced', hasUnsyncedChanges: false, lastSyncError: null, lastSyncCorsBlocked: false, conflictData: null,
        syncConfig: { ...s.syncConfig, fileName: res.resolvedFileName, remoteRevision: res.remoteRevision, lastSyncedAt: res.remoteUpdatedAt ?? new Date().toISOString() },
        lastToast: createToast('Synced changes to GitHub Gist', { tone: 'success' }),
      }));
      return { ok: true };
    },

    resolveConflict: async (strategy) => {
      const conflict = get().conflictData;
      if (!conflict) return;
      if (strategy === 'keep-local') { set({ conflictData: null }); await get().syncPush(true); return; }
      if (strategy === 'use-remote') {
        if (!conflict.remoteSnapshot) { await get().syncPull(); return; }
        set((s) => ({
          ...applySnap(conflict.remoteSnapshot!, s.categories, s.profiles), syncStatus: 'synced', hasUnsyncedChanges: false,
          conflictData: null, lastSyncError: null,
          syncConfig: { ...s.syncConfig, remoteRevision: conflict.remoteRevision, lastSyncedAt: conflict.remoteUpdatedAt ?? new Date().toISOString() },
        }));
        return;
      }
      if (!conflict.remoteSnapshot) {
        const creds = getCreds();
        if (!creds) { set({ syncStatus: 'error', lastSyncError: 'Missing Gist credentials.' }); return; }
        const pulled = await pullGist(creds.gistId, creds.token, conflict.localSnapshot.preferences, get().syncConfig.fileName);
        if (!pulled.ok) { set({ syncStatus: 'error', lastSyncError: pulled.error }); return; }
        const merged = smartMergeSnapshots(conflict.localSnapshot, pulled.snapshot);
        set((s) => ({
          ...applySnap(merged, s.categories, s.profiles), syncStatus: 'idle', hasUnsyncedChanges: true,
          conflictData: null, lastSyncError: null,
          syncConfig: { ...s.syncConfig, remoteRevision: conflict.remoteRevision || pulled.remoteRevision },
        }));
        return;
      }
      const merged = smartMergeSnapshots(conflict.localSnapshot, conflict.remoteSnapshot);
      set((s) => ({
        ...applySnap(merged, s.categories, s.profiles), syncStatus: 'idle', hasUnsyncedChanges: true,
        conflictData: null, lastSyncError: null,
        syncConfig: { ...s.syncConfig, remoteRevision: conflict.remoteRevision },
      }));
    },

    dismissConflict: () => set({ conflictData: null, syncStatus: 'idle' }),
    exportSnapshotJson: () => JSON.stringify(buildSyncSnapshot(get()), null, 2),
    importSnapshotJson: (raw) => {
      const parsed = parseSyncSnapshot(raw, buildSyncSnapshot(get()).preferences);
      if (!parsed.ok) return { ok: false, error: parsed.error };
      set((s) => ({ ...applySnap(parsed.data, s.categories, s.profiles), ...(s.syncConfig.provider === 'github-gist' ? { hasUnsyncedChanges: true } : {}) }));
      return { ok: true };
    },
  };
}
