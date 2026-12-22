/**
 * Shared domain defaults and pure color/slug helpers for categories and accents.
 */

import type { Category } from './types';

export const DEFAULT_NEON_ACCENT = '#39FF14';
export const DEFAULT_HEADER_MOTTO = 'कृष्णं वन्दे जगद्गुरुम्';

export const NEON_PRESETS: readonly { label: string; hex: string }[] = [
  { label: 'Neon Green', hex: '#39FF14' },
  { label: 'Electric Blue', hex: '#0080FF' },
  { label: 'Sacred Gold', hex: '#FFD700' },
  { label: 'Cyber Purple', hex: '#BF00FF' },
];

export const DEFAULT_CATEGORIES: readonly Category[] = [
  { id: 'playlist', name: 'Playlist', color: '#0080FF', isDefault: true },
  { id: 'course', name: 'Course', color: '#39FF14', isDefault: true },
  { id: 'dsa', name: 'DSA', color: '#FFD700', isDefault: true },
  { id: 'reading', name: 'Reading', color: '#BF00FF', isDefault: true },
  { id: 'general', name: 'General', color: '#9CA3AF', isDefault: true },
];

const HEX_RE = /^#([0-9a-fA-F]{6})$/;

/** Normalize a 6-digit hex color or return fallback. */
export function normalizeHexColor(value: string, fallback = DEFAULT_NEON_ACCENT): string {
  const trimmed = value.trim();
  return HEX_RE.test(trimmed) ? trimmed.toUpperCase() : fallback;
}

/** Convert #RRGGBB to "r, g, b" string for CSS rgba() glow vars. */
export function hexToRgbString(hex: string): string {
  const safe = normalizeHexColor(hex);
  const r = parseInt(safe.slice(1, 3), 16);
  const g = parseInt(safe.slice(3, 5), 16);
  const b = parseInt(safe.slice(5, 7), 16);
  return `${r}, ${g}, ${b}`;
}

/** Return high-contrast ink (#000000 or #FFFFFF) for a given hex fill. */
export function contrastTextForHex(hex: string): '#000000' | '#FFFFFF' {
  const safe = normalizeHexColor(hex);
  const r = parseInt(safe.slice(1, 3), 16);
  const g = parseInt(safe.slice(3, 5), 16);
  const b = parseInt(safe.slice(5, 7), 16);
  const yiq = (r * 299 + g * 587 + b * 114) / 1000;
  return yiq >= 140 ? '#000000' : '#FFFFFF';
}

/** Create a lowercase URL-safe slug for category IDs. */
export function slugifyCategory(name: string): string {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'general';
}

