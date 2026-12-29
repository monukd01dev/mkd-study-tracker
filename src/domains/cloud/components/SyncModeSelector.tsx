/**
 * Accessible 3-way segmented Sync Mode selector: Local Only | GitHub Gist | Cloud Account.
 * Active state uses --accent / --accent-fg for automatic WCAG contrast across all 4 themes.
 */

import { Cloud, HardDrive, Lock } from 'lucide-react';
import { CLOUD_SYNC_LABELS, CLOUD_SYNC_MODES } from '../config/cloudSyncCopy';
import type { SyncMode } from '../state/useCloudSyncStore';

interface SyncModeSelectorProps {
  readonly value: SyncMode;
  readonly onChange: (mode: SyncMode) => void;
}

const MODE_OPTIONS: readonly { id: SyncMode; Icon: typeof HardDrive }[] = [
  { id: 'local', Icon: HardDrive },
  { id: 'gist', Icon: Lock },
  { id: 'firebase', Icon: Cloud },
];

export function SyncModeSelector({ value, onChange }: SyncModeSelectorProps) {
  return (
    <div
      role="radiogroup"
      aria-label={CLOUD_SYNC_LABELS.modeGroupAria}
      className="grid grid-cols-1 gap-1.5 rounded-xl border p-1 sm:grid-cols-3"
      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-mist)' }}
    >
      {MODE_OPTIONS.map(({ id, Icon }) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(id)}
            className={`flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              active ? 'button' : 'text-shy hover:bg-[var(--bg-mist-hover)] hover:text-[var(--text-primary)]'
            }`}
            style={active ? { boxShadow: 'none' } : undefined}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{CLOUD_SYNC_MODES[id].shortLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
