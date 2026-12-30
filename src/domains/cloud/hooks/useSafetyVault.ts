/**
 * Hook encapsulating all Time-Travel Safety Vault state, formatting, and actions
 * so SafetyVaultCard.tsx remains pure presentation JSX.
 */

import { useMemo, useState } from 'react';
import { formatDisplayDate, formatDisplayTime } from '../../tracker/core/dateFormat';
import { useTrackerStore } from '../../tracker/state/store';
import { buildSyncSnapshot } from '../../tracker/sync/snapshot';
import { SAFE_MODE_COPY } from '../config/safeModeCopy';
import { SAFETY_VAULT_COPY } from '../config/safetyVaultCopy';
import { isPersistenceLocked } from '../services/persistenceLock';
import {
  clearSafetyBackups, computeSavedPercent, formatVaultKb, listSafetyBackups,
  restoreSafetyBackup, saveSafetyBackup,
} from '../services/safetyVault';
import { useCloudSyncStore } from '../state/useCloudSyncStore';

function formatRelativeLabel(iso: string): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60_000));
  const rt = SAFETY_VAULT_COPY.relativeTime;
  if (Number.isNaN(diffMin) || diffMin < 1) return rt.justNow;
  if (diffMin < 60) return `${diffMin}${rt.minutesAgo}`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}${rt.hoursAgo}`;
  return `${Math.floor(diffHr / 24)}${rt.daysAgo}`;
}

export function useSafetyVault(onPreviewSafeMode?: (id: string) => void) {
  const vaultRevision = useCloudSyncStore((s) => s.vaultRevision);
  const bumpVaultRevision = useCloudSyncStore((s) => s.bumpVaultRevision);
  const dateFormatPreset = useTrackerStore((s) => s.dateFormatPreset);
  const clock24h = useTrackerStore((s) => s.clock24h);
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);

  const items = useMemo(() => {
    void vaultRevision;
    return listSafetyBackups().map((b, index) => {
      const storedKb = formatVaultKb(b.storedBytes);
      const rawKb = formatVaultKb(b.originalBytes);
      const savedPct = b.compressed ? computeSavedPercent(b.originalBytes, b.storedBytes) : 0;
      const compressionLabel = b.compressed
        ? savedPct > 0
          ? `${storedKb} ${SAFETY_VAULT_COPY.storedUnit} • ${SAFETY_VAULT_COPY.savedLabel} ${savedPct}%`
          : `${storedKb} ${SAFETY_VAULT_COPY.storedUnit} (${rawKb} ${SAFETY_VAULT_COPY.storedUnit} ${SAFETY_VAULT_COPY.rawLabel})`
        : `${rawKb} ${SAFETY_VAULT_COPY.storedUnit} • ${SAFETY_VAULT_COPY.legacyBadge}`;
      return {
        id: b.id,
        isNewest: index === 0,
        reasonLabel: SAFETY_VAULT_COPY.reasons[b.reason] ?? b.reason,
        relativeLabel: formatRelativeLabel(b.createdAt),
        exactTimestamp: `${formatDisplayDate(b.createdAt, dateFormatPreset)} • ${formatDisplayTime(new Date(b.createdAt), clock24h)}`,
        compressionLabel,
        titleDetail: `${storedKb} ${SAFETY_VAULT_COPY.storedUnit} ${SAFETY_VAULT_COPY.storedLabel} (${rawKb} ${SAFETY_VAULT_COPY.storedUnit} ${SAFETY_VAULT_COPY.rawLabel})`,
      };
    });
  }, [vaultRevision, dateFormatPreset, clock24h]);

  const confirmRestore = (id: string) => {
    setConfirmRestoreId(null);
    const toast = useTrackerStore.getState().showToast;
    if (isPersistenceLocked()) { toast(SAFE_MODE_COPY.readOnlyBlocked, { tone: 'warning' }); return; }
    const restored = restoreSafetyBackup(id);
    if (!restored) { toast(SAFETY_VAULT_COPY.restoreFailed, { tone: 'warning' }); return; }
    saveSafetyBackup('pre-restore', JSON.stringify(buildSyncSnapshot(useTrackerStore.getState())));
    const res = useTrackerStore.getState().importSnapshotJson(restored.snapshotJson, { skipBackup: true });
    if (!res.ok) { toast(SAFETY_VAULT_COPY.restoreFailed, { tone: 'warning' }); return; }
    bumpVaultRevision();
    toast(SAFETY_VAULT_COPY.restoreSuccess, { tone: 'success' });
  };

  const handleClear = () => {
    setConfirmRestoreId(null);
    if (isPersistenceLocked()) { useTrackerStore.getState().showToast(SAFE_MODE_COPY.readOnlyBlocked, { tone: 'warning' }); return; }
    clearSafetyBackups();
    bumpVaultRevision();
    useTrackerStore.getState().showToast(SAFETY_VAULT_COPY.clearSuccess, { tone: 'info' });
  };

  const handlePreview = (id: string) => {
    if (onPreviewSafeMode) { onPreviewSafeMode(id); return; }
    useTrackerStore.getState().showToast(SAFETY_VAULT_COPY.previewComingSoon, { tone: 'info' });
  };

  return {
    items,
    confirmRestoreId,
    canPreview: Boolean(onPreviewSafeMode),
    requestRestore: (id: string) => setConfirmRestoreId(id),
    cancelRestore: () => setConfirmRestoreId(null),
    confirmRestore,
    handleClear,
    handlePreview,
  };
}
