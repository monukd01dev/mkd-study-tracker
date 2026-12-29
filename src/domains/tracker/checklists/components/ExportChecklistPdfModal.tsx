/**
 * Compact Export PDF modal for Checklists supporting:
 * - Theme: Dark (OLED) or Light (Print-safe)
 * - Items State: Current State (checked preserved) or All Unchecked (blank template)
 */

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CheckSquare, FileDown, Moon, Square, Sun, X } from 'lucide-react';
import { getProfileName } from '../../state/profileGuards';
import { useTrackerStore } from '../../state/store';
import { countChecklistStats } from '../schema';
import type { Checklist, ChecklistPdfState, ChecklistPdfTheme } from '../types';

interface ExportChecklistPdfModalProps {
  readonly checklist: Checklist | null;
  readonly onClose: () => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function ExportChecklistPdfModal({ checklist, onClose }: ExportChecklistPdfModalProps) {
  const profiles = useTrackerStore((s) => s.profiles);
  const neonAccent = useTrackerStore((s) => s.neonAccent);
  const dateFormatPreset = useTrackerStore((s) => s.dateFormatPreset);
  const clock24h = useTrackerStore((s) => s.clock24h);
  const showToast = useTrackerStore((s) => s.showToast);
  const reduceMotion = useReducedMotion();
  const [pdfTheme, setPdfTheme] = useState<ChecklistPdfTheme>('light');
  const [pdfState, setPdfState] = useState<ChecklistPdfState>('current');

  useEffect(() => {
    if (!checklist) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); onClose(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [checklist, onClose]);

  const handleExport = async () => {
    if (!checklist) return;
    const profileName = getProfileName(profiles, checklist.profileId);
    const { exportChecklistPdf } = await import('../exportChecklistPdf');
    const res = exportChecklistPdf({ checklist, profileName, theme: pdfTheme, state: pdfState, dateFormatPreset, clock24h, accentHex: neonAccent });
    if (!res.ok) { showToast(res.error, { tone: 'warning' }); return; }
    showToast(`Opened PDF print view for "${checklist.title}" (${pdfTheme}, ${pdfState === 'current' ? 'current state' : 'blank'})`, { tone: 'success' });
    onClose();
  };

  const stats = checklist ? countChecklistStats(checklist) : { done: 0, total: 0, pct: 0 };
  const anim = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <AnimatePresence>
      {checklist && (
        <motion.div initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }} transition={anim} onClick={onClose} className="fixed inset-0 z-[60] flex items-center justify-center p-4 backdrop-blur-xs" style={{ backgroundColor: 'var(--oled-backdrop)' }}>
          <motion.div role="dialog" aria-modal="true" aria-label="Export checklist PDF" onClick={(e) => e.stopPropagation()} initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduceMotion ? undefined : { opacity: 0, y: 6, scale: 0.98 }} transition={anim} className="card card--flush w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b px-5 py-4" style={BORDER}>
              <div className="min-w-0">
                <div className="flex items-center gap-2"><FileDown className="accent-main h-5 w-5 shrink-0" aria-hidden="true" /><h2 className="truncate text-base font-semibold">Export Checklist PDF</h2></div>
                <p className="mt-0.5 truncate text-xs opacity-75">{checklist.title} • {stats.total} items</p>
              </div>
              <button type="button" onClick={onClose} aria-label="Close export modal" className="button button--ghost button--icon"><X className="h-4 w-4" aria-hidden="true" /></button>
            </div>

            <div className="space-y-4 p-5">
              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider">PDF Theme</span>
                <div className="grid grid-cols-2 gap-2" role="group" aria-label="PDF theme">
                  <button type="button" onClick={() => setPdfTheme('light')} aria-pressed={pdfTheme === 'light'} className={`text-xs ${pdfTheme === 'light' ? 'button' : 'button button--ghost'}`} style={pdfTheme === 'light' ? { boxShadow: 'none' } : undefined}><Sun className="h-4 w-4" aria-hidden="true" /><span>Light (Paper)</span></button>
                  <button type="button" onClick={() => setPdfTheme('dark')} aria-pressed={pdfTheme === 'dark'} className={`text-xs ${pdfTheme === 'dark' ? 'button' : 'button button--ghost'}`} style={pdfTheme === 'dark' ? { boxShadow: 'none' } : undefined}><Moon className="h-4 w-4" aria-hidden="true" /><span>Dark (OLED)</span></button>
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider">Items State</span>
                <div className="grid grid-cols-2 gap-2" role="group" aria-label="Items state">
                  <button type="button" onClick={() => setPdfState('current')} aria-pressed={pdfState === 'current'} className={`text-xs ${pdfState === 'current' ? 'button' : 'button button--ghost'}`} style={pdfState === 'current' ? { boxShadow: 'none' } : undefined}><CheckSquare className="h-4 w-4" aria-hidden="true" /><span>Current State</span></button>
                  <button type="button" onClick={() => setPdfState('unchecked')} aria-pressed={pdfState === 'unchecked'} className={`text-xs ${pdfState === 'unchecked' ? 'button' : 'button button--ghost'}`} style={pdfState === 'unchecked' ? { boxShadow: 'none' } : undefined}><Square className="h-4 w-4" aria-hidden="true" /><span>All Unchecked</span></button>
                </div>
              </div>

              <p className="rounded-lg border px-3 py-2 text-xs opacity-80" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                {pdfState === 'current' ? `Exports ${stats.total} ${stats.total === 1 ? 'item' : 'items'} (${stats.done} done) as saved.` : `Exports all ${stats.total} ${stats.total === 1 ? 'item' : 'items'} unchecked as a blank template.`} Choose <strong>Save as PDF</strong> (disable browser &ldquo;Headers and footers&rdquo; for the cleanest Light PDF).
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 border-t px-5 py-3.5" style={BORDER}>
              <button type="button" onClick={onClose} className="button button--ghost text-xs">Cancel</button>
              <button type="button" onClick={() => void handleExport()} className="button text-xs"><FileDown className="h-4 w-4" aria-hidden="true" /><span>Print / Save PDF</span></button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
