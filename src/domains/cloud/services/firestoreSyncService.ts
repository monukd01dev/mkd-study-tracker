/**
 * Pure async Firestore manual sync service (2-document pattern under users/{uid}).
 * - users/{uid}: lightweight metadata
 * - users/{uid}/sync/latest: sanitized SyncSnapshot payload (<= 900 KB guard)
 *
 * Dynamically imports firebase/firestore so it stays strictly inside vendor-firebase.
 * ZERO onSnapshot listeners, timers, or automatic background writes.
 */

import type { AuthUser } from '../../auth/services/authService';
import { parseSyncSnapshot } from '../../tracker/sync/snapshot';
import type { SyncPreferences, SyncSnapshot } from '../../tracker/sync/types';
import { getFirebaseDb } from '../../../lib/firebase';
import { CloudSyncError, mapFirestoreError } from '../config/cloudSyncErrors';
import { RESILIENCE_COPY } from '../config/resilienceCopy';
import { SAFE_MODE_COPY } from '../config/safeModeCopy';
import { isPersistenceLocked } from '../services/persistenceLock';
import { useCloudSyncStore } from '../state/useCloudSyncStore';

export const MAX_CLOUD_PAYLOAD_BYTES = 900 * 1024;
export const MAX_CLOUD_PAYLOAD_KB = 900;
export const CLOUD_SCHEMA_VERSION = 1;

const SECRET_KEYS = new Set(['youtubeApiKey', 'ytApiKey', 'githubToken', 'gistToken', 'pat', 'relaySecret', 'relayAuthToken', 'authorization', 'token']);

export interface CloudMeta {
  readonly displayName: string | null; readonly email: string | null; readonly authProvider: string | null;
  readonly lastSyncedAt: string | null; readonly snapshotBytes: number | null; readonly schemaVersion: number;
}
export interface PulledCloudSnapshot {
  readonly snapshot: SyncSnapshot; readonly pushedAt: string | null; readonly snapshotBytes: number;
}

/** Measure exact UTF-8 serialized JSON payload size in bytes. */
export const measurePayloadBytes = (payload: unknown): number => new Blob([JSON.stringify(payload)]).size;

/** Deep-strip any local-only secret keys before writing a snapshot to Firestore. */
function stripSecretsDeep<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => stripSecretsDeep(item)) as unknown as T;
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (!SECRET_KEYS.has(k)) out[k] = stripSecretsDeep(v);
    }
    return out as T;
  }
  return value;
}

/** Produce a secret-free clone safe for Firestore storage. */
export const sanitizeSnapshotForCloud = (snapshot: SyncSnapshot): SyncSnapshot =>
  stripSecretsDeep(JSON.parse(JSON.stringify(snapshot)) as SyncSnapshot);

function toIsoString(val: unknown): string | null {
  if (!val) return null;
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: unknown }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return null;
}

/** Push a sanitized snapshot to users/{uid}/sync/latest and merge metadata into users/{uid}. */
export async function pushSnapshotToCloud(
  user: AuthUser, snapshot: SyncSnapshot, opts?: { allowMigration?: boolean },
): Promise<{ ok: true; snapshotBytes: number; syncedAt: string } | { ok: false; error: string }> {
  if (isPersistenceLocked()) return { ok: false, error: SAFE_MODE_COPY.readOnlyBlocked };
  if (!opts?.allowMigration && useCloudSyncStore.getState().syncMode !== 'firebase') return { ok: false, error: RESILIENCE_COPY.firebaseModeInactiveError };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, error: RESILIENCE_COPY.offlineSyncToast };
  const db = getFirebaseDb();
  if (!db) return { ok: false, error: mapFirestoreError(new CloudSyncError('not-configured')) };

  const sanitized = sanitizeSnapshotForCloud(snapshot);
  const snapshotBytes = measurePayloadBytes({ snapshot: sanitized, schemaVersion: CLOUD_SCHEMA_VERSION });
  if (snapshotBytes > MAX_CLOUD_PAYLOAD_BYTES) {
    return { ok: false, error: mapFirestoreError(new CloudSyncError('payload-too-large', Math.ceil(snapshotBytes / 1024))) };
  }

  try {
    const { doc, serverTimestamp, setDoc } = await import('firebase/firestore');
    await setDoc(doc(db, 'users', user.uid, 'sync', 'latest'), {
      snapshot: sanitized, snapshotBytes, schemaVersion: CLOUD_SCHEMA_VERSION, pushedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'users', user.uid), {
      displayName: user.displayName, email: user.email, authProvider: user.providerId,
      lastSyncedAt: serverTimestamp(), snapshotBytes, schemaVersion: CLOUD_SCHEMA_VERSION,
    }, { merge: true });
    return { ok: true, snapshotBytes, syncedAt: new Date().toISOString() };
  } catch (err) {
    return { ok: false, error: mapFirestoreError(err) };
  }
}

