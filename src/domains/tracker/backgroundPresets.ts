/**
 * Curated CSP-safe OLED/editorial CSS gradient + mesh presets for TaskCards
 * plus strict HTTPS-only URL validation for user-provided card backgrounds.
 */

export interface BackgroundPreset {
  readonly id: string;
  readonly label: string;
  readonly css: string;
}

export const BACKGROUND_PRESETS: readonly BackgroundPreset[] = [
  {
    id: 'obsidian-grid',
    label: 'Obsidian Grid',
    css: 'radial-gradient(circle at 18% 20%, rgba(57, 255, 20, 0.22), transparent 52%), radial-gradient(circle at 85% 80%, rgba(0, 128, 255, 0.16), transparent 50%), linear-gradient(135deg, #05080f 0%, #0d1117 100%)',
  },
  {
    id: 'midnight-cobalt',
    label: 'Midnight Cobalt',
    css: 'radial-gradient(circle at 80% 15%, rgba(0, 128, 255, 0.3), transparent 50%), radial-gradient(circle at 15% 85%, rgba(34, 211, 238, 0.16), transparent 48%), linear-gradient(140deg, #060b19 0%, #0f172a 100%)',
  },
  {
    id: 'gilded-dusk',
    label: 'Gilded Dusk',
    css: 'radial-gradient(circle at 22% 18%, rgba(255, 215, 0, 0.26), transparent 50%), radial-gradient(circle at 82% 78%, rgba(234, 88, 12, 0.18), transparent 48%), linear-gradient(135deg, #100c05 0%, #1c1917 100%)',
  },
  {
    id: 'violet-nebula',
    label: 'Violet Nebula',
    css: 'radial-gradient(circle at 78% 22%, rgba(191, 0, 255, 0.28), transparent 52%), radial-gradient(circle at 20% 80%, rgba(99, 102, 241, 0.22), transparent 50%), linear-gradient(140deg, #0b0614 0%, #17102a 100%)',
  },
  {
    id: 'emerald-carbon',
    label: 'Emerald Carbon',
    css: 'radial-gradient(circle at 15% 82%, rgba(16, 185, 129, 0.28), transparent 50%), radial-gradient(circle at 85% 20%, rgba(57, 255, 20, 0.14), transparent 46%), linear-gradient(135deg, #040d0a 0%, #0a1915 100%)',
  },
  {
    id: 'slate-aurora',
    label: 'Slate Aurora',
    css: 'radial-gradient(circle at 50% 0%, rgba(56, 189, 248, 0.2), transparent 55%), radial-gradient(circle at 90% 90%, rgba(168, 85, 247, 0.18), transparent 45%), linear-gradient(160deg, #0a0f1a 0%, #111827 100%)',
  },
  {
    id: 'crimson-noir',
    label: 'Crimson Noir',
    css: 'radial-gradient(circle at 85% 18%, rgba(244, 63, 94, 0.24), transparent 48%), radial-gradient(circle at 18% 82%, rgba(251, 146, 60, 0.14), transparent 48%), linear-gradient(135deg, #110709 0%, #1a0f14 100%)',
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
