/**
 * Zero-dependency in-memory persistence lock used by both tracker store persist
 * middleware and useSafeModeStore (avoids any circular module imports).
 * While locked (Safe Mode active), localStorage writes/removals strictly no-op.
 */

import type { StateStorage } from 'zustand/middleware';

let persistenceLocked = false;
let suppressEditTracking = false;

/** Returns true while Safe Mode is active and live localStorage writes are paused. */
export const isPersistenceLocked = (): boolean => persistenceLocked;

/** Toggle the in-memory persistence lock (never persisted across reloads). */
export const setPersistenceLocked = (locked: boolean): void => {
  persistenceLocked = locked;
};

/** Returns true while a pulled snapshot is hydrating (skips dirty edit tracking). */
export const isEditTrackingSuppressed = (): boolean => suppressEditTracking;

/** Temporarily suppress edit tracking when applying a pulled cloud snapshot. */
export function runWithSuppressedEditTracking<T>(fn: () => T): T {
  suppressEditTracking = true;
  try { return fn(); } finally { suppressEditTracking = false; }
}

/** Safe localStorage adapter for Zustand persist middleware. */
export function createSafeLocalStorage(): StateStorage {
  return {
    getItem: (name: string): string | null => {
      if (typeof window === 'undefined') return null;
      try {
        return window.localStorage.getItem(name);
      } catch {
        return null;
      }
    },
    setItem: (name: string, value: string): void => {
      if (persistenceLocked || typeof window === 'undefined') return;
      try {
        window.localStorage.setItem(name, value);
      } catch { /* ignore quota errors */ }
    },
    removeItem: (name: string): void => {
      if (persistenceLocked || typeof window === 'undefined') return;
      try {
        window.localStorage.removeItem(name);
      } catch { /* ignore */ }
    },
  };
}
