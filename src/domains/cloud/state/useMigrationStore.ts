/**
 * Ephemeral Zustand store for the post-login Guest-to-Account migration modal.
 * Tracks prompted UIDs in memory + sessionStorage so it fires once per login session.
 */

import { create } from 'zustand';

const SESSION_KEY = 'kd-cloud-migration-prompted';
const promptedMemory = new Set<string>();

function readPromptedSet(): Set<string> {
  const out = new Set(promptedMemory);
  if (typeof window === 'undefined') return out;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) parsed.forEach((id) => { if (typeof id === 'string') out.add(id); });
    }
  } catch { /* ignore */ }
  return out;
}

export function hasBeenPromptedForMigration(uid: string): boolean {
  return readPromptedSet().has(uid);
}

export function markPromptedForMigration(uid: string): void {
  promptedMemory.add(uid);
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify([...readPromptedSet()]));
  } catch { /* ignore */ }
}

interface MigrationState {
  readonly open: boolean;
  readonly hasBackup: boolean;
  readonly lastSyncedAt: string | null;
  readonly cloudBytes: number | null;
  readonly busyAction: 'pull' | 'push' | null;
  readonly error: string | null;
  openPrompt: (payload: { hasBackup: boolean; lastSyncedAt: string | null; cloudBytes: number | null }) => void;
  closePrompt: () => void;
  setBusyAction: (action: 'pull' | 'push' | null) => void;
  setError: (error: string | null) => void;
}

export const useMigrationStore = create<MigrationState>((set) => ({
  open: false,
  hasBackup: false,
  lastSyncedAt: null,
  cloudBytes: null,
  busyAction: null,
  error: null,
  openPrompt: ({ hasBackup, lastSyncedAt, cloudBytes }) => set({
    open: true, hasBackup, lastSyncedAt, cloudBytes, busyAction: null, error: null,
  }),
  closePrompt: () => set({ open: false, busyAction: null, error: null }),
  setBusyAction: (busyAction) => set({ busyAction }),
  setError: (error) => set({ error }),
}));
