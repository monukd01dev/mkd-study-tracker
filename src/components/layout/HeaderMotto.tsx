/**
 * Single-line Devanagari-safe header motto with generous line-height & padding
 * so Hindi matras (ि, ी, े, ै, र्, ु, ू) never clip vertically.
 * Clicking a truncated motto opens a portal popover (z-[70]) with the full quote.
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

interface HeaderMottoProps {
  readonly motto: string;
}

export function HeaderMotto({ motto }: HeaderMottoProps) {
  const reduceMotion = useReducedMotion();
  const btnRef = useRef<HTMLButtonElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [isTruncated, setIsTruncated] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  useLayoutEffect(() => {
    const el = btnRef.current;
    if (!el) return;
    const measure = () => setIsTruncated(el.scrollWidth > el.clientWidth + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [motto]);

  useEffect(() => { setOpen(false); }, [motto]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!btnRef.current?.contains(target) && !popRef.current?.contains(target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const onScroll = () => setOpen(false);
    document.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  const togglePopover = () => {
    if (!isTruncated && !open) return;
    const rect = btnRef.current?.getBoundingClientRect();
    if (rect) {
      const centerX = rect.left + rect.width / 2;
      const clampedX = Math.max(176, Math.min(window.innerWidth - 176, centerX));
      setCoords({ top: Math.min(rect.bottom + 8, window.innerHeight - 140), left: clampedX });
    }
    setOpen((p) => !p);
  };

  const fade = reduceMotion ? { duration: 0 } : { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div className="hidden min-w-0 md:flex md:items-center md:justify-center">
      <AnimatePresence mode="wait" initial={false}>
        <motion.button
          ref={btnRef}
          key={motto}
          type="button"
          title={motto}
          onClick={togglePopover}
          aria-expanded={isTruncated ? open : undefined}
          aria-label={isTruncated ? `Show full motto: ${motto}` : motto}
          initial={reduceMotion ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
          transition={fade}
          className={`font-deva accent-gold min-w-0 max-w-[260px] truncate rounded-md px-2 py-1.5 text-center text-base font-semibold leading-[1.65] tracking-wide sm:max-w-[400px] lg:max-w-[520px] ${
            isTruncated ? 'cursor-pointer hover:bg-[var(--bg-mist)]' : 'cursor-default'
          }`}
        >
          {motto}
        </motion.button>
      </AnimatePresence>

      {open && typeof document !== 'undefined' && createPortal(
        <div
          ref={popRef}
          role="dialog"
          aria-label="Full header motto"
          style={{
            top: coords.top,
            left: coords.left,
            transform: 'translateX(-50%)',
            backgroundColor: 'var(--bg-elevated)',
            borderColor: 'var(--border-elevated)',
            boxShadow: 'var(--shadow-elevated)',
          }}
          className="fixed z-[70] w-[min(90vw,460px)] rounded-xl border px-4 py-3 text-center"
        >
          <p className="font-deva accent-gold text-sm font-semibold leading-[1.75] tracking-wide sm:text-base">
            {motto}
          </p>
        </div>,
        document.body,
      )}
    </div>
  );
}
