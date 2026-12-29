/**
 * Pure motto rotation selector supporting manual, deterministic daily,
 * and boundary-aligned interval slideshow modes.
 */

import { DEFAULT_HEADER_MOTTO } from './defaults';
import type { MottoRotationMode } from './types';

export const MIN_MOTTO_INTERVAL = 1;
export const MAX_MOTTO_INTERVAL = 1440;

/** Clamp interval rotation minutes safely to [1, 1440]. */
export function clampMottoInterval(minutes: number): number {
  if (!Number.isFinite(minutes)) return 15;
  return Math.min(MAX_MOTTO_INTERVAL, Math.max(MIN_MOTTO_INTERVAL, Math.round(minutes)));
}

/** Deterministic integer bucket from local calendar YYYY-MM-DD (zero timer churn). */
function getLocalDayBucket(nowMs: number): number {
  const d = new Date(nowMs);
  const utcDay = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.floor(utcDay / 86_400_000);
}

/** Resolve the currently displayed header motto string. */
export function resolveActiveMotto(
  mottos: readonly string[],
  mode: MottoRotationMode,
  intervalMinutes: number,
  manualIndex: number,
  nowMs: number = Date.now(),
): string {
  const list = mottos.length > 0 ? mottos : [DEFAULT_HEADER_MOTTO];
  if (list.length === 1) return list[0];

  if (mode === 'manual') {
    const safeIdx = ((Math.trunc(manualIndex) % list.length) + list.length) % list.length;
    return list[safeIdx];
  }

  if (mode === 'daily') {
    return list[getLocalDayBucket(nowMs) % list.length];
  }

  const intervalMs = clampMottoInterval(intervalMinutes) * 60_000;
  return list[Math.floor(nowMs / intervalMs) % list.length];
}

/** Remaining milliseconds until the next exact interval rotation boundary. */
export function msUntilNextMottoTick(intervalMinutes: number, nowMs: number = Date.now()): number {
  const intervalMs = clampMottoInterval(intervalMinutes) * 60_000;
  const elapsed = nowMs % intervalMs;
  return Math.max(1000, intervalMs - elapsed + 20);
}

