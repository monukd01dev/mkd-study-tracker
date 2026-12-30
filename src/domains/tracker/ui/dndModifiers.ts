/**
 * Pure @dnd-kit modifiers enforcing vertical-only dragging inside lists & modals
 * (zero extra package dependency, zero horizontal overflow outside modals).
 */

import type { Modifier } from '@dnd-kit/core';

/** Lock drag translation strictly along the Y axis. */
export const restrictToVerticalAxis: Modifier = ({ transform }) => ({
  ...transform,
  x: 0,
});
