/**
 * Subtle, non-intrusive offline banner visible across all sync modes.
 * Auto-dismisses when connectivity returns and emits a brief z-[100] "Back online" toast.
 */

import { useEffect, useRef } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { WifiOff } from 'lucide-react';
import { RESILIENCE_COPY } from '../../domains/cloud/config/resilienceCopy';
import { useTrackerStore } from '../../domains/tracker/state/store';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

export function OfflineStatusBanner() {
  const isOnline = useOnlineStatus();
  const wasOfflineRef = useRef(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isOnline) {
      wasOfflineRef.current = true;
      return;
    }
    if (wasOfflineRef.current) {
      wasOfflineRef.current = false;
      useTrackerStore.getState().showToast(RESILIENCE_COPY.backOnlineToast, { tone: 'success' });
    }
  }, [isOnline]);

  return (
    <AnimatePresence initial={false}>
      {!isOnline && (
        <m.div
          role="status"
          aria-live="polite"
          aria-label={RESILIENCE_COPY.offlineBannerAria}
          initial={reduceMotion ? false : { opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -6 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto w-full max-w-6xl px-4 pt-3 sm:px-6 lg:px-8"
        >
          <div
            className="flex items-center gap-2.5 rounded-xl border px-3.5 py-2 text-xs font-medium"
            style={{
              borderColor: 'color-mix(in srgb, var(--oled-gold) 45%, var(--border-subtle))',
              backgroundColor: 'color-mix(in srgb, var(--oled-gold) 10%, var(--bg-surface))',
              color: 'var(--text-primary)',
            }}
          >
            <WifiOff className="h-4 w-4 shrink-0" style={{ color: 'var(--oled-gold)' }} aria-hidden="true" />
            <span>{RESILIENCE_COPY.offlineBanner}</span>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
