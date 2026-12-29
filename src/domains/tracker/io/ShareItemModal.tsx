/**
 * Responsive ShareItemModal (bottom sheet on mobile, centered modal on desktop).
 * Provides Clean Template vs. Include My Progress toggle, Copy JSON (1.8s feedback + toast),
 * Download .json with slugged filename, and Native Share when supported.
 */

import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Copy, Download, Share2, X } from 'lucide-react';
import { copyToClipboard } from '../core/clipboard';
import { useTrackerStore } from '../state/store';
import {
  buildBookSharePack, buildChecklistSharePack, buildShareFilename,
  buildTaskSharePack, summarizeSharePack,
} from './shareItemSchema';
import { useShareUiStore } from './shareUiStore';

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function ShareItemModal() {
  const target = useShareUiStore((s) => s.target);
  const closeShare = useShareUiStore((s) => s.closeShare);
  const showToast = useTrackerStore((s) => s.showToast);
  const reduceMotion = useReducedMotion();

  const [includeProgress, setIncludeProgress] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!target) return;
    setIncludeProgress(false); setCopied(false);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeShare(); } };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [target, closeShare]);

  const pack = useMemo(() => {
    if (!target) return null;
    if (target.kind === 'book') return buildBookSharePack(target.item, includeProgress);
    if (target.kind === 'checklist') return buildChecklistSharePack(target.item, includeProgress);
    return buildTaskSharePack(target.item, includeProgress);
  }, [target, includeProgress]);

  const jsonText = useMemo(() => (pack ? JSON.stringify(pack, null, 2) : ''), [pack]);
  const filename = pack ? buildShareFilename(pack) : 'mkd-share.json';
  const summary = pack ? summarizeSharePack(pack) : '';
  const canNativeShareText = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const canNativeShareFile = useMemo(() => {
    if (!canNativeShareText || typeof navigator.canShare !== 'function' || typeof File === 'undefined') return false;
    try {
      return navigator.canShare({ files: [new File([jsonText || '{}'], filename, { type: 'application/json' })] });
    } catch { return false; }
  }, [canNativeShareText, jsonText, filename]);
  const showNativeShare = canNativeShareFile || canNativeShareText;

  const isAbortError = (err: unknown): boolean =>
    err instanceof DOMException ? err.name === 'AbortError' : (err as { name?: string })?.name === 'AbortError';

  const handleCopy = async () => {
    const ok = await copyToClipboard(jsonText, `${target?.kind ?? 'item'} JSON`, (msg, tone) => showToast(msg, { tone }));
    if (ok) { setCopied(true); window.setTimeout(() => setCopied(false), 1800); }
  };

  const handleDownload = () => {
    if (!pack) return;
    const blob = new Blob([jsonText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${filename}`, { tone: 'success' });
  };

  const handleNativeShare = async () => {
    if (!pack || !showNativeShare) return;
    if (canNativeShareFile) {
      try {
        const file = new File([jsonText], filename, { type: 'application/json' });
        await navigator.share({ title: pack.item.title, text: summary, files: [file] });
        return;
      } catch (err) {
        if (isAbortError(err)) return;
      }
    }
    if (canNativeShareText) {
      try {
        await navigator.share({ title: pack.item.title, text: jsonText });
        return;
      } catch (err) {
        if (isAbortError(err)) return;
      }
    }
    await copyToClipboard(jsonText, 'JSON');
    showToast('Native share unavailable — copied JSON instead', { tone: 'info' });
  };

  const anim = reduceMotion ? { duration: 0 } : { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <AnimatePresence>
      {target && pack && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={anim} onClick={closeShare}
          className="fixed inset-0 z-[60] flex items-end justify-center p-0 backdrop-blur-xs sm:items-center sm:p-4"
          style={{ backgroundColor: 'var(--oled-backdrop)' }}
        >
          <motion.div
            role="dialog" aria-modal="true" aria-label={`Share ${target.item.title}`}
            onClick={(e) => e.stopPropagation()}
            initial={reduceMotion ? false : { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: 16 }}
            transition={anim}
            className="card card--flush w-full max-w-lg overflow-hidden rounded-b-none rounded-t-2xl sm:rounded-xl"
          >
            <div className="flex items-center justify-between gap-3 border-b px-5 py-4" style={BORDER}>
              <div className="flex min-w-0 items-center gap-2">
                <Share2 className="accent-main h-5 w-5 shrink-0" aria-hidden="true" />
                <h2 className="truncate text-base font-semibold">Share {target.kind === 'book' ? 'Book' : target.kind === 'checklist' ? 'Checklist' : 'Task'}</h2>
              </div>
              <button type="button" onClick={closeShare} aria-label="Close share modal" className="button button--ghost button--icon min-h-10 min-w-10">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="rounded-lg border px-3.5 py-2.5 text-xs font-medium" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                <span className="heading-ink">{summary}</span>
                <p className="mt-1 text-[11px] opacity-70">File: <code className="code rounded px-1">{filename}</code> • Secrets &amp; profile ID stripped.</p>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="group" aria-label="Progress export mode">
                <button
                  type="button" onClick={() => setIncludeProgress(false)} aria-pressed={!includeProgress}
                  className={`min-h-10 text-xs ${!includeProgress ? 'button' : 'button button--ghost'}`}
                  style={!includeProgress ? { boxShadow: 'none' } : undefined}
                >
                  Clean Template (Reset)
                </button>
                <button
                  type="button" onClick={() => setIncludeProgress(true)} aria-pressed={includeProgress}
                  className={`min-h-10 text-xs ${includeProgress ? 'button' : 'button button--ghost'}`}
                  style={includeProgress ? { boxShadow: 'none' } : undefined}
                >
                  Include My Progress
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button type="button" onClick={() => void handleCopy()} className={`button button--ghost min-h-11 text-xs ${copied ? 'ring-2 ring-[var(--oled-accent)]' : ''}`}>
                  {copied ? <Check className="accent-main h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                  <span>{copied ? 'Copied ✓' : 'Copy JSON'}</span>
                </button>
                <button type="button" onClick={handleDownload} className="button min-h-11 text-xs">
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download .json</span>
                </button>
              </div>

              {showNativeShare && (
                <button type="button" onClick={() => void handleNativeShare()} className="button button--ghost min-h-11 w-full text-xs">
                  <Share2 className="accent-blue h-4 w-4" aria-hidden="true" />
                  <span>Share via Device Sheet</span>
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
