/**
 * Settings card for date display preset, always-on navbar clock toggle,
 * and 12h / 24h clock format selection.
 */

import { Calendar, Clock } from 'lucide-react';
import { DATE_FORMAT_PRESETS, formatDisplayDate, formatDisplayTime } from '../core/dateFormat';
import type { DateFormatPreset } from '../core/types';

interface DateTimeSettingsCardProps {
  readonly dateFormatPreset: DateFormatPreset;
  readonly showNavClock: boolean;
  readonly clock24h: boolean;
  readonly onSetDateFormatPreset: (preset: DateFormatPreset) => void;
  readonly onSetShowNavClock: (show: boolean) => void;
  readonly onSetClock24h: (use24h: boolean) => void;
}

export function DateTimeSettingsCard({
  dateFormatPreset,
  showNavClock,
  clock24h,
  onSetDateFormatPreset,
  onSetShowNavClock,
  onSetClock24h,
}: DateTimeSettingsCardProps) {
  const now = new Date();

  return (
    <div className="card space-y-4">
      <div className="flex items-center gap-2">
        <Calendar className="accent-blue h-4 w-4" aria-hidden="true" />
        <h3 className="text-base font-semibold">Date &amp; Time</h3>
      </div>

      {/* Date Format Preset Selector */}
      <div>
        <span className="mb-2 block text-xs font-semibold uppercase tracking-wider">Date Format</span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DATE_FORMAT_PRESETS.map((preset) => {
            const active = dateFormatPreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSetDateFormatPreset(preset.id)}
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

      {/* Navbar Clock Preferences */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4" style={{ borderColor: 'var(--oled-border)' }}>
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
          <input
            type="checkbox"
            checked={showNavClock}
            onChange={(e) => onSetShowNavClock(e.target.checked)}
            className="oled-checkbox"
          />
          <span className="heading-ink inline-flex items-center gap-1.5">
            <Clock className="accent-main h-4 w-4" aria-hidden="true" />
            Always show time in navbar
          </span>
        </label>

        <div className="flex items-center gap-2" role="group" aria-label="Clock format">
          <button
            type="button"
            onClick={() => onSetClock24h(false)}
            aria-pressed={!clock24h}
            className={`px-3 py-1 text-xs ${!clock24h ? 'button px-3 py-1' : 'button button--ghost px-3 py-1'}`}
          >
            12h ({formatDisplayTime(now, false)})
          </button>
          <button
            type="button"
            onClick={() => onSetClock24h(true)}
            aria-pressed={clock24h}
            className={`px-3 py-1 text-xs ${clock24h ? 'button px-3 py-1' : 'button button--ghost px-3 py-1'}`}
          >
            24h ({formatDisplayTime(now, true)})
          </button>
        </div>
      </div>
    </div>
  );
}

