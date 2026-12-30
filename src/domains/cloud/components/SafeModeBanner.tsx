/**
 * Sticky top Read-Only Safe Mode banner rendered strictly when isSafeMode === true.
 * Uses z-40 (above header z-30, below modals z-50 and toasts z-[100]) and measures
 * its height into --safe-mode-h so AppHeader never overlaps underneath.
 */

import { useEffect, useRef } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { ArrowLeftCircle, ShieldAlert } from 'lucide-react';
import { formatDisplayDate, formatDisplayTime } from '../../tracker/core/dateFormat';
import { useTrackerStore } from '../../tracker/state/store';
import { SAFE_MODE_COPY } from '../config/safeModeCopy';
import { SAFETY_VAULT_COPY, type SafetyBackupReason } from '../config/safetyVaultCopy';
import { useSafeModeStore } from '../state/useSafeModeStore';

export function SafeModeBanner() {
  const isSafeMode = useSafeModeStore((s) => s.isSafeMode);
  const meta = useSafeModeStore((s) => s.activeBackupMeta);
  const exitSafeMode = useSafeModeStore((s) => s.exitSafeMode);
  const dateFormatPreset = useTrackerStore((s) => s.dateFormatPreset);
  const clock24h = useTrackerStore((s) => s.clock24h);
  const reduceMotion = useReducedMotion();
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (!isSafeMode || !barRef.current) { root.style.setProperty('--safe-mode-h', '0px'); return; }
    const sync = () => root.style.setProperty('--safe-mode-h', `${barRef.current?.offsetHeight ?? 0}px`);
    sync();
    if (typeof ResizeObserver === 'undefined') return () => root.style.setProperty('--safe-mode-h', '0px');
    const ro = new ResizeObserver(sync);
    ro.observe(barRef.current);
    return () => { ro.disconnect(); root.style.setProperty('--safe-mode-h', '0px'); };
  }, [isSafeMode]);

  const reasonLabel = meta ? (SAFETY_VAULT_COPY.reasons[meta.reason as SafetyBackupReason] ?? meta.reason) : '';
  const tsLabel = meta ? `${formatDisplayDate(new Date(meta.createdAt), dateFormatPreset)} • ${formatDisplayTime(new Date(meta.createdAt), clock24h)}` : '';

  return (
    <AnimatePresence initial={false}>
      {isSafeMode && (
        <m.div
          ref={barRef}
          role="region"
          aria-label={SAFE_MODE_COPY.bannerAria}
          initial={reduceMotion ? false : { opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="sticky top-0 z-40 border-b px-4 py-2.5 sm:px-6 lg:px-8"
          style={{
            borderColor: 'color-mix(in srgb, var(--oled-gold) 55%, var(--border-subtle))',
            background: 'linear-gradient(90deg, color-mix(in srgb, var(--oled-gold) 18%, var(--bg-surface)), color-mix(in srgb, var(--oled-purple) 14%, var(--bg-surface)))',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold" style={{ backgroundColor: 'var(--oled-gold)', color: 'var(--gold-fg)' }}>
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{SAFE_MODE_COPY.bannerTitle}</span>
              </span>
              {meta && (
                <span className="heading-ink font-semibold">
                  {SAFE_MODE_COPY.enteredPrefix} {tsLabel} ({reasonLabel})
                </span>
              )}
              <span className="text-shy hidden sm:inline">• {SAFE_MODE_COPY.bannerHint}</span>
            </div>
            <button type="button" onClick={exitSafeMode} className="button min-h-10 shrink-0 px-3.5 py-1.5 text-xs">
              <ArrowLeftCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{SAFE_MODE_COPY.exitButton}</span>
            </button>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
