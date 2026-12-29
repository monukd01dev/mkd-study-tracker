/**
 * Frozen validation error dictionary and Firebase Auth error code translator.
 * Keeps every user-facing error message centralized and consistent.
 */

export const VALIDATION_ERRORS = Object.freeze({
  displayNameRequired: 'Display name is required.',
  displayNameMin: 'Display name must be at least 2 characters.',
  displayNameMax: 'Display name must be 40 characters or fewer.',
  emailRequired: 'Email address is required.',
  emailInvalid: 'Please enter a valid email address.',
  passwordRequired: 'Password is required.',
  passwordMin: 'Password must be at least 8 characters.',
  passwordMax: 'Password must be 72 characters or fewer.',
  confirmPasswordRequired: 'Please confirm your password.',
  confirmPasswordMismatch: 'Passwords do not match.',
  formInvalid: 'Please fix the highlighted fields and try again.',
});

export const AUTH_ERROR_FALLBACK = Object.freeze({
  generic: 'Something went wrong while authenticating. Please try again.',
  notConfigured: 'Cloud Account is not configured. Check your Firebase environment variables.',
  googleFailed: 'Unable to complete Google sign-in. Please try again.',
});

export const FIREBASE_AUTH_ERRORS: Readonly<Record<string, string>> = Object.freeze({
  'auth/invalid-credential': 'Incorrect email or password. Please check your credentials and try again.',
  'auth/email-already-in-use': 'An account with this email already exists. Try signing in instead.',
  'auth/weak-password': 'This password is too weak. Use at least 8 characters with letters and numbers.',
  'auth/user-not-found': 'No account was found for this email address.',
  'auth/wrong-password': 'Incorrect password. Please try again or reset your password.',
  'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
  'auth/popup-closed-by-user': 'Sign-in window was closed before completing authentication.',
  'auth/network-request-failed': 'Network error. Check your internet connection and try again.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/user-disabled': 'This account has been disabled. Contact support if this seems unexpected.',
  'auth/operation-not-allowed': 'This sign-in method is currently disabled in Firebase Console.',
  'auth/cancelled-popup-request': 'Another sign-in window is already open.',
  'auth/popup-blocked': 'Pop-up was blocked by your browser. Allow pop-ups and try again.',
  'auth/requires-recent-login': 'Please sign in again before performing this sensitive action.',
});

/** Extract a Firebase error code safely from an unknown thrown value. */
function extractErrorCode(error: unknown): string | null {
  if (!error || typeof error !== 'object') return null;
  const code = (error as { code?: unknown }).code;
  return typeof code === 'string' && code.length > 0 ? code : null;
}

/** Translate any Firebase Auth error into a clear, user-friendly message. */
export function mapFirebaseError(error: unknown): string {
  const code = extractErrorCode(error);
  if (code && code in FIREBASE_AUTH_ERRORS) return FIREBASE_AUTH_ERRORS[code];
  return AUTH_ERROR_FALLBACK.generic;
}
