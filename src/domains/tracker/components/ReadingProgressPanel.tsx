/**
 * Dedicated Book Reader progress controls inside TaskDetailModal.
 * Provides quick +1 / +5 / +10 page buttons, page inputs, author, and format.
 */

import { BookOpen } from 'lucide-react';
import { computeReadingPercent } from '../core/profiles';
import type { ReadingFormat, ReadingProgress } from '../core/types';

interface ReadingProgressPanelProps {
  readonly reading?: ReadingProgress;
  readonly onChange: (next: ReadingProgress) => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const FORMATS: readonly { id: ReadingFormat; label: string }[] = [
  { id: 'book', label: 'Book' },
  { id: 'ebook', label: 'E-Book' },
  { id: 'audiobook', label: 'Audiobook' },
];

export function ReadingProgressPanel({ reading, onChange }: ReadingProgressPanelProps) {
  const current = reading?.currentPage ?? 0;
  const total = reading?.totalPages ?? 0;
  const author = reading?.author ?? '';
  const format = reading?.format ?? 'book';
  const pct = computeReadingPercent(reading);

  const patch = (next: Partial<ReadingProgress>) => {
    const nextTotal = Math.max(0, Math.floor(next.totalPages ?? total));
    const rawCur = Math.max(0, Math.floor(next.currentPage ?? current));
    const nextCur = nextTotal > 0 ? Math.min(nextTotal, rawCur) : rawCur;
    onChange({
      currentPage: nextCur,
      totalPages: nextTotal,
      author: next.author !== undefined ? next.author : author,
      format: next.format ?? format,
    });
  };

  return (
    <div className="space-y-3 rounded-lg border p-4" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
          <BookOpen className="accent-gold h-3.5 w-3.5" aria-hidden="true" />
          Reading Progress
        </span>
        <span className="accent-main text-xs font-semibold">
          Page {current}{total > 0 ? ` / ${total}` : ''} ({pct}%)
        </span>
      </div>

      {/* Quick Page Increment Controls */}
      <div className="flex flex-wrap items-center gap-2">
        {[1, 5, 10].map((inc) => (
          <button
            key={inc}
            type="button"
            onClick={() => patch({ currentPage: current + inc })}
            aria-label={`Add ${inc} page${inc > 1 ? 's' : ''}`}
            className="button button--ghost px-3 py-1 text-xs font-semibold"
          >
            +{inc} {inc === 1 ? 'page' : 'pages'}
          </button>
        ))}
        {current > 0 && (
          <button
            type="button"
            onClick={() => patch({ currentPage: current - 1 })}
            aria-label="Subtract 1 page"
            className="button button--ghost px-2.5 py-1 text-xs opacity-75"
          >
            -1
          </button>
        )}
      </div>

      {/* Page Inputs + Author + Format */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div>
          <label htmlFor="reading-current-page" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider">Current Page</label>
          <input
            id="reading-current-page" type="number" min={0} max={total > 0 ? total : undefined}
            value={current} onChange={(e) => patch({ currentPage: Number(e.target.value) })}
            className="input py-1.5 text-xs"
          />
        </div>
        <div>
          <label htmlFor="reading-total-pages" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider">Total Pages</label>
          <input
            id="reading-total-pages" type="number" min={0}
            value={total} onChange={(e) => patch({ totalPages: Number(e.target.value) })}
            className="input py-1.5 text-xs"
          />
        </div>
        <div>
          <label htmlFor="reading-author" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider">Author</label>
          <input
            id="reading-author" value={author} placeholder="Author name"
            onChange={(e) => patch({ author: e.target.value })}
            className="input py-1.5 text-xs"
          />
        </div>
        <div>
          <label htmlFor="reading-format" className="mb-1 block text-[11px] font-semibold uppercase tracking-wider">Format</label>
          <select
            id="reading-format" value={format}
            onChange={(e) => patch({ format: e.target.value as ReadingFormat })}
            className="input py-1.5 text-xs"
          >
            {FORMATS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}
