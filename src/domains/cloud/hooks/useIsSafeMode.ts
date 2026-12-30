/**
 * Tiny selector hook and toast helper for Read-Only Safe Mode UI locks.
 * Keeps .tsx components free of business logic and direct store coupling.
 */

import { useTrackerStore } from '../../tracker/state/store';
import { SAFE_MODE_COPY } from '../config/safeModeCopy';
import { useSafeModeStore } from '../state/useSafeModeStore';

/** Subscribe strictly to whether in-memory Read-Only Safe Mode is active. */
export const useIsSafeMode = (): boolean => useSafeModeStore((s) => s.isSafeMode);

/** Emit the canonical frozen read-only toast when a blocked action is triggered. */
export function notifySafeModeBlocked(): void {
  useTrackerStore.getState().showToast(SAFE_MODE_COPY.readOnlyBlocked, { tone: 'warning' });
}
