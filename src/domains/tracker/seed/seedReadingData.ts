/**
 * Rich Book Reader seed dataset (4 sample books with authors, page progress,
 * formats, statuses, cover gradient presets, chapters, notes, and daily logs).
 */

import type { Subtask, TaskItem } from '../core/types';

const pad2 = (n: number): string => String(n).padStart(2, '0');
const dateAtOffset = (ref: Date, deltaDays: number): Date => {
  const d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate(), 21, 0, 0, 0);
  d.setDate(d.getDate() + deltaDays);
  return d;
};
const keyAt = (ref: Date, deltaDays: number): string => {
  const d = dateAtOffset(ref, deltaDays);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};
const isoAt = (ref: Date, deltaDays: number): string => dateAtOffset(ref, deltaDays).toISOString();

const makeLog = (ref: Date, pairs: readonly [number, number][]): Record<string, number> => {
  const log: Record<string, number> = {};
  for (const [offset, pages] of pairs) log[keyAt(ref, offset)] = pages;
  return log;
};

const mkChapter = (ref: Date, id: string, title: string, doneOffset?: number): Subtask => ({
  id, title, estimatedMinutes: 25, completed: doneOffset !== undefined,
  completedAt: doneOffset !== undefined ? isoAt(ref, doneOffset) : null, needsRevision: false,
});

export function buildSeedBooks(ref: Date = new Date()): TaskItem[] {
  return [
    {
      id: 'seed_book_ddia', title: 'Designing Data-Intensive Applications',
      description: 'Core distributed systems, replication, and consensus principles.',
      category: 'tech', categoryId: 'tech', profileId: 'reading',
      priority: 'high', scheduleType: 'anytime', backgroundPresetId: 'midnight-cobalt',
      startDate: keyAt(ref, -24), targetEndDate: keyAt(ref, 14),
      estimatedHours: 0, completed: false, completedAt: null,
      needsRevision: false, revisedAt: null, revisionCount: 0,
      tags: ['reading', 'systems'], resources: [],
      reading: {
        currentPage: 268, totalPages: 616, author: 'Martin Kleppmann', format: 'book', status: 'reading',
        notes: 'Key insight: linearizability costs latency during partitions; snapshot isolation avoids read skew.',
        dailyLog: makeLog(ref, [[-12, 24], [-9, 32], [-6, 18], [-4, 28], [-2, 35], [-1, 22], [0, 19]]),
      },
      subtasks: [
        mkChapter(ref, 'sb_dd1', 'Part I: Foundations of Data Systems', -18),
        mkChapter(ref, 'sb_dd2', 'Ch 5–6: Replication & Partitioning', -6),
        mkChapter(ref, 'sb_dd3', 'Ch 7: Transactions & Isolation'),
        mkChapter(ref, 'sb_dd4', 'Ch 9: Consistency & Consensus'),
      ],
      createdAt: isoAt(ref, -24), updatedAt: isoAt(ref, 0),
    },
    {
      id: 'seed_book_atomic', title: 'Atomic Habits',
      description: 'Tiny changes, remarkable results — building durable daily study loops.',
      category: 'biographies', categoryId: 'biographies', profileId: 'reading',
      priority: 'medium', scheduleType: 'anytime', backgroundPresetId: 'gilded-dusk',
      startDate: keyAt(ref, -45), targetEndDate: keyAt(ref, -10),
      estimatedHours: 0, completed: true, completedAt: isoAt(ref, -10),
      needsRevision: false, revisedAt: null, revisionCount: 0,
      tags: ['reading', 'habits'], resources: [],
      reading: {
        currentPage: 320, totalPages: 320, author: 'James Clear', format: 'ebook', status: 'finished',
        notes: '"You do not rise to the level of your goals. You fall to the level of your systems."',
        dailyLog: makeLog(ref, [[-30, 42], [-25, 38], [-20, 50], [-15, 45], [-11, 30], [-10, 28]]),
      },
      subtasks: [
        mkChapter(ref, 'sb_ah1', 'The 1st–2nd Laws: Obvious & Attractive', -26),
        mkChapter(ref, 'sb_ah2', 'The 3rd–4th Laws: Easy & Satisfying', -10),
      ],
      createdAt: isoAt(ref, -45), updatedAt: isoAt(ref, -10),
    },
    {
      id: 'seed_book_deepwork', title: 'Deep Work',
      description: 'Rules for focused success in a distracted world.',
      category: 'tech', categoryId: 'tech', profileId: 'reading',
      priority: 'high', scheduleType: 'anytime', backgroundPresetId: 'emerald-carbon',
      startDate: keyAt(ref, -14), targetEndDate: keyAt(ref, 7),
      estimatedHours: 0, completed: false, completedAt: null,
      needsRevision: false, revisedAt: null, revisionCount: 0,
      tags: ['reading', 'focus'], resources: [],
      reading: {
        currentPage: 112, totalPages: 296, author: 'Cal Newport', format: 'audiobook', status: 'reading',
        notes: 'Batch shallow work into a single 30-min evening window.',
        dailyLog: makeLog(ref, [[-8, 20], [-5, 25], [-3, 18], [-1, 15], [0, 14]]),
      },
      subtasks: [
        mkChapter(ref, 'sb_dw1', 'Part 1: The Idea', -7),
        mkChapter(ref, 'sb_dw2', 'Rule #1: Work Deeply'),
        mkChapter(ref, 'sb_dw3', 'Rule #2: Embrace Boredom'),
      ],
      createdAt: isoAt(ref, -14), updatedAt: isoAt(ref, 0),
    },
    {
      id: 'seed_book_gita', title: 'Bhagavad Gita As It Is',
      description: 'Timeless clarity on karma, steadiness of mind, and disciplined effort.',
      category: 'philosophy', categoryId: 'philosophy', profileId: 'reading',
      priority: 'low', scheduleType: 'weekend', backgroundPresetId: 'crimson-noir',
      startDate: keyAt(ref, 3), targetEndDate: keyAt(ref, 60),
      estimatedHours: 0, completed: false, completedAt: null,
      needsRevision: false, revisedAt: null, revisionCount: 0,
      tags: ['reading', 'mindset'], resources: [],
      reading: {
        currentPage: 0, totalPages: 410, author: 'Vyasa', format: 'book', status: 'queued',
        notes: 'Start with Ch. 2 (Sankhya Yoga) & Ch. 6 (Dhyana Yoga).',
      },
      subtasks: [
        mkChapter(ref, 'sb_bg1', 'Chapter 2: Contents of the Gita Summarized'),
        mkChapter(ref, 'sb_bg2', 'Chapter 6: Dhyana-yoga'),
      ],
      createdAt: isoAt(ref, -3), updatedAt: isoAt(ref, -3),
    },
  ];
}
