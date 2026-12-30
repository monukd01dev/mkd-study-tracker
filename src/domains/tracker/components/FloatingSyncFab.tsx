/**
 * Fixed bottom-right floating Pull/Push sync button with live status dot.
 * Closes popover on outside pointerdown, Escape key, or after triggering Pull/Push.
 */

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Cloud, CloudDownload, CloudUpload, Loader2, Settings } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import { FirebaseSyncFab } from '../../cloud/components/FirebaseSyncFab';
import { CLOUD_SYNC_ACTIONS } from '../../cloud/config/cloudSyncCopy';
import { RESILIENCE_COPY } from '../../cloud/config/resilienceCopy';
import { useIsSafeMode } from '../../cloud/hooks/useIsSafeMode';
import { useCloudSyncStore } from '../../cloud/state/useCloudSyncStore';
import { useOnlineStatus } from '../../../hooks/useOnlineStatus';
import { useTrackerStore } from '../state/store';
import { readToken } from '../sync/tokenVault';
import type { SyncConfig, SyncStatus } from '../sync/types';

interface FloatingSyncFabProps {
  readonly syncConfig: SyncConfig;
  readonly syncStatus: SyncStatus;
  readonly hasUnsyncedChanges: boolean;
  readonly lastSyncError: string | null;
  readonly onPull: () => void;
  readonly onPush: () => void;
  readonly onOpenSettings: () => void;
}

export function FloatingSyncFab({
  syncConfig, syncStatus, hasUnsyncedChanges, lastSyncError,
  onPull, onPush, onOpenSettings,
}: FloatingSyncFabProps) {
  const syncMode = useCloudSyncStore((s) => s.syncMode);
  const cloudUnsaved = useCloudSyncStore((s) => s.hasUnsavedChanges);
  const isSafeMode = useIsSafeMode();
  const isOnline = useOnlineStatus();
  const dirty = hasUnsyncedChanges || cloudUnsaved;
  const guardOffline = (fn: () => void) => {
    setExpanded(false);
    if (!isOnline) { useTrackerStore.getState().showToast(RESILIENCE_COPY.offlineSyncToast, { tone: 'warning' }); return; }
    fn();
  };
  const [expanded, setExpanded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const hasToken = Boolean(readToken(syncConfig.tokenStorageMode));
  const isConfigured = syncConfig.provider === 'github-gist' && Boolean(syncConfig.gistId.trim()) && hasToken;
  const isBusy = syncStatus === 'pulling' || syncStatus === 'pushing';

  useEffect(() => {
    if (!expanded) return;
    const onPointerDown = (e: PointerEvent) => { if (!containerRef.current?.contains(e.target as Node)) setExpanded(false); };
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') setExpanded(false); };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('pointerdown', onPointerDown); window.removeEventListener('keydown', onKeyDown); };
  }, [expanded]);

  const dotColor = isBusy ? 'var(--oled-blue)' : syncStatus === 'error' || syncStatus === 'conflict' ? 'var(--oled-danger)' : dirty ? 'var(--oled-gold)' : 'var(--oled-accent)';
  const statusLabel = isBusy ? (syncStatus === 'pulling' ? 'Pulling…' : 'Pushing…') : syncStatus === 'conflict' ? 'Conflict' : syncStatus === 'error' ? 'Sync error' : dirty ? 'Unsaved changes' : 'Synced';

  if (isSafeMode) return null;
  if (syncMode === 'firebase') return <FirebaseSyncFab onOpenSettings={onOpenSettings} />;

  if (syncMode === 'local' || !isConfigured) {
    return (
      <div className="fixed bottom-5 right-5 z-40">
        <ActionTooltip label={CLOUD_SYNC_ACTIONS.openSyncSettings}>
          <button
            type="button" onClick={onOpenSettings} aria-label={CLOUD_SYNC_ACTIONS.openSyncSettings}
            className="button button--ghost gap-2 rounded-full px-3.5 py-2 text-xs shadow-lg backdrop-blur-sm"
            style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
          >
            <Cloud className="h-4 w-4 opacity-75" aria-hidden="true" />
            <span className="hidden sm:inline">{syncMode === 'local' ? CLOUD_SYNC_ACTIONS.fabLocalLabel : 'Setup Sync'}</span>
          </button>
        </ActionTooltip>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-2">
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 6, scale: 0.96 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="theme-surface flex flex-col gap-1.5 rounded-xl border p-2 shadow-2xl"
            style={{ backgroundColor: 'var(--oled-surface)', borderColor: 'var(--oled-hover-border)' }}
          >
            <div className="flex items-center justify-between gap-3 px-2 py-0.5 text-[11px] font-semibold">
              <span className="heading-ink">{statusLabel}</span>
              <ActionTooltip label="Sync settings">
                <button type="button" onClick={() => { setExpanded(false); onOpenSettings(); }} aria-label="Open sync settings" className="cursor-pointer opacity-75 hover:opacity-100">
                  <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </ActionTooltip>
            </div>
            {lastSyncError && <p className="max-w-[210px] px-2 text-[11px]" style={{ color: 'var(--oled-danger)' }}>{lastSyncError}</p>}
            <div className="flex gap-1.5">
              <button
                type="button" disabled={isBusy}
                title={!isOnline ? RESILIENCE_COPY.offlineSyncTooltip : undefined}
                onClick={() => guardOffline(onPull)}
                aria-label="Pull latest tasks from GitHub Gist"
                className="button button--ghost px-3 py-1.5 text-xs disabled:opacity-50"
              >
                <CloudDownload className="accent-blue h-3.5 w-3.5" aria-hidden="true" /><span>Pull</span>
              </button>
              <button
                type="button" disabled={isBusy}
                title={!isOnline ? RESILIENCE_COPY.offlineSyncTooltip : undefined}
                onClick={() => guardOffline(onPush)}
                aria-label="Push local tasks to GitHub Gist"
                className={`px-3 py-1.5 text-xs disabled:opacity-50 ${dirty ? 'button' : 'button button--ghost'}`}
              >
                <CloudUpload className="h-3.5 w-3.5" aria-hidden="true" /><span>Push</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button" onClick={() => setExpanded((p) => !p)} aria-expanded={expanded}
        aria-label={`Sync menu: ${statusLabel}`}
        className="button button--ghost gap-2 rounded-full px-3.5 py-2 text-xs shadow-xl backdrop-blur-sm"
        style={{ backgroundColor: 'var(--oled-surface)', borderColor: dirty ? 'var(--oled-gold)' : 'var(--oled-hover-border)' }}
      >
        {isBusy ? (
          <Loader2 className={`accent-blue h-4 w-4 ${reduceMotion ? '' : 'animate-spin'}`} aria-hidden="true" />
        ) : (
          <Cloud className="h-4 w-4" aria-hidden="true" />
        )}
        <span
          className={`h-2 w-2 rounded-full ${dirty && !isBusy && !reduceMotion ? 'animate-pulse' : ''}`}
          style={{ backgroundColor: dotColor }}
          aria-hidden="true"
        />
        <span className="heading-ink font-semibold">{statusLabel}</span>
      </button>
    </div>
  );
}
