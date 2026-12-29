/**
 * Dedicated modal for Demo Data seeding (Merge/Replace), JSON backup export,
 * clearing tasks, and type-to-confirm Reset All Data (must type "reset my data").
 */

import { useEffect, useState } from 'react';
import { AlertTriangle, Database, Download, RotateCcw } from 'lucide-react';
import { useTrackerStore } from '../../store';
import { buildSyncSnapshot, downloadSnapshotJson } from '../../sync/snapshot';
import { DemoDataCard } from '../DemoDataCard';
import { SettingsModalShell } from './SettingsModalShell';

interface DataResetModalProps {
  readonly isOpen: boolean;
  readonly mode: 'data' | 'danger';
  readonly onClose: () => void;
}

const CONFIRM_PHRASE = 'reset my data';

export function DataResetModal({ isOpen, mode, onClose }: DataResetModalProps) {
  const { tasks, loadDemoData, clearAllTasks, resetTracker, showToast } = useTrackerStore();
  const [resetInput, setResetInput] = useState('');

  useEffect(() => {
    if (isOpen) setResetInput('');
  }, [isOpen]);

  const canReset = resetInput.trim().toLowerCase() === CONFIRM_PHRASE;
  const isDanger = mode === 'danger';

  const handleExport = () => {
    downloadSnapshotJson(buildSyncSnapshot(useTrackerStore.getState()), 'kd-tracker-backup');
    showToast('Local backup JSON downloaded', { tone: 'success' });
  };

  const handleReset = () => {
    if (!canReset) return;
    resetTracker();
    setResetInput('');
    onClose();
  };

  return (
    <SettingsModalShell
      isOpen={isOpen}
      onClose={onClose}
      danger={isDanger}
      title={isDanger ? 'Danger Zone — Reset Data' : 'Demo & Backup Data'}
      subtitle={
        isDanger
          ? 'Permanently wipe local tasks, categories, recycle bin, and preferences.'
          : 'Seed demo playlists, export a local JSON snapshot, or reset data.'
      }
      icon={
        isDanger
          ? <AlertTriangle className="h-5 w-5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
          : <Database className="accent-purple h-5 w-5" aria-hidden="true" />
      }
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={handleExport} className="button button--ghost text-xs">
            <Download className="accent-blue h-3.5 w-3.5" aria-hidden="true" />
            <span>Download Local Backup JSON</span>
          </button>
          <button type="button" onClick={onClose} className="button button--ghost text-xs">
            {isDanger ? 'Cancel' : 'Done'}
          </button>
        </div>
      }
    >
      {!isDanger && (
        <DemoDataCard embedded taskCount={tasks.length} onLoadDemo={loadDemoData} onClearAllTasks={clearAllTasks} />
      )}

      {/* Destructive Type-to-Confirm Reset Block */}
      <div
        className="space-y-3 rounded-lg border p-4"
        style={{
          borderColor: 'color-mix(in srgb, var(--oled-danger) 40%, var(--oled-border))',
          backgroundColor: 'color-mix(in srgb, var(--oled-danger) 6%, var(--oled-surface))',
        }}
      >
        <div className="flex items-center gap-2">
          <RotateCcw className="h-4 w-4 shrink-0" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
          <h3 className="text-sm font-semibold" style={{ color: 'var(--oled-danger)' }}>Reset All Data</h3>
        </div>
        <p className="text-xs opacity-85">
          Clears all <strong>{tasks.length}</strong> local tasks, the recycle bin, custom categories, and preferences. Download a backup JSON first if you need a recovery copy.
        </p>
        <div className="space-y-2 pt-1">
          <label htmlFor="reset-confirm-phrase" className="block text-xs font-medium">
            Type <code className="code rounded px-1.5 py-0.5 font-semibold" style={{ color: 'var(--oled-danger)' }}>{CONFIRM_PHRASE}</code> to confirm:
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <input
              id="reset-confirm-phrase"
              value={resetInput}
              onChange={(e) => setResetInput(e.target.value)}
              placeholder={CONFIRM_PHRASE}
              autoComplete="off"
              className="input code min-w-[200px] flex-1 text-xs"
              style={{ borderColor: canReset ? 'var(--oled-danger)' : undefined }}
            />
            <button
              type="button"
              disabled={!canReset}
              onClick={handleReset}
              className="button text-xs disabled:cursor-not-allowed disabled:opacity-40"
              style={{ backgroundColor: 'var(--oled-danger)', color: '#000000', boxShadow: 'none' }}
            >
              Reset Everything
            </button>
          </div>
        </div>
      </div>
    </SettingsModalShell>
  );
}
