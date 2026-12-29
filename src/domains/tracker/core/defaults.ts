/**
 * Shared domain defaults and pure color/slug helpers for categories and accents.
 */

import type { Category } from './types';

export const DEFAULT_NEON_ACCENT = '#38BDF8';
export const LEGACY_HARSH_ACCENT = '#39FF14';
export const DEFAULT_HEADER_MOTTO = 'कृष्णं वन्दे जगद्गुरुम्';

export const NEON_PRESETS: readonly { label: string; hex: string }[] = [
  { label: 'Calm Sky', hex: '#38BDF8' },
  { label: 'Soft Indigo', hex: '#818CF8' },
  { label: 'Muted Teal', hex: '#2DD4BF' },
  { label: 'Sacred Gold', hex: '#FFD700' },
  { label: 'Neon Green', hex: '#39FF14' },
  { label: 'Cyber Purple', hex: '#BF00FF' },
];

export const DEFAULT_STUDY_CATEGORIES: readonly Category[] = [
  { id: 'playlist', name: 'Playlist', color: '#0080FF', mode: 'study', isDefault: true },
  { id: 'course', name: 'Course', color: '#39FF14', mode: 'study', isDefault: true },
  { id: 'dsa', name: 'DSA', color: '#FFD700', mode: 'study', isDefault: true },
  { id: 'gate', name: 'GATE', color: '#22D3EE', mode: 'study', isDefault: true },
  { id: 'college', name: 'College', color: '#BF00FF', mode: 'study', isDefault: true },
  { id: 'general', name: 'General', color: '#9CA3AF', mode: 'study', isDefault: true },
];

export const DEFAULT_READER_CATEGORIES: readonly Category[] = [
  { id: 'fiction', name: 'Fiction', color: '#F472B6', mode: 'reader', isDefault: true },
  { id: 'tech', name: 'Tech', color: '#0080FF', mode: 'reader', isDefault: true },
  { id: 'philosophy', name: 'Philosophy', color: '#FFD700', mode: 'reader', isDefault: true },
  { id: 'biographies', name: 'Biographies', color: '#34D399', mode: 'reader', isDefault: true },
  { id: 'reader-general', name: 'General', color: '#9CA3AF', mode: 'reader', isDefault: true },
];

export const DEFAULT_CATEGORIES: readonly Category[] = [
  ...DEFAULT_STUDY_CATEGORIES,
  ...DEFAULT_READER_CATEGORIES,
];

const READER_CAT_IDS = new Set(['reading', 'fiction', 'tech', 'philosophy', 'biographies', 'reader-general']);

/** Infer a category's mode safely for legacy snapshots missing explicit mode. */
export function inferCategoryMode(cat: Category): 'reader' | 'study' {
  if (cat.mode === 'reader' || cat.mode === 'study') return cat.mode;
  return READER_CAT_IDS.has(cat.id) ? 'reader' : 'study';
}

/** Ensure persisted/imported categories have mode tags and include defaults for both modes. */
export function migrateCategoriesMode(raw: readonly Category[]): Category[] {
  const tagged = raw.map((c) => (c.mode ? c : { ...c, mode: inferCategoryMode(c) }));
  const ids = new Set(tagged.map((c) => c.id));
  const out = [...tagged];
  if (!out.some((c) => c.mode === 'reader')) {
    for (const rc of DEFAULT_READER_CATEGORIES) if (!ids.has(rc.id)) { ids.add(rc.id); out.push(rc); }
  }
  if (!out.some((c) => c.mode === 'study')) {
    for (const sc of DEFAULT_STUDY_CATEGORIES) if (!ids.has(sc.id)) { ids.add(sc.id); out.push(sc); }
  }
  return out;
}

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

