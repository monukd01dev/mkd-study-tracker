/**
 * Focused Date & Time settings modal (split cleanly from Schedule & Accent).
 * Controls date format presets, navbar clock visibility, and 12h / 24h style.
 */

import { Calendar, Clock } from 'lucide-react';
import { DATE_FORMAT_PRESETS, formatDisplayDate, formatDisplayTime } from '../../core/dateFormat';
import { useTrackerStore } from '../../state/store';
import { SettingsModalShell } from './SettingsModalShell';

interface DateTimeSettingsModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

const MODAL_COPY = Object.freeze({
  title: 'Date & Time',
  subtitle: 'Choose your date format, navbar clock visibility, and 12h / 24h display.',
  dateLabel: 'Date Display Format',
  showClock: 'Always show time in navbar',
  clockGroupAria: 'Clock format',
});

export function DateTimeSettingsModal({ isOpen, onClose }: DateTimeSettingsModalProps) {
  const { dateFormatPreset, showNavClock, clock24h, setDateFormatPreset, setShowNavClock, setClock24h } = useTrackerStore();
  const now = new Date();

  return (
    <SettingsModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={MODAL_COPY.title}
      subtitle={MODAL_COPY.subtitle}
      icon={<Calendar className="accent-main h-5 w-5" aria-hidden="true" />}
    >
      <div className="space-y-3">
        <span className="block text-xs font-semibold uppercase tracking-wider">{MODAL_COPY.dateLabel}</span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DATE_FORMAT_PRESETS.map((preset) => {
            const active = dateFormatPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setDateFormatPreset(preset.id)}
                aria-pressed={active}
                className={`justify-between text-xs ${active ? 'button' : 'button button--ghost'}`}
              >
                <span>{formatDisplayDate(now, preset.id)}</span>
                <span className="opacity-70">{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4" style={{ borderColor: 'var(--oled-border)' }}>
        <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium">
          <input type="checkbox" checked={showNavClock} onChange={(e) => setShowNavClock(e.target.checked)} className="oled-checkbox" />
          <span className="heading-ink inline-flex items-center gap-1.5">
            <Clock className="accent-main h-3.5 w-3.5" aria-hidden="true" />
            <span>{MODAL_COPY.showClock}</span>
          </span>
        </label>
        <div className="flex items-center gap-2" role="group" aria-label={MODAL_COPY.clockGroupAria}>
          <button type="button" onClick={() => setClock24h(false)} aria-pressed={!clock24h} className={`px-3 py-1 text-xs ${!clock24h ? 'button' : 'button button--ghost'}`}>
            12h ({formatDisplayTime(now, false)})
          </button>
          <button type="button" onClick={() => setClock24h(true)} aria-pressed={clock24h} className={`px-3 py-1 text-xs ${clock24h ? 'button' : 'button button--ghost'}`}>
            24h ({formatDisplayTime(now, true)})
          </button>
        </div>
      </div>
    </SettingsModalShell>
  );
}
