/**
 * Explicit opt-in "Auto-pull on reload (At your own risk)" card inside SyncSettingsModal.
 * Strictly OFF by default; enabling requires confirming the "Be Responsible" warning.
 */

import { useState } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import { getErrorMotion } from '../../auth/config/authMotion';
import { AUTO_PULL_COPY } from '../config/autoPullCopy';
import { useCloudSyncStore } from '../state/useCloudSyncStore';

export function AutoPullOptInCard() {
  const autoPullOnReload = useCloudSyncStore((s) => s.autoPullOnReload);
  const setAutoPullOnReload = useCloudSyncStore((s) => s.setAutoPullOnReload);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const reduceMotion = useReducedMotion();

  const handleToggle = () => {
    if (autoPullOnReload) { setAutoPullOnReload(false); setConfirmOpen(false); return; }
    setConfirmOpen(true);
  };

  return (
    <div className="space-y-2.5 rounded-xl border p-3.5" style={{ borderColor: autoPullOnReload ? 'color-mix(in srgb, var(--oled-gold) 45%, var(--border-subtle))' : 'var(--border-subtle)', backgroundColor: 'var(--bg-mist)' }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold">
          <input type="checkbox" checked={autoPullOnReload} onChange={handleToggle} className="oled-checkbox" />
          <span className="heading-ink">{AUTO_PULL_COPY.toggleLabel}</span>
        </label>
        <span
          className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold"
          style={autoPullOnReload
            ? { borderColor: 'color-mix(in srgb, var(--oled-gold) 50%, var(--border-subtle))', color: 'var(--oled-gold)' }
            : { borderColor: 'var(--border-subtle)', color: 'var(--accent-text)' }}
        >
          {autoPullOnReload ? <AlertTriangle className="h-3 w-3" aria-hidden="true" /> : <ShieldCheck className="h-3 w-3" aria-hidden="true" />}
          <span>{autoPullOnReload ? AUTO_PULL_COPY.enabledBadge : AUTO_PULL_COPY.offBadge}</span>
        </span>
      </div>

      <p className="text-[11px] text-shy">
        {autoPullOnReload ? AUTO_PULL_COPY.toggleHintOn : AUTO_PULL_COPY.toggleHintOff}
      </p>

      <AnimatePresence initial={false}>
        {confirmOpen && !autoPullOnReload && (
          <m.div
            role="alertdialog"
            aria-label={AUTO_PULL_COPY.warningTitle}
            {...getErrorMotion(reduceMotion)}
            className="space-y-2 rounded-lg border p-3 text-xs"
            style={{ borderColor: 'color-mix(in srgb, var(--oled-gold) 50%, var(--border-subtle))', backgroundColor: 'var(--bg-surface)' }}
          >
            <p className="heading-ink inline-flex items-center gap-1.5 font-semibold">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--oled-gold)' }} aria-hidden="true" />
              <span>{AUTO_PULL_COPY.warningTitle}</span>
            </p>
            <p className="text-shy leading-relaxed">{AUTO_PULL_COPY.warningBody}</p>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => setConfirmOpen(false)} className="button button--ghost min-h-9 px-3 py-1 text-xs">
                {AUTO_PULL_COPY.cancelEnable}
              </button>
              <button
                type="button"
                onClick={() => { setAutoPullOnReload(true); setConfirmOpen(false); }}
                className="button min-h-9 px-3 py-1 text-xs"
                style={{ backgroundColor: 'var(--oled-gold)', color: 'var(--gold-fg)', boxShadow: 'none' }}
              >
                {AUTO_PULL_COPY.confirmEnable}
              </button>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
