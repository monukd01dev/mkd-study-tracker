/**
 * Frozen copy for the first-login Guest-to-Account migration prompt.
 * Zero hardcoded user-facing strings should live inside migration hooks or JSX.
 */

export const CLOUD_MIGRATION_COPY = Object.freeze({
  common: Object.freeze({
    ariaLabel: 'Cloud Account migration options',
    close: 'Close migration dialog',
    lastSyncedLabel: 'Last synced',
    sizeLabel: 'Backup size',
    sizeUnit: 'KB',
    secretsSafeNote: 'Local-only secrets (GitHub PAT and YouTube API key) are never overwritten.',
    pullSuccess: 'Pulled Cloud backup and enabled Cloud Account mode.',
    pushSuccess: 'Pushed local data to Cloud Account and enabled Cloud sync.',
    laterToast: 'You can sync anytime from Settings → Cloud Sync.',
  }),
  found: Object.freeze({
    title: 'Cloud backup found',
    body: 'Choose whether to restore your Cloud backup to this device or overwrite the Cloud copy with your current local data.',
    pullAction: 'Pull Cloud Backup',
    pulling: 'Pulling backup...',
    pushAction: 'Push Local Data',
    pushing: 'Pushing local...',
    laterAction: 'Decide Later',
  }),
  empty: Object.freeze({
    title: 'Account ready',
    body: 'No Cloud backup exists for this account yet. Would you like to back up your current local tracker data now?',
    pushAction: 'Push Local Data Now',
    pushing: 'Pushing local...',
    laterAction: 'Decide Later',
  }),
});
