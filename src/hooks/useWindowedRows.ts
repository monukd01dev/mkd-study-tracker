/**
 * Lightweight scroll-container windowing hook for virtualized rows.
 * Finds the nearest scrollable ancestor, mounts only visible rows + overscan buffer,
 * and pads offscreen space with exact top/bottom spacer heights.
 */

import { type RefObject, useCallback, useEffect, useMemo, useState } from 'react';

interface UseWindowedRowsParams {
  readonly listRef: RefObject<HTMLElement | null>;
  readonly offsets: readonly number[];
  readonly totalHeight: number;
  readonly overscan?: number;
  readonly disabled?: boolean;
}

interface WindowRange {
  readonly startIdx: number;
  readonly endIdx: number;
  readonly topSpacer: number;
  readonly bottomSpacer: number;
  readonly scrollToIndex: (index: number, behavior?: ScrollBehavior) => void;
}

function findScrollParent(el: HTMLElement | null): HTMLElement | null {
  let cur = el?.parentElement ?? null;
  while (cur) {
    const style = window.getComputedStyle(cur);
    if (/(auto|scroll)/.test(style.overflowY)) return cur;
    cur = cur.parentElement;
  }
  return null;
}

function lowerBound(offsets: readonly number[], target: number): number {
  let lo = 0;
  let hi = offsets.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (offsets[mid] < target) lo = mid + 1; else hi = mid;
  }
  return Math.max(0, lo - 1);
}

export function useWindowedRows({
  listRef, offsets, totalHeight, overscan = 10, disabled = false,
}: UseWindowedRowsParams): WindowRange {
  const [viewport, setViewport] = useState({ top: 0, height: 640 });
  const count = offsets.length;

  useEffect(() => {
    if (disabled) return;
    const listEl = listRef.current;
    const scroller = findScrollParent(listEl);
    if (!listEl || !scroller) return;

    let raf = 0;
    const measure = () => {
      raf = 0;
      const listRect = listEl.getBoundingClientRect();
      const scrollerRect = scroller.getBoundingClientRect();
      const top = Math.max(0, scrollerRect.top - listRect.top);
      const height = Math.max(320, scroller.clientHeight);
      setViewport((prev) => (Math.abs(prev.top - top) < 24 && Math.abs(prev.height - height) < 24 ? prev : { top, height }));
    };

    const schedule = () => { if (!raf) raf = window.requestAnimationFrame(measure); };
    measure();
    scroller.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      scroller.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [listRef, disabled, count]);

  const scrollToIndex = useCallback((index: number, behavior: ScrollBehavior = 'smooth') => {
    const listEl = listRef.current;
    const scroller = findScrollParent(listEl);
    if (!listEl || !scroller || index < 0 || index >= offsets.length) return;
    const listTopInScroller = listEl.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    const targetTop = Math.max(0, listTopInScroller + offsets[index] - 24);
    scroller.scrollTo({ top: targetTop, behavior });
  }, [listRef, offsets]);

  return useMemo(() => {
    if (disabled || count <= 40) {
      return { startIdx: 0, endIdx: count, topSpacer: 0, bottomSpacer: 0, scrollToIndex };
    }
    const rawStart = lowerBound(offsets, viewport.top);
    const rawEnd = lowerBound(offsets, viewport.top + viewport.height) + 1;
    const startIdx = Math.max(0, rawStart - overscan);
    const endIdx = Math.min(count, rawEnd + overscan);
    const topSpacer = startIdx > 0 ? offsets[startIdx] : 0;
    const bottomSpacer = endIdx < count ? Math.max(0, totalHeight - offsets[endIdx]) : 0;
    return { startIdx, endIdx, topSpacer, bottomSpacer, scrollToIndex };
  }, [disabled, count, offsets, totalHeight, viewport.top, viewport.height, overscan, scrollToIndex]);
}
