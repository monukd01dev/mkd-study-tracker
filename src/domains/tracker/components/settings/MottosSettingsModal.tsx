/**
 * Modal for managing header mottos, rotation mode (Manual / Daily / Interval),
 * interval minutes, custom motto additions, and Bhagavad Gita shloka packs.
 */

import { type FormEvent, useState } from 'react';
import { Check, Plus, RotateCcw, ScrollText, Trash2 } from 'lucide-react';
import { ActionTooltip } from '../../../../components/ui/ActionTooltip';
import { DEFAULT_HEADER_MOTTO } from '../../core/defaults';
import { MAX_MOTTO_INTERVAL, MIN_MOTTO_INTERVAL } from '../../core/mottoSelector';
import { useTrackerStore } from '../../state/store';
import type { MottoRotationMode } from '../../core/types';
import { GitaShlokaPicker } from '../GitaShlokaPicker';
import { SettingsModalShell } from './SettingsModalShell';

interface MottosSettingsModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const MODES: readonly { id: MottoRotationMode; label: string }[] = [
  { id: 'manual', label: 'Manual' },
  { id: 'daily', label: 'Daily' },
  { id: 'interval', label: 'Interval' },
];

export function MottosSettingsModal({ isOpen, onClose }: MottosSettingsModalProps) {
  const {
    headerMottos, mottoRotationMode, mottoIntervalMinutes, activeMottoIndex,
    addHeaderMotto, removeHeaderMotto, setMottoRotationMode,
    setMottoIntervalMinutes, setActiveMottoIndex, resetHeaderMottos,
  } = useTrackerStore();
  const [draft, setDraft] = useState('');

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    addHeaderMotto(draft);
    setDraft('');
  };

  return (
    <SettingsModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Header Mottos"
      subtitle="Rotate sacred lines or Bhagavad Gita shlokas across the header bar."
      icon={<ScrollText className="accent-gold h-5 w-5" aria-hidden="true" />}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={resetHeaderMottos} className="button button--ghost px-3 py-1.5 text-xs">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset to {DEFAULT_HEADER_MOTTO}</span>
          </button>
          <button type="button" onClick={onClose} className="button text-xs">Done</button>
        </div>
      }
    >
      {/* Rotation Mode & Interval */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider">Rotation Mode</span>
          <div className="flex flex-wrap gap-2">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMottoRotationMode(m.id)}
                aria-pressed={mottoRotationMode === m.id}
                className={`text-xs ${mottoRotationMode === m.id ? 'button' : 'button button--ghost'}`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
        {mottoRotationMode === 'interval' && (
          <div>
            <label htmlFor="motto-interval-input" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider">
              Interval (min)
            </label>
            <input
              id="motto-interval-input"
              type="number"
              min={MIN_MOTTO_INTERVAL}
              max={MAX_MOTTO_INTERVAL}
              value={mottoIntervalMinutes}
              onChange={(e) => setMottoIntervalMinutes(Number(e.target.value))}
              className="input w-28 text-sm"
            />
          </div>
        )}
      </div>

      {/* Add Custom Motto */}
      <form onSubmit={handleAdd} className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Add a motto or shloka..."
            aria-label="New header motto"
            aria-describedby="motto-length-hint"
            className="input font-deva min-w-[200px] flex-1 py-2 leading-[1.6] text-sm"
          />
          <button type="submit" className="button text-xs">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add</span>
          </button>
        </div>
        <div id="motto-length-hint" className="flex items-center justify-between text-[11px]">
          <span className="text-shy">Tip: &lt;= 70 chars fits cleanly in the header</span>
          {draft.length > 0 && (
            <span className={draft.length > 70 ? 'accent-gold font-medium' : 'text-shy'}>{draft.length}/70</span>
          )}
        </div>
      </form>

      {/* Saved Mottos List */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold uppercase tracking-wider">Saved Mottos ({headerMottos.length})</span>
        <ul className="divide-y rounded-lg border" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
          {headerMottos.map((text, idx) => {
            const isSelected = mottoRotationMode === 'manual' && idx === activeMottoIndex;
            return (
              <li key={`${idx}-${text.slice(0, 12)}`} className="flex items-center justify-between gap-2 px-3 py-2" style={BORDER}>
                <button
                  type="button"
                  onClick={() => { setActiveMottoIndex(idx); if (mottoRotationMode !== 'manual') setMottoRotationMode('manual'); }}
                  aria-label={`Select motto ${text}`}
                  aria-pressed={isSelected}
                  className="font-deva flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left text-sm"
                >
                  <span
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                    style={{
                      borderColor: isSelected ? 'var(--oled-accent)' : 'var(--oled-hover-border)',
                      backgroundColor: isSelected ? 'var(--oled-accent)' : 'transparent',
                      color: 'var(--oled-btn-text)',
                    }}
                  >
                    {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />}
                  </span>
                  <span className={`truncate ${isSelected ? 'heading-ink font-semibold' : ''}`}>{text}</span>
                </button>
                <ActionTooltip label="Remove motto" disabled={headerMottos.length <= 1}>
                  <button
                    type="button"
                    onClick={() => removeHeaderMotto(idx)}
                    disabled={headerMottos.length <= 1}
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
      </div>

      <GitaShlokaPicker existingMottos={headerMottos} onAddMotto={addHeaderMotto} />
    </SettingsModalShell>
  );
}
