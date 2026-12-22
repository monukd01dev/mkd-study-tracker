/**
 * Tracks whether the `[data-hero-date]` sentinel inside HeroInsightsPane
 * is currently visible in the viewport using IntersectionObserver.
 */

import { useEffect, useState } from 'react';

export function useHeroVisibility(enabled: boolean): boolean {
  const [isVisible, setIsVisible] = useState(enabled);

  useEffect(() => {
    if (!enabled) {
      setIsVisible(false);
      return;
    }

    const target = document.querySelector('[data-hero-date]');
    if (!target || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.1 },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [enabled]);

  return isVisible;
}

