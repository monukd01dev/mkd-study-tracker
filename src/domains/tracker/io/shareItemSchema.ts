/**
 * Single-item community sharing schema, builders, validator, and ID-regenerating
 * materializer for Tasks, Books, and Checklists (zero secrets, zero external deps).
 */

import { normalizeChecklists, makeChecklistId } from '../checklists/schema';
import type { Checklist, ChecklistSection } from '../checklists/types';
import { slugifyCategory } from '../core/defaults';
import { parseTaskItem } from '../core/schema';
import type { ParseResult, SubtaskSection, TaskItem, TimelineRef } from '../core/types';
import { stripChecklistProgress, stripTaskProgress } from './jsonPackSchema';

export type SharePackType = 'task-share' | 'book-share' | 'checklist-share';

export type SingleItemSharePack =
  | { readonly schemaVersion: 1; readonly packType: 'task-share'; readonly exportedAt: string; readonly includeProgress: boolean; readonly item: TaskItem }
  | { readonly schemaVersion: 1; readonly packType: 'book-share'; readonly exportedAt: string; readonly includeProgress: boolean; readonly item: TaskItem }
  | { readonly schemaVersion: 1; readonly packType: 'checklist-share'; readonly exportedAt: string; readonly includeProgress: boolean; readonly item: Checklist };

