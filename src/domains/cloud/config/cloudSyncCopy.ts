/**
 * Centralized frozen copy for the 3-way Sync Mode switcher and manual Firestore sync UI.
 * Zero hardcoded user-facing strings should live inside cloud sync logic or JSX.
 */

export const CLOUD_SYNC_MODES = Object.freeze({
  local: Object.freeze({
    id: 'local' as const,
    shortLabel: 'Local Only',
    title: 'Local Only',
    description: 'Data stays strictly in this browser. Zero network sync requests are made.',
    badge: 'Offline & Private',
  }),
  gist: Object.freeze({
    id: 'gist' as const,
    shortLabel: 'GitHub Gist',
    title: 'GitHub Gist (BYOK)',
    description: 'Manual sync to your private GitHub Gist using your own token.',
    badge: 'BYOK Gist',
  }),
  firebase: Object.freeze({
    id: 'firebase' as const,
    shortLabel: 'Cloud Account',
    title: 'Cloud Account (Firebase)',
    description: 'Manual on-click backup and restore via your signed-in Firebase account.',
    badge: 'Manual Cloud',
  }),
});

export const CLOUD_SYNC_ACTIONS = Object.freeze({
  push: "Push to Cloud (Upload this device's data)",
  pushing: 'Pushing...',
  pull: "Pull from Cloud (Replace this device's data)",
  pulling: 'Pulling...',
  confirmPull: 'Overwrite Local Data',
  cancelPull: 'Cancel',
  refreshMeta: 'Check Cloud Info',
  signInToSync: 'Sign In to Enable Cloud Sync',
  openSyncSettings: 'Open Sync Settings',
  fabCloudLabel: 'Cloud Sync',
  fabPushAria: 'Push local snapshot to Cloud Account',
  fabLocalLabel: 'Local Only',
});

export const CLOUD_SYNC_LABELS = Object.freeze({
  modeGroupAria: 'Select sync mode',
  manualOnlyHint: 'Manual sync only — no background listeners or auto-pushes.',
  sizeTitle: 'Snapshot Size',
  sizeUnit: 'KB',
  sizeLimitKb: '900 KB',
  sizeExceededHint: 'Snapshot exceeds the 900 KB Firestore document limit. Export a JSON backup or remove unused items before pushing.',
  lastSynced: 'Last synced',
  neverSynced: 'Not synced yet',
  cloudBackupSize: 'Cloud backup',
  pullConfirmTitle: 'Overwrite local data with your Cloud backup?',
  pullConfirmBody: 'Local-only secrets (GitHub PAT and YouTube API key) will be kept intact.',
  pushSuccess: 'Pushed snapshot to Cloud Account.',
  pullSuccess: 'Restored latest snapshot from Cloud Account.',
  noBackupFound: 'No Cloud backup exists yet. Push once to create your first backup.',
  signedOutTitle: 'Sign in required for Cloud sync',
  signedOutBody: 'Use Email or Google sign-in to manually push and pull snapshots across devices.',
  localActiveTitle: 'Local Only Mode Active',
  localActiveBody: 'Your tasks, books, and checklists stay exclusively in this browser storage. Use JSON Backup anytime for manual copies.',
  notConfiguredNote: 'Add VITE_FIREBASE_* keys to .env.local to enable Cloud Account sync.',
});

export const CLOUD_SYNC_COPY = Object.freeze({
  modes: CLOUD_SYNC_MODES,
  actions: CLOUD_SYNC_ACTIONS,
  labels: CLOUD_SYNC_LABELS,
});
