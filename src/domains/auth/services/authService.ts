/**
 * Pure async Firebase Authentication service wrapping modular firebase/auth calls.
 * Always maps thrown errors via mapFirebaseError() so callers receive clean messages.
 */

import {
  createUserWithEmailAndPassword, onAuthStateChanged, sendPasswordResetEmail,
  signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile, type User,
} from 'firebase/auth';
import { getFirebaseAuth, getGoogleProvider, isFirebaseConfigured } from '../../../lib/firebase';
import { AUTH_ERROR_FALLBACK, mapFirebaseError } from '../config/authErrors';

export interface AuthUser {
  readonly uid: string;
  readonly email: string | null;
  readonly displayName: string | null;
  readonly photoURL: string | null;
  readonly providerId: 'google.com' | 'password';
}

export type AuthServiceResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: string };

/** Normalize a Firebase User into a lightweight plain AuthUser record. */
function toAuthUser(user: User): AuthUser {
  const provider = user.providerData[0]?.providerId === 'google.com' ? 'google.com' : 'password';
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    providerId: provider,
  };
}

/** Sign in an existing user via email and password. */
export async function loginWithEmail(email: string, password: string): Promise<AuthServiceResult<AuthUser>> {
  const auth = getFirebaseAuth();
  if (!auth) return { ok: false, error: AUTH_ERROR_FALLBACK.notConfigured };
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return { ok: true, data: toAuthUser(cred.user) };
  } catch (err) {
    return { ok: false, error: mapFirebaseError(err) };
  }
}

/** Create a new email/password account and attach the user's displayName. */
export async function signupWithEmail(
  displayName: string,
  email: string,
  password: string,
): Promise<AuthServiceResult<AuthUser>> {
  const auth = getFirebaseAuth();
  if (!auth) return { ok: false, error: AUTH_ERROR_FALLBACK.notConfigured };
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName });
    return { ok: true, data: { ...toAuthUser(cred.user), displayName } };
  } catch (err) {
    return { ok: false, error: mapFirebaseError(err) };
  }
}

/** Sign in using Google OAuth pop-up with account chooser prompt. */
export async function loginWithGoogle(): Promise<AuthServiceResult<AuthUser>> {
  const auth = getFirebaseAuth();
  const provider = getGoogleProvider();
  if (!auth || !provider) return { ok: false, error: AUTH_ERROR_FALLBACK.notConfigured };
  try {
    const cred = await signInWithPopup(auth, provider);
    return { ok: true, data: toAuthUser(cred.user) };
  } catch (err) {
    return { ok: false, error: mapFirebaseError(err) };
  }
}

/** Send a Firebase password reset email. */
export async function requestPasswordReset(email: string): Promise<AuthServiceResult<void>> {
  const auth = getFirebaseAuth();
  if (!auth) return { ok: false, error: AUTH_ERROR_FALLBACK.notConfigured };
  try {
    await sendPasswordResetEmail(auth, email);
    return { ok: true, data: undefined };
  } catch (err) {
    return { ok: false, error: mapFirebaseError(err) };
  }
}

/** Sign out the active Firebase Auth user. */
export async function logoutUser(): Promise<AuthServiceResult<void>> {
  const auth = getFirebaseAuth();
  if (!auth) return { ok: false, error: AUTH_ERROR_FALLBACK.notConfigured };
  try {
    await signOut(auth);
    return { ok: true, data: undefined };
  } catch (err) {
    return { ok: false, error: mapFirebaseError(err) };
  }
}

export { deleteCurrentAccount, type DeleteAccountResult } from './deleteAccountService';

/** Subscribe to auth state changes; returns a safe no-op unsubscribe if unconfigured. */
export function subscribeToAuthState(callback: (user: AuthUser | null) => void): () => void {
  if (!isFirebaseConfigured()) return () => {};
  const auth = getFirebaseAuth();
  if (!auth) return () => {};
  return onAuthStateChanged(auth, (fbUser) => {
    callback(fbUser ? toAuthUser(fbUser) : null);
  });
}
