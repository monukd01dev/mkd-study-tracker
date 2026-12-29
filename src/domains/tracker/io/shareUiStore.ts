/**
 * Lightweight UI store for the global ShareItemModal (avoids prop-drilling across cards/modals).
 */

import { create } from 'zustand';
import type { Checklist } from '../checklists/types';
import type { TaskItem } from '../core/types';

export type ShareTarget =
  | { readonly kind: 'task'; readonly item: TaskItem }
  | { readonly kind: 'book'; readonly item: TaskItem }
  | { readonly kind: 'checklist'; readonly item: Checklist };

interface ShareUiState {
  readonly target: ShareTarget | null;
  openShare: (target: ShareTarget) => void;
  closeShare: () => void;
}

export const useShareUiStore = create<ShareUiState>((set) => ({
  target: null,
  openShare: (target) => set({ target }),
  closeShare: () => set({ target: null }),
}));
