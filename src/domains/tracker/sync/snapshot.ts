/**
 * Snapshot serialization, validation, conflict diffing, and smart-merge helpers.
 */

import { normalizeChecklists, normalizeDeletedChecklists } from '../checklists/schema';
import type { Checklist, DeletedChecklist } from '../checklists/types';
import { migrateCategoriesMode } from '../core/defaults';
import { DEFAULT_PROFILES, migrateTasksToProfiles, normalizeActiveProfileIds, normalizeProfiles, type Profile } from '../core/profiles';
import { parseTaskItem } from '../core/schema';
import { mergeCategories } from '../state/storeReducers';
import type { Category, DeletedTask, TaskItem } from '../core/types';
import type { ConflictPayload, SyncPreferences, SyncSnapshot } from './types';

interface SnapshotSource {
  readonly tasks: readonly TaskItem[];
  readonly checklists?: readonly Checklist[];
  readonly deletedChecklists?: readonly DeletedChecklist[];
  readonly deletedTasks: readonly DeletedTask[];
  readonly categories: readonly Category[];
  readonly profiles: readonly Profile[];
  readonly activeProfileIds: readonly string[];
  readonly neonAccent: string;
  readonly headerMottos: readonly string[];
  readonly mottoRotationMode: SyncPreferences['mottoRotationMode'];
  readonly mottoIntervalMinutes: number;
  readonly activeMottoIndex: number;
  readonly scheduleMode: SyncPreferences['scheduleMode'];
  readonly taskLayoutMode: SyncPreferences['taskLayoutMode'];
  readonly defaultView: SyncPreferences['defaultView'];
  readonly timeFormat: SyncPreferences['timeFormat'];
  readonly dateFormatPreset: SyncPreferences['dateFormatPreset'];
  readonly showNavClock: boolean;
  readonly clock24h: boolean; readonly requireTwoStepDelete: boolean; readonly themeMode?: SyncPreferences['themeMode'];
}

const stripSecrets = (prefs: Record<string, unknown>): SyncPreferences => {
  const { youtubeApiKey: _a, ytApiKey: _b, ...safe } = prefs;
  return safe as unknown as SyncPreferences;
};

/** Build a serializable v1 SyncSnapshot from current tracker store state. */
export function buildSyncSnapshot(s: SnapshotSource): SyncSnapshot {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    tasks: s.tasks,
    deletedTasks: s.deletedTasks,
    categories: s.categories,
    profiles: s.profiles,
    activeProfileIds: s.activeProfileIds,
    checklists: s.checklists ?? [],
    deletedChecklists: s.deletedChecklists ?? [],
    preferences: stripSecrets({
      neonAccent: s.neonAccent, headerMottos: s.headerMottos,
      mottoRotationMode: s.mottoRotationMode, mottoIntervalMinutes: s.mottoIntervalMinutes,
      activeMottoIndex: s.activeMottoIndex, scheduleMode: s.scheduleMode,
      taskLayoutMode: s.taskLayoutMode, defaultView: s.defaultView,
      timeFormat: s.timeFormat, dateFormatPreset: s.dateFormatPreset,
      showNavClock: s.showNavClock, clock24h: s.clock24h, requireTwoStepDelete: s.requireTwoStepDelete, ...(s.themeMode ? { themeMode: s.themeMode } : {}),
    }),
  };
}

/** Parse and validate raw JSON into a SyncSnapshot, tolerating legacy task-only envelopes. */
export function parseSyncSnapshot(raw: string, fallbackPrefs: SyncPreferences): { ok: true; data: SyncSnapshot } | { ok: false; error: string } {
  if (!raw.trim()) return { ok: false, error: 'Snapshot JSON is empty.' };
  let obj: unknown;
  try { obj = JSON.parse(raw); } catch (e) {
    return { ok: false, error: `Invalid JSON: ${e instanceof Error ? e.message : 'parse error'}` };
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return { ok: false, error: 'Expected a JSON snapshot object.' };
  }
  const rec = obj as Record<string, unknown>;
  const rawTasks = Array.isArray(rec.tasks) ? rec.tasks : [];
  const tasks: TaskItem[] = [];
  for (let i = 0; i < rawTasks.length; i++) {
    const res = parseTaskItem(rawTasks[i], `tasks[${i}]`);
    if (!res.ok) return { ok: false, error: `tasks[${i}]: ${res.errors[0]?.message ?? 'Invalid task.'}` };
    tasks.push(res.data);
  }
  const deletedTasks: DeletedTask[] = [];
  if (Array.isArray(rec.deletedTasks)) {
    for (const d of rec.deletedTasks) {
      if (!d || typeof d !== 'object') continue;
      const res = parseTaskItem(d, 'deletedTask');
      const deletedAt = typeof (d as Record<string, unknown>).deletedAt === 'string' ? String((d as Record<string, unknown>).deletedAt) : new Date().toISOString();
      if (res.ok) deletedTasks.push({ ...res.data, deletedAt });
    }
  }
  const categories: Category[] = Array.isArray(rec.categories)
    ? rec.categories.filter((c): c is Category => !!c && typeof c === 'object' && typeof (c as Category).id === 'string' && typeof (c as Category).name === 'string' && typeof (c as Category).color === 'string')
    : [];
  const prefObj = rec.preferences && typeof rec.preferences === 'object' ? (rec.preferences as Partial<SyncPreferences>) : {};
  const profiles = normalizeProfiles(rec.profiles);
  const activeProfileIds = normalizeActiveProfileIds(rec.activeProfileIds, profiles);
  const migratedTasks = migrateTasksToProfiles(tasks, profiles[0]?.id ?? DEFAULT_PROFILES[0].id);
  return {
    ok: true,
    data: {
      version: 1,
      exportedAt: typeof rec.exportedAt === 'string' ? rec.exportedAt : new Date().toISOString(),
      tasks: migratedTasks, deletedTasks, categories: migrateCategoriesMode(categories), profiles, activeProfileIds, checklists: normalizeChecklists(rec.checklists), deletedChecklists: normalizeDeletedChecklists(rec.deletedChecklists),
      preferences: stripSecrets({ ...fallbackPrefs, ...prefObj }),
    },
  };
}

