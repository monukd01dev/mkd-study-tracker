/**
 * Frozen copy for the opt-in "Auto-pull on reload" warning & confirmation flow.
 * Default is strictly OFF (false) for both GitHub Gist and Firebase Cloud modes.
 */

export const AUTO_PULL_COPY = Object.freeze({
  toggleLabel: 'Auto-pull on reload (At your own risk)',
  toggleHintOff: 'Off by default — your local edits are never overwritten automatically.',
  toggleHintOn: 'Enabled — reload pulls will save a Safety Vault backup first.',
  warningTitle: 'Enable automatic pull on reload?',
  warningBody: 'Enable at your own risk: Automatic pull on reload can overwrite unsaved local edits if you forget to push. Pre-overwrite snapshots are saved in the Safety Vault, but you are responsible for your data.',
  confirmEnable: 'I Understand — Enable',
  cancelEnable: 'Keep Off',
  enabledBadge: 'Opt-in ON',
  offBadge: 'Safe Default: OFF',
  unsavedPullWarning: 'You have unsaved local edits that have not been pushed yet. Pulling will replace them (a Safety Vault backup will be saved first).',
});
