/**
 * Frozen copy for AppErrorBoundary, offline awareness, strict mode guards,
 * and crystal-clear Push vs. Pull confirmations. Zero hardcoded UI strings elsewhere.
 */

export const RESILIENCE_COPY = Object.freeze({
  // App-wide crash fallback
  crashTitle: 'Something went wrong, but your local data is safe.',
  crashBody: 'An unexpected issue interrupted this screen. You can reload the app or download a local backup copy right away.',
  crashReloadButton: 'Reload App',
  crashBackupButton: 'Download Local Backup JSON',
  crashBackupFilenamePrefix: 'kd-tracker-emergency-backup',
  crashAriaLabel: 'Application recovery screen',
  // Lazy modal / view chunk boundary
  offlineModalToast: "You're offline — this feature needs an internet connection. Your local work is safe.",
  modalLoadFailedToast: "Couldn't open this window right now. Your local work is safe — please try again.",
  // Global offline banner & reconnect toast
  offlineBanner: "You're offline — your work is saved on this device. Cloud sync and some online actions will resume when you reconnect.",
  offlineBannerAria: 'Offline status notice',
  backOnlineToast: 'Back online',
  offlineSyncToast: "You're offline — sync will resume when you reconnect. Your local edits are saved on this device.",
  offlineSyncTooltip: 'Unavailable while offline — reconnect to sync',
  // Strict mode guards
  firebaseModeInactiveError: 'Cloud Account sync is disabled while another sync mode is active.',
  gistModeInactiveError: 'GitHub Gist sync is disabled while another sync mode is active.',
  // Gist Push/Pull explicit confirmation UX
  gistPushLabel: "Push to Cloud (Upload this device's data)",
  gistPullLabel: "Pull from Cloud (Replace this device's data)",
  gistPullConfirmTitle: 'Replace local data with your GitHub Gist snapshot?',
  gistPullConfirmBody: 'A safety backup of your current data will be saved in Emergency Local Recovery before overwriting.',
  gistPullConfirmAction: 'Replace Local Data',
  gistCancelAction: 'Cancel',
  gistOfflineNote: "You're offline — Push and Pull are paused until you reconnect.",
});
