/**
 * Pure HSLA color engine & WCAG 2.1 auto-contrast helper for Light, Dark, and Warm Paper.
 * Warm Paper reuses light luminance clamping so accents and pills stay crisp on cream surfaces.
 */

import type { CSSProperties } from 'react';
import { DEFAULT_NEON_ACCENT, normalizeHexColor } from './defaults';

export type ColorTheme = 'light' | 'dark' | 'warm' | 'oled';

export interface HslColor {
  readonly h: number;
  readonly s: number;
  readonly l: number;
}

export interface DerivedAccentTokens {
  readonly accent: string;
  readonly accentText: string;
  readonly accentSoft: string;
  readonly accentBorder: string;
  readonly accentFg: '#FFFFFF' | '#0F172A';
  readonly accentRgb: string;
  readonly hsl: HslColor;
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

/** Safely validate persisted/imported theme strings with fallback to "dark". */
export function normalizeThemeMode(raw: unknown): ColorTheme {
  return raw === 'light' || raw === 'dark' || raw === 'warm' || raw === 'oled' ? raw : 'dark';
}

/** Convert #RRGGBB into rounded HSL values (h: 0-360, s: 0-100, l: 0-100). */
export function hexToHsl(hex: string): HslColor {
  const safe = normalizeHexColor(hex, DEFAULT_NEON_ACCENT);
  const r = parseInt(safe.slice(1, 3), 16) / 255;
  const g = parseInt(safe.slice(3, 5), 16) / 255;
  const b = parseInt(safe.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b); const min = Math.min(r, g, b);
  const delta = max - min; const l = (max + min) / 2;
  let h = 0; let s = 0;
  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));
    h = max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  return { h, s: Math.round(s * 100), l: Math.round(l * 100) };
}

/** Convert HSL (h: 0-360, s: 0-100, l: 0-100) to RGB bytes (0-255). */
export function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  const sn = s / 100; const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let rn = 0; let gn = 0; let bn = 0;
  if (h < 60) { rn = c; gn = x; } else if (h < 120) { rn = x; gn = c; }
  else if (h < 180) { gn = c; bn = x; } else if (h < 240) { gn = x; bn = c; }
  else if (h < 300) { rn = x; bn = c; } else { rn = c; bn = x; }
  return { r: Math.round((rn + m) * 255), g: Math.round((gn + m) * 255), b: Math.round((bn + m) * 255) };
}

