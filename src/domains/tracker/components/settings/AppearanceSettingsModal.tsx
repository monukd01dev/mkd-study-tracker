/**
 * Modal combining Date & Time presets, Schedule mode, 2-step delete safety,
 * primary neon accent picker, duration formatting, and default landing view.
 */

import { useState } from 'react';
import { Calendar, Clock, Palette, SlidersHorizontal } from 'lucide-react';
import { DATE_FORMAT_PRESETS, formatDisplayDate, formatDisplayTime } from '../../dateFormat';
import { NEON_PRESETS } from '../../defaults';
import { useTrackerStore } from '../../store';
import type { AppView, ScheduleMode, TimeFormat } from '../../types';
import { SettingsModalShell } from './SettingsModalShell';

interface AppearanceSettingsModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const SCHEDULE_OPTIONS: readonly { id: ScheduleMode; label: string }[] = [
  { id: 'auto', label: 'Auto (Weekday/Weekend)' },
  { id: 'weekday', label: 'Weekday Only' },
  { id: 'weekend', label: 'Weekend Only' },
  { id: 'all', label: 'All Tasks' },
];

export function AppearanceSettingsModal({ isOpen, onClose }: AppearanceSettingsModalProps) {
  const {
    neonAccent, scheduleMode, defaultView, timeFormat,
    dateFormatPreset, showNavClock, clock24h, requireTwoStepDelete,
    setNeonAccent, setScheduleMode, setDefaultView, setTimeFormat,
    setDateFormatPreset, setShowNavClock, setClock24h, setRequireTwoStepDelete,
  } = useTrackerStore();
  const [customHex, setCustomHex] = useState(neonAccent);
  const now = new Date();

  return (
    <SettingsModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Appearance, Date & Schedule"
      subtitle="Customize date formats, live clock, schedule filter, neon accent, and defaults."
      icon={<SlidersHorizontal className="accent-main h-5 w-5" aria-hidden="true" />}
    >
      {/* Date & Time */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Calendar className="accent-blue h-4 w-4" aria-hidden="true" />
          <h3 className="text-sm font-semibold">Date &amp; Time</h3>
        </div>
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
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium">
            <input
              type="checkbox"
              checked={showNavClock}
              onChange={(e) => setShowNavClock(e.target.checked)}
              className="oled-checkbox"
            />
            <span className="heading-ink inline-flex items-center gap-1.5">
              <Clock className="accent-main h-3.5 w-3.5" aria-hidden="true" />
              Always show time in navbar
            </span>
          </label>
          <div className="flex items-center gap-2" role="group" aria-label="Clock format">
            <button type="button" onClick={() => setClock24h(false)} aria-pressed={!clock24h} className={`px-3 py-1 text-xs ${!clock24h ? 'button px-3 py-1' : 'button button--ghost px-3 py-1'}`}>
              12h ({formatDisplayTime(now, false)})
            </button>
            <button type="button" onClick={() => setClock24h(true)} aria-pressed={clock24h} className={`px-3 py-1 text-xs ${clock24h ? 'button px-3 py-1' : 'button button--ghost px-3 py-1'}`}>
              24h ({formatDisplayTime(now, true)})
            </button>
          </div>
        </div>
      </div>

      {/* Schedule Mode & Delete Safety */}
      <div className="space-y-3 border-t pt-4" style={BORDER}>
        <span className="block text-xs font-semibold uppercase tracking-wider">Schedule View Mode</span>
        <div className="flex flex-wrap gap-2">
          {SCHEDULE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setScheduleMode(opt.id)}
              aria-pressed={scheduleMode === opt.id}
              className={`text-xs ${scheduleMode === opt.id ? 'button' : 'button button--ghost'}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs font-medium">
          <input type="checkbox" checked={requireTwoStepDelete} onChange={(e) => setRequireTwoStepDelete(e.target.checked)} className="oled-checkbox" />
          <span className="heading-ink">2-step delete verification <span className="font-normal opacity-75">(confirm twice before deleting)</span></span>
        </label>
      </div>

      {/* Primary Neon Accent */}
      <div className="space-y-3 border-t pt-4" style={BORDER}>
        <div className="flex items-center gap-2">
          <Palette className="accent-main h-4 w-4" aria-hidden="true" />
          <h3 className="text-sm font-semibold">Primary Neon Accent</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {NEON_PRESETS.map((p) => (
            <button
              key={p.hex}
              type="button"
              onClick={() => { setNeonAccent(p.hex); setCustomHex(p.hex); }}
              aria-pressed={neonAccent.toUpperCase() === p.hex}
              className="button button--ghost px-3 py-1.5 text-xs"
              style={neonAccent.toUpperCase() === p.hex ? { borderColor: p.hex } : undefined}
            >
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: p.hex }} aria-hidden="true" />
              <span>{p.label}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="color"
            value={neonAccent}
            aria-label="Pick custom neon accent color"
            onChange={(e) => { setNeonAccent(e.target.value); setCustomHex(e.target.value.toUpperCase()); }}
            className="h-9 w-12 cursor-pointer rounded border bg-transparent p-0.5"
            style={BORDER}
          />
          <input
            value={customHex}
            aria-label="Custom accent hex code"
            placeholder="#39FF14"
            onChange={(e) => { setCustomHex(e.target.value); if (/^#[0-9a-fA-F]{6}$/.test(e.target.value.trim())) setNeonAccent(e.target.value); }}
            className="input code w-36 text-sm"
          />
        </div>
      </div>

      {/* Duration Format & Default Landing View */}
      <div className="grid grid-cols-1 gap-4 border-t pt-4 sm:grid-cols-2" style={BORDER}>
        <div>
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider">Duration Format</span>
          <div className="flex gap-2">
            {(['base60', 'decimal'] as const).map((fmt: TimeFormat) => (
              <button key={fmt} type="button" onClick={() => setTimeFormat(fmt)} aria-pressed={timeFormat === fmt} className={`flex-1 text-xs ${timeFormat === fmt ? 'button' : 'button button--ghost'}`}>
                {fmt === 'base60' ? 'Base-60 (1h 15m)' : 'Decimal (1.25h)'}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider">Default Landing View</span>
          <div className="flex flex-wrap gap-2">
            {(['tasks', 'categories', 'upcoming'] as const).map((v: AppView) => (
              <button key={v} type="button" onClick={() => setDefaultView(v)} aria-pressed={defaultView === v} className={`flex-1 text-xs capitalize ${defaultView === v ? 'button' : 'button button--ghost'}`}>
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>
    </SettingsModalShell>
  );
}