const uid = (prefix: string): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? `${prefix}_${crypto.randomUUID().slice(0, 8)}`
    : `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

const stripProfile = <T extends { profileId?: string }>(item: T): T => {
  const { profileId: _p, ...rest } = item;
  return rest as T;
};

export function buildTaskSharePack(task: TaskItem, includeProgress: boolean): SingleItemSharePack {
  const cleaned = stripProfile(includeProgress ? task : stripTaskProgress(task, true));
  return { schemaVersion: 1, packType: 'task-share', exportedAt: new Date().toISOString(), includeProgress, item: cleaned };
}

export function buildBookSharePack(book: TaskItem, includeProgress: boolean): SingleItemSharePack {
  const cleaned = stripProfile(includeProgress ? book : stripTaskProgress(book, includeProgress));
  return { schemaVersion: 1, packType: 'book-share', exportedAt: new Date().toISOString(), includeProgress, item: cleaned };
}

export function buildChecklistSharePack(checklist: Checklist, includeProgress: boolean): SingleItemSharePack {
  const base = includeProgress ? checklist : stripChecklistProgress(checklist);
  return { schemaVersion: 1, packType: 'checklist-share', exportedAt: new Date().toISOString(), includeProgress, item: { ...base, profileId: '' } };
}

export function buildShareFilename(pack: SingleItemSharePack): string {
  const prefix = pack.packType === 'task-share' ? 'mkd-task' : pack.packType === 'book-share' ? 'mkd-book' : 'mkd-checklist';
  return `${prefix}-${slugifyCategory(pack.item.title)}.json`;
}

export function summarizeSharePack(pack: SingleItemSharePack): string {
  if (pack.packType === 'book-share') {
    const pages = pack.item.reading?.totalPages ?? 0;
    const ch = pack.item.subtasks.length;
    return `Book: ${pack.item.title} • ${pages} pages${ch > 0 ? ` • ${ch} chapters` : ''}`;
  }
  if (pack.packType === 'checklist-share') {
    const sc = pack.item.sections.length;
    const ic = pack.item.items.length + pack.item.sections.reduce((s, x) => s + x.items.length, 0);
    return `Checklist: ${pack.item.title} • ${sc} ${sc === 1 ? 'section' : 'sections'} • ${ic} ${ic === 1 ? 'item' : 'items'}`;
  }
  const sc = pack.item.sections?.length ?? 0;
  const subCount = pack.item.subtasks.length + (pack.item.sections ?? []).reduce((s, x) => s + x.subtasks.length, 0);
  return `Task: ${pack.item.title} • ${sc} ${sc === 1 ? 'section' : 'sections'} • ${subCount} ${subCount === 1 ? 'subtask' : 'subtasks'}`;
}

/** Regenerate all internal IDs so imported community items never collide with existing data. */
export function materializeSharedItem(pack: SingleItemSharePack, targetProfileId: string):
  | { readonly packType: 'task-share' | 'book-share'; readonly item: TaskItem }
  | { readonly packType: 'checklist-share'; readonly item: Checklist } {
  const now = new Date().toISOString();
  if (pack.packType === 'checklist-share') {
    const idMap = new Map<string, string>();
    const sections: ChecklistSection[] = pack.item.sections.map((s) => {
      const nsid = makeChecklistId('csec'); idMap.set(s.id, nsid);
      return { ...s, id: nsid, items: s.items.map((it) => ({ ...it, id: makeChecklistId('citem') })) };
    });
    const items = pack.item.items.map((it) => {
      const nid = makeChecklistId('citem'); idMap.set(it.id, nid);
      return { ...it, id: nid };
    });
    const timelineOrder: TimelineRef[] | undefined = pack.item.timelineOrder
      ?.map((r) => { const nid = idMap.get(r.id); return nid ? { kind: r.kind, id: nid } : null; })
      .filter((x): x is TimelineRef => Boolean(x));
    // Explicitly strip any stale deletedAt/trashedAt fields and stamp fresh IDs + active profileId.
    const { deletedAt: _d, trashedAt: _t, ...cleanItem } = pack.item as Checklist & { deletedAt?: unknown; trashedAt?: unknown };
    return {
      packType: 'checklist-share',
      item: { ...cleanItem, id: makeChecklistId('chk'), profileId: targetProfileId, sections, items, ...(timelineOrder?.length ? { timelineOrder } : {}), createdAt: now, updatedAt: now },
    };
  }

  const idMap = new Map<string, string>();
  const subtasks = pack.item.subtasks.map((s) => { const nid = uid('sub'); idMap.set(s.id, nid); return { ...s, id: nid }; });
  const sections: SubtaskSection[] | undefined = pack.item.sections?.map((sec) => {
    const nsid = uid('sec'); idMap.set(sec.id, nsid);
    return { ...sec, id: nsid, childrenSections: [], subtasks: sec.subtasks.map((s) => ({ ...s, id: uid('sub') })) };
  });
  const resources = pack.item.resources.map((r) => ({ ...r, id: uid('res') }));
  const timelineOrder: TimelineRef[] | undefined = pack.item.timelineOrder
    ?.map((r) => { const nid = idMap.get(r.id); return nid ? { kind: r.kind, id: nid } : null; })
    .filter((x): x is TimelineRef => Boolean(x));
  return {
    packType: pack.packType,
    item: {
      ...pack.item, id: uid(pack.packType === 'book-share' ? 'book' : 'task'), profileId: targetProfileId,
      resources, subtasks, ...(sections?.length ? { sections } : {}), ...(timelineOrder?.length ? { timelineOrder } : {}),
      createdAt: now, updatedAt: now,
    },
  };
}

/** Auto-detect & validate SingleItemSharePack (also accepts raw Task or Book JSON). */
export function parseSharedItemJson(rawJson: string): ParseResult<SingleItemSharePack> {
  if (!rawJson.trim()) return { ok: false, errors: [{ path: '$', message: 'JSON input is empty.' }] };
  let raw: unknown;
  try { raw = JSON.parse(rawJson); } catch (e) {
    return { ok: false, errors: [{ path: '$', message: `Invalid JSON: ${e instanceof Error ? e.message : 'parse error'}` }] };
  }
  const obj = Array.isArray(raw) ? raw[0] : raw;
  if (!obj || typeof obj !== 'object') return { ok: false, errors: [{ path: '$', message: 'Expected a JSON object.' }] };
  const rec = obj as Record<string, unknown>;
  const now = new Date().toISOString();

  if (rec.packType === 'checklist-share') {
    const itemRaw = rec.item && typeof rec.item === 'object' ? { ...(rec.item as Record<string, unknown>), profileId: '_tmp' } : null;
    const normalized = itemRaw ? normalizeChecklists([itemRaw]) : [];
    if (normalized.length === 0) return { ok: false, errors: [{ path: 'item', message: 'Invalid checklist payload (title is required).' }] };
    return { ok: true, data: { schemaVersion: 1, packType: 'checklist-share', exportedAt: typeof rec.exportedAt === 'string' ? rec.exportedAt : now, includeProgress: rec.includeProgress === true, item: { ...normalized[0], profileId: '' } } };
  }

  if (rec.packType === 'book-share' || rec.packType === 'task-share') {
    const res = parseTaskItem(rec.item, 'item');
    if (!res.ok) return res;
    if (rec.packType === 'book-share' && !res.data.reading) {
      return { ok: true, data: { schemaVersion: 1, packType: 'book-share', exportedAt: now, includeProgress: rec.includeProgress === true, item: { ...res.data, reading: { currentPage: 0, totalPages: 0, format: 'book', status: 'queued' } } } };
    }
    return { ok: true, data: { schemaVersion: 1, packType: rec.packType, exportedAt: typeof rec.exportedAt === 'string' ? rec.exportedAt : now, includeProgress: rec.includeProgress === true, item: res.data } };
  }

  // Backwards-compatible raw task/book JSON object (no envelope)
  const rawTask = parseTaskItem(rec, 'item');
  if (!rawTask.ok) return rawTask;
  const packType: SharePackType = rawTask.data.reading ? 'book-share' : 'task-share';
  return { ok: true, data: { schemaVersion: 1, packType, exportedAt: now, includeProgress: true, item: rawTask.data } };
}
