/**
 * Frozen copy for the Time-Travel Safety Vault, vertical timeline UI,
 * compression badges, and Safe Mode preview / Full Restore actions.
 */

export const SAFETY_VAULT_COPY = Object.freeze({
  title: 'Time-Travel Safety Vault',
  subtitle: 'Last 3 automatic pre-overwrite snapshots — compressed locally',
  empty: 'No automatic pre-overwrite snapshots yet. One is captured right before any Pull or JSON Import.',
  newestBadge: 'Latest',
  legacyBadge: 'Uncompressed',
  storedUnit: 'KB',
  rawLabel: 'raw',
  storedLabel: 'stored',
  savedLabel: 'saved',
  previewButton: 'Preview in Safe Mode',
  previewComingSoon: 'Coming in next step',
  restoreButton: 'Full Restore',
  restoreConfirmTitle: 'Restore this snapshot and replace current local data?',
  restoreConfirmBody: 'Your current local state will be backed up first so recovery is always reversible.',
  restoreConfirmAction: 'Confirm Restore',
  restoreCancelAction: 'Cancel',
  clearButton: 'Clear Vault',
  restoreSuccess: 'Restored snapshot from Safety Vault. Previous state saved first.',
  restoreFailed: 'Could not restore snapshot — backup data could not be read.',
  clearSuccess: 'Cleared Time-Travel Safety Vault.',
  offlineModalToast: "You're offline — this feature needs an internet connection. Your local work is safe.",
  unsavedBadge: 'Unsaved',
  unsavedChangesAria: 'You have unsaved local changes',
  manualSyncOnlyNotice: 'Manual sync only — automatic pull on app open is disabled to protect local work.',
  gistModeInactiveError: 'GitHub Gist sync is disabled while another sync mode is active.',
  relativeTime: Object.freeze({
    justNow: 'Just now',
    minutesAgo: 'm ago',
    hoursAgo: 'h ago',
    daysAgo: 'd ago',
  }),
  reasons: Object.freeze({
    'firebase-pull': 'Before Firebase Pull',
    'firebase-migration': 'Before Account Migration',
    'gist-pull': 'Before Gist Pull',
    'json-import': 'Before JSON Import',
    'pre-restore': 'Before Vault Restore',
  }),
});

export type SafetyBackupReason = keyof typeof SAFETY_VAULT_COPY.reasons;
