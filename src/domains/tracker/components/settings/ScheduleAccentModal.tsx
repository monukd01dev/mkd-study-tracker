/**
 * Focused Schedule & Accent settings modal (split cleanly from Date & Time).
 * Controls Theme, Schedule View Mode, 2-step delete, Accent Color, Duration & Landing View.
 */

import { useState } from 'react';
import { Coffee, Contrast, Moon, Palette, Sun } from 'lucide-react';
import { useTheme, type ThemeMode } from '../../../../hooks/useTheme';
import type { AppView, ScheduleMode, TimeFormat } from '../../core/types';
import { useTrackerStore } from '../../state/store';
import { AccentPickerBlock } from './AccentPickerBlock';
import { SettingsModalShell } from './SettingsModalShell';

interface ScheduleAccentModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const COPY = Object.freeze({
  title: 'Schedule & Accent',
  subtitle: 'Theme, weekday/weekend focus, delete safety, accent hue, duration & landing view.',
  themeLabel: 'Theme',
  themeAria: 'Color theme',
  scheduleLabel: 'Schedule View Mode',
  twoStep: '2-step delete verification',
  twoStepHint: '(confirm twice before deleting)',
  durationLabel: 'Duration Format',
  landingLabel: 'Default Landing View',
});

const SCHEDULE_OPTIONS: readonly { id: ScheduleMode; label: string }[] = [
  { id: 'auto', label: 'Auto (Weekday/Weekend)' },
  { id: 'weekday', label: 'Weekday Only' },
  { id: 'weekend', label: 'Weekend Only' },
  { id: 'all', label: 'All Tasks' },
];

const THEME_OPTIONS: readonly { id: ThemeMode; label: string; Icon: typeof Moon }[] = [
  { id: 'dark', label: 'Dark', Icon: Moon }, { id: 'light', label: 'Light', Icon: Sun },
  { id: 'warm', label: 'Warm Paper', Icon: Coffee }, { id: 'oled', label: 'Pure OLED', Icon: Contrast },
];

export function ScheduleAccentModal({ isOpen, onClose }: ScheduleAccentModalProps) {
  const {
    neonAccent, scheduleMode, defaultView, timeFormat, requireTwoStepDelete,
    setNeonAccent, setScheduleMode, setDefaultView, setTimeFormat, setRequireTwoStepDelete,
  } = useTrackerStore();
  const { theme, setTheme } = useTheme();
  const [customHex, setCustomHex] = useState(neonAccent);

  return (
    <SettingsModalShell
      isOpen={isOpen}
      onClose={onClose}
      title={COPY.title}
      subtitle={COPY.subtitle}
      icon={<Palette className="accent-main h-5 w-5" aria-hidden="true" />}
    >
      <div className="space-y-2.5 border-b pb-4" style={BORDER}>
        <span className="block text-xs font-semibold uppercase tracking-wider">{COPY.themeLabel}</span>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label={COPY.themeAria}>
          {THEME_OPTIONS.map(({ id, label, Icon }) => (
            <button key={id} type="button" onClick={() => setTheme(id)} aria-pressed={theme === id} className={`text-xs ${theme === id ? 'button' : 'button button--ghost'}`}>
              <Icon className="h-3.5 w-3.5" aria-hidden="true" /><span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <span className="block text-xs font-semibold uppercase tracking-wider">{COPY.scheduleLabel}</span>
        <div className="flex flex-wrap gap-2">
          {SCHEDULE_OPTIONS.map((opt) => (
            <button key={opt.id} type="button" onClick={() => setScheduleMode(opt.id)} aria-pressed={scheduleMode === opt.id} className={`text-xs ${scheduleMode === opt.id ? 'button' : 'button button--ghost'}`}>
              {opt.label}
            </button>
          ))}
        </div>
        <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-xs font-medium">
          <input type="checkbox" checked={requireTwoStepDelete} onChange={(e) => setRequireTwoStepDelete(e.target.checked)} className="oled-checkbox" />
          <span className="heading-ink">{COPY.twoStep} <span className="font-normal opacity-75">{COPY.twoStepHint}</span></span>
        </label>
      </div>

      <AccentPickerBlock
        neonAccent={neonAccent}
        customHex={customHex}
        onSelectHex={(hex) => { setNeonAccent(hex); setCustomHex(hex); }}
        onCustomHexChange={(raw) => { setCustomHex(raw); if (/^#[0-9a-fA-F]{6}$/.test(raw.trim())) setNeonAccent(raw); }}
      />

      <div className="grid grid-cols-1 gap-4 border-t pt-4 sm:grid-cols-2" style={BORDER}>
        <div>
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider">{COPY.durationLabel}</span>
          <div className="flex gap-2">
            {(['base60', 'decimal'] as const).map((fmt: TimeFormat) => (
              <button key={fmt} type="button" onClick={() => setTimeFormat(fmt)} aria-pressed={timeFormat === fmt} className={`flex-1 text-xs ${timeFormat === fmt ? 'button' : 'button button--ghost'}`}>
                {fmt === 'base60' ? 'Base-60 (1h 15m)' : 'Decimal (1.25h)'}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider">{COPY.landingLabel}</span>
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
