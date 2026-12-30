/**
 * Pure builders & conflict-safe import reducers for ExportPack flows:
 * - 'app-backup' (Replace All / Merge)
 * - 'reader-pack' (Merge / Replace into active Reader profile only)
 * - 'profile-pack' (Create as New Study Profile / Merge with reassigned IDs)
 */

import { normalizeChecklists } from '../checklists/schema'; import type { Checklist } from '../checklists/types';
import { DEFAULT_NEON_ACCENT, inferCategoryMode, slugifyCategory } from '../core/defaults';
import { getProfileMode, isReadingTask, type Profile } from '../core/profiles';
import { mergeCategories, mergeTasksById } from '../state/storeReducers';
import type { Category, TaskItem } from '../core/types';
import type { TrackerState } from '../state/store';
import { type ExportPack, stripChecklistProgress, stripPackSecrets, stripTaskProgress } from './jsonPackSchema';

const uid = (prefix: string): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? `${prefix}_${crypto.randomUUID().slice(0, 8)}`
    : `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

export interface ReaderExportOpts { readonly includeBooks: boolean; readonly includeCats: boolean; readonly includeProgress: boolean; readonly includeNotes: boolean; }
export interface ProfileExportOpts { readonly includeTasks: boolean; readonly includeChecklists: boolean; readonly includeCats: boolean; readonly includeProgress: boolean; }

export function buildAppBackupPack(s: TrackerState, resetProgress = false): ExportPack {
  const tasks = resetProgress ? s.tasks.map((t) => stripTaskProgress(t, true)) : s.tasks;
  const checklists = resetProgress ? s.checklists.map(stripChecklistProgress) : s.checklists;
  return {
    schemaVersion: 1, packType: 'app-backup', exportedAt: new Date().toISOString(), resetProgress,
    profiles: s.profiles, categories: s.categories, tasks, checklists,
    deletedTasks: resetProgress ? [] : s.deletedTasks, deletedChecklists: resetProgress ? [] : s.deletedChecklists,
    preferences: stripPackSecrets({
      neonAccent: s.neonAccent, headerMottos: s.headerMottos, mottoRotationMode: s.mottoRotationMode,
      mottoIntervalMinutes: s.mottoIntervalMinutes, activeMottoIndex: s.activeMottoIndex,
      scheduleMode: s.scheduleMode, taskLayoutMode: s.taskLayoutMode, defaultView: s.defaultView,
      timeFormat: s.timeFormat, dateFormatPreset: s.dateFormatPreset, showNavClock: s.showNavClock,
      clock24h: s.clock24h, requireTwoStepDelete: s.requireTwoStepDelete,
    }),
  };
}

export function buildReaderExportPack(s: TrackerState, opts: ReaderExportOpts): ExportPack {
  const books = opts.includeBooks
    ? s.tasks.filter((t) => isReadingTask(t, s.profiles)).map((b) => {
        const base = opts.includeProgress ? b : stripTaskProgress(b, opts.includeNotes);
        if (!opts.includeNotes && base.reading?.notes) return { ...base, reading: { ...base.reading, notes: undefined } };
        return base;
      })
    : [];
  const categories = opts.includeCats ? s.categories.filter((c) => inferCategoryMode(c) === 'reader') : [];
  return {
    schemaVersion: 1, packType: 'reader-pack', exportedAt: new Date().toISOString(),
    sourceProfileName: 'Book Reader', resetProgress: !opts.includeProgress,
    ...(books.length ? { books } : {}), ...(categories.length ? { categories } : {}),
  };
}

export function buildProfileExportPack(s: TrackerState, profileId: string, opts: ProfileExportOpts): ExportPack {
  const prof = s.profiles.find((p) => p.id === profileId);
  const tasks = opts.includeTasks
    ? s.tasks.filter((t) => t.profileId === profileId && !isReadingTask(t, s.profiles)).map((t) => (opts.includeProgress ? t : stripTaskProgress(t, true)))
    : [];
  const checklists = opts.includeChecklists
    ? s.checklists.filter((c) => c.profileId === profileId).map((c) => (opts.includeProgress ? c : stripChecklistProgress(c)))
    : [];
  const categories = opts.includeCats ? s.categories.filter((c) => inferCategoryMode(c) === 'study') : [];
  return {
    schemaVersion: 1, packType: 'profile-pack', exportedAt: new Date().toISOString(),
    sourceProfileName: prof?.name ?? profileId, resetProgress: !opts.includeProgress,
    ...(prof ? { profiles: [prof] } : {}),
    ...(tasks.length ? { tasks } : {}), ...(checklists.length ? { checklists } : {}), ...(categories.length ? { categories } : {}),
  };
}

const cloneTaskForProfile = (t: TaskItem, profileId: string): TaskItem => ({ ...t, id: uid('task'), profileId, updatedAt: new Date().toISOString() });
const cloneChecklistForProfile = (c: Checklist, profileId: string): Checklist => ({ ...c, id: uid('chk'), profileId, updatedAt: new Date().toISOString() });

export function applyAppBackupPatch(s: TrackerState, pack: ExportPack, mode: 'replace' | 'merge'): Partial<TrackerState> {
  const incomingTasks = [...(pack.tasks ?? []), ...(pack.books ?? [])];
  const incomingCats = pack.categories ?? [];
  const incomingProfs = pack.profiles ?? [];
  const fallbackStudyId = (incomingProfs.length ? incomingProfs : s.profiles).find((p) => getProfileMode(p) === 'study')?.id ?? s.profiles[0]?.id;
  const incomingChk = normalizeChecklists(pack.checklists ?? [], fallbackStudyId);
  if (mode === 'replace') {
    const profiles = incomingProfs.length ? incomingProfs : s.profiles;
    return {
      profiles, activeProfileIds: [profiles[0].id],
      tasks: incomingTasks, checklists: incomingChk,
      deletedTasks: pack.deletedTasks ?? [], deletedChecklists: pack.deletedChecklists ?? [],
      categories: incomingCats.length ? incomingCats : s.categories,
      ...(pack.preferences ? stripPackSecrets(pack.preferences) : {}),
      hasSeededInitialData: true,
    };
  }
  const profIds = new Set(s.profiles.map((p) => p.id));
  const mergedProfs = [...s.profiles, ...incomingProfs.filter((p) => !profIds.has(p.id))];
  const chkMap = new Map(s.checklists.map((c) => [c.id, c]));
  for (const c of incomingChk) chkMap.set(c.id, c);
  return {
    profiles: mergedProfs,
    categories: mergeCategories(s.categories, incomingCats),
    tasks: mergeTasksById(s.tasks, incomingTasks),
    checklists: [...chkMap.values()],
  };
}

export function applyReaderPackPatch(s: TrackerState, pack: ExportPack, targetReaderProfileId: string, mode: 'replace' | 'merge'): Partial<TrackerState> {
  const incoming = (pack.books ?? pack.tasks ?? []).filter((t) => Boolean(t.reading)).map((b) => ({ ...b, profileId: targetReaderProfileId }));
  const cats = (pack.categories ?? []).filter((c) => inferCategoryMode(c) === 'reader');
  const nonReaderTasks = s.tasks.filter((t) => !isReadingTask(t, s.profiles) || t.profileId !== targetReaderProfileId);
  return {
    categories: cats.length ? mergeCategories(s.categories, cats) : s.categories,
    tasks: mode === 'replace'
      ? [...nonReaderTasks, ...incoming]
      : mergeTasksById(s.tasks, incoming.map((b) => (s.tasks.some((x) => x.id === b.id) ? cloneTaskForProfile(b, targetReaderProfileId) : b))),
  };
}

export function applyProfilePackPatch(
  s: TrackerState, pack: ExportPack, opts: { createNew: boolean; newName?: string; targetProfileId?: string },
): { patch: Partial<TrackerState>; profileName: string } | null {
  const studyCats = (pack.categories ?? []).filter((c: Category) => inferCategoryMode(c) === 'study');
  const incomingTasks = (pack.tasks ?? []).filter((t) => !t.reading);
  const incomingChk = pack.checklists ?? [];

  if (opts.createNew) {
    const baseName = opts.newName?.trim() || pack.sourceProfileName || pack.profiles?.[0]?.name || 'Imported Profile';
    const existingIds = new Set(s.profiles.map((p) => p.id));
    const slug = slugifyCategory(baseName);
    const id = existingIds.has(slug) ? `${slug}-${Date.now().toString(36).slice(-4)}` : slug;
    const newProf: Profile = { id, name: baseName, template: 'study', accentColor: pack.profiles?.[0]?.accentColor ?? DEFAULT_NEON_ACCENT, defaultDurationUnit: 'minutes' };
    return {
      profileName: baseName,
      patch: {
        profiles: [...s.profiles, newProf],
        activeProfileIds: [id], activeStudyTab: 'tasks',
        categories: studyCats.length ? mergeCategories(s.categories, studyCats) : s.categories,
        tasks: [...s.tasks, ...incomingTasks.map((t) => cloneTaskForProfile(t, id))],
        checklists: [...s.checklists, ...incomingChk.map((c) => cloneChecklistForProfile(c, id))],
      },
    };
  }

  const target = s.profiles.find((p) => p.id === opts.targetProfileId && getProfileMode(p) === 'study');
  if (!target) return null;
  return {
    profileName: target.name,
    patch: {
      categories: studyCats.length ? mergeCategories(s.categories, studyCats) : s.categories,
      tasks: [...s.tasks, ...incomingTasks.map((t) => cloneTaskForProfile(t, target.id))],
      checklists: [...s.checklists, ...incomingChk.map((c) => cloneChecklistForProfile(c, target.id))],
    },
  };
}

/** Build a store patch to clear items OR reset progress only for a single profile. */
export function buildResetProfilePatch(s: TrackerState, profileId: string, mode: 'clear' | 'progress-only'): { patch: Partial<TrackerState>; profileName: string } | null {
  const prof = s.profiles.find((p) => p.id === profileId);
  if (!prof) return null;
  if (mode === 'clear') {
    return {
      profileName: prof.name,
      patch: {
        tasks: s.tasks.filter((t) => t.profileId !== profileId),
        deletedTasks: s.deletedTasks.filter((t) => t.profileId !== profileId),
        checklists: s.checklists.filter((c) => c.profileId !== profileId),
        deletedChecklists: s.deletedChecklists.filter((c) => c.profileId !== profileId),
      },
    };
  }
  return {
    profileName: prof.name,
    patch: {
      tasks: s.tasks.map((t) => (t.profileId === profileId ? stripTaskProgress(t, true) : t)),
      checklists: s.checklists.map((c) => (c.profileId === profileId ? stripChecklistProgress(c) : c)),
    },
  };
}
