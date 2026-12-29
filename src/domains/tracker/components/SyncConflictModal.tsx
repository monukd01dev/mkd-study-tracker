/**
 * Conflict resolution dialog shown when remote Gist revision moved ahead
 * of local state. Provides Keep Local, Use Remote, Smart Merge, and JSON backup.
 */

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, CloudDownload, CloudUpload, Download, GitMerge, X } from 'lucide-react';
import { formatDisplayDate, formatDisplayTime } from '../core/dateFormat';
import { downloadSnapshotJson } from '../sync/snapshot';
import type { ConflictPayload, ConflictStrategy } from '../sync/types';
import type { DateFormatPreset } from '../core/types';

interface SyncConflictModalProps {
  readonly conflict: ConflictPayload | null;
  readonly dateFormatPreset: DateFormatPreset;
  readonly clock24h: boolean;
  readonly onResolve: (strategy: ConflictStrategy) => void;
  readonly onDismiss: () => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function SyncConflictModal({
  conflict, dateFormatPreset, clock24h, onResolve, onDismiss,
}: SyncConflictModalProps) {
  const reduceMotion = useReducedMotion();
  const fmtStamp = (iso?: string) => {
    if (!iso) return 'Unknown';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? 'Unknown' : `${formatDisplayDate(d, dateFormatPreset)} • ${formatDisplayTime(d, clock24h)}`;
  };
  const transition = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <AnimatePresence>
      {conflict && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={transition}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
          style={{ backgroundColor: 'var(--oled-backdrop)' }}
        >
          <motion.div
            role="alertdialog" aria-modal="true" aria-labelledby="sync-conflict-title"
            initial={reduceMotion ? false : { opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, scale: 0.97, y: 6 }}
            transition={transition} className="card w-full max-w-xl space-y-5 p-0"
          >
            <div className="flex items-center justify-between gap-2 border-b px-6 py-4" style={BORDER}>
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="accent-gold h-5 w-5 shrink-0" aria-hidden="true" />
                <h2 id="sync-conflict-title" className="text-lg font-semibold">Sync Conflict Detected</h2>
              </div>
              <button type="button" onClick={onDismiss} aria-label="Dismiss conflict modal" className="button button--ghost button--icon">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4 px-6 text-sm">
              <p>{conflict.message || 'Another device updated your private Gist since your last sync. Choose how to reconcile both copies:'}</p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="theme-surface rounded-lg border p-3.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                  <p className="accent-main text-xs font-semibold uppercase tracking-wider">This Device (Local)</p>
                  <p className="heading-ink mt-1 text-xl font-bold">{conflict.summary.localCount} tasks</p>
                  <p className="mt-0.5 text-xs opacity-75">
                    {conflict.remoteSnapshot ? `Only local: ${conflict.summary.localOnlyIds.length}` : 'Local queue snapshot'}
                  </p>
                  <p className="mt-1 text-[11px] opacity-70">{fmtStamp(conflict.localSnapshot.exportedAt)}</p>
                </div>
                <div className="theme-surface rounded-lg border p-3.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                  <p className="accent-blue text-xs font-semibold uppercase tracking-wider">GitHub Gist (Remote)</p>
                  <p className="heading-ink mt-1 text-xl font-bold">
                    {conflict.remoteSnapshot ? `${conflict.summary.remoteCount} tasks` : 'Newer revision'}
                  </p>
                  <p className="mt-0.5 text-xs opacity-75">
                    {conflict.remoteSnapshot ? `Only remote: ${conflict.summary.remoteOnlyIds.length}` : `Rev: ${conflict.remoteRevision || 'latest'}`}
                  </p>
                  <p className="mt-1 text-[11px] opacity-70">{fmtStamp(conflict.remoteUpdatedAt ?? conflict.remoteRevision ?? conflict.remoteSnapshot?.exportedAt)}</p>
                </div>
              </div>

              <button
                type="button" onClick={() => downloadSnapshotJson(conflict.localSnapshot, 'kd-tracker-local-conflict-backup')}
                className="button button--ghost w-full justify-center text-xs"
              >
                <Download className="accent-gold h-4 w-4" aria-hidden="true" />
                <span>Download Local Backup JSON First</span>
              </button>
            </div>

            <div className="flex flex-col gap-2 border-t px-6 py-4" style={BORDER}>
              <button type="button" onClick={() => onResolve('smart-merge')} className="button w-full justify-center text-xs">
                <GitMerge className="h-4 w-4" aria-hidden="true" />
                <span>Smart Merge (Keep Newer)</span>
              </button>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button type="button" onClick={() => onResolve('keep-local')} className="button button--ghost justify-center text-xs">
                  <CloudUpload className="accent-gold h-4 w-4" aria-hidden="true" />
                  <span>Keep Local &amp; Overwrite</span>
                </button>
                <button type="button" onClick={() => onResolve('use-remote')} className="button button--ghost justify-center text-xs">
                  <CloudDownload className="accent-blue h-4 w-4" aria-hidden="true" />
                  <span>Load Remote &amp; Discard</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