/** Pull and validate the latest Cloud snapshot for the given user (returns null if none exists). */
export async function pullSnapshotFromCloud(
  uid: string, fallbackPrefs: SyncPreferences, opts?: { allowMigration?: boolean },
): Promise<{ ok: true; data: PulledCloudSnapshot | null } | { ok: false; error: string }> {
  if (isPersistenceLocked()) return { ok: false, error: SAFE_MODE_COPY.readOnlyBlocked };
  if (!opts?.allowMigration && useCloudSyncStore.getState().syncMode !== 'firebase') return { ok: false, error: RESILIENCE_COPY.firebaseModeInactiveError };
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return { ok: false, error: RESILIENCE_COPY.offlineSyncToast };
  const db = getFirebaseDb();
  if (!db) return { ok: false, error: mapFirestoreError(new CloudSyncError('not-configured')) };

  try {
    const { doc, getDoc } = await import('firebase/firestore');
    const snap = await getDoc(doc(db, 'users', uid, 'sync', 'latest'));
    if (!snap.exists()) return { ok: true, data: null };
    const docData = snap.data() as { snapshot?: unknown; pushedAt?: unknown; snapshotBytes?: unknown };
    const parsed = parseSyncSnapshot(JSON.stringify(docData.snapshot ?? {}), fallbackPrefs);
    if (!parsed.ok) return { ok: false, error: mapFirestoreError(new CloudSyncError('invalid-snapshot')) };
    const snapshotBytes = typeof docData.snapshotBytes === 'number' ? docData.snapshotBytes : measurePayloadBytes(parsed.data);
    return { ok: true, data: { snapshot: parsed.data, pushedAt: toIsoString(docData.pushedAt), snapshotBytes } };
  } catch (err) {
    return { ok: false, error: mapFirestoreError(err) };
  }
}

/** Fetch lightweight Cloud metadata once on demand from users/{uid}. */
export async function fetchCloudMeta(uid: string): Promise<{ ok: true; data: CloudMeta | null } | { ok: false; error: string }> {
  const db = getFirebaseDb();
  if (!db) return { ok: false, error: mapFirestoreError(new CloudSyncError('not-configured')) };

  try {
    const { doc, getDoc } = await import('firebase/firestore');
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return { ok: true, data: null };
    const d = snap.data() as Record<string, unknown>;
    return { ok: true, data: { displayName: typeof d.displayName === 'string' ? d.displayName : null, email: typeof d.email === 'string' ? d.email : null, authProvider: typeof d.authProvider === 'string' ? d.authProvider : null, lastSyncedAt: toIsoString(d.lastSyncedAt), snapshotBytes: typeof d.snapshotBytes === 'number' ? d.snapshotBytes : null, schemaVersion: typeof d.schemaVersion === 'number' ? d.schemaVersion : CLOUD_SCHEMA_VERSION } };
  } catch (err) { return { ok: false, error: mapFirestoreError(err) }; }
}

/** Delete users/{uid}/sync/latest and users/{uid} metadata docs while still authenticated. */
export async function deleteCloudAccountData(uid: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = getFirebaseDb(); if (!db) return { ok: true };
  try {
    const { deleteDoc, doc } = await import('firebase/firestore');
    await deleteDoc(doc(db, 'users', uid, 'sync', 'latest')).catch(() => {});
    await deleteDoc(doc(db, 'users', uid)).catch(() => {});
    return { ok: true };
  } catch (err) { return { ok: false, error: mapFirestoreError(err) }; }
}
