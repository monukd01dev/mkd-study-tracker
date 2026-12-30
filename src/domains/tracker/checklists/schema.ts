/**
 * Zero-dependency runtime validation & JSON bundle parser for Checklists.
 * Supports Both ({ sections, items }), Sections array/object, or plain Items array.
 */

import { parseTimelineOrder } from '../sections/timelineUtils';
import type { ParseResult, ValidationIssue } from '../core/types';
import type { Checklist, ChecklistItem, ChecklistSection, DeletedChecklist } from './types';

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const readStr = (v: unknown): string | null => (typeof v === 'string' && v.trim().length > 0 ? v.trim() : null);

export const makeChecklistId = (prefix: 'chk' | 'csec' | 'citem'): string =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? `${prefix}_${crypto.randomUUID().slice(0, 8)}`
    : `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;

function parseItem(raw: unknown, path: string, errors: ValidationIssue[]): ChecklistItem | null {
  if (typeof raw === 'string' && raw.trim()) {
    return { id: makeChecklistId('citem'), text: raw.trim(), checked: false };
  }
  if (!isRecord(raw)) { errors.push({ path, message: 'Item must be a string or object.' }); return null; }
  const text = readStr(raw.text) ?? readStr(raw.title);
  if (!text) { errors.push({ path: `${path}.text`, message: 'Item text is required.' }); return null; }
  const note = readStr(raw.note) ?? undefined;
  return { id: readStr(raw.id) ?? makeChecklistId('citem'), text, checked: raw.checked === true || raw.completed === true, ...(note ? { note } : {}) };
}

function parseSection(raw: unknown, path: string, errors: ValidationIssue[]): ChecklistSection | null {
  if (!isRecord(raw)) { errors.push({ path, message: 'Section must be an object.' }); return null; }
  const title = readStr(raw.title);
  if (!title) { errors.push({ path: `${path}.title`, message: 'Section title is required.' }); return null; }
  const rawList = Array.isArray(raw.items) ? raw.items : Array.isArray(raw.subtasks) ? raw.subtasks : [];
  const items = rawList.map((i, idx) => parseItem(i, `${path}.items[${idx}]`, errors)).filter((x): x is ChecklistItem => Boolean(x));
  return { id: readStr(raw.id) ?? makeChecklistId('csec'), title, collapsed: raw.collapsed === true, items };
}

export interface ImportedChecklistBundle {
  readonly sections: readonly ChecklistSection[];
  readonly items: readonly ChecklistItem[];
}

export function parseChecklistBundleJson(rawJson: string): ParseResult<ImportedChecklistBundle> {
  if (!rawJson.trim()) return { ok: false, errors: [{ path: '$', message: 'JSON input is empty.' }] };
  let parsed: unknown;
  try { parsed = JSON.parse(rawJson); } catch (err) {
    return { ok: false, errors: [{ path: '$', message: `Invalid JSON: ${err instanceof Error ? err.message : 'parse error'}` }] };
  }
  const errors: ValidationIssue[] = [];
  if (Array.isArray(parsed)) {
    if (parsed.length === 0) return { ok: false, errors: [{ path: '$', message: 'Provide at least one item or section.' }] };
    const isSecArr = parsed.some((x) => isRecord(x) && (Array.isArray(x.items) || Array.isArray(x.subtasks)));
    if (isSecArr) {
      const sections = parsed.map((s, i) => parseSection(s, `sections[${i}]`, errors)).filter((x): x is ChecklistSection => Boolean(x));
      return errors.length ? { ok: false, errors } : { ok: true, data: { sections, items: [] } };
    }
    const items = parsed.map((it, i) => parseItem(it, `items[${i}]`, errors)).filter((x): x is ChecklistItem => Boolean(x));
    return errors.length ? { ok: false, errors } : { ok: true, data: { sections: [], items } };
  }
  if (!isRecord(parsed)) return { ok: false, errors: [{ path: '$', message: 'Expected a JSON object or array.' }] };

  const singleSec = readStr(parsed.title) !== null && Array.isArray(parsed.items) && !Array.isArray(parsed.sections);
  if (singleSec) {
    const sec = parseSection(parsed, 'sections[0]', errors);
    return errors.length || !sec ? { ok: false, errors } : { ok: true, data: { sections: [sec], items: [] } };
  }
  const sections = Array.isArray(parsed.sections)
    ? parsed.sections.map((s, i) => parseSection(s, `sections[${i}]`, errors)).filter((x): x is ChecklistSection => Boolean(x))
    : [];
  const rawItems = Array.isArray(parsed.items) ? parsed.items : Array.isArray(parsed.subtasks) ? parsed.subtasks : [];
  const items = rawItems.map((i, idx) => parseItem(i, `items[${idx}]`, errors)).filter((x): x is ChecklistItem => Boolean(x));
  if (sections.length === 0 && items.length === 0 && errors.length === 0) {
    return { ok: false, errors: [{ path: '$', message: 'Provide at least one item or section.' }] };
  }
  return errors.length ? { ok: false, errors } : { ok: true, data: { sections, items } };
}

/** Normalize persisted/imported Checklist records safely (rescuing orphans when fallbackProfileId is given). */
export function normalizeChecklists(raw: unknown, fallbackProfileId?: string): Checklist[] {
  if (!Array.isArray(raw)) return [];
  const now = new Date().toISOString();
  const out: Checklist[] = [];
  for (const entry of raw) {
    if (!isRecord(entry)) continue;
    const title = readStr(entry.title);
    const profileId = readStr(entry.profileId) ?? readStr(fallbackProfileId);
    if (!title || !profileId) continue;
    const errs: ValidationIssue[] = [];
    const sections = Array.isArray(entry.sections)
      ? entry.sections.map((s, i) => parseSection(s, `sections[${i}]`, errs)).filter((x): x is ChecklistSection => Boolean(x))
      : [];
    const items = Array.isArray(entry.items)
      ? entry.items.map((it, i) => parseItem(it, `items[${i}]`, errs)).filter((x): x is ChecklistItem => Boolean(x))
      : [];
    const tag = readStr(entry.tag) ?? undefined;
    const note = readStr(entry.note) ?? undefined;
    const timelineOrder = parseTimelineOrder(entry.timelineOrder);
    // Explicitly construct live Checklist object (drops any stale deletedAt/trashedAt fields).
    out.push({
      id: readStr(entry.id) ?? makeChecklistId('chk'),
      profileId, title,
      ...(tag ? { tag } : {}), ...(note ? { note } : {}),
      sections, items,
      ...(timelineOrder ? { timelineOrder } : {}),
      createdAt: readStr(entry.createdAt) ?? now,
      updatedAt: readStr(entry.updatedAt) ?? now,
    });
  }
  return out;
}

export function countChecklistStats(c: Checklist): { done: number; total: number; pct: number } {
  const all = [...c.items, ...c.sections.flatMap((s) => s.items)];
  const total = all.length;
  const done = all.filter((i) => i.checked).length;
  return { done, total, pct: total > 0 ? Math.round((done / total) * 100) : 0 };
}

/** Normalize persisted/imported soft-deleted Checklist records safely. */
export function normalizeDeletedChecklists(raw: unknown): DeletedChecklist[] {
  if (!Array.isArray(raw)) return [];
  const base = normalizeChecklists(raw);
  const byId = new Map<string, string>();
  for (const entry of raw) {
    if (isRecord(entry) && typeof entry.id === 'string' && typeof entry.deletedAt === 'string') byId.set(entry.id, entry.deletedAt);
  }
  const fallback = new Date().toISOString();
  return base.map((c) => ({ ...c, deletedAt: byId.get(c.id) ?? fallback }));
}
