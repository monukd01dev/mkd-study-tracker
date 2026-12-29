/**
 * Isolated Zustand store for the 3-way Sync Mode ('local' | 'gist' | 'firebase')
 * and transient manual Firestore sync state. Persists syncMode & lastSyncedAt only.
 */

import { create } from 'zustand';

export type SyncMode = 'local' | 'gist' | 'firebase';

const STORAGE_KEY = 'kd-cloud-sync-mode';
const LAST_SYNC_KEY = 'kd-cloud-last-synced';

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
  } catch {
    // Ignore storage read errors safely.
  }
  return 'local';
}

function readInitialLastSynced(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(LAST_SYNC_KEY);
  } catch {
    return null;
  }
}

interface CloudSyncState {
  readonly syncMode: SyncMode;
  readonly lastSyncedAt: string | null;
  readonly cloudBytes: number | null;
  readonly isPushing: boolean;
  readonly isPulling: boolean;
  readonly isCheckingMeta: boolean;
  readonly lastError: string | null;
  readonly confirmPullOpen: boolean;
  setSyncMode: (mode: SyncMode) => void;
  setMeta: (meta: { lastSyncedAt: string | null; cloudBytes: number | null }) => void;
  setPushing: (v: boolean) => void;
  setPulling: (v: boolean) => void;
  setCheckingMeta: (v: boolean) => void;
  setError: (err: string | null) => void;
  setConfirmPullOpen: (open: boolean) => void;
}

export const useCloudSyncStore = create<CloudSyncState>((set) => ({
  syncMode: detectInitialSyncMode(),
  lastSyncedAt: readInitialLastSynced(),
  cloudBytes: null,
  isPushing: false,
  isPulling: false,
  isCheckingMeta: false,
  lastError: null,
  confirmPullOpen: false,

  setSyncMode: (syncMode) => {
    try { window.localStorage.setItem(STORAGE_KEY, syncMode); } catch { /* ignore */ }
    set({ syncMode, lastError: null, confirmPullOpen: false });
  },
  setMeta: ({ lastSyncedAt, cloudBytes }) => {
    try {
      if (lastSyncedAt) window.localStorage.setItem(LAST_SYNC_KEY, lastSyncedAt);
    } catch { /* ignore */ }
    set({ lastSyncedAt, cloudBytes });
  },
  setPushing: (isPushing) => set({ isPushing }),
  setPulling: (isPulling) => set({ isPulling }),
  setCheckingMeta: (isCheckingMeta) => set({ isCheckingMeta }),
  setError: (lastError) => set({ lastError }),
  setConfirmPullOpen: (confirmPullOpen) => set({ confirmPullOpen }),
}));
