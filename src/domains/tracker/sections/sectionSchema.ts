/**
 * Runtime validation for flat 1-level SubtaskSection JSON imports (MAX_SECTION_DEPTH = 1).
 * Auto-flattens any legacy nested childrenSections into parent Level 1 subtasks so
 * saves and imports never lose subtasks or block edits on older stored data.
 */

import type { ParseResult, Subtask, SubtaskSection, ValidationIssue } from '../core/types';

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const readStr = (v: unknown): string | null => (typeof v === 'string' && v.trim().length > 0 ? v.trim() : null);

function makeSecId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? `sec_${crypto.randomUUID().slice(0, 8)}`
    : `sec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

const isSectionLike = (v: unknown): boolean =>
  isRecord(v) && (Array.isArray(v.subtasks) || Array.isArray(v.childrenSections) || Array.isArray(v.sections));

function collectNestedSubtasks(
  rawChildren: unknown[],
  parseSubtaskFn: (item: unknown, path: string, errors: ValidationIssue[]) => Subtask | null,
  errors: ValidationIssue[],
  basePath: string,
): Subtask[] {
  const out: Subtask[] = [];
  rawChildren.forEach((child, ci) => {
    if (!isRecord(child)) return;
    const cp = `${basePath}[${ci}]`;
    if (Array.isArray(child.subtasks)) {
      child.subtasks.forEach((s, si) => {
        const parsed = parseSubtaskFn(s, `${cp}.subtasks[${si}]`, errors);
        if (parsed) out.push(parsed);
      });
    }
    const deeper = Array.isArray(child.childrenSections)
      ? child.childrenSections
      : Array.isArray(child.sections) ? child.sections : [];
    if (deeper.length > 0) {
      out.push(...collectNestedSubtasks(deeper, parseSubtaskFn, errors, `${cp}.childrenSections`));
    }
  });
  return out;
}

export function parseSubtaskSections(
  raw: unknown,
  parseSubtaskFn: (item: unknown, path: string, errors: ValidationIssue[]) => Subtask | null,
  errors: ValidationIssue[],
  basePath = 'sections',
): SubtaskSection[] {
  if (!Array.isArray(raw)) {
    errors.push({ path: basePath, message: 'Sections must be an array.' });
    return [];
  }
  const out: SubtaskSection[] = [];
  raw.forEach((entry, idx) => {
    const path = `${basePath}[${idx}]`;
    if (!isRecord(entry)) {
      errors.push({ path, message: 'Section must be an object.' });
      return;
    }
    const title = readStr(entry.title);
    if (!title) {
      errors.push({ path: `${path}.title`, message: 'Section title is required.' });
      return;
    }
    const directSubs = Array.isArray(entry.subtasks)
      ? entry.subtasks
          .map((s, si) => parseSubtaskFn(s, `${path}.subtasks[${si}]`, errors))
          .filter((s): s is Subtask => Boolean(s))
      : [];
    const rawChildren = Array.isArray(entry.childrenSections)
      ? entry.childrenSections
      : Array.isArray(entry.sections) ? entry.sections : [];
    // Auto-flatten any legacy nested sections into this Level 1 section without data loss.
    const nestedSubs = rawChildren.length > 0
      ? collectNestedSubtasks(rawChildren, parseSubtaskFn, errors, `${path}.childrenSections`)
      : [];
    out.push({
      id: readStr(entry.id) ?? makeSecId(),
      title,
      collapsed: entry.collapsed === true,
      flagged: entry.flagged === true,
      order: typeof entry.order === 'number' && Number.isFinite(entry.order) ? entry.order : idx,
      childrenSections: [],
      subtasks: [...directSubs, ...nestedSubs],
    });
  });
  return out;
}

export interface ImportedSubtaskBundle {
  readonly subtasks: readonly Subtask[];
  readonly sections: readonly SubtaskSection[];
}

export function parseSubtaskBundleJson(
  rawJson: string,
  parseSubtaskFn: (item: unknown, path: string, errors: ValidationIssue[]) => Subtask | null,
): ParseResult<ImportedSubtaskBundle> {
  if (!rawJson.trim()) return { ok: false, errors: [{ path: '$', message: 'JSON input is empty.' }] };
  let parsed: unknown;
  try { parsed = JSON.parse(rawJson); } catch (err) {
    return { ok: false, errors: [{ path: '$', message: `Invalid JSON: ${err instanceof Error ? err.message : 'parse error'}` }] };
  }
  const errors: ValidationIssue[] = [];

  // Array input: detect sections array (objects with subtasks/childrenSections) vs subtasks array.
  if (Array.isArray(parsed)) {
    if (parsed.length === 0) return { ok: false, errors: [{ path: '$', message: 'Provide at least one subtask or section.' }] };
    if (parsed.some(isSectionLike)) {
      const sections = parseSubtaskSections(parsed, parseSubtaskFn, errors, 'sections');
      return errors.length ? { ok: false, errors } : { ok: true, data: { subtasks: [], sections } };
    }
    const subtasks = parsed.map((s, i) => parseSubtaskFn(s, `subtasks[${i}]`, errors)).filter((s): s is Subtask => Boolean(s));
    return errors.length ? { ok: false, errors } : { ok: true, data: { subtasks, sections: [] } };
  }

  if (!isRecord(parsed)) return { ok: false, errors: [{ path: '$', message: 'Expected a JSON object or array.' }] };

  // Wrapper object: { sections?: [...], subtasks?: [...] } — check single section object first.
  const isSingleSection = readStr(parsed.title) !== null && Array.isArray(parsed.subtasks) && !Array.isArray(parsed.sections);
  if (isSingleSection) {
    const sections = parseSubtaskSections([parsed], parseSubtaskFn, errors, 'sections');
    return errors.length ? { ok: false, errors } : { ok: true, data: { subtasks: [], sections } };
  }

  const hasStructured = Array.isArray(parsed.sections) || Array.isArray(parsed.subtasks);
  if (!hasStructured) {
    const single = parseSubtaskFn(parsed, 'subtask', errors);
    return errors.length || !single ? { ok: false, errors } : { ok: true, data: { subtasks: [single], sections: [] } };
  }

  const subtasks = Array.isArray(parsed.subtasks)
    ? parsed.subtasks.map((s, i) => parseSubtaskFn(s, `subtasks[${i}]`, errors)).filter((s): s is Subtask => Boolean(s))
    : [];
  const sections = Array.isArray(parsed.sections)
    ? parseSubtaskSections(parsed.sections, parseSubtaskFn, errors)
    : [];
  if (subtasks.length === 0 && sections.length === 0 && errors.length === 0) {
    return { ok: false, errors: [{ path: '$', message: 'Provide at least one subtask or section.' }] };
  }
  return errors.length ? { ok: false, errors } : { ok: true, data: { subtasks, sections } };
}
