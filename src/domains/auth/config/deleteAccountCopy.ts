/**
 * Frozen copy for the permanent Delete Account flow (Firebase Auth + Firestore cleanup).
 * Zero hardcoded user-facing strings inside services or UI components.
 */

export const DELETE_ACCOUNT_COPY = Object.freeze({
  buttonLabel: 'Delete Account',
  deletingLabel: 'Deleting...',
  confirmTitle: 'Permanently delete your Cloud Account?',
  confirmBody: 'This permanently deletes your Cloud Account and cloud backup. Your local data on this device will stay safe.',
  passwordLabel: 'Current Password (required to confirm)',
  passwordPlaceholder: 'Enter your current password',
  passwordRequired: 'Please enter your current password to confirm account deletion.',
  reauthRequired: 'For security, enter your current password to finish deleting your account.',
  confirmButton: 'Delete Permanently',
  cancelButton: 'Cancel',
  successToast: 'Account deleted. Your local data is still safe on this device.',
  googleReauthHint: 'You may be prompted by Google to confirm your identity.',
  signedOutError: 'You must be signed in to delete your account.',
});
