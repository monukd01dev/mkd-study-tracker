/**
 * Multi-profile domain types, hard reader/study isolation helpers,
 * reading progress normalization, and legacy migration helpers.
 */

import { inferCategoryMode, normalizeHexColor } from './defaults';
import type { AppMode, Category, ReadingFormat, ReadingProgress, ReadingStatus, TaskItem } from './types';

export type ProfileTemplate = 'study' | 'reading' | 'custom';
export type DurationUnit = 'minutes' | 'pages';

export interface Profile {
  readonly id: string;
  readonly name: string;
  readonly template: ProfileTemplate;
  readonly accentColor: string;
  readonly mottoOverride?: string;
  readonly defaultDurationUnit: DurationUnit;
}

export const DEFAULT_PROFILE_ID = 'gate';

export const DEFAULT_PROFILES: readonly Profile[] = [
  { id: 'gate', name: 'GATE Prep', template: 'study', accentColor: '#39FF14', defaultDurationUnit: 'minutes' },
  { id: 'govt', name: 'Govt Exams', template: 'study', accentColor: '#0080FF', defaultDurationUnit: 'minutes' },
  { id: 'reading', name: 'Book Reader', template: 'reading', accentColor: '#FFD700', defaultDurationUnit: 'pages' },
];

const VALID_TEMPLATES: ReadonlySet<string> = new Set(['study', 'reading', 'custom']);
const VALID_UNITS: ReadonlySet<string> = new Set(['minutes', 'pages']);
const VALID_FORMATS: ReadonlySet<string> = new Set(['book', 'ebook', 'audiobook']);
const VALID_STATUSES: ReadonlySet<string> = new Set(['queued', 'reading', 'finished']);

/** Pure hard-partition classifier: Book Reader profiles are 'reader', all others 'study'. */
export function getProfileMode(profile: Profile | undefined): AppMode {
  return profile?.template === 'reading' ? 'reader' : 'study';
}

/** Return the isolated active app mode ('reader' | 'study'). */
export function getActiveAppMode(profiles: readonly Profile[], activeIds: readonly string[]): AppMode {
  const first = profiles.find((p) => activeIds.includes(p.id)) ?? profiles[0];
  return getProfileMode(first);
}

/** Validate and normalize raw profile arrays, always returning at least DEFAULT_PROFILES. */
export function normalizeProfiles(raw: unknown): readonly Profile[] {
  if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_PROFILES;
  const seen = new Set<string>();
  const out: Profile[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const id = typeof r.id === 'string' && r.id.trim() ? r.id.trim() : '';
    const name = typeof r.name === 'string' && r.name.trim() ? r.name.trim() : '';
    if (!id || !name || seen.has(id)) continue;
    seen.add(id);
    const tpl = typeof r.template === 'string' && VALID_TEMPLATES.has(r.template) ? (r.template as ProfileTemplate) : 'study';
    const unit = typeof r.defaultDurationUnit === 'string' && VALID_UNITS.has(r.defaultDurationUnit)
      ? (r.defaultDurationUnit as DurationUnit)
      : (tpl === 'reading' ? 'pages' : 'minutes');
    const mottoOverride = typeof r.mottoOverride === 'string' && r.mottoOverride.trim() ? r.mottoOverride.trim() : undefined;
    out.push({ id, name, template: tpl, accentColor: normalizeHexColor(typeof r.accentColor === 'string' ? r.accentColor : '#39FF14'), defaultDurationUnit: unit, ...(mottoOverride ? { mottoOverride } : {}) });
  }
  return out.length > 0 ? out : DEFAULT_PROFILES;
}

/**
 * Sanitize activeProfileIds enforcing HARD isolation:
 * - A 'reader' profile can NEVER mix with 'study' profiles (always exclusive single ID).
 * - Multiple 'study' profiles CAN be mixed with each other.
 */
