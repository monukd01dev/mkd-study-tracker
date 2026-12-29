/**
 * Settings card for managing multiple header mottos, rotation mode
 * (Manual / Daily / Interval), interval minutes, and resetting to default.
 */

import { type FormEvent, useState } from 'react';
import { Check, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import { DEFAULT_HEADER_MOTTO } from '../core/defaults';
import { MAX_MOTTO_INTERVAL, MIN_MOTTO_INTERVAL } from '../core/mottoSelector';
import type { MottoRotationMode } from '../core/types';
import { GitaShlokaPicker } from './GitaShlokaPicker';

interface MottoSettingsCardProps {
  readonly mottos: readonly string[];
  readonly mode: MottoRotationMode;
  readonly intervalMinutes: number;
  readonly activeIndex: number;
  readonly onAdd: (text: string) => void;
  readonly onRemove: (index: number) => void;
  readonly onSetMode: (mode: MottoRotationMode) => void;
  readonly onSetInterval: (minutes: number) => void;
  readonly onSetActiveIndex: (index: number) => void;
  readonly onReset: () => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const MODES: readonly { id: MottoRotationMode; label: string }[] = [
  { id: 'manual', label: 'Manual' },
  { id: 'daily', label: 'Daily' },
  { id: 'interval', label: 'Interval' },
];

export function MottoSettingsCard({
  mottos, mode, intervalMinutes, activeIndex,
  onAdd, onRemove, onSetMode, onSetInterval, onSetActiveIndex, onReset,
}: MottoSettingsCardProps) {
  const [draft, setDraft] = useState('');

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onAdd(draft);
    setDraft('');
  };

  return (
    <div className="card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold">Header Mottos Manager</h3>
        <button type="button" onClick={onReset} className="button button--ghost px-2.5 py-1 text-xs">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset to {DEFAULT_HEADER_MOTTO}</span>
        </button>
      </div>

      {/* Rotation Mode & Optional Interval */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider">Rotation Mode</span>
          <div className="flex gap-2">
            {MODES.map((m) => (
              <button
                key={m.id} type="button" onClick={() => onSetMode(m.id)} aria-pressed={mode === m.id}
                className={`text-xs ${mode === m.id ? 'button' : 'button button--ghost'}`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
        {mode === 'interval' && (
          <div>
            <label htmlFor="motto-interval-input" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider">
              Interval (min)
            </label>
            <input
              id="motto-interval-input" type="number" min={MIN_MOTTO_INTERVAL} max={MAX_MOTTO_INTERVAL}
              value={intervalMinutes} onChange={(e) => onSetInterval(Number(e.target.value))}
              className="input w-28 text-sm"
            />
          </div>
        )}
      </div>

      {/* Add Motto Input */}
      <form onSubmit={handleAdd} className="flex flex-wrap items-center gap-2">
        <input
          value={draft} onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a motto or shloka..." aria-label="New header motto"
          className="input font-deva min-w-[200px] flex-1 text-sm"
        />
        <button type="submit" className="button text-xs">
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add</span>
        </button>
      </form>

      {/* Saved Mottos List */}
      <ul className="divide-y rounded-lg border" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
        {mottos.map((text, idx) => {
          const isSelected = mode === 'manual' && idx === activeIndex;
          return (
            <li key={`${idx}-${text.slice(0, 12)}`} className="flex items-center justify-between gap-2 px-3 py-2" style={BORDER}>
              <button
                type="button" onClick={() => { onSetActiveIndex(idx); if (mode !== 'manual') onSetMode('manual'); }}
                aria-label={`Select motto ${text}`} aria-pressed={isSelected}
                className="font-deva flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left text-sm"
              >
                <span
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                  style={{ borderColor: isSelected ? 'var(--oled-accent)' : 'var(--oled-hover-border)', backgroundColor: isSelected ? 'var(--oled-accent)' : 'transparent', color: 'var(--oled-btn-text)' }}
                >
                  {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />}
                </span>
                <span className={`truncate ${isSelected ? 'heading-ink font-semibold' : ''}`}>{text}</span>
              </button>
              <ActionTooltip label="Remove motto" disabled={mottos.length <= 1}>
                <button
                  type="button" onClick={() => onRemove(idx)} disabled={mottos.length <= 1}
                  aria-label={`Remove motto ${text}`}
                  className="button button--ghost button--icon disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
                </button>
              </ActionTooltip>
            </li>
          );
        })}
      </ul>

      <GitaShlokaPicker existingMottos={mottos} onAddMotto={onAdd} />
    </div>
  );
}

