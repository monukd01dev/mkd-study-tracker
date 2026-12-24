/**
 * Curated CSP-safe theme-aware (OLED dark + soft editorial light) CSS gradient presets
 * for TaskCards, plus strict HTTPS-only URL validation for custom card backgrounds.
 */

import type { CSSProperties } from 'react';

export interface BackgroundPreset {
  readonly id: string;
  readonly label: string;
  readonly darkCss: string;
  readonly lightCss: string;
}

export const BACKGROUND_PRESETS: readonly BackgroundPreset[] = [
  {
    id: 'obsidian-grid',
    label: 'Obsidian Grid',
    darkCss: 'radial-gradient(circle at 18% 20%, rgba(57, 255, 20, 0.22), transparent 52%), radial-gradient(circle at 85% 80%, rgba(0, 128, 255, 0.16), transparent 50%), linear-gradient(135deg, #05080f 0%, #0d1117 100%)',
    lightCss: 'radial-gradient(circle at 18% 20%, rgba(34, 197, 94, 0.18), transparent 52%), radial-gradient(circle at 85% 80%, rgba(59, 130, 246, 0.16), transparent 50%), linear-gradient(135deg, #eef2f6 0%, #e4e9f0 100%)',
  },
  {
    id: 'midnight-cobalt',
    label: 'Midnight Cobalt',
    darkCss: 'radial-gradient(circle at 80% 15%, rgba(0, 128, 255, 0.3), transparent 50%), radial-gradient(circle at 15% 85%, rgba(34, 211, 238, 0.16), transparent 48%), linear-gradient(140deg, #060b19 0%, #0f172a 100%)',
    lightCss: 'radial-gradient(circle at 80% 15%, rgba(59, 130, 246, 0.24), transparent 52%), radial-gradient(circle at 15% 85%, rgba(14, 165, 233, 0.18), transparent 48%), linear-gradient(140deg, #ebf3ff 0%, #dde8f8 100%)',
  },
  {
    id: 'gilded-dusk',
    label: 'Gilded Dusk',
    darkCss: 'radial-gradient(circle at 22% 18%, rgba(255, 215, 0, 0.26), transparent 50%), radial-gradient(circle at 82% 78%, rgba(234, 88, 12, 0.18), transparent 48%), linear-gradient(135deg, #100c05 0%, #1c1917 100%)',
    lightCss: 'radial-gradient(circle at 22% 18%, rgba(245, 158, 11, 0.24), transparent 52%), radial-gradient(circle at 82% 78%, rgba(234, 88, 12, 0.16), transparent 50%), linear-gradient(135deg, #fff6e5 0%, #f3eadb 100%)',
  },
  {
    id: 'violet-nebula',
    label: 'Violet Nebula',
    darkCss: 'radial-gradient(circle at 78% 22%, rgba(191, 0, 255, 0.28), transparent 52%), radial-gradient(circle at 20% 80%, rgba(99, 102, 241, 0.22), transparent 50%), linear-gradient(140deg, #0b0614 0%, #17102a 100%)',
    lightCss: 'radial-gradient(circle at 78% 22%, rgba(168, 85, 247, 0.24), transparent 52%), radial-gradient(circle at 20% 80%, rgba(99, 102, 241, 0.18), transparent 50%), linear-gradient(140deg, #f3ecff 0%, #e7e4f8 100%)',
  },
  {
    id: 'emerald-carbon',
    label: 'Emerald Carbon',
    darkCss: 'radial-gradient(circle at 15% 82%, rgba(16, 185, 129, 0.28), transparent 50%), radial-gradient(circle at 85% 20%, rgba(57, 255, 20, 0.14), transparent 46%), linear-gradient(135deg, #040d0a 0%, #0a1915 100%)',
    lightCss: 'radial-gradient(circle at 15% 82%, rgba(16, 185, 129, 0.22), transparent 52%), radial-gradient(circle at 85% 20%, rgba(34, 197, 94, 0.16), transparent 48%), linear-gradient(135deg, #eafbf3 0%, #dff2ea 100%)',
  },
  {
    id: 'slate-aurora',
    label: 'Slate Aurora',
    darkCss: 'radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.2), transparent 55%), radial-gradient(circle at 90% 90%, rgba(168, 85, 247, 0.18), transparent 45%), linear-gradient(160deg, #0a0f1a 0%, #111827 100%)',
    lightCss: 'radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.22), transparent 55%), radial-gradient(circle at 90% 90%, rgba(168, 85, 247, 0.16), transparent 46%), linear-gradient(160deg, #ecf4fb 0%, #e9e6f4 100%)',
  },
  {
    id: 'crimson-noir',
    label: 'Crimson Noir',
    darkCss: 'radial-gradient(circle at 85% 18%, rgba(244, 63, 94, 0.24), transparent 48%), radial-gradient(circle at 18% 82%, rgba(251, 146, 60, 0.14), transparent 48%), linear-gradient(135deg, #110709 0%, #1a0f14 100%)',
    lightCss: 'radial-gradient(circle at 85% 18%, rgba(244, 63, 94, 0.2), transparent 50%), radial-gradient(circle at 18% 82%, rgba(251, 146, 60, 0.16), transparent 48%), linear-gradient(135deg, #fff0f2 0%, #f5e6ea 100%)',
  },
];

const PRESET_MAP = new Map(BACKGROUND_PRESETS.map((p) => [p.id, p]));

const CATEGORY_DEFAULT_PRESET: Readonly<Record<string, string>> = {
  frontend: 'midnight-cobalt',
  playlist: 'midnight-cobalt',
  backend: 'emerald-carbon',
  course: 'emerald-carbon',
  dsa: 'gilded-dusk',
  'weekend-builds': 'violet-nebula',
  reading: 'slate-aurora',
  general: 'obsidian-grid',
};

/** CSS custom properties consumed by .bg-preset so dark/light switch instantaneously. */
export function presetCssVars(preset: BackgroundPreset): CSSProperties {
  return { '--preset-dark': preset.darkCss, '--preset-light': preset.lightCss } as CSSProperties;
}

/** Strictly allow only https: image URLs (blocks javascript:, data:, file:, http:). */
export function isSafeBackgroundUrl(raw: string | undefined | null): boolean {
  if (!raw || !raw.trim()) return false;
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Return the validated https URL or null when empty/unsafe. */
export function sanitizeBackgroundUrl(raw: string | undefined | null): string | null {
  if (!raw || !raw.trim()) return null;
  return isSafeBackgroundUrl(raw) ? raw.trim() : null;
}

/** Deterministic fallback preset from explicit ID, category, or hashed task ID. */
export function resolveTaskBackgroundPreset(
  taskId: string,
  categoryId: string,
  explicitPresetId?: string,
): BackgroundPreset {
  if (explicitPresetId && PRESET_MAP.has(explicitPresetId)) {
    return PRESET_MAP.get(explicitPresetId)!;
  }
  const byCat = CATEGORY_DEFAULT_PRESET[categoryId];
  if (byCat && PRESET_MAP.has(byCat)) return PRESET_MAP.get(byCat)!;
  let hash = 0;
  for (let i = 0; i < taskId.length; i++) hash = (hash * 31 + taskId.charCodeAt(i)) >>> 0;
  return BACKGROUND_PRESETS[hash % BACKGROUND_PRESETS.length];
}