export function normalizeActiveProfileIds(raw: unknown, profiles: readonly Profile[]): readonly string[] {
  const byId = new Map(profiles.map((p) => [p.id, p]));
  if (Array.isArray(raw)) {
    const valid = Array.from(new Set(raw.filter((id): id is string => typeof id === 'string' && byId.has(id))));
    if (valid.length > 0) {
      const first = byId.get(valid[0])!;
      if (getProfileMode(first) === 'reader') return [first.id];
      return valid.filter((id) => getProfileMode(byId.get(id)) === 'study');
    }
  }
  return [profiles[0]?.id ?? DEFAULT_PROFILE_ID];
}

/** Safely parse optional reading progress metadata from JSON imports/storage. */
export function parseReadingProgress(raw: unknown): ReadingProgress | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  const cur = Number(r.currentPage); const tot = Number(r.totalPages);
  const currentPage = Number.isFinite(cur) && cur >= 0 ? Math.floor(cur) : 0;
  const totalPages = Number.isFinite(tot) && tot >= 0 ? Math.floor(tot) : 0;
  const clamped = totalPages > 0 ? Math.min(currentPage, totalPages) : currentPage;
  const author = typeof r.author === 'string' && r.author.trim() ? r.author.trim() : undefined;
  const format = typeof r.format === 'string' && VALID_FORMATS.has(r.format) ? (r.format as ReadingFormat) : undefined;
  const status = typeof r.status === 'string' && VALID_STATUSES.has(r.status) ? (r.status as ReadingStatus) : undefined;
  const notes = typeof r.notes === 'string' ? r.notes : undefined;
  const dailyLog: Record<string, number> = {};
  if (r.dailyLog && typeof r.dailyLog === 'object' && !Array.isArray(r.dailyLog)) {
    for (const [k, v] of Object.entries(r.dailyLog as Record<string, unknown>)) {
      const n = Number(v); if (/^\d{4}-\d{2}-\d{2}$/.test(k) && Number.isFinite(n) && n > 0) dailyLog[k] = Math.floor(n);
    }
  }
  return {
    currentPage: clamped, totalPages,
    ...(author ? { author } : {}), ...(format ? { format } : {}),
    ...(status ? { status } : {}), ...(notes !== undefined ? { notes } : {}),
    ...(Object.keys(dailyLog).length > 0 ? { dailyLog } : {}),
  };
}

export function migrateTasksToProfiles(tasks: readonly TaskItem[], fallbackId: string): TaskItem[] {
  let changed = false;
  const next = tasks.map((t) => { if (t.profileId) return t; changed = true; return { ...t, profileId: fallbackId }; });
  return changed ? next : [...tasks];
}

export function filterTasksByProfiles(tasks: readonly TaskItem[], activeProfileIds: readonly string[], fallbackId = DEFAULT_PROFILE_ID): TaskItem[] {
  if (activeProfileIds.length === 0) return [...tasks];
  const activeSet = new Set(activeProfileIds);
  return tasks.filter((t) => activeSet.has(t.profileId ?? fallbackId));
}

export function filterCategoriesByMode(categories: readonly Category[], mode: AppMode): Category[] {
  return categories.filter((c) => inferCategoryMode(c) === mode);
}

export function isReadingTask(task: TaskItem, profiles: readonly Profile[]): boolean {
  if (task.reading) return true;
  return getProfileMode(profiles.find((pr) => pr.id === (task.profileId ?? DEFAULT_PROFILE_ID))) === 'reader';
}

export function computeReadingPercent(reading: ReadingProgress | undefined): number {
  if (!reading || reading.totalPages <= 0) return 0;
  return Math.min(100, Math.round((reading.currentPage / reading.totalPages) * 100));
}

export function formatActiveProfileSummary(profiles: readonly Profile[], activeIds: readonly string[]): string {
  const active = profiles.filter((p) => activeIds.includes(p.id));
  if (active.length === 0) return profiles[0]?.name ?? 'All';
  if (active.length === 1) return active[0].name;
  const short = (name: string) => name.split(/\s+/)[0];
  return active.length === 2 ? `${short(active[0].name)} + ${short(active[1].name)}` : `${short(active[0].name)} +${active.length - 1}`;
}
