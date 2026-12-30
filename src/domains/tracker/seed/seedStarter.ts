/**
 * Minimal first-run starter seed for brand-new users (empty localStorage):
 * - 1 starter Task
 * - 1 starter Checklist
 * - 1 starter Book (Book Reader profile)
 * Full sample/demo data remains strictly behind "Load Demo Data" in Settings.
 */

import type { Checklist } from '../checklists/types';
import { DEFAULT_HEADER_MOTTO } from '../core/defaults';
import { DEFAULT_PROFILES, getProfileMode, type Profile } from '../core/profiles';
import type { Category, TaskItem } from '../core/types';

export const STARTER_SEED_COPY = Object.freeze({
  taskTitle: 'Welcome to Study Tracker — Try checking off a subtask',
  taskDesc: 'Open this card to inspect subtasks, drag to reorder, or click Edit to customize.',
  subtask1: 'Check off this first subtask',
  subtask2: 'Explore Settings → Demo & Backup Data for sample playlists',
  checklistTitle: 'Quick Start Checklist',
  checklistTag: 'Start',
  checklistNote: 'A minimal starter checklist — edit, share, or export as PDF.',
  checklistItems: Object.freeze([
    'Try checking off an item',
    'Drag this card to reorder your workspace',
    'Open Cloud Sync to stay backed up',
  ]),
  bookTitle: 'Your First Book',
  bookAuthor: 'Author Name',
  bookChapter1: 'Chapter 1: Getting Started',
});

export function buildStarterSeed(
  profiles: readonly Profile[] = DEFAULT_PROFILES,
  referenceDate: Date = new Date(),
): { categories: Category[]; tasks: TaskItem[]; checklists: Checklist[]; headerMottos: string[] } {
  const studyProfileId = profiles.find((p) => getProfileMode(p) === 'study')?.id ?? DEFAULT_PROFILES[0].id;
  const readerProfileId = profiles.find((p) => getProfileMode(p) === 'reader')?.id ?? DEFAULT_PROFILES[2].id;
  const nowIso = referenceDate.toISOString();

  const starterTask: TaskItem = {
    id: 'starter_task_welcome',
    title: STARTER_SEED_COPY.taskTitle,
    description: STARTER_SEED_COPY.taskDesc,
    category: 'General',
    categoryId: 'general',
    profileId: studyProfileId,
    priority: 'medium',
    scheduleType: 'anytime',
    estimatedHours: 0.5,
    completed: false,
    completedAt: null,
    needsRevision: false,
    revisedAt: null,
    revisionCount: 0,
    tags: ['welcome'],
    resources: [],
    subtasks: [
      { id: 'starter_sub_1', title: STARTER_SEED_COPY.subtask1, estimatedMinutes: 10, completed: false, completedAt: null, needsRevision: false },
      { id: 'starter_sub_2', title: STARTER_SEED_COPY.subtask2, estimatedMinutes: 20, completed: false, completedAt: null, needsRevision: false },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const starterBook: TaskItem = {
    id: 'starter_book_welcome',
    title: STARTER_SEED_COPY.bookTitle,
    description: '',
    category: 'Non-Fiction',
    categoryId: 'non-fiction',
    profileId: readerProfileId,
    priority: 'medium',
    scheduleType: 'anytime',
    estimatedHours: 0,
    completed: false,
    completedAt: null,
    needsRevision: false,
    revisedAt: null,
    revisionCount: 0,
    tags: ['reading'],
    resources: [],
    reading: { currentPage: 0, totalPages: 240, author: STARTER_SEED_COPY.bookAuthor, format: 'book', status: 'queued' },
    subtasks: [
      { id: 'starter_ch_1', title: STARTER_SEED_COPY.bookChapter1, estimatedMinutes: 0, completed: false, completedAt: null, needsRevision: false },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const starterChecklist: Checklist = {
    id: 'starter_chk_welcome',
    profileId: studyProfileId,
    title: STARTER_SEED_COPY.checklistTitle,
    tag: STARTER_SEED_COPY.checklistTag,
    note: STARTER_SEED_COPY.checklistNote,
    sections: [],
    items: STARTER_SEED_COPY.checklistItems.map((text, idx) => ({ id: `starter_ci_${idx + 1}`, text, checked: false })),
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  return { categories: [], tasks: [starterTask, starterBook], checklists: [starterChecklist], headerMottos: [DEFAULT_HEADER_MOTTO] };
}
