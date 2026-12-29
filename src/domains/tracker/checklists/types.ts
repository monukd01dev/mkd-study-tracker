/**
 * Domain types for profile-isolated Checklists (study mode only).
 * Deliberately free of study-only fields (durations, revision flags, playlists).
 */

import type { TimelineRef } from '../core/types';

export type StudyWorkspaceTab = 'tasks' | 'checklists';

export interface ChecklistItem {
  readonly id: string;
  readonly text: string;
  readonly checked: boolean;
  readonly note?: string;
}

/** Flat 1-level checklist section holding ChecklistItem entries directly. */
export interface ChecklistSection {
  readonly id: string;
  readonly title: string;
  readonly collapsed?: boolean;
  readonly items: readonly ChecklistItem[];
}

export interface Checklist {
  readonly id: string;
  readonly profileId: string;
  readonly title: string;
  readonly tag?: string;
  readonly note?: string;
  readonly sections: readonly ChecklistSection[];
  /** Ungrouped root checklist items. */
  readonly items: readonly ChecklistItem[];
  /** Optional interleaved top-level order of sections and ungrouped items. */
  readonly timelineOrder?: readonly TimelineRef[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export type ChecklistPdfTheme = 'dark' | 'light';
export type ChecklistPdfState = 'current' | 'unchecked';

/** Soft-deleted checklist retained in Recycle Bin with deletion timestamp. */
export interface DeletedChecklist extends Checklist {
  readonly deletedAt: string;
}
