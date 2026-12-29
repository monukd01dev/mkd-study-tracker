/**
 * Dedicated modal wrapping BYOK Private GitHub Gist Sync controls,
 * optional YouTube Playlist Relay Worker URL, and local backup export.
 */

import { useEffect, useState } from 'react';
import { Cloud, Download, ListVideo } from 'lucide-react';
import { useTrackerStore } from '../../state/store';
import { buildSyncSnapshot, downloadSnapshotJson } from '../../sync/snapshot';
import { GistSyncSettingsCard } from '../GistSyncSettingsCard';
import { SettingsModalShell } from './SettingsModalShell';

interface SyncSettingsModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

export function SyncSettingsModal({ isOpen, onClose }: SyncSettingsModalProps) {
  const { syncConfig, setSyncConfig } = useTrackerStore();
  const [ytRelay, setYtRelay] = useState(syncConfig.youtubeRelayUrl ?? '');

  useEffect(() => {
    if (isOpen) setYtRelay(syncConfig.youtubeRelayUrl ?? '');
  }, [isOpen, syncConfig.youtubeRelayUrl]);

  const showToast = useTrackerStore((s) => s.showToast);
  const handleDownloadBackup = () => {
    downloadSnapshotJson(buildSyncSnapshot(useTrackerStore.getState()), 'kd-tracker-backup');
    showToast('Backup JSON downloaded', { tone: 'success' });
  };

  return (
    <SettingsModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Cloud Sync (Private Gist)"
      subtitle="BYOK GitHub Gist sync, optional YouTube playlist relay, and conflict protection."
      icon={<Cloud className="accent-blue h-5 w-5" aria-hidden="true" />}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={handleDownloadBackup} className="button button--ghost text-xs">
            <Download className="accent-blue h-3.5 w-3.5" aria-hidden="true" />
            <span>Download Local Backup JSON</span>
          </button>
          <button type="button" onClick={onClose} className="button text-xs">Done</button>
        </div>
      }
    >
      <GistSyncSettingsCard embedded />

      <div className="space-y-2 border-t pt-4" style={{ borderColor: 'var(--oled-border)' }}>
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
        <p className="text-[11px] opacity-75">
          Tried first when importing a YouTube playlist URL (<code className="code rounded px-1">POST &#123; playlistId, playlistUrl &#125;</code>). Falls back to BYOK API v3, JSON paste, or starter link.
        </p>
      </div>
    </SettingsModalShell>
  );
}
