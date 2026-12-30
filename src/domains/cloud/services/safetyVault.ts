/**
 * LZ-String compressed pre-overwrite Safety Vault stored in localStorage.
 * Keeps the last 3 snapshots and reads legacy uncompressed entries seamlessly.
 */

import { compressToUTF16, decompressFromUTF16 } from 'lz-string';
import type { SafetyBackupReason } from '../config/safetyVaultCopy';

export const SAFETY_VAULT_STORAGE_KEY = 'tracker_safety_vault_v1';
export const MAX_SAFETY_BACKUPS = 3;

export interface SafetyBackupEntry {
  readonly id: string;
  readonly createdAt: string;
  readonly reason: SafetyBackupReason;
  readonly originalBytes: number;
  readonly storedBytes: number;
  readonly compressed: boolean;
  readonly payload: string;
}

export interface LegacySafetyBackupEntry {
  readonly id: string;
  readonly createdAt: string;
  readonly reason: SafetyBackupReason;
  readonly bytes?: number;
  readonly snapshotJson: string;
}

const makeId = (): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? `vault_${crypto.randomUUID().slice(0, 8)}`
    : `vault_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

/** Exact localStorage UTF-16 byte footprint (2 bytes per code unit). */
const utf16Bytes = (value: string): number => value.length * 2;

/** Convert raw byte count to rounded-up integer KB (minimum 1 KB for non-empty). */
export const formatVaultKb = (bytes: number): number =>
  bytes <= 0 ? 0 : Math.max(1, Math.ceil(bytes / 1024));

/** Percentage saved by compression, clamped to 0..99. */
export const computeSavedPercent = (originalBytes: number, storedBytes: number): number => {
  if (originalBytes <= 0 || storedBytes >= originalBytes) return 0;
  return Math.min(99, Math.round(((originalBytes - storedBytes) / originalBytes) * 100));
};

function normalizeEntry(raw: unknown): SafetyBackupEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || typeof obj.createdAt !== 'string' || typeof obj.reason !== 'string') return null;
  if (obj.compressed === true && typeof obj.payload === 'string') {
    const storedBytes = typeof obj.storedBytes === 'number' ? obj.storedBytes : utf16Bytes(obj.payload);
    const originalBytes = typeof obj.originalBytes === 'number' ? obj.originalBytes : storedBytes;
    return { id: obj.id, createdAt: obj.createdAt, reason: obj.reason as SafetyBackupReason, originalBytes, storedBytes, compressed: true, payload: obj.payload };
  }
  if (typeof obj.snapshotJson === 'string') {
    const bytes = typeof obj.bytes === 'number' ? obj.bytes : utf16Bytes(obj.snapshotJson);
    return { id: obj.id, createdAt: obj.createdAt, reason: obj.reason as SafetyBackupReason, originalBytes: bytes, storedBytes: bytes, compressed: false, payload: obj.snapshotJson };
  }
  if (obj.compressed === false && typeof obj.payload === 'string') {
    const bytes = typeof obj.originalBytes === 'number' ? obj.originalBytes : utf16Bytes(obj.payload);
    return { id: obj.id, createdAt: obj.createdAt, reason: obj.reason as SafetyBackupReason, originalBytes: bytes, storedBytes: bytes, compressed: false, payload: obj.payload };
  }
  return null;
}

function writeVaultEntries(entries: readonly SafetyBackupEntry[]): boolean {
  if (typeof window === 'undefined') return false;
  let list = entries.slice(0, MAX_SAFETY_BACKUPS);
  for (let attempt = 0; attempt < 2 && list.length > 0; attempt += 1) {
    try {
      window.localStorage.setItem(SAFETY_VAULT_STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch {
      // Evict the oldest snapshot and retry once on QuotaExceededError.
      list = list.slice(0, list.length - 1);
    }
  }
  return false;
}

/** Return saved pre-overwrite backups ordered newest first (supports legacy entries). */
export function listSafetyBackups(): SafetyBackupEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAFETY_VAULT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeEntry).filter((e): e is SafetyBackupEntry => e !== null);
  } catch {
    return [];
  }
}

/** Compress and save a pre-overwrite snapshot, keeping at most the 3 newest entries. */
export function saveSafetyBackup(reason: SafetyBackupReason, snapshotJson: string): SafetyBackupEntry | null {
  if (!snapshotJson || typeof window === 'undefined') return null;
  const payload = compressToUTF16(snapshotJson);
  const entry: SafetyBackupEntry = {
    id: makeId(),
    createdAt: new Date().toISOString(),
    reason,
    originalBytes: utf16Bytes(snapshotJson),
    storedBytes: utf16Bytes(payload),
    compressed: true,
    payload,
  };
  const next = [entry, ...listSafetyBackups()].slice(0, MAX_SAFETY_BACKUPS);
  return writeVaultEntries(next) ? entry : null;
}

/** Read and decompress the exact snapshot JSON string for Restore or Safe Mode preview. */
export function readSafetyBackupJson(id: string): string | null {
  const entry = listSafetyBackups().find((item) => item.id === id);
  if (!entry) return null;
  if (!entry.compressed) return entry.payload;
  const decompressed = decompressFromUTF16(entry.payload);
  return typeof decompressed === 'string' && decompressed.length > 0 ? decompressed : null;
}

/** Return entry metadata together with its decompressed snapshot JSON string. */
export function restoreSafetyBackup(id: string): { entry: SafetyBackupEntry; snapshotJson: string } | null {
  const entry = listSafetyBackups().find((item) => item.id === id);
  if (!entry) return null;
  const snapshotJson = readSafetyBackupJson(id);
  return snapshotJson ? { entry, snapshotJson } : null;
}

/** Remove all saved pre-overwrite backups from localStorage. */
export function clearSafetyBackups(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SAFETY_VAULT_STORAGE_KEY);
  } catch { /* ignore */ }
}
