/**
 * Viewport-clamped accessible tooltip displaying full subtask titles on
 * hover and keyboard focus ONLY when the text is actually truncated with ellipsis.
 */

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface SubtaskTitleTooltipProps {
  readonly title: string;
  readonly completed: boolean;
}

const PAD = 12;

export function SubtaskTitleTooltip({ title, completed }: SubtaskTitleTooltipProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; ready: boolean }>({ top: 0, left: 0, ready: false });
  const triggerRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const tooltipId = useId();

  const tryOpen = () => {
    const el = triggerRef.current;
    // Show tooltip strictly when text overflows and renders an ellipsis ("...").
    if (el && el.scrollWidth > el.clientWidth + 1) setOpen(true);
    else setOpen(false);
  };

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const anchor = triggerRef.current.getBoundingClientRect();
    const tipW = tipRef.current?.offsetWidth ?? 240;
    const tipH = tipRef.current?.offsetHeight ?? 40;
    const left = Math.max(PAD, Math.min(anchor.left, window.innerWidth - tipW - PAD));
    const fitsAbove = anchor.top >= tipH + PAD + 8;
    const top = fitsAbove ? anchor.top - tipH - 8 : Math.min(window.innerHeight - tipH - PAD, anchor.bottom + 8);
    setPos({ top, left, ready: true });
  }, [open, title]);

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
    <>
      <span
        ref={triggerRef}
        tabIndex={0}
        aria-describedby={open ? tooltipId : undefined}
        onMouseEnter={tryOpen}
        onMouseLeave={() => setOpen(false)}
        onFocus={tryOpen}
        onBlur={() => setOpen(false)}
        className={`block min-w-0 flex-1 truncate text-sm font-medium outline-none focus-visible:underline ${completed ? 'line-through opacity-55' : 'heading-ink'}`}
      >
        {title}
      </span>

      {open && typeof document !== 'undefined' && createPortal(
        <div
          ref={tipRef}
          id={tooltipId}
          role="tooltip"
          className="heading-ink pointer-events-none fixed z-[60] rounded-lg border px-3 py-1.5 text-xs font-medium shadow-xl break-words"
          style={{
            top: pos.top, left: pos.left, maxWidth: 'calc(100vw - 24px)',
            opacity: pos.ready ? 1 : 0,
            backgroundColor: 'var(--oled-surface)', borderColor: 'var(--oled-hover-border)',
          }}
        >
          {title}
        </div>,
        document.body,
      )}
    </>
  );
}
