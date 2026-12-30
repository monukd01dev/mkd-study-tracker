/**
 * Accessible 3-way segmented Sync Mode selector: Local Only | GitHub Gist | Cloud Account.
 * Uses a GPU-accelerated translateX sliding pill compatible with LazyMotion (domAnimation).
 */

import { useReducedMotion } from 'framer-motion';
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
  const reduceMotion = useReducedMotion();
  const activeIndex = Math.max(0, MODE_OPTIONS.findIndex((o) => o.id === value));

  return (
    <div
      role="radiogroup"
      aria-label={CLOUD_SYNC_LABELS.modeGroupAria}
      className="relative grid grid-cols-1 gap-1.5 rounded-xl border p-1 sm:grid-cols-3 sm:gap-0"
      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-mist)' }}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-1 left-1 top-1 hidden w-[calc((100%-0.5rem)/3)] rounded-lg sm:block ${reduceMotion ? '' : 'transition-transform duration-200 ease-out will-change-transform'}`}
        style={{ transform: `translateX(${activeIndex * 100}%)`, backgroundColor: 'var(--accent)' }}
      />
      {MODE_OPTIONS.map(({ id, Icon }) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(id)}
            className={`relative z-10 flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              active ? 'bg-[var(--accent)] sm:bg-transparent' : 'text-shy hover:text-[var(--text-primary)]'
            }`}
            style={active ? { color: 'var(--accent-fg)' } : undefined}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{CLOUD_SYNC_MODES[id].shortLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
