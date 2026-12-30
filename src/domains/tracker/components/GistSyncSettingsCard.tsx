/**
 * Settings card for BYOK Private GitHub Gist Sync.
 * Uses strict syncMode guards, offline checks, and inline Pull overwrite confirmation.
 */

import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { Cloud, Download } from 'lucide-react';
import { useOnlineStatus } from '../../../hooks/useOnlineStatus';
import { RESILIENCE_COPY } from '../../cloud/config/resilienceCopy';
import { useTrackerStore } from '../state/store';
import { clearToken, readToken, saveToken } from '../sync/tokenVault';
import { formatDisplayDate, formatDisplayTime } from '../core/dateFormat';
import { buildSyncSnapshot, downloadSnapshotJson } from '../sync/snapshot';
import { GistCredentialsFields } from './GistCredentialsFields';
import { GistSyncActionsBar } from './GistSyncActionsBar';

export function GistSyncSettingsCard({ embedded = false }: { readonly embedded?: boolean } = {}) {
  const {
    syncConfig, syncStatus, hasUnsyncedChanges, lastSyncError, lastSyncCorsBlocked, dateFormatPreset, clock24h,
    setSyncConfig, setTokenStorageMode, syncPull, syncPush, importSnapshotJson,
  } = useTrackerStore();

  const [gistInput, setGistInput] = useState(syncConfig.gistId);
  const [fileNameInput, setFileNameInput] = useState(syncConfig.fileName ?? '');
  const [relayInput, setRelayInput] = useState(syncConfig.relayUrl ?? '');
  useEffect(() => { if (syncConfig.fileName) setFileNameInput(syncConfig.fileName); }, [syncConfig.fileName]);
  const [tokenInput, setTokenInput] = useState(() => readToken(syncConfig.tokenStorageMode));
  const [showToken, setShowToken] = useState(false);
  const [confirmPullOpen, setConfirmPullOpen] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string; showExport?: boolean } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const isOnline = useOnlineStatus();
  const isBusy = syncStatus === 'pulling' || syncStatus === 'pushing';

  const persistCredentials = () => {
    const cleanId = gistInput.trim();
    const cleanTok = tokenInput.trim();
    saveToken(cleanTok, syncConfig.tokenStorageMode);
    setSyncConfig({ gistId: cleanId, fileName: fileNameInput.trim() || undefined, relayUrl: relayInput.trim() || undefined, provider: cleanId && cleanTok ? 'github-gist' : 'none' });
  };

  const handlePull = async () => {
    setConfirmPullOpen(false);
    if (!isOnline) { setNotice({ ok: false, text: RESILIENCE_COPY.offlineSyncToast }); return; }
    persistCredentials(); setNotice(null);
    const res = await syncPull();
    setNotice(res.ok ? { ok: true, text: 'Pulled latest snapshot from private Gist.' } : { ok: false, text: res.error ?? 'Pull failed.' });
  };

  const handlePush = async () => {
    if (!isOnline) { setNotice({ ok: false, text: RESILIENCE_COPY.offlineSyncToast }); return; }
    persistCredentials(); setNotice(null);
    const res = await syncPush(false);
    if (res.ok) setNotice({ ok: true, text: 'Pushed local snapshot to private Gist.' });
    else if (res.conflict) setNotice({ ok: false, text: 'Remote conflict detected — choose how to resolve in the modal.' });
    else setNotice({ ok: false, text: res.error ?? 'Push failed.', showExport: Boolean(res.corsBlocked) });
  };

  const handleClearToken = () => {
    clearToken(); setTokenInput('');
    setSyncConfig({ provider: 'none', remoteRevision: undefined });
    setNotice({ ok: true, text: 'Token cleared from this browser.' });
  };

  const handleExport = () => {
    downloadSnapshotJson(buildSyncSnapshot(useTrackerStore.getState()), 'kd-tracker-backup');
    setNotice({ ok: true, text: 'Backup JSON downloaded.' });
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = importSnapshotJson(await file.text());
    setNotice(res.ok ? { ok: true, text: 'Backup JSON imported.' } : { ok: false, text: res.error });
    e.target.value = '';
  };

  const lastSyncedLabel = syncConfig.lastSyncedAt
    ? `${formatDisplayDate(syncConfig.lastSyncedAt, dateFormatPreset)} • ${formatDisplayTime(new Date(syncConfig.lastSyncedAt), clock24h)}`
    : 'Never';

  return (
    <div className={embedded ? 'space-y-4' : 'card space-y-4'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {!embedded ? (
          <div className="flex items-center gap-2">
            <Cloud className="accent-blue h-4 w-4" aria-hidden="true" />
            <h3 className="text-base font-semibold">Cloud Sync (Private Gist)</h3>
          </div>
        ) : <span className="text-xs font-semibold uppercase tracking-wider opacity-80">Connection &amp; Credentials</span>}
        <span className="code rounded px-2 py-0.5 text-[11px]">
          {hasUnsyncedChanges ? 'Unsaved changes' : `Last sync: ${lastSyncedLabel}`}
        </span>
      </div>

      <p className="text-xs opacity-80">
        Bring your own private GitHub Gist and fine-grained PAT (<code className="code rounded px-1">gist</code> scope). Tokens stay strictly in your browser and are never bundled into builds.
      </p>

      <GistCredentialsFields
        gistInput={gistInput} fileNameInput={fileNameInput} relayInput={relayInput} tokenInput={tokenInput}
        showToken={showToken} tokenStorageMode={syncConfig.tokenStorageMode}
        onGistChange={setGistInput} onFileNameChange={setFileNameInput} onRelayChange={setRelayInput}
        onTokenChange={setTokenInput} onToggleShowToken={() => setShowToken((p) => !p)}
        onBlurPersist={persistCredentials} onSetTokenMode={setTokenStorageMode}
      />

      <GistSyncActionsBar
        isBusy={isBusy} isOnline={isOnline} confirmPullOpen={confirmPullOpen} fileRef={fileRef}
        onRequestPull={() => { if (!isOnline) setNotice({ ok: false, text: RESILIENCE_COPY.offlineSyncToast }); else setConfirmPullOpen(true); }}
        onConfirmPull={() => void handlePull()} onCancelPull={() => setConfirmPullOpen(false)}
        onPush={() => void handlePush()} onClearToken={handleClearToken} onExport={handleExport}
      />
      <input ref={fileRef} type="file" accept="application/json,.json" onChange={handleImportFile} className="hidden" aria-label="Import backup JSON file" />

      {(notice || lastSyncError) && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2.5" style={{ borderColor: notice?.ok ? 'var(--oled-accent)' : 'var(--oled-danger)', backgroundColor: 'var(--oled-surface)' }}>
          <p className={`text-xs font-semibold ${notice?.ok ? 'accent-main' : ''}`} style={!notice?.ok ? { color: 'var(--oled-danger)' } : undefined}>
            {notice?.text ?? lastSyncError}
          </p>
          {(notice?.showExport || lastSyncCorsBlocked) && (
            <button type="button" onClick={handleExport} className="button button--ghost px-2.5 py-1 text-xs">
              <Download className="accent-blue h-3.5 w-3.5" aria-hidden="true" /><span>Export Snapshot JSON</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
