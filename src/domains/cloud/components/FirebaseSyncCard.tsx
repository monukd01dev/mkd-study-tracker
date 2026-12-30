/**
 * Manual on-click Firebase Firestore sync panel inside SyncSettingsModal.
 * Pure JSX calling useCloudSync() — includes 900 KB size bar and pull overwrite guard.
 */

import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { AlertCircle, CloudDownload, CloudUpload, Loader2, LogIn, RefreshCw, ShieldAlert } from 'lucide-react';
import { getErrorMotion } from '../../auth/config/authMotion';
import { formatDisplayDate, formatDisplayTime } from '../../tracker/core/dateFormat';
import { useTrackerStore } from '../../tracker/state/store';
import { useAuthStore } from '../../auth/state/useAuthStore';
import { AUTO_PULL_COPY } from '../config/autoPullCopy';
import { CLOUD_SYNC_ACTIONS, CLOUD_SYNC_LABELS } from '../config/cloudSyncCopy';
import { RESILIENCE_COPY } from '../config/resilienceCopy';
import { SAFETY_VAULT_COPY } from '../config/safetyVaultCopy';
import { bytesToKb, CLOUD_MAX_KB, useCloudSync } from '../hooks/useCloudSync';

export function FirebaseSyncCard() {
  const reduceMotion = useReducedMotion();
  const isConfigured = useAuthStore((s) => s.isConfigured);
  const dateFormatPreset = useTrackerStore((s) => s.dateFormatPreset);
  const clock24h = useTrackerStore((s) => s.clock24h);
  const {
    isOnline, user, openAuthModal, isPushing, isPulling, isCheckingMeta, lastError, lastSyncedAt, hasUnsavedChanges,
    cloudBytes, localBytes, maxBytes, confirmPullOpen, requestPull, confirmPull, cancelPull, handlePush, refreshMeta,
  } = useCloudSync();

  const busy = isPushing || isPulling;
  const localKb = bytesToKb(localBytes);
  const sizePct = Math.min(100, Math.round((localBytes / maxBytes) * 100));
  const overLimit = localBytes > maxBytes;
  const nearLimit = !overLimit && sizePct >= 80;
  const barColor = overLimit ? 'var(--oled-danger)' : nearLimit ? 'var(--oled-gold)' : 'var(--accent)';
  const lastSyncLabel = lastSyncedAt
    ? `${formatDisplayDate(lastSyncedAt, dateFormatPreset)} • ${formatDisplayTime(new Date(lastSyncedAt), clock24h)}`
    : CLOUD_SYNC_LABELS.neverSynced;

  if (!user) {
    return (
      <div className="space-y-3 rounded-xl border p-5 text-center" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-mist)' }}>
        <h3 className="text-sm font-semibold">{CLOUD_SYNC_LABELS.signedOutTitle}</h3>
        <p className="mx-auto max-w-sm text-xs text-shy">{isConfigured ? CLOUD_SYNC_LABELS.signedOutBody : CLOUD_SYNC_LABELS.notConfiguredNote}</p>
        <div className="pt-1">
          <button type="button" onClick={() => openAuthModal('login')} className="button min-h-10 text-xs">
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{CLOUD_SYNC_ACTIONS.signInToSync}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-xl border p-4" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-mist)' }}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-shy">{CLOUD_SYNC_LABELS.lastSynced}: </span>
          <span className="heading-ink font-semibold">{lastSyncLabel}</span>
          {cloudBytes !== null && <span className="text-shy"> • {CLOUD_SYNC_LABELS.cloudBackupSize}: {bytesToKb(cloudBytes)} {CLOUD_SYNC_LABELS.sizeUnit}</span>}
          {hasUnsavedChanges && (
            <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold" style={{ borderColor: 'color-mix(in srgb, var(--oled-gold) 45%, var(--border-subtle))', backgroundColor: 'color-mix(in srgb, var(--oled-gold) 12%, transparent)', color: 'var(--oled-gold)' }}>
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: '#f59e0b' }} aria-hidden="true" />
              {SAFETY_VAULT_COPY.unsavedBadge}
            </span>
          )}
        </div>
        <button type="button" disabled={isCheckingMeta || !isOnline} title={!isOnline ? RESILIENCE_COPY.offlineSyncTooltip : undefined} onClick={() => void refreshMeta()} className="button button--ghost min-h-8 px-2.5 py-1 text-[11px] disabled:opacity-50">
          <RefreshCw className={`h-3 w-3 ${isCheckingMeta ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{CLOUD_SYNC_ACTIONS.refreshMeta}</span>
        </button>
      </div>

      {/* Payload Size Usage Meter */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-semibold">
          <span className="text-shy">{CLOUD_SYNC_LABELS.sizeTitle}</span>
          <span style={{ color: overLimit ? 'var(--oled-danger)' : nearLimit ? 'var(--oled-gold)' : 'var(--text-primary)' }}>
            {localKb} {CLOUD_SYNC_LABELS.sizeUnit} / {CLOUD_MAX_KB} {CLOUD_SYNC_LABELS.sizeUnit}
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
          <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${sizePct}%`, backgroundColor: barColor }} />
        </div>
        <AnimatePresence initial={false}>
          {overLimit && (
            <m.p role="alert" {...getErrorMotion(reduceMotion)} className="flex items-start gap-1.5 text-[11px] font-medium" style={{ color: 'var(--oled-danger)' }}>
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{CLOUD_SYNC_LABELS.sizeExceededHint}</span>
            </m.p>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence initial={false}>
        {lastError && (
          <m.div role="alert" {...getErrorMotion(reduceMotion)} className="flex items-start gap-2 rounded-lg border p-2.5 text-xs font-medium" style={{ borderColor: 'color-mix(in srgb, var(--oled-danger) 40%, var(--border-subtle))', color: 'var(--oled-danger)' }}>
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{lastError}</span>
          </m.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {confirmPullOpen && (
          <m.div role="alertdialog" aria-label={CLOUD_SYNC_LABELS.pullConfirmTitle} {...getErrorMotion(reduceMotion)} className="space-y-2.5 rounded-lg border p-3 text-xs" style={{ borderColor: 'color-mix(in srgb, var(--oled-gold) 45%, var(--border-subtle))', backgroundColor: 'var(--bg-surface)' }}>
            <p className="heading-ink font-semibold">{CLOUD_SYNC_LABELS.pullConfirmTitle}</p>
            {hasUnsavedChanges && <p className="font-semibold" style={{ color: 'var(--oled-gold)' }}>{AUTO_PULL_COPY.unsavedPullWarning}</p>}
            <p className="text-shy">{CLOUD_SYNC_LABELS.pullConfirmBody}</p>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" onClick={cancelPull} className="button button--ghost min-h-9 px-3 py-1 text-xs">{CLOUD_SYNC_ACTIONS.cancelPull}</button>
              <button type="button" disabled={busy} onClick={() => void confirmPull()} className="button min-h-9 px-3 py-1 text-xs" style={{ backgroundColor: 'var(--oled-gold)', color: 'var(--gold-fg)', boxShadow: 'none' }}>
                {CLOUD_SYNC_ACTIONS.confirmPull}
              </button>
            </div>
          </m.div>
        )}
      </AnimatePresence>

      {!isOnline && <p className="text-xs font-medium" style={{ color: 'var(--oled-gold)' }}>{RESILIENCE_COPY.gistOfflineNote}</p>}
      <div className="flex flex-col gap-2 sm:flex-row">
        <button type="button" disabled={busy || overLimit || !isOnline} title={!isOnline ? RESILIENCE_COPY.offlineSyncTooltip : undefined} onClick={() => void handlePush()} className="button min-h-10 flex-1 text-xs disabled:cursor-not-allowed disabled:opacity-50">
          {isPushing ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <CloudUpload className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>{isPushing ? CLOUD_SYNC_ACTIONS.pushing : CLOUD_SYNC_ACTIONS.push}</span>
        </button>
        <button type="button" disabled={busy || !isOnline} title={!isOnline ? RESILIENCE_COPY.offlineSyncTooltip : undefined} onClick={requestPull} className="button button--ghost min-h-10 flex-1 text-xs disabled:cursor-not-allowed disabled:opacity-50">
          {isPulling ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <CloudDownload className="h-3.5 w-3.5" aria-hidden="true" />}
          <span>{isPulling ? CLOUD_SYNC_ACTIONS.pulling : CLOUD_SYNC_ACTIONS.pull}</span>
        </button>
      </div>

      <p className="text-center text-[11px] text-shy">{CLOUD_SYNC_LABELS.manualOnlyHint}</p>
    </div>
  );
}
