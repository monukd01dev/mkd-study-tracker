/**
 * Theme preference hook persisted in localStorage.
 * Syncs `data-theme` on `document.documentElement` for CSS token overrides.
 */

import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'nb-tracker-theme';

/** Read saved theme preference safely, defaulting to "dark" (OLED). */
function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === 'dark' || saved === 'light' ? saved : 'dark';
  } catch {
    return 'dark';
  }
}

/** Manage light/dark mode and mirror it onto the root HTML element. */
export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage quota or private-mode errors gracefully.
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  return { theme, setTheme, toggleTheme } as const;
}

