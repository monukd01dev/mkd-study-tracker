/**
 * Dedicated Cloud Sync modal featuring the 3-way Sync Mode selector
 * (Local Only | GitHub Gist BYOK | Cloud Account Firebase), optional
 * YouTube Playlist Relay URL, and local JSON backup download.
 */

import { useEffect, useState } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import { Cloud, Download, HardDrive, ListVideo } from 'lucide-react';
import { SmoothHeight } from '../../../../components/ui/SmoothHeight';
import { AutoPullOptInCard } from '../../../cloud/components/AutoPullOptInCard';
import { FirebaseSyncCard } from '../../../cloud/components/FirebaseSyncCard';
import { SafetyVaultCard } from '../../../cloud/components/SafetyVaultCard';
import { SyncModeSelector } from '../../../cloud/components/SyncModeSelector';
import { CLOUD_SYNC_LABELS, CLOUD_SYNC_MODES } from '../../../cloud/config/cloudSyncCopy';
import { useCloudSyncStore } from '../../../cloud/state/useCloudSyncStore';
import { useSafeModeStore } from '../../../cloud/state/useSafeModeStore';
import { useTrackerStore } from '../../state/store';
import { buildSyncSnapshot, downloadSnapshotJson } from '../../sync/snapshot';
import { GistSyncSettingsCard } from '../GistSyncSettingsCard';
import { SettingsModalShell } from './SettingsModalShell';

interface SyncSettingsModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

export function SyncSettingsModal({ isOpen, onClose }: SyncSettingsModalProps) {
  const prefersReduced = useReducedMotion();
  const syncMode = useCloudSyncStore((s) => s.syncMode);
  const setSyncMode = useCloudSyncStore((s) => s.setSyncMode);
  const syncConfig = useTrackerStore((s) => s.syncConfig);
  const setSyncConfig = useTrackerStore((s) => s.setSyncConfig);
  const showToast = useTrackerStore((s) => s.showToast);
  const [ytRelay, setYtRelay] = useState(syncConfig.youtubeRelayUrl ?? '');

  useEffect(() => {
    if (isOpen) setYtRelay(syncConfig.youtubeRelayUrl ?? '');
  }, [isOpen, syncConfig.youtubeRelayUrl]);

  const handleDownloadBackup = () => {
    downloadSnapshotJson(buildSyncSnapshot(useTrackerStore.getState()), 'kd-tracker-backup');
    showToast('Backup JSON downloaded', { tone: 'success' });
  };

  return (
    <SettingsModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Cloud Sync & Backup"
      subtitle={CLOUD_SYNC_MODES[syncMode].description}
      icon={<Cloud className="accent-main h-5 w-5" aria-hidden="true" />}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={handleDownloadBackup} className="button button--ghost text-xs">
            <Download className="accent-main h-3.5 w-3.5" aria-hidden="true" />
            <span>Download Local Backup JSON</span>
          </button>
          <button type="button" onClick={onClose} className="button text-xs">Done</button>
        </div>
      }
    >
      <SyncModeSelector value={syncMode} onChange={setSyncMode} />

      <SmoothHeight>
        <m.div
          key={syncMode}
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: prefersReduced ? 0.08 : 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-4"
        >
          {syncMode === 'local' && (
            <div className="flex items-start gap-3 rounded-xl border p-4" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-mist)' }}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
                <HardDrive className="accent-main h-4 w-4" aria-hidden="true" />
              </span>
              <div className="space-y-1 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="heading-ink font-semibold">{CLOUD_SYNC_LABELS.localActiveTitle}</p>
                  <span className="accent-pill rounded-md border px-2 py-0.5 text-[10px] font-semibold">{CLOUD_SYNC_MODES.local.badge}</span>
                </div>
                <p className="text-shy">{CLOUD_SYNC_LABELS.localActiveBody}</p>
              </div>
            </div>
          )}

          {syncMode === 'gist' && <GistSyncSettingsCard embedded />}
          {syncMode === 'firebase' && <FirebaseSyncCard />}
          {syncMode !== 'local' && <AutoPullOptInCard />}
        </m.div>
      </SmoothHeight>

      <SafetyVaultCard onPreviewSafeMode={(id) => { if (useSafeModeStore.getState().enterSafeMode(id)) onClose(); }} />

      <div className="space-y-2 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
        <label htmlFor="settings-yt-relay-url" className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
          <ListVideo className="h-3.5 w-3.5 text-red-400" aria-hidden="true" />
          <span>YouTube Playlist Relay URL (Optional)</span>
        </label>
        <input
          id="settings-yt-relay-url"
          type="url"
          value={ytRelay}
          onChange={(e) => setYtRelay(e.target.value)}
          onBlur={() => setSyncConfig({ youtubeRelayUrl: ytRelay.trim() || undefined })}
          placeholder="https://your-yt-relay.example/playlist"
          className="input code text-xs"
        />
        <p className="text-[11px] text-shy">
          Tried first when importing a YouTube playlist URL (<code className="code rounded px-1">POST &#123; playlistId, playlistUrl &#125;</code>). Falls back to BYOK API v3, JSON paste, or starter link.
        </p>
      </div>
    </SettingsModalShell>
  );
}
