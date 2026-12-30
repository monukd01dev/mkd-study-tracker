/**
 * Lightweight 60fps animated height wrapper compatible with LazyMotion (domAnimation).
 * Observes inner content height with ResizeObserver and honors useReducedMotion().
 */

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { m, useReducedMotion } from 'framer-motion';

interface SmoothHeightProps {
  readonly children: ReactNode;
  readonly className?: string;
}

export function SmoothHeight({ children, className = '' }: SmoothHeightProps) {
  const innerRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | 'auto'>('auto');
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const measure = () => setHeight(el.offsetHeight);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (reduceMotion) {
    return <div className={className}><div ref={innerRef}>{children}</div></div>;
  }

  return (
    <m.div
      animate={{ height }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className={`overflow-hidden ${className}`}
    >
      <div ref={innerRef}>{children}</div>
    </m.div>
  );
}
