/**
 * Lazy-loaded post-login Guest-to-Account migration modal (z-50).
 * Uses m.div compatible with LazyMotion(domAnimation) and respects reduced motion.
 */

import { useEffect } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import { AlertCircle, Cloud, CloudDownload, CloudUpload, Loader2, X } from 'lucide-react';
import { getErrorMotion, getOverlayMotion, getPanelMotion } from '../../auth/config/authMotion';
import { formatDisplayDate, formatDisplayTime } from '../../tracker/core/dateFormat';
import { useTrackerStore } from '../../tracker/state/store';
import { CLOUD_MIGRATION_COPY } from '../config/cloudMigrationCopy';
import { bytesToKb } from '../hooks/useCloudSync';
import { usePostLoginMigration } from '../hooks/usePostLoginMigration';

export function CloudMigrationModal() {
  const mig = usePostLoginMigration();
  const reduceMotion = useReducedMotion();
  const dateFormatPreset = useTrackerStore((s) => s.dateFormatPreset);
  const clock24h = useTrackerStore((s) => s.clock24h);
  const busy = mig.busyAction !== null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) mig.handleDecideLater(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, mig.handleDecideLater]);

  const title = mig.hasBackup ? CLOUD_MIGRATION_COPY.found.title : CLOUD_MIGRATION_COPY.empty.title;
  const body = mig.hasBackup ? CLOUD_MIGRATION_COPY.found.body : CLOUD_MIGRATION_COPY.empty.body;
  const formattedTime = mig.lastSyncedAt
    ? `${formatDisplayDate(mig.lastSyncedAt, dateFormatPreset)} • ${formatDisplayTime(new Date(mig.lastSyncedAt), clock24h)}`
    : null;

  return (
    <m.div
      {...getOverlayMotion(reduceMotion)}
      onClick={() => { if (!busy) mig.handleDecideLater(); }}
      className="fixed inset-0 z-50 flex items-end justify-center p-0 backdrop-blur-xs sm:items-center sm:p-4"
      style={{ backgroundColor: 'var(--oled-backdrop)' }}
    >
      <m.div
        role="dialog" aria-modal="true" aria-label={CLOUD_MIGRATION_COPY.common.ariaLabel}
        onClick={(e) => e.stopPropagation()}
        {...getPanelMotion(reduceMotion)}
        className="card card--flush flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-b-none rounded-t-2xl sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b px-5 py-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border" style={{ borderColor: 'var(--accent-border)', backgroundColor: 'var(--accent-soft)' }}>
              <Cloud className="accent-main h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="truncate text-base font-bold">{title}</h2>
          </div>
          <button type="button" disabled={busy} onClick={mig.handleDecideLater} aria-label={CLOUD_MIGRATION_COPY.common.close} className="button button--ghost button--icon min-h-9 min-w-9 shrink-0 disabled:opacity-40">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <p className="text-sm leading-relaxed">{body}</p>

          {mig.hasBackup && (formattedTime || mig.cloudBytes !== null) && (
            <div className="space-y-1 rounded-xl border p-3 text-xs" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-mist)' }}>
              {formattedTime && (
                <p><span className="text-shy">{CLOUD_MIGRATION_COPY.common.lastSyncedLabel}: </span><span className="heading-ink font-semibold">{formattedTime}</span></p>
              )}
              {mig.cloudBytes !== null && (
                <p><span className="text-shy">{CLOUD_MIGRATION_COPY.common.sizeLabel}: </span><span className="heading-ink font-semibold">{bytesToKb(mig.cloudBytes)} {CLOUD_MIGRATION_COPY.common.sizeUnit}</span></p>
              )}
            </div>
          )}

          {mig.error && (
            <m.div role="alert" {...getErrorMotion(reduceMotion)} className="flex items-start gap-2 rounded-lg border p-2.5 text-xs font-medium" style={{ borderColor: 'color-mix(in srgb, var(--oled-danger) 40%, var(--border-subtle))', color: 'var(--oled-danger)' }}>
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{mig.error}</span>
            </m.div>
          )}

          <div className="space-y-2 pt-1">
            {mig.hasBackup ? (
              <>
                <button type="button" disabled={busy} onClick={() => void mig.handlePullBackup()} className="button min-h-11 w-full text-xs disabled:opacity-50">
                  {mig.busyAction === 'pull' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CloudDownload className="h-4 w-4" aria-hidden="true" />}
                  <span>{mig.busyAction === 'pull' ? CLOUD_MIGRATION_COPY.found.pulling : CLOUD_MIGRATION_COPY.found.pullAction}</span>
                </button>
                <button type="button" disabled={busy} onClick={() => void mig.handlePushLocal()} className="button button--ghost min-h-11 w-full text-xs disabled:opacity-50">
                  {mig.busyAction === 'push' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CloudUpload className="h-4 w-4" aria-hidden="true" />}
                  <span>{mig.busyAction === 'push' ? CLOUD_MIGRATION_COPY.found.pushing : CLOUD_MIGRATION_COPY.found.pushAction}</span>
                </button>
              </>
            ) : (
              <button type="button" disabled={busy} onClick={() => void mig.handlePushLocal()} className="button min-h-11 w-full text-xs disabled:opacity-50">
                {mig.busyAction === 'push' ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <CloudUpload className="h-4 w-4" aria-hidden="true" />}
                <span>{mig.busyAction === 'push' ? CLOUD_MIGRATION_COPY.empty.pushing : CLOUD_MIGRATION_COPY.empty.pushAction}</span>
              </button>
            )}
            <button type="button" disabled={busy} onClick={mig.handleDecideLater} className="button button--ghost min-h-10 w-full border-transparent text-xs text-shy hover:text-[var(--text-primary)] disabled:opacity-40">
              {mig.hasBackup ? CLOUD_MIGRATION_COPY.found.laterAction : CLOUD_MIGRATION_COPY.empty.laterAction}
            </button>
          </div>

          <p className="text-center text-[11px] text-shy">{CLOUD_MIGRATION_COPY.common.secretsSafeNote}</p>
        </div>
      </m.div>
    </m.div>
  );
}
