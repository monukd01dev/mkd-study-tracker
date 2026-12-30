/**
 * Frozen copy for In-Memory Read-Only Safe Mode (Time-Travel snapshot previews).
 * Zero hardcoded Safe Mode strings should live inside stores, hooks, or JSX.
 */

export const SAFE_MODE_COPY = Object.freeze({
  bannerTitle: 'Read-Only Safe Mode',
  bannerHint: 'Copy or export what you need — edits are locked.',
  bannerAria: 'Read-Only Safe Mode notice',
  exitButton: 'Exit Safe Mode',
  viewingLabel: 'Viewing Snapshot',
  enteredPrefix: 'Viewing snapshot from',
  exitedToast: 'Returned to your live data',
  readOnlyBlocked: 'Safe Mode is read-only — copy or export what you need, then exit to edit.',
  lockedTooltip: 'Locked in Safe Mode',
  loadFailed: 'Could not open this snapshot in Safe Mode.',
  notInSafeMode: 'Safe Mode is not active.',
});
