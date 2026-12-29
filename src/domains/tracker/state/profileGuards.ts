/**
 * Pure store-level profile resolution, ownership guards, and toast helpers.
 * Eliminates hardcoded 'gate'/'reading' fallbacks across create/import/edit flows.
 */

import { getProfileMode, type Profile } from '../core/profiles';
import type { AppMode } from '../core/types';

export type ToastTone = 'success' | 'info' | 'warning' | 'error';

export interface ToastNotice {
  readonly id: string;
  readonly message: string;
  readonly profileName?: string;
  readonly mode?: AppMode;
  readonly tone: ToastTone;
}

/**
 * Resolve the target profile ID strictly without silently falling back to GATE:
 * 1. Use `explicitProfileId` if it exists and matches `requiredMode`.
 * 2. Otherwise use the first ID in `activeProfileIds` matching `requiredMode`.
 * 3. Return `null` when no active/explicit profile satisfies `requiredMode`.
 */
export function resolveTargetProfileId(
  profiles: readonly Profile[],
  activeProfileIds: readonly string[],
  explicitProfileId?: string,
  requiredMode?: AppMode,
): string | null {
  const byId = new Map(profiles.map((p) => [p.id, p]));
  const matches = (p: Profile | undefined): p is Profile =>
    Boolean(p && (!requiredMode || getProfileMode(p) === requiredMode));

  if (explicitProfileId) {
    const exp = byId.get(explicitProfileId);
    if (matches(exp)) return exp.id;
    return null;
  }

  for (const activeId of activeProfileIds) {
    const active = byId.get(activeId);
    if (matches(active)) return active.id;
  }
  return null;
}

/** Look up a profile's human-readable name safely. */
export function getProfileName(profiles: readonly Profile[], profileId?: string | null): string {
  if (!profileId) return 'Unknown Profile';
  return profiles.find((p) => p.id === profileId)?.name ?? 'Unknown Profile';
}

/** Build a unique toast notification envelope. */
export function createToast(
  message: string,
  opts: { profileName?: string; mode?: AppMode; tone?: ToastTone } = {},
): ToastNotice {
  return {
    id: `toast_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    message,
    tone: opts.tone ?? 'success',
    ...(opts.profileName ? { profileName: opts.profileName } : {}),
    ...(opts.mode ? { mode: opts.mode } : {}),
  };
}
