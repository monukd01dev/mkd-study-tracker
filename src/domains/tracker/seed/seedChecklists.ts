/**
 * Demo fixtures for Checklists (with flat 1-level sections) and an interleaved
 * sectioned Study task featuring optional `instructor` metadata.
 */

import type { Checklist } from '../checklists/types';
import type { TaskItem } from '../core/types';

export function buildDemoChecklists(nowIso: string): Checklist[] {
  return [
    {
      id: 'demo_chk_gate_exam',
      profileId: 'gate',
      title: 'GATE Exam Day Checklist',
      tag: 'Important',
      note: 'Carry printed admit card and original government photo ID.',
      sections: [
        {
          id: 'demo_csec_docs',
          title: 'Documents',
          items: [
            { id: 'demo_ci_1', text: 'Printed Admit Card (2 copies)', checked: true },
            { id: 'demo_ci_2', text: 'Original Govt Photo ID', checked: false },
          ],
        },
        {
          id: 'demo_csec_rev',
          title: 'Final Revision',
          items: [
            { id: 'demo_ci_3', text: 'Formulas & OS deadlocks sheet', checked: false },
            { id: 'demo_ci_4', text: 'DBMS normalization quick review', checked: false },
          ],
        },
      ],
      items: [
        { id: 'demo_ci_5', text: 'Water bottle (transparent)', checked: false },
      ],
      timelineOrder: [
        { kind: 'section', id: 'demo_csec_docs' },
        { kind: 'subtask', id: 'demo_ci_5' },
        { kind: 'section', id: 'demo_csec_rev' },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo_chk_govt_docs',
      profileId: 'govt',
      title: 'Tier-1 Document Verification',
      tag: 'Exam',
      note: 'Keep self-attested copies in chronological folder order.',
      sections: [
        {
          id: 'demo_csec_cert',
          title: 'Certificates',
          items: [
            { id: 'demo_gi_1', text: '10th & 12th Marksheet + Passing Cert', checked: false },
            { id: 'demo_gi_2', text: 'Graduation Degree / Provisional', checked: false },
          ],
        },
      ],
      items: [
        { id: 'demo_gi_3', text: '4 Passport-size photos', checked: true },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

/** Rich Study task demonstrating 1-level interleaved sections + instructor metadata. */
export function buildDemoSectionedTask(nowIso: string, startDate: string, targetEndDate: string): TaskItem {
  return {
    id: 'demo_node_mastery',
    title: 'Backend Architecture & Node.js Internals',
    instructor: 'Akshay Saini',
    description: 'Interleaved ungrouped intro, flat 1-level sections, and final revision item.',
    category: 'backend',
    categoryId: 'backend',
    profileId: 'gate',
    priority: 'high',
    scheduleType: 'weekday',
    startDate,
    targetEndDate,
    estimatedHours: 4.5,
    completed: false,
    completedAt: null,
    needsRevision: false,
    revisedAt: null,
    revisionCount: 0,
    tags: ['backend', 'node', 'sections'],
    resources: [{ id: 'demo_nr1', label: 'Node.js Docs', url: 'https://nodejs.org/docs/latest/api/', type: 'docs' }],
    subtasks: [
      { id: 'demo_ns_intro', title: 'Course setup & environment check', estimatedMinutes: 25, completed: true, completedAt: nowIso, needsRevision: false },
      { id: 'demo_ns_final', title: 'Capstone API architecture checklist', estimatedMinutes: 40, completed: false, completedAt: null, needsRevision: false },
    ],
    sections: [
      {
        id: 'demo_nsec_1',
        title: '1. Event Loop & LibUV Internals',
        collapsed: false,
        flagged: false,
        order: 0,
        childrenSections: [],
        subtasks: [
          { id: 'demo_ns_1', title: 'V8 Engine & Garbage Collection basics', estimatedMinutes: 55, completed: true, completedAt: nowIso, needsRevision: false },
          { id: 'demo_ns_2', title: 'Thread pool, microtasks & macrotask queues', estimatedMinutes: 65, completed: false, completedAt: null, needsRevision: true, revisionCount: 1 },
        ],
      },
      {
        id: 'demo_nsec_2',
        title: '2. Streams, Clustering & Scaling',
        collapsed: false,
        flagged: false,
        order: 1,
        childrenSections: [],
        subtasks: [
          { id: 'demo_ns_3', title: 'Backpressure & Transform streams', estimatedMinutes: 45, completed: false, completedAt: null, needsRevision: false },
          { id: 'demo_ns_4', title: 'Cluster module & graceful shutdowns', estimatedMinutes: 40, completed: false, completedAt: null, needsRevision: false },
        ],
      },
    ],
    timelineOrder: [
      { kind: 'subtask', id: 'demo_ns_intro' },
      { kind: 'section', id: 'demo_nsec_1' },
      { kind: 'section', id: 'demo_nsec_2' },
      { kind: 'subtask', id: 'demo_ns_final' },
    ],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}
