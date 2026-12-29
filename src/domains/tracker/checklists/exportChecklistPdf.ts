/**
 * Dark/Light print-to-PDF exporter for Checklists (zero extra dependencies).
 * - Light: @page { size: A4; margin: 12mm }
 * - Dark:  @page { size: A4; margin: 0 } + full-bleed #000 + 12mm inner padding
 * Includes KD's Tracker branding, smart zero-noise counts, legend, and custom footer.
 */

import { deriveThemeAccent } from '../core/colorSystem';
import { DEFAULT_NEON_ACCENT } from '../core/defaults';
import { formatDisplayDate, formatDisplayTime } from '../core/dateFormat';
import { buildTimelineEntries } from '../sections/timelineUtils';
import type { DateFormatPreset } from '../core/types';
import { countChecklistStats } from './schema';
import type { Checklist, ChecklistPdfState, ChecklistPdfTheme } from './types';

const escapeHtml = (raw: string): string =>
  raw.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const pluralItems = (n: number): string => `${n} ${n === 1 ? 'item' : 'items'}`;

const formatSectionPill = (done: number, total: number, showChecked: boolean): string =>
  !showChecked || done === 0 ? pluralItems(total) : `${done}/${total} done`;

export function buildChecklistPrintHtml(params: {
  readonly checklist: Checklist;
  readonly profileName: string;
  readonly theme: ChecklistPdfTheme;
  readonly state: ChecklistPdfState;
  readonly dateFormatPreset: DateFormatPreset;
  readonly clock24h?: boolean;
  readonly accentHex?: string;
}): string {
  const { checklist, profileName, theme, state, dateFormatPreset, clock24h = false, accentHex = DEFAULT_NEON_ACCENT } = params;
  const isDark = theme === 'dark';
  const showChecked = state === 'current';
  const stats = countChecklistStats(checklist);
  const entries = buildTimelineEntries(checklist.sections, checklist.items, checklist.timelineOrder);
  const now = new Date();
  const stamp = `${formatDisplayDate(now, dateFormatPreset)} • ${formatDisplayTime(now, clock24h)}`;
  const derivedAccent = deriveThemeAccent(accentHex, theme);

  const c = isDark
    ? { bg: '#090c12', surface: '#111622', text: '#e8eef5', muted: '#94a3b8', heading: '#e8eef5', border: '#1e293b', accent: derivedAccent.accent, checkInk: derivedAccent.accentFg }
    : { bg: '#ffffff', surface: '#f8fafc', text: '#1e293b', muted: '#475569', heading: '#0f172a', border: '#cbd5e1', accent: derivedAccent.accent, checkInk: derivedAccent.accentFg };

  const pageCss = isDark
    ? '@page { size: A4; margin: 0; }'
    : '@page { size: A4; margin: 12mm; }';
  const sheetPad = isDark ? 'padding: 12mm; min-height: 297mm;' : 'padding: 0; min-height: 268mm;';

  const renderItem = (text: string, checked: boolean, note?: string) => {
    const isDone = showChecked && checked;
    return `<div class="item ${isDone ? 'done' : ''}">
      <span class="box ${isDone ? 'checked' : ''}">${isDone ? '&#10003;' : ''}</span>
      <div class="copy"><div class="label">${escapeHtml(text)}</div>${note ? `<div class="note">${escapeHtml(note)}</div>` : ''}</div>
    </div>`;
  };

  const bodyHtml = entries.map((entry) => {
    if (entry.kind === 'subtask') {
      return `<div class="root-item">${renderItem(entry.item.text, entry.item.checked, entry.item.note)}</div>`;
    }
    const sec = entry.item;
    const secDone = sec.items.filter((i) => i.checked).length;
    const secPill = formatSectionPill(secDone, sec.items.length, showChecked);
    const itemsHtml = sec.items.length > 0
      ? sec.items.map((it) => renderItem(it.text, it.checked, it.note)).join('')
      : `<div class="empty">No items in this section</div>`;
    return `<section class="section">
      <div class="sec-head"><h2>${escapeHtml(sec.title)}</h2><span class="pill">${escapeHtml(secPill)}</span></div>
      <div class="sec-body">${itemsHtml}</div>
    </section>`;
  }).join('');

  const summaryText = showChecked
    ? `${pluralItems(stats.total)} • ${stats.done} done${stats.done > 0 ? ` (${stats.pct}%)` : ''}`
    : pluralItems(stats.total);
  const legendHtml = showChecked && stats.done > 0
    ? `<span class="legend"><span class="lg-box"></span>Pending <span class="lg-box done">&#10003;</span>Done</span>`
    : '';

  return `<!doctype html><html lang="en"><head><meta charset="utf-8" />
<title>${escapeHtml(checklist.title)} — KD's Tracker</title>
<style>
  ${pageCss}
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  html, body { margin: 0; padding: 0; background: ${c.bg}; color: ${c.text}; font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; }
  .sheet { width: 100%; max-width: ${isDark ? '210mm' : '100%'}; margin: 0 auto; ${sheetPad} display: flex; flex-direction: column; background: ${c.bg}; }
  .brand-strip { display: flex; justify-content: space-between; align-items: center; gap: 12px; font-size: 10.5px; color: ${c.muted}; padding-bottom: 10px; margin-bottom: 14px; border-bottom: 1px solid ${c.border}; }
  .brand-name { font-weight: 700; color: ${c.heading}; letter-spacing: -0.01em; }
  .brand-name b { color: ${c.accent}; }
  .header { margin-bottom: 16px; }
  .meta-row { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: 10.5px; color: ${c.muted}; margin-bottom: 8px; }
  .badge { border: 1px solid ${c.accent}; color: ${c.accent}; padding: 2px 8px; border-radius: 999px; font-weight: 600; }
  .tag { border: 1px solid ${c.border}; background: ${c.surface}; padding: 2px 8px; border-radius: 999px; font-weight: 600; color: ${c.text}; }
  h1 { margin: 0 0 6px; font-size: 22px; line-height: 1.25; color: ${c.heading}; }
  .doc-note { margin: 6px 0 0; padding: 7px 10px; border-left: 2.5px solid ${c.accent}; background: ${c.surface}; border-radius: 0 6px 6px 0; font-size: 12px; color: ${c.muted}; white-space: pre-wrap; }
  .summary-bar { margin-top: 10px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; font-size: 11.5px; font-weight: 600; color: ${c.heading}; }
  .legend { display: inline-flex; align-items: center; gap: 6px; font-size: 10.5px; font-weight: 500; color: ${c.muted}; }
  .lg-box { width: 10px; height: 10px; border: 1.25px solid ${c.muted}; border-radius: 2px; display: inline-flex; align-items: center; justify-content: center; font-size: 8px; font-weight: 800; line-height: 1; }
  .lg-box.done { border-color: ${c.accent}; background: ${c.accent}; color: ${c.checkInk}; margin-left: 6px; }
  .content { flex: 1; }
  .section { margin-bottom: 12px; border: 1px solid ${c.border}; border-radius: 10px; background: ${c.surface}; overflow: hidden; }
  .sec-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 8px 12px; border-bottom: 1px solid ${c.border}; break-after: avoid; page-break-after: avoid; }
  .sec-head h2 { margin: 0; font-size: 13px; color: ${c.heading}; }
  .pill { font-size: 10.5px; font-weight: 600; color: ${c.muted}; white-space: nowrap; }
  .sec-body { padding: 3px 12px; }
  .root-item { margin-bottom: 6px; padding: 0 12px; border: 1px solid ${c.border}; border-radius: 8px; background: ${c.surface}; break-inside: avoid; page-break-inside: avoid; }
  .item { display: flex; align-items: flex-start; gap: 10px; padding: 7px 0; border-bottom: 1px solid ${c.border}; break-inside: avoid; page-break-inside: avoid; }
  .item:last-child { border-bottom: none; }
  .box { width: 14px; height: 14px; min-width: 14px; margin-top: 2px; border: 1.5px solid ${c.muted}; border-radius: 3px; display: inline-flex; align-items: center; justify-content: center; font-size: 10px; font-weight: 800; line-height: 1; }
  .box.checked { border-color: ${c.accent}; background: ${c.accent}; color: ${c.checkInk}; }
  .copy { min-width: 0; flex: 1; }
  .label { font-size: 12.5px; line-height: 1.4; color: ${c.heading}; }
  .item.done .label { text-decoration: line-through; color: ${c.muted}; }
  .note { margin-top: 2px; font-size: 11px; color: ${c.muted}; }
  .empty { padding: 8px 0; font-size: 11.5px; color: ${c.muted}; font-style: italic; }
  footer { margin-top: 18px; padding-top: 10px; border-top: 1px solid ${c.border}; display: flex; justify-content: space-between; align-items: center; gap: 12px; font-size: 10px; color: ${c.muted}; }
</style></head><body><main class="sheet">
<div class="brand-strip">
  <span class="brand-name"><b>KD&#39;s</b> Tracker &bull; study-tracker-mkd.web.app</span>
  <span>${escapeHtml(stamp)}</span>
</div>
<div class="header">
  <div class="meta-row">
    <span class="badge">${escapeHtml(profileName)}</span>
    ${checklist.tag ? `<span class="tag">${escapeHtml(checklist.tag)}</span>` : ''}
  </div>
  <h1>${escapeHtml(checklist.title)}</h1>
  ${checklist.note ? `<p class="doc-note">${escapeHtml(checklist.note)}</p>` : ''}
  <div class="summary-bar"><span>${escapeHtml(summaryText)}</span>${legendHtml}</div>
</div>
<div class="content">${bodyHtml || '<p class="empty">No checklist items yet.</p>'}</div>
<footer>
  <span>Generated by KD&#39;s Tracker (study-tracker-mkd.web.app)</span>
  <span>${escapeHtml(profileName)}</span>
</footer>
</main></body></html>`;
}

/** Open a clean print preview window primed to Save as PDF. */
export function exportChecklistPdf(params: {
  readonly checklist: Checklist;
  readonly profileName: string;
  readonly theme: ChecklistPdfTheme;
  readonly state: ChecklistPdfState;
  readonly dateFormatPreset: DateFormatPreset;
  readonly clock24h?: boolean;
  readonly accentHex?: string;
}): { ok: true } | { ok: false; error: string } {
  if (typeof window === 'undefined') return { ok: false, error: 'PDF export requires a browser window.' };
  const popup = window.open('', '_blank', 'width=900,height=720');
  if (!popup) return { ok: false, error: 'Pop-up blocked — allow pop-ups for this site to export PDF.' };
  popup.document.open();
  popup.document.write(buildChecklistPrintHtml(params));
  popup.document.close();
  popup.focus();
  window.setTimeout(() => { popup.print(); }, 250);
  return { ok: true };
}
