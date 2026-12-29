/**
 * Runtime validation and safe normalization for task and subtask JSON imports.
 * Normalizes durations into base-60 integer minutes and preserves optional telemetry.
 */

import { sanitizeBackgroundUrl } from './backgroundPresets';
import { slugifyCategory } from './defaults';
import { parseReadingProgress } from './profiles';
import { type ImportedSubtaskBundle, parseSubtaskBundleJson, parseSubtaskSections } from '../sections/sectionSchema';
import { parseTimelineOrder } from '../sections/timelineUtils';
import type { ParseResult, ResourceLink, ResourceType, ScheduleType, Subtask, TaskItem, TaskPriority, TrackerSnapshot, ValidationIssue } from './types';

const RESOURCE_TYPES: ReadonlySet<string> = new Set(['video', 'article', 'playlist', 'repo', 'docs', 'other']);
const TASK_PRIORITIES: ReadonlySet<string> = new Set(['low', 'medium', 'high', 'urgent']);
const SCHEDULE_TYPES: ReadonlySet<string> = new Set(['weekday', 'weekend', 'anytime']);
const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const readStr = (v: unknown): string | null => (typeof v === 'string' && v.trim().length > 0 ? v.trim() : null);

function createId(prefix: string): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? `${prefix}_${crypto.randomUUID()}`
    : `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function toNonNegNum(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function toIsoOrNull(v: unknown): string | null {
  if (typeof v !== 'string' || !v.trim()) return null;
  const ts = Date.parse(v);
  return Number.isNaN(ts) ? null : new Date(ts).toISOString();
}

function toDateOnly(v: unknown): string | undefined {
  const raw = readStr(v);
  if (!raw) return undefined;
  if (DATE_ONLY_RE.test(raw)) return raw;
  const ts = Date.parse(raw);
  return Number.isNaN(ts) ? undefined : new Date(ts).toISOString().slice(0, 10);
}

function sanitizeUrl(v: unknown): string | null {
  const raw = readStr(v);
  if (!raw) return null;
  if (raw.startsWith('/')) return raw;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch { return null; }
}

function readDurationMinutes(raw: Record<string, unknown>): number {
  if (raw.durationMinutes !== undefined) return Math.round(toNonNegNum(raw.durationMinutes, 0));
  if (raw.estimatedMinutes !== undefined) return Math.round(toNonNegNum(raw.estimatedMinutes, 0));
  if (raw.minutes !== undefined) return Math.round(toNonNegNum(raw.minutes, 0));
  if (raw.hours !== undefined) return Math.round(toNonNegNum(raw.hours, 0) * 60);
  return 0;
}

function parseResource(raw: unknown, path: string, errors: ValidationIssue[]): ResourceLink | null {
  if (!isRecord(raw)) { errors.push({ path, message: 'Resource link must be an object.' }); return null; }
  const url = sanitizeUrl(raw.url);
  if (!url) { errors.push({ path: `${path}.url`, message: 'Expected a valid http(s) or relative URL.' }); return null; }
  const rawType = readStr(raw.type)?.toLowerCase() ?? 'other';
  return { id: readStr(raw.id) ?? createId('res'), label: readStr(raw.label) ?? url, url, type: (RESOURCE_TYPES.has(rawType) ? rawType : 'other') as ResourceType };
}

function parseSubtask(raw: unknown, path: string, errors: ValidationIssue[]): Subtask | null {
  if (!isRecord(raw)) { errors.push({ path, message: 'Subtask must be an object.' }); return null; }
  const title = readStr(raw.title);
  if (!title) { errors.push({ path: `${path}.title`, message: 'Subtask title is required.' }); return null; }
  const now = new Date().toISOString();
  const completed = raw.completed === true;
  const needsRevision = raw.needsRevision === true || raw.flagged === true;
  const sessionMinutes = raw.sessionMinutes !== undefined ? Math.round(toNonNegNum(raw.sessionMinutes, 0)) : undefined;
  const revisionCount = raw.revisionCount !== undefined ? Math.floor(toNonNegNum(raw.revisionCount, 0)) : needsRevision ? 1 : undefined;
  const url = sanitizeUrl(raw.url) ?? undefined;
  const notes = readStr(raw.notes) ?? undefined;
  return {
    id: readStr(raw.id) ?? createId('sub'), title, estimatedMinutes: readDurationMinutes(raw),
    ...(sessionMinutes !== undefined ? { sessionMinutes } : {}),
    completed, completedAt: completed ? toIsoOrNull(raw.completedAt) ?? now : null,
    needsRevision, ...(needsRevision ? { revisedAt: toIsoOrNull(raw.revisedAt) ?? now } : {}),
    ...(revisionCount !== undefined ? { revisionCount } : {}),
    ...(url ? { url } : {}), ...(notes ? { notes } : {}),
  };
}

const normalizeTags = (v: unknown): readonly string[] =>
  Array.isArray(v) ? Array.from(new Set(v.map((x) => readStr(x)?.toLowerCase()).filter((x): x is string => !!x))) : [];

export function parseSubtasksJson(rawJson: string): ParseResult<Subtask[]> {
  if (!rawJson.trim()) return { ok: false, errors: [{ path: '$', message: 'JSON input is empty.' }] };
  let parsed: unknown;
  try { parsed = JSON.parse(rawJson); } catch (err) {
    return { ok: false, errors: [{ path: '$', message: `Invalid JSON: ${err instanceof Error ? err.message : 'parse error'}` }] };
  }
  const list = Array.isArray(parsed) ? parsed : isRecord(parsed) && Array.isArray(parsed.subtasks) ? parsed.subtasks : isRecord(parsed) ? [parsed] : null;
  if (!list?.length) return { ok: false, errors: [{ path: '$', message: 'Expected a subtask object or non-empty array.' }] };
  const errors: ValidationIssue[] = [];
  const subtasks = list.map((s, i) => parseSubtask(s, `subtasks[${i}]`, errors)).filter((s): s is Subtask => !!s);
  return errors.length ? { ok: false, errors } : { ok: true, data: subtasks };
}

export function parseSubtasksAndSectionsJson(rawJson: string): ParseResult<ImportedSubtaskBundle> { return parseSubtaskBundleJson(rawJson, parseSubtask); }
export function parseTaskItem(raw: unknown, path = 'task'): ParseResult<TaskItem> {
  if (!isRecord(raw)) return { ok: false, errors: [{ path, message: 'Task entry must be an object.' }] };
  const errors: ValidationIssue[] = [];
  const title = readStr(raw.title);
  if (!title) errors.push({ path: `${path}.title`, message: 'Task title is required.' });
  const resources = Array.isArray(raw.resources) ? raw.resources.map((r, i) => parseResource(r, `${path}.resources[${i}]`, errors)).filter((r): r is ResourceLink => !!r) : [];
  const subtasks = Array.isArray(raw.subtasks) ? raw.subtasks.map((s, i) => parseSubtask(s, `${path}.subtasks[${i}]`, errors)).filter((s): s is Subtask => !!s) : [];
  const sections = Array.isArray(raw.sections) ? parseSubtaskSections(raw.sections, parseSubtask, errors) : undefined;
  const timelineOrder = parseTimelineOrder(raw.timelineOrder);
  if (errors.length > 0 || !title) return { ok: false, errors };
  const now = new Date().toISOString(); const rawPriority = readStr(raw.priority)?.toLowerCase() ?? 'medium'; const rawSchedule = readStr(raw.scheduleType)?.toLowerCase() ?? 'anytime';
  const category = readStr(raw.category)?.toLowerCase() ?? 'general'; const categoryId = readStr(raw.categoryId)?.toLowerCase() ?? slugifyCategory(category);
  const profileId = readStr(raw.profileId) ?? undefined; const reading = parseReadingProgress(raw.reading); const instructor = readStr(raw.instructor) ?? undefined;
  const startDate = toDateOnly(raw.startDate); const targetEndDate = toDateOnly(raw.targetEndDate);
  const backgroundUrl = sanitizeBackgroundUrl(readStr(raw.backgroundUrl)) ?? undefined;
  const backgroundPresetId = readStr(raw.backgroundPresetId) ?? undefined;
  const sourcePlaylistId = readStr(raw.sourcePlaylistId) ?? undefined; const sourcePlaylistUrl = sanitizeUrl(raw.sourcePlaylistUrl) ?? undefined;
  const completed = raw.completed === undefined && subtasks.length > 0 ? subtasks.every((s) => s.completed) : raw.completed === true;
  const needsRevision = raw.needsRevision === true;

  return {
    ok: true,
    data: {
      id: readStr(raw.id) ?? createId('task'), title, description: typeof raw.description === 'string' ? raw.description.trim() : '', ...(instructor ? { instructor } : {}),
      category, categoryId, ...(profileId ? { profileId } : {}), ...(reading ? { reading } : {}),
      priority: (TASK_PRIORITIES.has(rawPriority) ? rawPriority : 'medium') as TaskPriority,
      scheduleType: (SCHEDULE_TYPES.has(rawSchedule) ? rawSchedule : 'anytime') as ScheduleType,
      ...(startDate ? { startDate } : {}), ...(targetEndDate ? { targetEndDate } : {}),
      ...(backgroundUrl ? { backgroundUrl } : {}), ...(backgroundPresetId ? { backgroundPresetId } : {}),
      ...(sourcePlaylistId ? { sourcePlaylistId } : {}), ...(sourcePlaylistUrl ? { sourcePlaylistUrl } : {}),
      estimatedHours: toNonNegNum(raw.estimatedHours, 0),
      completed, completedAt: completed ? toIsoOrNull(raw.completedAt) ?? now : null,
      needsRevision, revisedAt: needsRevision ? toIsoOrNull(raw.revisedAt) ?? now : null,
      revisionCount: Math.floor(toNonNegNum(raw.revisionCount, needsRevision ? 1 : 0)),
      tags: normalizeTags(raw.tags), resources, subtasks, ...(sections?.length ? { sections } : {}), ...(timelineOrder?.length ? { timelineOrder } : {}),
      createdAt: toIsoOrNull(raw.createdAt) ?? now, updatedAt: toIsoOrNull(raw.updatedAt) ?? now,
    },
  };
}

export function parseTasksInput(input: unknown): ParseResult<TaskItem[]> {
  const candidates = Array.isArray(input) ? input : isRecord(input) && Array.isArray(input.tasks) ? input.tasks : isRecord(input) ? [input] : null;
  if (!candidates?.length) return { ok: false, errors: [{ path: '$', message: 'Expected a task object or non-empty task array.' }] };
  const tasks: TaskItem[] = [];
  const errors: ValidationIssue[] = [];
  candidates.forEach((entry, i) => {
    const res = parseTaskItem(entry, `tasks[${i}]`);
    if (res.ok) tasks.push(res.data); else errors.push(...res.errors);
  });
  return errors.length ? { ok: false, errors } : { ok: true, data: tasks };
}

export function parseBulkTasksJson(rawJson: string): ParseResult<TaskItem[]> {
  if (!rawJson.trim()) return { ok: false, errors: [{ path: '$', message: 'JSON input is empty.' }] };
  try { return parseTasksInput(JSON.parse(rawJson)); } catch (err) {
    return { ok: false, errors: [{ path: '$', message: `Invalid JSON: ${err instanceof Error ? err.message : 'parse error'}` }] };
  }
}

export function parseTrackerSnapshot(rawJson: string): ParseResult<TrackerSnapshot> {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!isRecord(parsed) || !Array.isArray(parsed.tasks)) return { ok: false, errors: [{ path: '$', message: 'Snapshot must contain a tasks array.' }] };
    const res = parseTasksInput(parsed.tasks);
    return res.ok ? { ok: true, data: { version: 1, exportedAt: toIsoOrNull(parsed.exportedAt) ?? new Date().toISOString(), tasks: res.data } } : res;
  } catch (err) {
    return { ok: false, errors: [{ path: '$', message: `Invalid JSON: ${err instanceof Error ? err.message : 'parse error'}` }] };
  }
}