function relativeLuminance(r: number, g: number, b: number): number {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

const contrastRatio = (l1: number, l2: number) => (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
const SLATE_LUM = relativeLuminance(15, 23, 42); // #0F172A

/** Pure WCAG 2.1 luminance helper returning #FFFFFF or #0F172A for any hex background. */
export function getReadableTextColor(hex: string): '#FFFFFF' | '#0F172A' {
  const safe = normalizeHexColor(hex, DEFAULT_NEON_ACCENT);
  const bgLum = relativeLuminance(parseInt(safe.slice(1, 3), 16), parseInt(safe.slice(3, 5), 16), parseInt(safe.slice(5, 7), 16));
  return contrastRatio(bgLum, 1) >= contrastRatio(bgLum, SLATE_LUM) ? '#FFFFFF' : '#0F172A';
}

/** Choose #FFFFFF or #0F172A for an HSL background using WCAG 2.1 contrast ratio. */
export function contrastTextForHsl(h: number, s: number, l: number): '#FFFFFF' | '#0F172A' {
  const { r, g, b } = hslToRgb(h, s, l);
  const bgLum = relativeLuminance(r, g, b);
  return contrastRatio(bgLum, 1) >= contrastRatio(bgLum, SLATE_LUM) ? '#FFFFFF' : '#0F172A';
}

/** Ensure accent text meets >= 4.5:1 contrast on light (#FFFFFF), warm (#FBF8F1), dark (#111622), or oled (#0A0D12). */
function ensureAccessibleTextHsl(h: number, s: number, l: number, theme: ColorTheme): string {
  const isDarkLike = theme === 'dark' || theme === 'oled';
  const surfaceLum = theme === 'light' ? 1 : theme === 'warm' ? relativeLuminance(251, 248, 241) : theme === 'oled' ? relativeLuminance(10, 13, 18) : relativeLuminance(17, 22, 34);
  let nextL = l;
  const step = isDarkLike ? 2 : -2;
  for (let i = 0; i < 22; i++) {
    const { r, g, b } = hslToRgb(h, s, nextL);
    if (contrastRatio(relativeLuminance(r, g, b), surfaceLum) >= 4.5) break;
    nextL = clamp(nextL + step, 14, 88);
  }
  return `hsl(${h}, ${s}%, ${nextL}%)`;
}

/** Derive theme-adaptive HSLA accent CSS tokens preserving the user's hue. */
export function deriveThemeAccent(hex: string, theme: ColorTheme): DerivedAccentTokens {
  const isLightLike = theme === 'light' || theme === 'warm';
  const raw = hexToHsl(hex);
  const isNeutral = raw.s < 8;
  const h = isNeutral ? 215 : raw.h;
  const s = isLightLike
    ? (isNeutral ? clamp(raw.s, 10, 22) : clamp(raw.s, 65, 82))
    : (isNeutral ? clamp(raw.s, 10, 20) : clamp(raw.s, 62, 78));
  const l = isLightLike ? clamp(raw.l, 36, 44) : clamp(raw.l, 62, 70);
  const { r, g, b } = hslToRgb(h, s, l);

  return {
    accent: `hsl(${h}, ${s}%, ${l}%)`,
    accentText: ensureAccessibleTextHsl(h, s, l, theme),
    accentSoft: `hsla(${h}, ${s}%, ${l}%, ${isLightLike ? 0.12 : 0.16})`,
    accentBorder: `hsla(${h}, ${s}%, ${l}%, ${isLightLike ? 0.28 : 0.34})`,
    accentFg: contrastTextForHsl(h, s, l),
    accentRgb: `${r}, ${g}, ${b}`,
    hsl: { h, s, l },
  };
}

/** Derive accessible pastel (light/warm) or translucent luminous (dark) category/tag pill styles. */
export function deriveBadgeStyle(hex: string, theme: ColorTheme): CSSProperties {
  const raw = hexToHsl(hex);
  const isNeutral = raw.s < 8;
  const h = isNeutral ? 215 : raw.h;
  if (theme === 'light' || theme === 'warm') {
    return {
      backgroundColor: `hsl(${h}, ${isNeutral ? 18 : 55}%, 93%)`,
      color: `hsl(${h}, ${isNeutral ? 25 : 72}%, 28%)`,
      borderColor: `hsl(${h}, ${isNeutral ? 18 : 48}%, 82%)`,
    };
  }
  const s = isNeutral ? 18 : 70;
  return {
    backgroundColor: `hsla(${h}, ${s}%, 62%, 0.14)`,
    color: `hsl(${h}, ${s}%, 74%)`,
    borderColor: `hsla(${h}, ${s}%, 62%, 0.28)`,
  };
}

/** Build a 5-stop activity heatmap color scale driven by the active accent hue. */
export function deriveHeatmapScale(hex: string, theme: ColorTheme): string[] {
  const { hsl, accentRgb, accent } = deriveThemeAccent(hex, theme);
  if (theme === 'dark' || theme === 'oled') {
    return [theme === 'oled' ? '#121722' : '#151b28', `rgba(${accentRgb}, 0.26)`, `rgba(${accentRgb}, 0.48)`, `rgba(${accentRgb}, 0.72)`, accent];
  }
  const emptyCell = theme === 'warm' ? '#e6ded0' : '#e2e8f0';
  return [emptyCell, `hsla(${hsl.h}, ${hsl.s}%, 52%, 0.24)`, `hsla(${hsl.h}, ${hsl.s}%, 46%, 0.44)`, `hsla(${hsl.h}, ${hsl.s}%, 42%, 0.68)`, accent];
}

/** Write derived accent CSS custom properties onto `document.documentElement`. */
export function applyThemeAccentVars(hex: string, theme: ColorTheme): DerivedAccentTokens {
  const tokens = deriveThemeAccent(hex, theme);
  if (typeof document !== 'undefined') {
    const root = document.documentElement.style;
    root.setProperty('--accent', tokens.accent);
    root.setProperty('--accent-text', tokens.accentText);
    root.setProperty('--accent-soft', tokens.accentSoft);
    root.setProperty('--accent-border', tokens.accentBorder);
    root.setProperty('--accent-fg', tokens.accentFg);
    root.setProperty('--accent-rgb', tokens.accentRgb);
  }
  return tokens;
}
