/**
 * Standardized ExportPack envelope, secret sanitizer, builders, and zero-dependency
 * runtime validator (matches repo convention in schema.ts / sectionSchema.ts).
 */

import { normalizeChecklists, normalizeDeletedChecklists } from '../checklists/schema';
import type { Checklist, DeletedChecklist } from '../checklists/types';
import { migrateCategoriesMode, slugifyCategory } from '../core/defaults';
import { getProfileMode, isReadingTask, normalizeProfiles, type Profile } from '../core/profiles';
import { parseTaskItem } from '../core/schema';
import type { Category, DeletedTask, ParseResult, TaskItem } from '../core/types';

export type PackType = 'app-backup' | 'reader-pack' | 'profile-pack';

export interface ExportPack {
  readonly schemaVersion: 1; readonly packType: PackType; readonly exportedAt: string;
  readonly sourceProfileName?: string; readonly resetProgress?: boolean;
  readonly profiles?: readonly Profile[]; readonly categories?: readonly Category[];
  readonly tasks?: readonly TaskItem[]; readonly books?: readonly TaskItem[];
  readonly checklists?: readonly Checklist[]; readonly deletedTasks?: readonly DeletedTask[];
  readonly deletedChecklists?: readonly DeletedChecklist[]; readonly preferences?: Readonly<Record<string, unknown>>;
}

export interface PackSummary {
  readonly packType: PackType;
  readonly profiles: number;
  readonly tasks: number;
  readonly books: number;
  readonly checklists: number;
  readonly categories: number;
}

const SECRET_KEYS = new Set([
  'youtubeApiKey', 'ytApiKey', 'token', 'pat', 'githubToken', 'accessToken',
  'relaySecret', 'apiKey', 'secret', 'password',
]);

/** Recursively strip any sensitive/secret keys from preferences or objects. */
export function stripPackSecrets(obj: Readonly<Record<string, unknown>> | undefined): Record<string, unknown> | undefined {
  if (!obj) return undefined;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SECRET_KEYS.has(k) || /token|secret|apikey|password/i.test(k)) continue;
    out[k] = v;
  }
  return out;
}

const clearSubProgress = (s: TaskItem['subtasks'][number]) => ({
  ...s, completed: false, completedAt: null, needsRevision: false, revisedAt: null, revisionCount: 0,
  sessionMinutes: undefined,
});

export function stripTaskProgress(task: TaskItem, keepNotes = true): TaskItem {
  const reading = task.reading
    ? {
        ...task.reading, currentPage: 0, status: 'queued' as const, dailyLog: {},
        ...(keepNotes ? {} : { notes: undefined }),
      }
    : undefined;
  return {
    ...task,
    completed: false, completedAt: null, needsRevision: false, revisedAt: null, revisionCount: 0,
    ...(reading ? { reading } : {}),
    subtasks: task.subtasks.map(clearSubProgress),
    ...(task.sections ? { sections: task.sections.map((sec) => ({ ...sec, flagged: false, subtasks: sec.subtasks.map(clearSubProgress) })) } : {}),
  };
}

export function stripChecklistProgress(chk: Checklist): Checklist {
  return {
    ...chk,
    items: chk.items.map((i) => ({ ...i, checked: false })),
    sections: chk.sections.map((sec) => ({ ...sec, items: sec.items.map((i) => ({ ...i, checked: false })) })),
  };
}

export function summarizeExportPack(pack: ExportPack): PackSummary {
  return {
    packType: pack.packType,
    profiles: pack.profiles?.length ?? 0,
    tasks: pack.tasks?.length ?? 0,
    books: pack.books?.length ?? 0,
    checklists: pack.checklists?.length ?? 0,
    categories: pack.categories?.length ?? 0,
  };
}

export function buildPackFilename(packType: PackType, profileName?: string): string {
  if (packType === 'app-backup') return 'mkd-full-backup.json';
  if (packType === 'reader-pack') return 'mkd-reader-pack.json';
  const slug = slugifyCategory(profileName ?? 'profile');
  return `mkd-${slug}-pack.json`;
}

