/**
 * Lightweight floating bottom-right manual Push pill shown strictly when
 * syncMode === 'firebase'. Keeps Local and Gist modes free of Cloud calculations.
 */

import { CloudUpload, Loader2, Settings } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import { CLOUD_SYNC_ACTIONS } from '../config/cloudSyncCopy';
import { useCloudSync } from '../hooks/useCloudSync';

interface FirebaseSyncFabProps {
  readonly onOpenSettings: () => void;
}

export function FirebaseSyncFab({ onOpenSettings }: FirebaseSyncFabProps) {
  const { user, isPushing, isPulling, handlePush } = useCloudSync();
  const busy = isPushing || isPulling;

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
        onClick={() => (user ? void handlePush() : onOpenSettings())}
        aria-label={user ? CLOUD_SYNC_ACTIONS.fabPushAria : CLOUD_SYNC_ACTIONS.openSyncSettings}
        className="button min-h-10 gap-2 rounded-full px-4 py-2 text-xs shadow-lg disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CloudUpload className="h-4 w-4" aria-hidden="true" />}
        <span>{user ? (isPushing ? CLOUD_SYNC_ACTIONS.pushing : CLOUD_SYNC_ACTIONS.fabCloudLabel) : CLOUD_SYNC_ACTIONS.signInToSync}</span>
      </button>
    </div>
  );
}
