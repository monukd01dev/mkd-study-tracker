/**
 * Accessible modal shell shared by every Settings hub dialog.
 * Supports Escape/backdrop dismissal, focus restoration, sticky header/footer,
 * and GPU-friendly Framer Motion transitions respecting prefers-reduced-motion.
 */

import { type ReactNode, useEffect, useId, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';

interface SettingsModalShellProps {
  readonly isOpen: boolean;
  readonly title: string;
  readonly subtitle?: string;
  readonly icon?: ReactNode;
  readonly maxWidthClass?: string;
  readonly danger?: boolean;
  readonly footer?: ReactNode;
  readonly onClose: () => void;
  readonly children: ReactNode;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function SettingsModalShell({
  isOpen, title, subtitle, icon, maxWidthClass = 'max-w-2xl', danger = false, footer, onClose, children,
}: SettingsModalShellProps) {
  const titleId = useId();
  const reduceMotion = useReducedMotion();
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      prevFocusRef.current?.focus();
    };
  }, [isOpen, onClose]);

  const transition = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };
  const panelBorder = danger ? 'color-mix(in srgb, var(--oled-danger) 45%, var(--oled-border))' : 'var(--oled-border)';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={transition}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
          style={{ backgroundColor: 'var(--oled-backdrop)' }}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            onClick={(e) => e.stopPropagation()}
            initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 8, scale: 0.98 }}
            transition={transition}
            className={`card card--flush flex max-h-[90vh] w-full flex-col overflow-hidden ${maxWidthClass}`}
            style={{ borderColor: panelBorder, backgroundColor: 'var(--bg-elevated)', boxShadow: 'var(--shadow-elevated)' }}
          >
            {/* Sticky Modal Header */}
            <div
              className="flex shrink-0 items-start justify-between gap-3 border-b px-6 py-4"
              style={{
                borderColor: danger ? 'color-mix(in srgb, var(--oled-danger) 28%, var(--border-subtle))' : 'var(--border-subtle)',
                backgroundColor: danger ? 'color-mix(in srgb, var(--oled-danger) 6%, var(--bg-elevated))' : 'var(--bg-elevated)',
              }}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                {icon && <span className="shrink-0">{icon}</span>}
                <div className="min-w-0">
                  <h2 id={titleId} className="text-lg font-semibold leading-snug">{title}</h2>
                  {subtitle && <p className="mt-0.5 text-xs opacity-75">{subtitle}</p>}
                </div>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label={`Close ${title} dialog`}
                className="button button--ghost button--icon shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-5 overflow-y-auto p-6">{children}</div>

            {/* Sticky Footer */}
            <div
              className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t px-6 py-4"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
            >
              {footer ?? (
                <button type="button" onClick={onClose} className="button text-xs">Done</button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
