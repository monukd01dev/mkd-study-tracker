/**
 * Explicit Push/Pull action bar for GitHub Gist sync with inline overwrite
 * confirmation before Pulling and clear offline guard states.
 */

import { type RefObject } from 'react';
import { CloudDownload, CloudUpload, Download, Upload } from 'lucide-react';
import { AUTO_PULL_COPY } from '../../cloud/config/autoPullCopy';
import { RESILIENCE_COPY } from '../../cloud/config/resilienceCopy';
import { useCloudSyncStore } from '../../cloud/state/useCloudSyncStore';

interface GistSyncActionsBarProps {
  readonly isBusy: boolean;
  readonly isOnline: boolean;
  readonly confirmPullOpen: boolean;
  readonly fileRef: RefObject<HTMLInputElement | null>;
  readonly onRequestPull: () => void;
  readonly onConfirmPull: () => void;
  readonly onCancelPull: () => void;
  readonly onPush: () => void;
  readonly onClearToken: () => void;
  readonly onExport: () => void;
}

export function GistSyncActionsBar({
  isBusy, isOnline, confirmPullOpen, fileRef,
  onRequestPull, onConfirmPull, onCancelPull, onPush, onClearToken, onExport,
}: GistSyncActionsBarProps) {
  const hasUnsaved = useCloudSyncStore((s) => s.hasUnsavedChanges);
  return (
    <div className="space-y-3 border-t pt-3" style={{ borderColor: 'var(--oled-border)' }}>
      {!isOnline && (
        <p className="text-xs font-medium" style={{ color: 'var(--oled-gold)' }}>
          {RESILIENCE_COPY.gistOfflineNote}
        </p>
      )}

      {confirmPullOpen && (
        <div
          role="alertdialog"
          aria-label={RESILIENCE_COPY.gistPullConfirmTitle}
          className="space-y-2 rounded-lg border p-3 text-xs"
          style={{ borderColor: 'color-mix(in srgb, var(--oled-gold) 45%, var(--border-subtle))', backgroundColor: 'var(--bg-surface)' }}
        >
          <p className="heading-ink font-semibold">{RESILIENCE_COPY.gistPullConfirmTitle}</p>
          {hasUnsaved && <p className="font-semibold" style={{ color: 'var(--oled-gold)' }}>{AUTO_PULL_COPY.unsavedPullWarning}</p>}
          <p className="text-shy">{RESILIENCE_COPY.gistPullConfirmBody}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={onCancelPull} className="button button--ghost min-h-9 px-3 py-1 text-xs">
              {RESILIENCE_COPY.gistCancelAction}
            </button>
            <button
              type="button"
              disabled={isBusy || !isOnline}
              onClick={onConfirmPull}
              className="button min-h-9 px-3 py-1 text-xs disabled:opacity-50"
              style={{ backgroundColor: 'var(--oled-gold)', color: 'var(--gold-fg)', boxShadow: 'none' }}
            >
              {RESILIENCE_COPY.gistPullConfirmAction}
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button" disabled={isBusy || !isOnline}
          title={!isOnline ? RESILIENCE_COPY.offlineSyncTooltip : undefined}
          onClick={onPush}
          className="button min-h-10 flex-1 text-xs disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CloudUpload className="h-4 w-4" aria-hidden="true" />
          <span>{RESILIENCE_COPY.gistPushLabel}</span>
        </button>
        <button
          type="button" disabled={isBusy || !isOnline}
          title={!isOnline ? RESILIENCE_COPY.offlineSyncTooltip : undefined}
          onClick={onRequestPull}
          className="button button--ghost min-h-10 flex-1 text-xs disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CloudDownload className="accent-blue h-4 w-4" aria-hidden="true" />
          <span>{RESILIENCE_COPY.gistPullLabel}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={onClearToken} className="button button--ghost text-xs">Clear Token</button>
        <button type="button" onClick={onExport} className="button button--ghost text-xs">
          <Download className="accent-blue h-3.5 w-3.5" aria-hidden="true" /><span>Export Backup JSON</span>
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} className="button button--ghost text-xs">
          <Upload className="accent-purple h-3.5 w-3.5" aria-hidden="true" /><span>Import Backup JSON</span>
        </button>
      </div>
    </div>
  );
}
