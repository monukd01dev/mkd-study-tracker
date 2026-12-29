/**
 * Preset picker for predefined Bhagavad Gita shlokas filterable by theme
 * (Mind Control, Hard Work, Students). Appends individually or as a pack.
 */

import { useMemo, useState } from 'react';
import { BookOpen, Check, Plus } from 'lucide-react';
import { GITA_SHLOKAS, SHLOKA_THEMES, type ShlokaTheme } from '../core/gitaShlokas';

interface GitaShlokaPickerProps {
  readonly existingMottos: readonly string[];
  readonly onAddMotto: (text: string) => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function GitaShlokaPicker({ existingMottos, onAddMotto }: GitaShlokaPickerProps) {
  const [filter, setFilter] = useState<'all' | ShlokaTheme>('all');
  const existing = useMemo(() => new Set(existingMottos), [existingMottos]);
  const visible = useMemo(
    () => (filter === 'all' ? GITA_SHLOKAS : GITA_SHLOKAS.filter((s) => s.themeTag === filter)),
    [filter],
  );
  const missingCount = visible.filter((s) => !existing.has(s.devanagari)).length;

  const handleAddPack = () => {
    for (const s of visible) {
      if (!existing.has(s.devanagari)) onAddMotto(s.devanagari);
    }
  };

  return (
    <div className="space-y-3 border-t pt-4" style={BORDER}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpen className="accent-gold h-4 w-4" aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-wider">Load Gita Shlokas</span>
        </div>
        <button
          type="button"
          onClick={handleAddPack}
          disabled={missingCount === 0}
          className="button button--ghost px-2.5 py-1 text-xs disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{missingCount > 0 ? `Add Pack (${missingCount})` : 'Pack Added'}</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter Gita shlokas by theme">
        {SHLOKA_THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id)}
            aria-pressed={filter === t.id}
            className={`px-2.5 py-1 text-xs ${filter === t.id ? 'button px-2.5 py-1' : 'button button--ghost px-2.5 py-1'}`}
            style={filter === t.id ? { boxShadow: 'none' } : undefined}
          >
            {t.label}
          </button>
        ))}
      </div>

      <ul className="theme-surface divide-y rounded-lg border" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
        {visible.map((s) => {
          const added = existing.has(s.devanagari);
          return (
            <li key={s.id} className="flex items-start justify-between gap-3 px-3 py-2.5" style={BORDER}>
              <div className="min-w-0">
                <p className="font-deva heading-ink text-sm font-semibold">{s.devanagari}</p>
                <p className="mt-0.5 text-xs">
                  <span className="accent-gold font-semibold">{s.verse}</span> — {s.meaning}
                </p>
              </div>
              <button
                type="button"
                disabled={added}
                onClick={() => onAddMotto(s.devanagari)}
                aria-label={added ? `${s.verse} already added` : `Add ${s.verse} shloka`}
                className="button button--ghost shrink-0 px-2.5 py-1 text-xs disabled:cursor-not-allowed disabled:opacity-55"
              >
                {added ? <Check className="accent-main h-3.5 w-3.5" aria-hidden="true" /> : <Plus className="h-3.5 w-3.5" aria-hidden="true" />}
                <span>{added ? 'Added' : 'Add'}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

