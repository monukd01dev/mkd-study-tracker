/**
 * Automatic pre-overwrite local safety vault stored in localStorage.
 * Retains the last 3 snapshots so accidental pulls/imports are always reversible.
 */

import type { SafetyBackupReason } from '../config/safetyVaultCopy';

export const SAFETY_VAULT_STORAGE_KEY = 'tracker_safety_vault_v1';
export const MAX_SAFETY_BACKUPS = 3;

export interface SafetyBackupEntry {
  readonly id: string;
  readonly createdAt: string;
  readonly reason: SafetyBackupReason;
  readonly bytes: number;
  readonly snapshotJson: string;
}

function makeId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? `vault_${crypto.randomUUID().slice(0, 8)}`
    : `vault_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function measureBytes(json: string): number {
  try {
    return new Blob([json]).size;
  } catch {
    return json.length;
  }
}

function writeVault(entries: SafetyBackupEntry[]): boolean {
  if (typeof window === 'undefined') return false;
  let list = entries.slice(0, MAX_SAFETY_BACKUPS);
  while (list.length > 0) {
    try {
      window.localStorage.setItem(SAFETY_VAULT_STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch {
      // Drop oldest entry and retry on QuotaExceededError.
      list = list.slice(0, list.length - 1);
    }
  }
  return false;
}

/** Return saved pre-overwrite backups ordered newest first. */
export function listSafetyBackups(): SafetyBackupEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAFETY_VAULT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SafetyBackupEntry =>
        Boolean(item) && typeof item === 'object'
        && typeof (item as SafetyBackupEntry).id === 'string'
        && typeof (item as SafetyBackupEntry).snapshotJson === 'string',
    );
  } catch {
    return [];
  }
}

/** Save a pre-overwrite snapshot, keeping at most the 3 newest entries. */
export function saveSafetyBackup(reason: SafetyBackupReason, snapshotJson: string): SafetyBackupEntry | null {
  if (!snapshotJson || typeof window === 'undefined') return null;
  const entry: SafetyBackupEntry = {
    id: makeId(),
    createdAt: new Date().toISOString(),
    reason,
    bytes: measureBytes(snapshotJson),
    snapshotJson,
  };
  const next = [entry, ...listSafetyBackups()].slice(0, MAX_SAFETY_BACKUPS);
  return writeVault(next) ? entry : null;
}

/** Retrieve a single backup entry by ID for restoration. */
export function restoreSafetyBackup(id: string): SafetyBackupEntry | null {
  return listSafetyBackups().find((item) => item.id === id) ?? null;
}

/** Remove all saved pre-overwrite backups from localStorage. */
export function clearSafetyBackups(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SAFETY_VAULT_STORAGE_KEY);
  } catch { /* ignore */ }
}
