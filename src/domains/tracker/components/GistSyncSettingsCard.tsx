/**
 * Settings card for BYOK Private GitHub Gist Sync.
 * Supports Gist ID, PAT with show/hide toggle, session vs. device vault mode,
 * auto-pull toggle, Test & Pull, Push Now, Clear Token, and JSON backup I/O.
 */

import { type ChangeEvent, useEffect, useRef, useState } from 'react';
import { Cloud, CloudDownload, CloudUpload, Download, Eye, EyeOff, KeyRound, Upload } from 'lucide-react';
import { useTrackerStore } from '../state/store';
import { clearToken, readToken, saveToken } from '../sync/tokenVault';
import { formatDisplayDate, formatDisplayTime } from '../core/dateFormat';
import { buildSyncSnapshot, downloadSnapshotJson } from '../sync/snapshot';

const BORDER = { borderColor: 'var(--oled-border)' } as const;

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
  const [notice, setNotice] = useState<{ ok: boolean; text: string; showExport?: boolean } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const isBusy = syncStatus === 'pulling' || syncStatus === 'pushing';

  const persistCredentials = () => {
    const cleanId = gistInput.trim();
    const cleanTok = tokenInput.trim();
    const cleanFile = fileNameInput.trim() || undefined;
    const cleanRelay = relayInput.trim() || undefined;
    saveToken(cleanTok, syncConfig.tokenStorageMode);
    setSyncConfig({ gistId: cleanId, fileName: cleanFile, relayUrl: cleanRelay, provider: cleanId && cleanTok ? 'github-gist' : 'none' });
  };

  const handlePull = async () => {
    persistCredentials();
    setNotice(null);
    const res = await syncPull();
    setNotice(res.ok ? { ok: true, text: 'Pulled latest snapshot from private Gist.' } : { ok: false, text: res.error ?? 'Pull failed.' });
  };

  const handlePush = async () => {
    persistCredentials();
    setNotice(null);
    const res = await syncPush(false);
    if (res.ok) setNotice({ ok: true, text: 'Pushed local snapshot to private Gist.' });
    else if (res.conflict) setNotice({ ok: false, text: 'Remote conflict detected — choose how to resolve in the modal.' });
    else setNotice({ ok: false, text: res.error ?? 'Push failed.', showExport: Boolean(res.corsBlocked) });
  };

  const handleClearToken = () => {
    clearToken();
    setTokenInput('');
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
    const text = await file.text();
    const res = importSnapshotJson(text);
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

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label htmlFor="gist-id-input" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Gist ID</label>
          <input id="gist-id-input" value={gistInput} onChange={(e) => setGistInput(e.target.value)} onBlur={persistCredentials} placeholder="e.g., a1b2c3d4e5f6..." className="input code text-xs" />
        </div>
        <div>
          <label htmlFor="gist-file-input" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Filename (Optional)</label>
          <input id="gist-file-input" value={fileNameInput} onChange={(e) => setFileNameInput(e.target.value)} onBlur={persistCredentials} placeholder="Auto / kd-tracker.json" className="input code text-xs" />
        </div>
        <div>
          <label htmlFor="gist-pat-input" className="mb-1 block text-xs font-semibold uppercase tracking-wider">GitHub PAT</label>
          <div className="relative flex items-center">
            <input
              id="gist-pat-input" type={showToken ? 'text' : 'password'} value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)} onBlur={persistCredentials}
              placeholder="github_pat_... or ghp_..." autoComplete="off"
              className="input code pr-9 text-xs"
            />
            <button type="button" onClick={() => setShowToken((p) => !p)} aria-label={showToken ? 'Hide token' : 'Show token'} className="absolute right-2 cursor-pointer rounded p-1 opacity-75 hover:opacity-100">
              {showToken ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>

      <div>
        <label htmlFor="gist-relay-input" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Relay URL (Optional — bypasses browser PATCH CORS)</label>
        <input id="gist-relay-input" type="url" value={relayInput} onChange={(e) => setRelayInput(e.target.value)} onBlur={persistCredentials} placeholder="https://your-relay.example/push (leave empty for direct PATCH)" className="input code text-xs" />
      </div>

      {/* Token Storage Mode */}
      <div className="space-y-2 border-t pt-3" style={BORDER}>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
          <KeyRound className="accent-gold h-3.5 w-3.5" aria-hidden="true" />Token Storage Mode
        </span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button type="button" onClick={() => setTokenStorageMode('session')} aria-pressed={syncConfig.tokenStorageMode === 'session'} className={`justify-start text-left text-xs ${syncConfig.tokenStorageMode === 'session' ? 'button' : 'button button--ghost'}`}>
            Session Only (Default — clears on tab close)
          </button>
          <button type="button" onClick={() => setTokenStorageMode('device')} aria-pressed={syncConfig.tokenStorageMode === 'device'} className={`justify-start text-left text-xs ${syncConfig.tokenStorageMode === 'device' ? 'button' : 'button button--ghost'}`}>
            Remember on This Device (Opt-in)
          </button>
        </div>
        <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs font-medium">
          <input type="checkbox" checked={syncConfig.autoPullOnOpen} onChange={(e) => setSyncConfig({ autoPullOnOpen: e.target.checked })} className="oled-checkbox" />
          <span className="heading-ink">Auto-pull latest snapshot when app opens</span>
        </label>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2 border-t pt-3" style={BORDER}>
        <button type="button" disabled={isBusy} onClick={handlePull} className="button text-xs disabled:opacity-50"><CloudDownload className="h-4 w-4" aria-hidden="true" /><span>Test &amp; Pull</span></button>
        <button type="button" disabled={isBusy} onClick={handlePush} className="button button--ghost text-xs disabled:opacity-50"><CloudUpload className="accent-main h-4 w-4" aria-hidden="true" /><span>Push Now</span></button>
        <button type="button" onClick={handleClearToken} className="button button--ghost text-xs">Clear Token</button>
        <button type="button" onClick={handleExport} className="button button--ghost text-xs"><Download className="accent-blue h-3.5 w-3.5" aria-hidden="true" /><span>Export Backup JSON</span></button>
        <button type="button" onClick={() => fileRef.current?.click()} className="button button--ghost text-xs"><Upload className="accent-purple h-3.5 w-3.5" aria-hidden="true" /><span>Import Backup JSON</span></button>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={handleImportFile} className="hidden" aria-label="Import backup JSON file" />
      </div>

      {(notice || lastSyncError) && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-2.5" style={{ borderColor: notice?.ok ? 'var(--oled-accent)' : 'var(--oled-danger)', backgroundColor: 'var(--oled-surface)' }}>
          <p className={`text-xs font-semibold ${notice?.ok ? 'accent-main' : ''}`} style={!notice?.ok ? { color: 'var(--oled-danger)' } : undefined}>
            {notice?.text ?? lastSyncError}
          </p>
          {(notice?.showExport || lastSyncCorsBlocked) && (
            <button type="button" onClick={handleExport} className="button button--ghost px-2.5 py-1 text-xs">
              <Download className="accent-blue h-3.5 w-3.5" aria-hidden="true" />
              <span>Export Snapshot JSON</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
