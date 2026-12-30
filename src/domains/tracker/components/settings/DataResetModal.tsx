/**
 * Upgraded Community JSON Import/Export Hub & Danger Zone modal:
 * - Selective Pack Export (Whole App / Book Reader / Single Study Profile)
 * - Drag-and-drop JSON Pack Importer with auto-detection & safe modes
 * - Updated Demo Data Seeder (sections, checklists, instructor, books)
 * - Per-Profile Reset (Progress Only or Clear All)
 * - Type-to-confirm Reset All Data
 */

import { useEffect, useState } from 'react';
import { AlertTriangle, Database, RotateCcw } from 'lucide-react';
import { SAFE_MODE_COPY } from '../../../cloud/config/safeModeCopy';
import { isPersistenceLocked } from '../../../cloud/services/persistenceLock';
import { PackExportPanel } from '../../io/PackExportPanel';
import { PackImportDropzone } from '../../io/PackImportDropzone';
import { ProfileResetCard } from '../../io/ProfileResetCard';
import { useTrackerStore } from '../../state/store';
import { DemoDataCard } from '../DemoDataCard';
import { SettingsModalShell } from './SettingsModalShell';

interface DataResetModalProps {
  readonly isOpen: boolean;
  readonly mode: 'data' | 'danger';
  readonly onClose: () => void;
}

const CONFIRM_PHRASE = 'reset my data';

export function DataResetModal({ isOpen, mode, onClose }: DataResetModalProps) {
  const { tasks, checklists, loadDemoData, clearAllTasks, resetTracker } = useTrackerStore();
  const [resetInput, setResetInput] = useState('');

  useEffect(() => {
    if (isOpen) setResetInput('');
  }, [isOpen]);

  const canReset = resetInput.trim().toLowerCase() === CONFIRM_PHRASE;
  const isDanger = mode === 'danger';

  const handleReset = () => {
    if (isPersistenceLocked()) { useTrackerStore.getState().showToast(SAFE_MODE_COPY.readOnlyBlocked, { tone: 'warning' }); return; }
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
      title={isDanger ? 'Danger Zone — Reset Data' : 'JSON Import/Export Hub & Demo Data'}
      subtitle={
        isDanger
          ? 'Permanently wipe local tasks, books, checklists, categories, bin, and preferences.'
          : 'Export community-shareable packs, drag-and-drop import JSON, seed demo data, or reset a single profile.'
      }
      icon={
        isDanger
          ? <AlertTriangle className="h-5 w-5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
          : <Database className="accent-purple h-5 w-5" aria-hidden="true" />
      }
      footer={
        <div className="flex w-full justify-end">
          <button type="button" onClick={onClose} className="button button--ghost text-xs">
            {isDanger ? 'Cancel' : 'Done'}
          </button>
        </div>
      }
    >
      {!isDanger && (
        <div className="space-y-4">
          <PackExportPanel />
          <PackImportDropzone />
          <DemoDataCard embedded taskCount={tasks.length} onLoadDemo={loadDemoData} onClearAllTasks={clearAllTasks} />
          <ProfileResetCard />
        </div>
      )}

      {isDanger && (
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
            Clears all <strong>{tasks.length}</strong> tasks/books, <strong>{checklists.length}</strong> checklists, the recycle bin, custom categories, and preferences. Export a backup pack first if you need a recovery copy.
          </p>
          <div className="space-y-2 pt-1">
            <label htmlFor="reset-confirm-phrase" className="block text-xs font-medium">
              Type <code className="code rounded px-1.5 py-0.5 font-semibold" style={{ color: 'var(--oled-danger)' }}>{CONFIRM_PHRASE}</code> to confirm:
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="reset-confirm-phrase" value={resetInput} onChange={(e) => setResetInput(e.target.value)}
                placeholder={CONFIRM_PHRASE} autoComplete="off" className="input code min-w-[200px] flex-1 text-xs"
                style={{ borderColor: canReset ? 'var(--oled-danger)' : undefined }}
              />
              <button
                type="button" disabled={!canReset} onClick={handleReset}
                className="button text-xs disabled:cursor-not-allowed disabled:opacity-40"
                style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)', boxShadow: 'none' }}
              >
                Reset Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </SettingsModalShell>
  );
}
