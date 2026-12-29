/**
 * Accessible 3-way segmented Sync Mode selector: Local Only | GitHub Gist | Cloud Account.
 * Uses a smooth sliding layoutId pill indicator honoring prefers-reduced-motion.
 */

import { motion, useReducedMotion } from 'framer-motion';
import { Cloud, HardDrive, Lock } from 'lucide-react';
import { getPillTransition } from '../../auth/config/authMotion';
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
            className={`relative flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
              active ? '' : 'text-shy hover:text-[var(--text-primary)]'
            }`}
            style={active ? { color: 'var(--accent-fg)' } : undefined}
          >
            {active && (
              <motion.span
                layoutId="sync-mode-pill"
                transition={getPillTransition(reduceMotion)}
                aria-hidden="true"
                className="absolute inset-0 rounded-lg"
                style={{ backgroundColor: 'var(--accent)' }}
              />
            )}
            <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="relative z-10">{CLOUD_SYNC_MODES[id].shortLabel}</span>
          </button>
        );
      })}
    </div>
  );
}
