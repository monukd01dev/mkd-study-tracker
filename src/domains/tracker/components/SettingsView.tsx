/**
 * Settings page for header mottos, schedule mode, neon accent switching,
 * duration formatting, categories, and JSON snapshot export/reset.
 */

import { useState } from 'react';
import { Download, Palette, RotateCcw, Settings } from 'lucide-react';
import { NEON_PRESETS } from '../defaults';
import { useTrackerStore } from '../store';
import type { AppView, ScheduleMode, TimeFormat, TrackerSnapshot } from '../types';
import { CategorySettingsCard } from './CategorySettingsCard';
import { DateTimeSettingsCard } from './DateTimeSettingsCard';
import { DemoDataCard } from './DemoDataCard';
import { GistSyncSettingsCard } from './GistSyncSettingsCard';
import { MottoSettingsCard } from './MottoSettingsCard';

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const SCHEDULE_OPTIONS: readonly { id: ScheduleMode; label: string }[] = [
  { id: 'auto', label: 'Auto (Weekday/Weekend)' },
  { id: 'weekday', label: 'Weekday Only' },
  { id: 'weekend', label: 'Weekend Only' },
  { id: 'all', label: 'All Tasks' },
];

export function SettingsView() {
  const {
    tasks, categories, neonAccent, headerMottos, mottoRotationMode, mottoIntervalMinutes, activeMottoIndex,
    scheduleMode, defaultView, timeFormat, dateFormatPreset, showNavClock, clock24h, requireTwoStepDelete,
    setNeonAccent, addHeaderMotto, removeHeaderMotto, setMottoRotationMode, setMottoIntervalMinutes,
    setActiveMottoIndex, resetHeaderMottos, setScheduleMode, setDefaultView, setTimeFormat,
    setDateFormatPreset, setShowNavClock, setClock24h, setRequireTwoStepDelete,
    addCategory, updateCategory, removeCategory, loadDemoData, clearAllTasks, resetTracker,
  } = useTrackerStore();

  const [customHex, setCustomHex] = useState(neonAccent);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = () => {
    const snapshot: TrackerSnapshot = { version: 1, exportedAt: new Date().toISOString(), tasks, categories };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kd-tracker-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section aria-label="Tracker settings" className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center gap-2.5">
        <Settings className="accent-main h-5 w-5" aria-hidden="true" />
        <h2 className="text-xl font-semibold">Settings</h2>
      </div>

      <MottoSettingsCard
        mottos={headerMottos} mode={mottoRotationMode} intervalMinutes={mottoIntervalMinutes} activeIndex={activeMottoIndex}
        onAdd={addHeaderMotto} onRemove={removeHeaderMotto} onSetMode={setMottoRotationMode}
        onSetInterval={setMottoIntervalMinutes} onSetActiveIndex={setActiveMottoIndex} onReset={resetHeaderMottos}
      />

      <DateTimeSettingsCard
        dateFormatPreset={dateFormatPreset} showNavClock={showNavClock} clock24h={clock24h}
        onSetDateFormatPreset={setDateFormatPreset} onSetShowNavClock={setShowNavClock} onSetClock24h={setClock24h}
      />

      {/* Schedule View Mode & Delete Safety */}
      <div className="card space-y-4">
        <div>
          <span className="mb-2 block text-xs font-semibold uppercase tracking-wider">Schedule View Mode</span>
          <div className="flex flex-wrap gap-2">
            {SCHEDULE_OPTIONS.map((opt) => (
              <button key={opt.id} type="button" onClick={() => setScheduleMode(opt.id)} aria-pressed={scheduleMode === opt.id} className={`text-xs ${scheduleMode === opt.id ? 'button' : 'button button--ghost'}`}>
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <label className="flex cursor-pointer items-center gap-2.5 border-t pt-4 text-sm font-medium" style={{ borderColor: 'var(--oled-border)' }}>
          <input type="checkbox" checked={requireTwoStepDelete} onChange={(e) => setRequireTwoStepDelete(e.target.checked)} className="oled-checkbox" />
          <span className="heading-ink">2-step delete verification <span className="text-xs font-normal opacity-75">(confirm twice before deleting)</span></span>
        </label>
      </div>

      {/* Primary Neon Accent */}
      <div className="card space-y-4">
        <div className="flex items-center gap-2">
          <Palette className="accent-main h-4 w-4" aria-hidden="true" />
          <h3 className="text-base font-semibold">Primary Neon Accent</h3>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {NEON_PRESETS.map((p) => (
            <button
              key={p.hex} type="button" onClick={() => { setNeonAccent(p.hex); setCustomHex(p.hex); }}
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
            type="color" value={neonAccent} aria-label="Pick custom neon accent color"
            onChange={(e) => { setNeonAccent(e.target.value); setCustomHex(e.target.value.toUpperCase()); }}
            className="h-9 w-12 cursor-pointer rounded border bg-transparent p-0.5" style={BORDER}
          />
          <input
            value={customHex} aria-label="Custom accent hex code" placeholder="#39FF14"
            onChange={(e) => { setCustomHex(e.target.value); if (/^#[0-9a-fA-F]{6}$/.test(e.target.value.trim())) setNeonAccent(e.target.value); }}
            className="input code w-36 text-sm"
          />
        </div>
      </div>

      {/* Duration Format & Default View */}
      <div className="card grid grid-cols-1 gap-4 sm:grid-cols-2">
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

      <CategorySettingsCard categories={categories} tasks={tasks} onAdd={addCategory} onUpdate={updateCategory} onRemove={removeCategory} />

      <GistSyncSettingsCard />

      <DemoDataCard taskCount={tasks.length} onLoadDemo={loadDemoData} onClearAllTasks={clearAllTasks} />

      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">Local Snapshot</h3>
          <p className="text-xs">Export all tasks and categories as JSON, or reset local storage.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleExport} className="button button--ghost text-xs">
            <Download className="accent-blue h-4 w-4" aria-hidden="true" /><span>Export JSON</span>
          </button>
          {confirmReset ? (
            <button type="button" onClick={() => { resetTracker(); setConfirmReset(false); }} className="button text-xs" style={{ backgroundColor: 'var(--oled-danger)', color: '#000000', boxShadow: 'none' }}>
              Confirm Reset
            </button>
          ) : (
            <button type="button" onClick={() => setConfirmReset(true)} className="button button--ghost text-xs">
              <RotateCcw className="h-4 w-4" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /><span>Reset Data</span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
