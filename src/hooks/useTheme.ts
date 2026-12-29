/**
 * Theme preference hook supporting Dark, Light, and Warm Paper modes.
 * Persists in Zustand store + localStorage and mirrors `data-theme` on `<html>`.
 */

import { useCallback, useEffect, useState } from 'react';
import { normalizeThemeMode, type ColorTheme } from '../domains/tracker/core/colorSystem';
import { useTrackerStore } from '../domains/tracker/state/store';

export type ThemeMode = ColorTheme;

const STORAGE_KEY = 'nb-tracker-theme';
const THEME_CYCLE: readonly ThemeMode[] = ['dark', 'light', 'warm', 'oled'];

/** Read saved theme preference safely, defaulting to "dark". */
function readInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'dark';
  try {
    return normalizeThemeMode(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return 'dark';
  }
}

/** Read the currently applied theme from `document.documentElement`. */
function readDomTheme(): ThemeMode {
  if (typeof document === 'undefined') return 'dark';
  return normalizeThemeMode(document.documentElement.getAttribute('data-theme'));
}

/** Return the next theme in the Dark -> Light -> Warm -> Dark cycle. */
export function nextThemeMode(current: ThemeMode): ThemeMode {
  const idx = THEME_CYCLE.indexOf(current);
  return THEME_CYCLE[(idx + 1) % THEME_CYCLE.length];
}

/** Manage light/dark/warm mode mirrored onto `<html>`, localStorage, and store. */
export function useTheme() {
  const storeTheme = useTrackerStore((s) => s.themeMode);
  const setStoreTheme = useTrackerStore((s) => s.setThemeMode);
  const theme = normalizeThemeMode(storeTheme ?? readInitialTheme());

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage quota or private-mode errors gracefully.
    }
  }, [theme]);

  const setTheme = useCallback((next: ThemeMode) => {
    setStoreTheme(normalizeThemeMode(next));
  }, [setStoreTheme]);

  const toggleTheme = useCallback(() => {
    setStoreTheme(nextThemeMode(theme));
  }, [setStoreTheme, theme]);

  return { theme, setTheme, toggleTheme } as const;
}

/** Subscribe to the active `data-theme` attribute without prop-drilling. */
export function useActiveTheme(): ThemeMode {
  const [theme, setTheme] = useState<ThemeMode>(readDomTheme);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setTheme(readDomTheme());
    sync();
    if (typeof MutationObserver === 'undefined') return;
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  return theme;
}
