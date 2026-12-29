/**
 * Per-profile safe reset card allowing users to clear items OR reset progress only
 * for a single chosen profile without touching any other profile.
 */

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useTrackerStore } from '../state/store';

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function ProfileResetCard() {
  const profiles = useTrackerStore((s) => s.profiles);
  const resetSingleProfile = useTrackerStore((s) => s.resetSingleProfile);
  const [selectedId, setSelectedId] = useState(profiles[0]?.id ?? '');
  const [resetMode, setResetMode] = useState<'progress-only' | 'clear'>('progress-only');
  const [confirming, setConfirming] = useState(false);

  const activeProf = profiles.find((p) => p.id === selectedId) ?? profiles[0];

  const handleConfirm = () => {
    if (!activeProf) return;
    resetSingleProfile(activeProf.id, resetMode);
    setConfirming(false);
  };

  return (
    <div className="space-y-3 rounded-lg border p-4" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
      <div className="flex items-center gap-2">
        <RotateCcw className="accent-gold h-4 w-4 shrink-0" aria-hidden="true" />
        <h3 className="text-sm font-semibold">Reset Single Profile</h3>
      </div>
      <p className="text-[11px] opacity-75">Clears items or resets progress for only one profile without affecting any other profile.</p>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <select value={activeProf?.id ?? ''} onChange={(e) => { setSelectedId(e.target.value); setConfirming(false); }} aria-label="Select profile to reset" className="input py-1.5 text-xs">
          {profiles.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.template === 'reading' ? 'Reader' : 'Study'})</option>)}
        </select>
        <select value={resetMode} onChange={(e) => { setResetMode(e.target.value as 'progress-only' | 'clear'); setConfirming(false); }} aria-label="Reset scope" className="input py-1.5 text-xs">
          <option value="progress-only">Reset Progress Only</option>
          <option value="clear">Clear All Items in Profile</option>
        </select>
      </div>

      {confirming ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs" style={{ borderColor: 'var(--oled-danger)', backgroundColor: 'var(--oled-black)' }}>
          <span>{resetMode === 'clear' ? `Clear all items in "${activeProf?.name}"?` : `Reset all progress in "${activeProf?.name}"?`}</span>
          <div className="flex gap-1.5">
            <button type="button" onClick={() => setConfirming(false)} className="button button--ghost px-2.5 py-1 text-xs">Cancel</button>
            <button type="button" onClick={handleConfirm} className="button px-2.5 py-1 text-xs" style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)', boxShadow: 'none' }}>Confirm</button>
          </div>
        </div>
      ) : (
        <div className="flex justify-end">
          <button type="button" disabled={!activeProf} onClick={() => setConfirming(true)} className="button button--ghost text-xs">
            <RotateCcw className="accent-gold h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset {activeProf?.name ?? 'Profile'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
