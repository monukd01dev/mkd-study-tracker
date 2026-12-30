/**
 * Emergency Local Recovery card showing the last 3 automatic pre-overwrite snapshots.
 * Restoring saves the current local state first ('pre-restore') so recovery is reversible.
 */

import { useMemo } from 'react';
import { History, RotateCcw, Trash2 } from 'lucide-react';
import { formatDisplayDate, formatDisplayTime } from '../../tracker/core/dateFormat';
import { useTrackerStore } from '../../tracker/state/store';
import { buildSyncSnapshot } from '../../tracker/sync/snapshot';
import { SAFETY_VAULT_COPY } from '../config/safetyVaultCopy';
import { bytesToKb } from '../hooks/useCloudSync';
import { clearSafetyBackups, listSafetyBackups, restoreSafetyBackup, saveSafetyBackup } from '../services/safetyVault';
import { useCloudSyncStore } from '../state/useCloudSyncStore';

export function SafetyVaultCard() {
  const vaultRevision = useCloudSyncStore((s) => s.vaultRevision);
  const bumpVaultRevision = useCloudSyncStore((s) => s.bumpVaultRevision);
  const dateFormatPreset = useTrackerStore((s) => s.dateFormatPreset);
  const clock24h = useTrackerStore((s) => s.clock24h);

  const backups = useMemo(() => listSafetyBackups(), [vaultRevision]);

  const handleRestore = (id: string) => {
    const entry = restoreSafetyBackup(id);
    const toast = useTrackerStore.getState().showToast;
    if (!entry) { toast(SAFETY_VAULT_COPY.restoreFailed, { tone: 'warning' }); return; }
    // Save current state before restoring so even recovery can be undone.
    const currentJson = JSON.stringify(buildSyncSnapshot(useTrackerStore.getState()));
    saveSafetyBackup('pre-restore', currentJson);
    const res = useTrackerStore.getState().importSnapshotJson(entry.snapshotJson, { skipBackup: true });
    if (!res.ok) { toast(SAFETY_VAULT_COPY.restoreFailed, { tone: 'warning' }); return; }
    bumpVaultRevision();
    toast(SAFETY_VAULT_COPY.restoreSuccess, { tone: 'success' });
  };

  const handleClear = () => {
    clearSafetyBackups();
    bumpVaultRevision();
    useTrackerStore.getState().showToast(SAFETY_VAULT_COPY.clearSuccess, { tone: 'info' });
  };

  return (
    <div className="space-y-3 border-t pt-4" style={{ borderColor: 'var(--border-subtle)' }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
            <History className="accent-main h-3.5 w-3.5" aria-hidden="true" />
            <span>{SAFETY_VAULT_COPY.title}</span>
          </h3>
          <p className="text-[11px] text-shy">{SAFETY_VAULT_COPY.subtitle}</p>
        </div>
        {backups.length > 0 && (
          <button type="button" onClick={handleClear} className="button button--ghost min-h-8 px-2.5 py-1 text-[11px]">
            <Trash2 className="h-3 w-3" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
            <span>{SAFETY_VAULT_COPY.clearButton}</span>
          </button>
        )}
      </div>

      {backups.length === 0 ? (
        <p className="rounded-lg border border-dashed px-3 py-3 text-center text-[11px] text-shy" style={{ borderColor: 'var(--border-subtle)' }}>
          {SAFETY_VAULT_COPY.empty}
        </p>
      ) : (
        <ul className="space-y-2">
          {backups.map((b) => (
            <li
              key={b.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-mist)' }}
            >
              <div className="min-w-0 space-y-0.5">
                <p className="heading-ink truncate font-semibold">{SAFETY_VAULT_COPY.reasons[b.reason] ?? b.reason}</p>
                <p className="text-[11px] text-shy">
                  {formatDisplayDate(b.createdAt, dateFormatPreset)} • {formatDisplayTime(new Date(b.createdAt), clock24h)} • {bytesToKb(b.bytes)} KB
                </p>
              </div>
              <button type="button" onClick={() => handleRestore(b.id)} className="button button--ghost min-h-8 shrink-0 px-2.5 py-1 text-[11px]">
                <RotateCcw className="accent-main h-3 w-3" aria-hidden="true" />
                <span>{SAFETY_VAULT_COPY.restoreButton}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
