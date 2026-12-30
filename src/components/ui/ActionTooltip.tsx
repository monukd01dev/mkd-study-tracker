/**
 * Viewport-clamped tooltip wrapper for icon-only buttons and controls.
 * Displays the control's purpose on hover or keyboard focus, and hides on click/Escape.
 */

import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface ActionTooltipProps {
  readonly label: string;
  readonly children: ReactNode;
  readonly disabled?: boolean;
}

const PAD = 12;

export function ActionTooltip({ label, children, disabled = false }: ActionTooltipProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; ready: boolean }>({ top: 0, left: 0, ready: false });
  const wrapRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const tooltipId = useId();

  useLayoutEffect(() => {
    if (!open || !wrapRef.current) return;
    const anchor = wrapRef.current.getBoundingClientRect();
    const tipW = tipRef.current?.offsetWidth ?? 120;
    const tipH = tipRef.current?.offsetHeight ?? 30;
    const centered = anchor.left + anchor.width / 2 - tipW / 2;
    const left = Math.max(PAD, Math.min(centered, window.innerWidth - tipW - PAD));
    const fitsAbove = anchor.top >= tipH + PAD + 8;
    const top = fitsAbove ? anchor.top - tipH - 8 : Math.min(window.innerHeight - tipH - PAD, anchor.bottom + 8);
    setPos({ top, left, ready: true });
  }, [open, label]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <span
      ref={wrapRef}
      className="inline-flex shrink-0 items-center"
      aria-describedby={open && !disabled ? tooltipId : undefined}
      onMouseEnter={() => { if (!disabled) setOpen(true); }}
      onMouseLeave={() => setOpen(false)}
      onFocusCapture={() => { if (!disabled) setOpen(true); }}
      onBlurCapture={() => setOpen(false)}
      onClickCapture={() => setOpen(false)}
    >
      {children}
      {open && !disabled && typeof document !== 'undefined' && createPortal(
        <div
          ref={tipRef}
          id={tooltipId}
          role="tooltip"
          className="heading-ink pointer-events-none fixed z-[70] whitespace-nowrap rounded-md border px-2.5 py-1 text-[11px] font-semibold shadow-xl"
          style={{
            top: pos.top, left: pos.left, maxWidth: 'calc(100vw - 24px)',
            opacity: pos.ready ? 1 : 0,
            backgroundColor: 'var(--oled-surface)', borderColor: 'var(--oled-hover-border)',
          }}
        >
          {label}
        </div>,
        document.body,
      )}
    </span>
  );
}

