/**
 * Dedicated permanent Delete Account service (Firestore cleanup + Firebase Auth deleteUser).
 * Handles automatic re-authentication on auth/requires-recent-login for both Google and Email.
 */

import { deleteUser, EmailAuthProvider, reauthenticateWithCredential, reauthenticateWithPopup } from 'firebase/auth';
import { getFirebaseAuth, getGoogleProvider } from '../../../lib/firebase';
import { deleteCloudAccountData } from '../../cloud/services/firestoreSyncService';
import { AUTH_ERROR_FALLBACK, mapFirebaseError } from '../config/authErrors';
import { DELETE_ACCOUNT_COPY } from '../config/deleteAccountCopy';

export type DeleteAccountResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: string; readonly needsPassword?: boolean };

const getCode = (err: unknown): string =>
  err && typeof err === 'object' && typeof (err as { code?: unknown }).code === 'string'
    ? (err as { code: string }).code
    : '';

/** Delete cloud backup documents first, then delete the active Firebase Auth user. */
export async function deleteCurrentAccount(passwordForReauth?: string): Promise<DeleteAccountResult> {
  const auth = getFirebaseAuth();
  if (!auth) return { ok: false, error: AUTH_ERROR_FALLBACK.notConfigured };
  const currentUser = auth.currentUser;
  if (!currentUser) return { ok: false, error: DELETE_ACCOUNT_COPY.signedOutError };

  const isGoogle = currentUser.providerData[0]?.providerId === 'google.com';

  const runDelete = async () => {
    await deleteCloudAccountData(currentUser.uid);
    await deleteUser(currentUser);
  };

  try {
    await runDelete();
    return { ok: true };
  } catch (err) {
    if (getCode(err) !== 'auth/requires-recent-login') {
      return { ok: false, error: mapFirebaseError(err) };
    }
    try {
      if (isGoogle) {
        const provider = getGoogleProvider();
        if (!provider) return { ok: false, error: AUTH_ERROR_FALLBACK.notConfigured };
        await reauthenticateWithPopup(currentUser, provider);
      } else {
        const pw = passwordForReauth?.trim();
        if (!pw || !currentUser.email) {
          return { ok: false, needsPassword: true, error: DELETE_ACCOUNT_COPY.reauthRequired };
        }
        await reauthenticateWithCredential(currentUser, EmailAuthProvider.credential(currentUser.email, pw));
      }
      await runDelete();
      return { ok: true };
    } catch (reauthErr) {
      return { ok: false, error: mapFirebaseError(reauthErr) };
    }
  }
}
