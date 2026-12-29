/**
 * Global floating profile-aware toast notification banner.
 * Rendered via createPortal to document.body at z-[100] so it always stays crisp
 * and unblurred above all modals, backdrops, and floating portal menus.
 */

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useTrackerStore } from '../state/store';

export function ToastBanner() {
  const toast = useTrackerStore((s) => s.lastToast);
  const dismissToast = useTrackerStore((s) => s.dismissToast);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(dismissToast, 4500);
    return () => window.clearTimeout(id);
  }, [toast, dismissToast]);

  if (typeof document === 'undefined') return null;

  const accentColor = toast?.tone === 'error'
    ? 'var(--oled-danger)'
    : toast?.tone === 'warning'
      ? 'var(--oled-gold)'
      : toast?.tone === 'info'
        ? 'var(--oled-blue)'
        : 'var(--oled-accent)';

  const Icon = toast?.tone === 'error' || toast?.tone === 'warning'
    ? AlertTriangle
    : toast?.tone === 'info'
      ? Info
      : CheckCircle2;

  return createPortal(
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-4 left-4 right-4 z-[100] flex justify-center sm:bottom-5 sm:left-5 sm:right-auto sm:max-w-md sm:justify-start"
    >
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 8, scale: 0.97 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto flex w-full items-start gap-2.5 rounded-xl border px-3.5 py-2.5 shadow-2xl"
            style={{ backgroundColor: 'var(--oled-surface)', borderColor: accentColor }}
          >
            <Icon className="mt-0.5 h-4 w-4 shrink-0" style={{ color: accentColor }} aria-hidden="true" />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="heading-ink text-xs font-semibold leading-snug">{toast.message}</p>
              {toast.profileName && (
                <span className="code inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold">
                  {toast.mode === 'reader' ? 'Reader' : 'Study'} • {toast.profileName}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="shrink-0 cursor-pointer rounded p-0.5 opacity-65 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>,
    document.body,
  );
}
