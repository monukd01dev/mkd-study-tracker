/**
 * Subtle OLED loading overlay displayed during initial auto-pull from GitHub Gist.
 */

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CloudDownload, Loader2 } from 'lucide-react';

interface SyncLoadingOverlayProps {
  readonly isOpen: boolean;
}

export function SyncLoadingOverlay({ isOpen }: SyncLoadingOverlayProps) {
  const reduceMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="status"
          aria-live="polite"
          aria-label="Syncing tasks from private GitHub Gist"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
          style={{ backgroundColor: 'var(--oled-backdrop)' }}
        >
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, scale: 0.96, y: 4 }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="card flex items-center gap-3.5 px-6 py-4"
            style={{ borderColor: 'var(--oled-accent)' }}
          >
            {reduceMotion ? (
              <CloudDownload className="accent-main h-5 w-5 shrink-0" aria-hidden="true" />
            ) : (
              <Loader2 className="accent-main h-5 w-5 shrink-0 animate-spin" aria-hidden="true" />
            )}
            <div>
              <p className="heading-ink text-sm font-semibold">Syncing from Private Gist…</p>
              <p className="text-xs opacity-75">Loading latest study queue &amp; insights</p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
