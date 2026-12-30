/**
 * Floating bottom-right manual Push pill shown strictly when syncMode === 'firebase'.
 * Displays a clear amber dot + "Unsaved" badge whenever local edits exceed lastSyncedAt.
 */

import { CloudUpload, Loader2, Settings, WifiOff } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import { CLOUD_SYNC_ACTIONS } from '../config/cloudSyncCopy';
import { RESILIENCE_COPY } from '../config/resilienceCopy';
import { SAFETY_VAULT_COPY } from '../config/safetyVaultCopy';
import { useCloudSync } from '../hooks/useCloudSync';

interface FirebaseSyncFabProps {
  readonly onOpenSettings: () => void;
}

export function FirebaseSyncFab({ onOpenSettings }: FirebaseSyncFabProps) {
  const { isOnline, user, isPushing, isPulling, hasUnsavedChanges, handlePush } = useCloudSync();
  const busy = isPushing || isPulling;
  const showUnsaved = Boolean(user) && hasUnsavedChanges && !busy;

  return (
    <div className="fixed bottom-5 right-5 z-40 flex items-center gap-1.5">
      <ActionTooltip label={CLOUD_SYNC_ACTIONS.openSyncSettings}>
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label={CLOUD_SYNC_ACTIONS.openSyncSettings}
          className="button button--ghost button--icon min-h-10 min-w-10 rounded-full shadow-lg backdrop-blur-sm"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-elevated)' }}
        >
          <Settings className="h-4 w-4" aria-hidden="true" />
        </button>
      </ActionTooltip>

      <button
        type="button"
        disabled={busy}
        title={!isOnline ? RESILIENCE_COPY.offlineSyncTooltip : undefined}
        onClick={() => (user ? void handlePush() : onOpenSettings())}
        aria-label={
          showUnsaved
            ? `${SAFETY_VAULT_COPY.unsavedChangesAria}. ${CLOUD_SYNC_ACTIONS.fabPushAria}`
            : user ? CLOUD_SYNC_ACTIONS.fabPushAria : CLOUD_SYNC_ACTIONS.openSyncSettings
        }
        className={`button min-h-10 gap-2 rounded-full px-4 py-2 text-xs shadow-lg disabled:opacity-60 ${!isOnline ? 'opacity-75' : ''}`}
        style={showUnsaved ? { borderColor: 'var(--oled-gold)' } : undefined}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : !isOnline ? <WifiOff className="h-4 w-4" aria-hidden="true" /> : <CloudUpload className="h-4 w-4" aria-hidden="true" />}
        {showUnsaved && (
          <span className="h-2 w-2 shrink-0 rounded-full animate-pulse" style={{ backgroundColor: '#f59e0b' }} aria-hidden="true" />
        )}
        <span>
          {user
            ? isPushing ? CLOUD_SYNC_ACTIONS.pushing : showUnsaved ? SAFETY_VAULT_COPY.unsavedBadge : CLOUD_SYNC_ACTIONS.fabCloudLabel
            : CLOUD_SYNC_ACTIONS.signInToSync}
        </span>
      </button>
    </div>
  );
}
