/**
 * IntersectionObserver-backed lazy mounting & scroll windowing hook.
 * Keeps offscreen large-task sections unmounted until scrolled near the viewport.
 */

import { useEffect, useRef, useState } from 'react';

interface UseVisibleWindowOptions {
  readonly eager?: boolean;
  readonly rootMargin?: string;
}

/** Returns a ref and whether the element has entered (or is near) the viewport. */
export function useInViewportOnce({ eager = false, rootMargin = '280px 0px' }: UseVisibleWindowOptions = {}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(eager);

  useEffect(() => {
    if (eager || visible) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [eager, visible, rootMargin]);

  return { ref, visible } as const;
}

/** Incrementally expands rendered count as the bottom sentinel enters the viewport. */
export function useVisibleWindow(totalCount: number, initialSize = 14, step = 12) {
  const [limit, setLimit] = useState(Math.min(totalCount, initialSize));
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLimit((cur) => (totalCount <= initialSize ? totalCount : Math.max(cur, initialSize)));
  }, [totalCount, initialSize]);

  useEffect(() => {
    if (limit >= totalCount) return;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setLimit(totalCount);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setLimit((cur) => Math.min(totalCount, cur + step));
        }
      },
      { rootMargin: '320px 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [limit, totalCount, step]);

  return {
    visibleCount: Math.min(totalCount, limit),
    hasMore: limit < totalCount,
    sentinelRef,
    showAll: () => setLimit(totalCount),
  } as const;
}
