/**
 * Isolated Zustand store for the 3-way Sync Mode ('local' | 'gist' | 'firebase'),
 * manual Firestore sync state, and persistent unsaved-change tracking.
 */

import { create } from 'zustand';

export type SyncMode = 'local' | 'gist' | 'firebase';

const STORAGE_KEY = 'kd-cloud-sync-mode';
const LAST_SYNC_KEY = 'kd-cloud-last-synced';
const LAST_EDIT_KEY = 'kd-cloud-last-edit';
const AUTO_PULL_KEY = 'kd-cloud-auto-pull';

function readInitialAutoPull(): boolean {
  if (typeof window === 'undefined') return false;
  try { return window.localStorage.getItem(AUTO_PULL_KEY) === 'true'; } catch { return false; }
}

function readNumber(key: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const val = Number(window.localStorage.getItem(key) ?? 0);
    return Number.isFinite(val) && val > 0 ? val : 0;
  } catch {
    return 0;
  }
}

function detectInitialSyncMode(): SyncMode {
  if (typeof window === 'undefined') return 'local';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'local' || saved === 'gist' || saved === 'firebase') return saved;
    const rawTracker = window.localStorage.getItem('kd-tracker-store');
    if (rawTracker) {
      const parsed = JSON.parse(rawTracker) as { state?: { syncConfig?: { provider?: string; gistId?: string } } };
      const cfg = parsed?.state?.syncConfig;
      if (cfg?.provider === 'github-gist' && cfg.gistId?.trim()) return 'gist';
    }
  } catch { /* ignore */ }
  return 'local';
}

function readInitialLastSynced(): string | null {
  if (typeof window === 'undefined') return null;
  try { return window.localStorage.getItem(LAST_SYNC_KEY); } catch { return null; }
}

/** Pure selector returning true when local edits occurred after the last sync. */
export function computeHasUnsavedChanges(lastLocalEditAt: number, lastSyncedAt: string | null): boolean {
  if (lastLocalEditAt <= 0) return false;
  if (!lastSyncedAt) return true;
  const syncedMs = Date.parse(lastSyncedAt);
  return !Number.isFinite(syncedMs) || lastLocalEditAt > syncedMs;
}

interface CloudSyncState {
  readonly syncMode: SyncMode;
  readonly lastSyncedAt: string | null;
  readonly lastLocalEditAt: number;
  readonly hasUnsavedChanges: boolean;
  readonly cloudBytes: number | null;
  readonly isPushing: boolean;
  readonly isPulling: boolean;
  readonly isCheckingMeta: boolean;
  readonly lastError: string | null;
  readonly confirmPullOpen: boolean;
  readonly vaultRevision: number;
  readonly autoPullOnReload: boolean;
  setSyncMode: (mode: SyncMode) => void;
  setAutoPullOnReload: (enabled: boolean) => void;
  setMeta: (meta: { lastSyncedAt: string | null; cloudBytes: number | null }) => void;
  markLocalEdit: (ts?: number) => void;
  markSynced: (iso: string, cloudBytes?: number | null) => void;
  bumpVaultRevision: () => void;
  setPushing: (v: boolean) => void;
  setPulling: (v: boolean) => void;
  setCheckingMeta: (v: boolean) => void;
  setError: (err: string | null) => void;
  setConfirmPullOpen: (open: boolean) => void;
}

const initLastSynced = readInitialLastSynced();
const initLastEdit = readNumber(LAST_EDIT_KEY);

export const useCloudSyncStore = create<CloudSyncState>((set) => ({
  syncMode: detectInitialSyncMode(),
  lastSyncedAt: initLastSynced,
  lastLocalEditAt: initLastEdit,
  hasUnsavedChanges: computeHasUnsavedChanges(initLastEdit, initLastSynced),
  cloudBytes: null,
  isPushing: false,
  isPulling: false,
  isCheckingMeta: false,
  lastError: null,
  confirmPullOpen: false,
  vaultRevision: 0,
  autoPullOnReload: readInitialAutoPull(),

  setSyncMode: (syncMode) => {
    try { window.localStorage.setItem(STORAGE_KEY, syncMode); } catch { /* ignore */ }
    set({ syncMode, lastError: null, confirmPullOpen: false });
  },
  setAutoPullOnReload: (enabled) => {
    try { window.localStorage.setItem(AUTO_PULL_KEY, enabled ? 'true' : 'false'); } catch { /* ignore */ }
    set({ autoPullOnReload: enabled });
  },
  setMeta: ({ lastSyncedAt, cloudBytes }) => {
    try { if (lastSyncedAt) window.localStorage.setItem(LAST_SYNC_KEY, lastSyncedAt); } catch { /* ignore */ }
    set((s) => ({ lastSyncedAt, cloudBytes, hasUnsavedChanges: computeHasUnsavedChanges(s.lastLocalEditAt, lastSyncedAt) }));
  },
  markLocalEdit: (ts = Date.now()) => {
    try { window.localStorage.setItem(LAST_EDIT_KEY, String(ts)); } catch { /* ignore */ }
    set({ lastLocalEditAt: ts, hasUnsavedChanges: true });
  },
  markSynced: (iso, cloudBytes) => {
    try {
      window.localStorage.setItem(LAST_SYNC_KEY, iso);
      window.localStorage.setItem(LAST_EDIT_KEY, '0');
    } catch { /* ignore */ }
    set((s) => ({
      lastSyncedAt: iso, lastLocalEditAt: 0, hasUnsavedChanges: false,
      ...(cloudBytes !== undefined ? { cloudBytes } : { cloudBytes: s.cloudBytes }),
    }));
  },
  bumpVaultRevision: () => set((s) => ({ vaultRevision: s.vaultRevision + 1 })),
  setPushing: (isPushing) => set({ isPushing }),
  setPulling: (isPulling) => set({ isPulling }),
  setCheckingMeta: (isCheckingMeta) => set({ isCheckingMeta }),
  setError: (lastError) => set({ lastError }),
  setConfirmPullOpen: (confirmPullOpen) => set({ confirmPullOpen }),
}));
