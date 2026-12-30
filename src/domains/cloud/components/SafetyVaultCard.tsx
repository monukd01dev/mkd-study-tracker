/**
 * Vertical timeline UI for the Time-Travel Safety Vault (last 3 compressed snapshots).
 * Pure presentation JSX calling useSafetyVault() — zero storage/compression logic here.
 */

import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { Eye, History, RotateCcw, Trash2 } from 'lucide-react';
import { SAFETY_VAULT_COPY } from '../config/safetyVaultCopy';
import { useSafetyVault } from '../hooks/useSafetyVault';

interface SafetyVaultCardProps {
  readonly onPreviewSafeMode?: (id: string) => void;
}

export function SafetyVaultCard({ onPreviewSafeMode }: SafetyVaultCardProps = {}) {
  const reduceMotion = useReducedMotion();
  const {
    items, confirmRestoreId, canPreview, requestRestore, cancelRestore, confirmRestore, handleClear, handlePreview,
  } = useSafetyVault(onPreviewSafeMode);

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
        {items.length > 0 && (
          <button type="button" onClick={handleClear} className="button button--ghost min-h-8 px-2.5 py-1 text-[11px]">
            <Trash2 className="h-3 w-3" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
            <span>{SAFETY_VAULT_COPY.clearButton}</span>
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <p className="rounded-lg border border-dashed px-3 py-4 text-center text-[11px] text-shy" style={{ borderColor: 'var(--border-subtle)' }}>
          {SAFETY_VAULT_COPY.empty}
        </p>
      ) : (
        <ol className="relative space-y-3 pl-5" aria-label={SAFETY_VAULT_COPY.title}>
          <span aria-hidden="true" className="absolute bottom-3 left-[7px] top-3 w-px" style={{ backgroundColor: 'var(--border-elevated)' }} />
          {items.map((item, idx) => (
            <m.li
              key={item.id}
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.16, delay: idx * 0.04, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              <span
                aria-hidden="true"
                className="absolute -left-5 top-4 h-3.5 w-3.5 rounded-full border-2"
                style={{
                  borderColor: item.isNewest ? 'var(--accent)' : 'var(--border-elevated)',
                  backgroundColor: item.isNewest ? 'var(--accent)' : 'var(--bg-surface)',
                }}
              />
              <div
                className="space-y-2.5 rounded-xl border p-3 text-xs"
                style={{
                  borderColor: item.isNewest ? 'var(--accent-border)' : 'var(--border-subtle)',
                  backgroundColor: item.isNewest ? 'var(--accent-soft)' : 'var(--bg-mist)',
                }}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)', color: 'var(--text-primary)' }}>
                        {item.reasonLabel}
                      </span>
                      {item.isNewest && (
                        <span className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}>
                          {SAFETY_VAULT_COPY.newestBadge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-shy">
                      <span className="heading-ink font-semibold">{item.relativeLabel}</span> • {item.exactTimestamp}
                    </p>
                  </div>
                  <span title={item.titleDetail} className="code shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-semibold" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}>
                    {item.compressionLabel}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    title={!canPreview ? SAFETY_VAULT_COPY.previewComingSoon : undefined}
                    onClick={() => handlePreview(item.id)}
                    className={`button button--ghost min-h-8 flex-1 px-2.5 py-1 text-[11px] ${canPreview ? '' : 'opacity-75'}`}
                    style={canPreview ? { borderColor: 'var(--accent-border)', color: 'var(--accent)' } : undefined}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{SAFETY_VAULT_COPY.previewButton}</span>
                  </button>
                  <button type="button" onClick={() => requestRestore(item.id)} className="button button--ghost min-h-8 px-2.5 py-1 text-[11px]">
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>{SAFETY_VAULT_COPY.restoreButton}</span>
                  </button>
                </div>

                <AnimatePresence initial={false}>
                  {confirmRestoreId === item.id && (
                    <m.div
                      role="alertdialog"
                      aria-label={SAFETY_VAULT_COPY.restoreConfirmTitle}
                      initial={reduceMotion ? false : { opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
                      transition={reduceMotion ? { duration: 0 } : { duration: 0.14 }}
                      className="space-y-2 rounded-lg border p-2.5 text-[11px]"
                      style={{ borderColor: 'color-mix(in srgb, var(--oled-gold) 45%, var(--border-subtle))', backgroundColor: 'var(--bg-surface)' }}
                    >
                      <p className="heading-ink font-semibold">{SAFETY_VAULT_COPY.restoreConfirmTitle}</p>
                      <p className="text-shy">{SAFETY_VAULT_COPY.restoreConfirmBody}</p>
                      <div className="flex flex-wrap justify-end gap-1.5">
                        <button type="button" onClick={cancelRestore} className="button button--ghost min-h-8 px-2.5 py-1 text-[11px]">{SAFETY_VAULT_COPY.restoreCancelAction}</button>
                        <button type="button" onClick={() => confirmRestore(item.id)} className="button min-h-8 px-2.5 py-1 text-[11px]" style={{ backgroundColor: 'var(--oled-gold)', color: 'var(--gold-fg)', boxShadow: 'none' }}>{SAFETY_VAULT_COPY.restoreConfirmAction}</button>
                      </div>
                    </m.div>
                  )}
                </AnimatePresence>
              </div>
            </m.li>
          ))}
        </ol>
      )}
    </div>
  );
}
