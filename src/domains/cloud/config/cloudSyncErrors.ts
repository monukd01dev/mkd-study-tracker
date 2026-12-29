/**
 * Frozen Firestore & cloud sync error messages with typed CloudSyncError helper.
 */

export const CLOUD_SYNC_ERRORS: Readonly<Record<string, string>> = Object.freeze({
  'permission-denied': 'Permission denied by Firestore rules. Ensure you are signed in to the right account.',
  unavailable: 'Cloud service is temporarily unavailable. Check your connection and try again.',
  'resource-exhausted': 'Cloud quota reached for now. Please wait and try again later.',
  unauthenticated: 'Your session has expired. Please sign in again to sync.',
  'payload-too-large': 'Snapshot exceeds the 900 KB limit for Cloud sync.',
  'no-cloud-backup': 'No Cloud backup found for this account yet.',
  'invalid-snapshot': 'The Cloud backup failed schema validation and was not applied.',
  'not-configured': 'Cloud sync is not configured. Check your VITE_FIREBASE_* environment variables.',
  generic: 'Cloud sync failed. Please try again.',
});

export type CloudSyncErrorCode = keyof typeof CLOUD_SYNC_ERRORS;

/** Typed error for predictable Cloud sync validation and Firestore failures. */
export class CloudSyncError extends Error {
  readonly code: CloudSyncErrorCode;
  readonly sizeKb?: number;

  constructor(code: CloudSyncErrorCode, sizeKb?: number) {
    super(CLOUD_SYNC_ERRORS[code] ?? CLOUD_SYNC_ERRORS.generic);
    this.name = 'CloudSyncError';
    this.code = code;
    this.sizeKb = sizeKb;
  }
}

/** Format a payload-too-large message including exact measured KB. */
export function formatPayloadTooLarge(sizeKb: number, limitKb = 900): string {
  return `${CLOUD_SYNC_ERRORS['payload-too-large']} (${sizeKb} KB / ${limitKb} KB)`;
}

/** Map any unknown Firestore or CloudSyncError value to a clean user-facing message. */
export function mapFirestoreError(error: unknown): string {
  if (error instanceof CloudSyncError) {
    if (error.code === 'payload-too-large' && typeof error.sizeKb === 'number') {
      return formatPayloadTooLarge(error.sizeKb);
    }
    return CLOUD_SYNC_ERRORS[error.code] ?? CLOUD_SYNC_ERRORS.generic;
  }
  if (error && typeof error === 'object') {
    const rawCode = (error as { code?: unknown }).code;
    if (typeof rawCode === 'string') {
      const normalized = rawCode.replace(/^firestore\//, '');
      if (normalized in CLOUD_SYNC_ERRORS) return CLOUD_SYNC_ERRORS[normalized];
    }
  }
  return CLOUD_SYNC_ERRORS.generic;
}