export function downloadJsonPack(pack: ExportPack, filename: string): void {
  const safe = { ...pack, ...(pack.preferences ? { preferences: stripPackSecrets(pack.preferences) } : {}) };
  const blob = new Blob([JSON.stringify(safe, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

/** Validate an ExportPack JSON file (also accepts legacy SyncSnapshot as 'app-backup'). */
export function parseExportPack(rawJson: string): ParseResult<ExportPack> {
  if (!rawJson.trim()) return { ok: false, errors: [{ path: '$', message: 'File is empty.' }] };
  let raw: unknown;
  try { raw = JSON.parse(rawJson); } catch (e) {
    return { ok: false, errors: [{ path: '$', message: `Invalid JSON: ${e instanceof Error ? e.message : 'parse error'}` }] };
  }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, errors: [{ path: '$', message: 'Expected a JSON object.' }] };
  }
  const rec = raw as Record<string, unknown>;
  const packType: PackType = rec.packType === 'reader-pack' || rec.packType === 'profile-pack' || rec.packType === 'app-backup'
    ? rec.packType
    : 'app-backup';

  const errors: { path: string; message: string }[] = [];
  const parseTaskList = (arr: unknown, label: string): TaskItem[] => {
    if (!Array.isArray(arr)) return [];
    const out: TaskItem[] = [];
    arr.forEach((entry, i) => {
      const res = parseTaskItem(entry, `${label}[${i}]`);
      if (res.ok) out.push(res.data); else errors.push(...res.errors);
    });
    return out;
  };

  const tasks = parseTaskList(rec.tasks, 'tasks');
  const books = parseTaskList(rec.books, 'books');
  const deletedTasks = Array.isArray(rec.deletedTasks)
    ? rec.deletedTasks.map((d, i) => {
        const res = parseTaskItem(d, `deletedTasks[${i}]`);
        const deletedAt = d && typeof d === 'object' && typeof (d as Record<string, unknown>).deletedAt === 'string'
          ? String((d as Record<string, unknown>).deletedAt) : new Date().toISOString();
        return res.ok ? { ...res.data, deletedAt } : null;
      }).filter((x): x is DeletedTask => Boolean(x))
    : [];
  const categories = Array.isArray(rec.categories)
    ? migrateCategoriesMode(rec.categories.filter((c): c is Category => !!c && typeof c === 'object' && typeof (c as Category).id === 'string' && typeof (c as Category).name === 'string' && typeof (c as Category).color === 'string'))
    : [];
  const profiles = Array.isArray(rec.profiles) ? normalizeProfiles(rec.profiles) : [];
  const checklists = normalizeChecklists(rec.checklists);
  const deletedChecklists = normalizeDeletedChecklists(rec.deletedChecklists);

  if (errors.length > 0) return { ok: false, errors: errors.slice(0, 6) };
  if (tasks.length === 0 && books.length === 0 && checklists.length === 0 && profiles.length === 0 && categories.length === 0) {
    return { ok: false, errors: [{ path: '$', message: 'Pack contains no recognizable tasks, books, checklists, or profiles.' }] };
  }

  return {
    ok: true,
    data: {
      schemaVersion: 1, packType,
      exportedAt: typeof rec.exportedAt === 'string' ? rec.exportedAt : new Date().toISOString(),
      ...(typeof rec.sourceProfileName === 'string' ? { sourceProfileName: rec.sourceProfileName } : {}),
      ...(rec.resetProgress === true ? { resetProgress: true } : {}),
      ...(profiles.length ? { profiles } : {}),
      ...(categories.length ? { categories } : {}),
      ...(tasks.length ? { tasks } : {}),
      ...(books.length ? { books } : {}),
      ...(checklists.length ? { checklists } : {}),
      ...(deletedTasks.length ? { deletedTasks } : {}),
      ...(deletedChecklists.length ? { deletedChecklists } : {}),
      ...(rec.preferences && typeof rec.preferences === 'object' ? { preferences: stripPackSecrets(rec.preferences as Record<string, unknown>) } : {}),
    },
  };
}

export const isStudyProfile = (p: Profile): boolean => getProfileMode(p) === 'study';
export const isBookTask = isReadingTask;
