/**
 * Client-side PAT vault supporting ephemeral sessionStorage (default)
 * and opt-in localStorage persistence. Never logs tokens to the console.
 */

import type { TokenStorageMode } from './types';

const SESSION_KEY = 'kd-tracker-gist-pat-session';
const DEVICE_KEY = 'kd-tracker-gist-pat-device';

function getStorage(mode: TokenStorageMode): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return mode === 'device' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

const keyFor = (mode: TokenStorageMode): string => (mode === 'device' ? DEVICE_KEY : SESSION_KEY);

/** Persist PAT into the selected storage and clear any copy in the other storage. */
export function saveToken(token: string, mode: TokenStorageMode): void {
  const clean = token.trim();
  clearToken();
  if (!clean) return;
  try {
    getStorage(mode)?.setItem(keyFor(mode), clean);
  } catch {
    // Ignore storage quota or private-browsing errors gracefully.
  }
}

/** Read active PAT for the given mode without logging or throwing. */
export function readToken(mode: TokenStorageMode): string {
  try {
    return getStorage(mode)?.getItem(keyFor(mode))?.trim() ?? '';
  } catch {
    return '';
  }
}

/** Move an active token cleanly when switching between session and device storage. */
export function migrateTokenMode(fromMode: TokenStorageMode, toMode: TokenStorageMode): void {
  if (fromMode === toMode) return;
  const active = readToken(fromMode) || readToken(toMode);
  clearToken();
  if (active) {
    try {
      getStorage(toMode)?.setItem(keyFor(toMode), active);
    } catch {
      // Ignore storage write errors.
    }
  }
}

/** Remove any stored PAT from both sessionStorage and localStorage. */
export function clearToken(): void {
  try { window.sessionStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
  try { window.localStorage.removeItem(DEVICE_KEY); } catch { /* ignore */ }
}
