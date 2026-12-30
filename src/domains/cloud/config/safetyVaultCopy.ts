/**
 * Frozen copy for the pre-overwrite Safety Vault, Emergency Recovery UI,
 * offline lazy-chunk fallback toast, and Unsaved changes indicator.
 */

export const SAFETY_VAULT_COPY = Object.freeze({
  title: 'Emergency Local Recovery',
  subtitle: 'Automatic snapshots captured right before any Pull or JSON Import (last 3 kept).',
  empty: 'No automatic pre-overwrite backups yet. One is saved right before any Pull or Import.',
  restoreButton: 'Restore',
  clearButton: 'Clear Vault',
  restoreSuccess: 'Restored pre-overwrite snapshot. Previous state saved to vault.',
  restoreFailed: 'Could not restore backup — snapshot JSON is invalid.',
  clearSuccess: 'Cleared Emergency Local Recovery vault.',
  offlineModalToast: "You're offline — couldn't open this window. Your local work is safe.",
  unsavedBadge: 'Unsaved',
  unsavedChangesAria: 'You have unsaved local changes',
  manualSyncOnlyNotice: 'Manual sync only — automatic pull on app open is disabled to protect local work.',
  gistModeInactiveError: 'GitHub Gist sync is disabled while another sync mode is active.',
  reasons: Object.freeze({
    'firebase-pull': 'Before Cloud Pull',
    'firebase-migration': 'Before Account Migration Pull',
    'gist-pull': 'Before Gist Pull',
    'json-import': 'Before JSON Import',
    'pre-restore': 'Before Vault Restore',
  }),
});

export type SafetyBackupReason = keyof typeof SAFETY_VAULT_COPY.reasons;