/** Build structured conflict metadata comparing local and remote snapshots. */
export function buildConflictPayload(
  localSnapshot: SyncSnapshot,
  remoteSnapshot: SyncSnapshot | undefined,
  remoteRevision: string,
  remoteUpdatedAt?: string,
  message?: string,
): ConflictPayload {
  const localIds = new Set(localSnapshot.tasks.map((t) => t.id));
  const remoteTasks = remoteSnapshot?.tasks ?? [];
  const remoteIds = new Set(remoteTasks.map((t) => t.id));
  return {
    localSnapshot,
    ...(remoteSnapshot ? { remoteSnapshot } : {}),
    remoteRevision,
    ...(remoteUpdatedAt ? { remoteUpdatedAt } : {}),
    ...(message ? { message } : {}),
    summary: {
      localCount: localSnapshot.tasks.length,
      remoteCount: remoteTasks.length,
      localOnlyIds: remoteSnapshot ? localSnapshot.tasks.filter((t) => !remoteIds.has(t.id)).map((t) => t.id) : [],
      remoteOnlyIds: remoteSnapshot ? remoteTasks.filter((t) => !localIds.has(t.id)).map((t) => t.id) : [],
    },
  };
}

const taskTimestamp = (t: TaskItem): number => {
  const u = Date.parse(t.updatedAt) || 0;
  const c = t.completedAt ? Date.parse(t.completedAt) || 0 : 0;
  return Math.max(u, c);
};

/** Merge local & remote snapshots keeping newer tasks by updatedAt/completedAt and unioning Recycle Bin. */
export function smartMergeSnapshots(local: SyncSnapshot, remote: SyncSnapshot): SyncSnapshot {
  const byId = new Map<string, TaskItem>();
  for (const t of remote.tasks) byId.set(t.id, t);
  for (const t of local.tasks) {
    const existing = byId.get(t.id);
    if (!existing || taskTimestamp(t) >= taskTimestamp(existing)) byId.set(t.id, t);
  }
  const delMap = new Map<string, DeletedTask>();
  for (const d of [...remote.deletedTasks, ...local.deletedTasks]) {
    const prev = delMap.get(d.id);
    if (!prev || d.deletedAt > prev.deletedAt) delMap.set(d.id, d);
  }
  // If a task was edited strictly after its deletedAt timestamp, keep the live copy.
  for (const [id, del] of [...delMap.entries()]) {
    const live = byId.get(id);
    if (live && taskTimestamp(live) > (Date.parse(del.deletedAt) || 0)) delMap.delete(id);
    else if (live) byId.delete(id);
  }
  const chkMap = new Map<string, Checklist>();
  for (const c of remote.checklists ?? []) chkMap.set(c.id, c);
  for (const c of local.checklists ?? []) { const prev = chkMap.get(c.id); if (!prev || (Date.parse(c.updatedAt) || 0) >= (Date.parse(prev.updatedAt) || 0)) chkMap.set(c.id, c); }
  const delChkMap = new Map<string, DeletedChecklist>();
  for (const d of [...(remote.deletedChecklists ?? []), ...(local.deletedChecklists ?? [])]) { const prev = delChkMap.get(d.id); if (!prev || d.deletedAt > prev.deletedAt) delChkMap.set(d.id, d); }
  for (const [id, del] of [...delChkMap.entries()]) { const live = chkMap.get(id); if (live && (Date.parse(live.updatedAt) || 0) > (Date.parse(del.deletedAt) || 0)) delChkMap.delete(id); else if (live) chkMap.delete(id); }
  return { version: 1, exportedAt: new Date().toISOString(), tasks: [...byId.values()], deletedTasks: [...delMap.values()], categories: mergeCategories(local.categories, remote.categories), checklists: [...chkMap.values()], deletedChecklists: [...delChkMap.values()], preferences: local.preferences };
}

/** Trigger a client-side JSON download for manual backups. */
export function downloadSnapshotJson(snapshot: SyncSnapshot, prefix = 'kd-tracker-backup'): void {
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${prefix}-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
