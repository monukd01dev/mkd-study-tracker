/**
 * Pure demo/test data generator relative to referenceDate so the 12-month heatmap,
 * streaks, insights, overdue warnings, upcoming queue, and revision debt stay alive.
 */

import { DEFAULT_HEADER_MOTTO } from '../core/defaults';
import { GITA_SHLOKAS } from '../core/gitaShlokas';
import { buildDemoChecklists, buildDemoSectionedTask } from './seedChecklists';
import { buildSeedBooks } from './seedReadingData';
import type { Checklist } from '../checklists/types';
import type { Category, ResourceLink, ScheduleType, Subtask, TaskItem, TaskPriority } from '../core/types';

const pad2 = (n: number): string => String(n).padStart(2, '0');
const dateAtOffset = (ref: Date, deltaDays: number): Date => {
  const d = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate(), 10, 30, 0, 0);
  d.setDate(d.getDate() + deltaDays);
  return d;
};
const dayKey = (ref: Date, deltaDays: number): string => {
  const d = dateAtOffset(ref, deltaDays);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};
const isoAt = (ref: Date, deltaDays: number): string => dateAtOffset(ref, deltaDays).toISOString();

const mkRes = (id: string, label: string, url: string, type: ResourceLink['type'] = 'docs'): ResourceLink => ({ id, label, url, type });

const mkSub = (
  ref: Date, id: string, title: string, estimatedMinutes: number,
  opts: { doneOffset?: number; rev?: boolean; revCount?: number; url?: string; sessionMinutes?: number } = {},
): Subtask => {
  const completed = opts.doneOffset !== undefined;
  const doneIso = completed ? isoAt(ref, opts.doneOffset!) : null;
  return {
    id, title, estimatedMinutes, completed, completedAt: doneIso,
    ...(opts.sessionMinutes !== undefined ? { sessionMinutes: opts.sessionMinutes } : {}),
    needsRevision: Boolean(opts.rev),
    ...(opts.rev ? { revisedAt: isoAt(ref, -1) } : {}),
    ...(opts.revCount !== undefined ? { revisionCount: opts.revCount } : opts.rev ? { revisionCount: 1 } : {}),
    ...(opts.url ? { url: opts.url } : {}),
  };
};

const mkTask = (
  ref: Date, id: string, title: string, categoryId: string, category: string,
  priority: TaskPriority, scheduleType: ScheduleType, subtasks: Subtask[],
  opts: { profileId?: string; start?: number; end?: number; rev?: boolean; revCount?: number; resources?: ResourceLink[]; desc?: string; estHrs?: number } = {},
): TaskItem => {
  const allDone = subtasks.length > 0 && subtasks.every((s) => s.completed);
  const latestDone = allDone ? subtasks.reduce<string | null>((acc, s) => (!acc || (s.completedAt && s.completedAt > acc) ? s.completedAt : acc), null) : null;
  return {
    id, title, description: opts.desc ?? '', category, categoryId, profileId: opts.profileId ?? 'gate', priority, scheduleType,
    ...(opts.start !== undefined ? { startDate: dayKey(ref, opts.start) } : {}),
    ...(opts.end !== undefined ? { targetEndDate: dayKey(ref, opts.end) } : {}),
    estimatedHours: opts.estHrs ?? Math.round((subtasks.reduce((sum, s) => sum + s.estimatedMinutes, 0) / 60) * 100) / 100,
    completed: allDone, completedAt: latestDone,
    needsRevision: Boolean(opts.rev), revisedAt: opts.rev ? isoAt(ref, -1) : null,
    revisionCount: opts.revCount ?? (opts.rev ? 1 : 0),
    tags: [categoryId, scheduleType], resources: opts.resources ?? [], subtasks,
    createdAt: isoAt(ref, -30), updatedAt: isoAt(ref, 0),
  };
};

/** Generate historical completed subtasks spanning ~355 days for heatmap levels 0–4. */
function buildHistorySubs(ref: Date, prefix: string, pairs: readonly [number, number][]): Subtask[] {
  return pairs.map(([offset, mins], i) => mkSub(ref, `${prefix}_${i}`, `Logged session ${i + 1}`, mins, { doneOffset: offset, sessionMinutes: mins }));
}

export function buildDemoTrackerSeed(referenceDate: Date = new Date()): {
  categories: Category[]; tasks: TaskItem[]; checklists: Checklist[]; headerMottos: string[];
} {
  const categories: Category[] = [
    { id: 'frontend', name: 'Frontend', color: '#0080FF', mode: 'study' },
    { id: 'backend', name: 'Backend & APIs', color: '#39FF14', mode: 'study' },
    { id: 'dsa', name: 'DSA & Revision', color: '#FFD700', mode: 'study', isDefault: true },
    { id: 'weekend-builds', name: 'Weekend Builds', color: '#BF00FF', mode: 'study' },
    { id: 'reading', name: 'Reading', color: '#22D3EE', mode: 'study', isDefault: true },
  ];

  // Spread historical sessions across ~355 days (including a 10-day past streak & varied intensity).
  const archiveA = buildHistorySubs(referenceDate, 'demo_ha', [
    [-350, 25], [-342, 65], [-330, 95], [-318, 40], [-305, 130], [-290, 50], [-276, 80], [-260, 20],
    [-245, 110], [-230, 55], [-215, 70], [-200, 35], [-185, 125], [-170, 45], [-155, 90], [-140, 25],
  ]);
  const archiveB = buildHistorySubs(referenceDate, 'demo_hb', [
    [-125, 60], [-112, 85], [-104, 30], [-103, 75], [-102, 120], [-101, 50], [-100, 95],
    [-99, 60], [-98, 45], [-97, 130], [-96, 70], [-95, 40], [-82, 55], [-68, 95], [-52, 35], [-38, 115], [-24, 65],
  ]);
  const archiveC = buildHistorySubs(referenceDate, 'demo_hc', [
    [-19, 45], [-15, 90], [-11, 25], [-8, 70], [-5, 50], [-4, 80], [-3, 125], [-2, 60], [-1, 45],
  ]);

  const tasks: TaskItem[] = [
    buildDemoSectionedTask(isoAt(referenceDate, 0), dayKey(referenceDate, -5), dayKey(referenceDate, 7)),
    mkTask(referenceDate, 'demo_overdue_auth', 'OAuth2 & Refresh Token Security Fix', 'backend', 'backend', 'urgent', 'weekday', [
      mkSub(referenceDate, 'demo_oa1', 'Token rotation flow audit', 45, { doneOffset: -2, url: 'https://oauth.net/2/' }),
      mkSub(referenceDate, 'demo_oa2', 'Implement HTTP-only cookie renewal and CSRF double-submit guard checks across edge routes', 75, { rev: true, revCount: 3, url: 'https://owasp.org' }),
      mkSub(referenceDate, 'demo_oa3', 'Write integration tests for expiry edge cases', 45),
    ], { start: -10, end: -3, rev: true, revCount: 2, resources: [mkRes('demo_r1', 'OAuth 2.0 Spec', 'https://oauth.net/2/')] }),

    // Active weekday tasks with long titles & revision flags
    mkTask(referenceDate, 'demo_react_perf', 'React 19 Rendering & Performance Playlist', 'frontend', 'frontend', 'high', 'weekday', [
      mkSub(referenceDate, 'demo_rp1', 'Deep dive into React 19 concurrent transitions, Suspense boundaries, and selective hydration edge cases', 75, { doneOffset: 0, sessionMinutes: 80, url: 'https://react.dev/reference/react/useTransition' }),
      mkSub(referenceDate, 'demo_rp2', 'Profiler flamegraphs & commit timing', 45, { doneOffset: -1, rev: true, revCount: 2, url: 'https://react.dev' }),
      mkSub(referenceDate, 'demo_rp3', 'Virtualization & memoization tradeoffs', 60, { rev: true, revCount: 1 }),
      mkSub(referenceDate, 'demo_rp4', 'Build benchmark dashboard fixture', 90),
    ], { start: -6, end: 5, resources: [mkRes('demo_r2', 'React Docs', 'https://react.dev'), mkRes('demo_r3', 'Perf Guide', 'https://web.dev/learn/performance', 'article')] }),

    mkTask(referenceDate, 'demo_dsa_graphs', 'Graph Algorithms & DP Revision Pack', 'dsa', 'dsa', 'high', 'weekday', [
      mkSub(referenceDate, 'demo_dg1', 'Dijkstra & Bellman-Ford shortest paths', 60, { doneOffset: -3, rev: true, revCount: 4 }),
      mkSub(referenceDate, 'demo_dg2', 'Topological sort & cycle detection', 45, { doneOffset: 0, sessionMinutes: 45 }),
      mkSub(referenceDate, 'demo_dg3', 'Bitmask DP on small subsets with memoized state compression walkthrough', 90, { rev: true, revCount: 2 }),
    ], { start: -12, end: 8, rev: true, revCount: 4, resources: [mkRes('demo_r4', 'CP Algorithms', 'https://cp-algorithms.com', 'docs')] }),

    // Active weekend build task
    mkTask(referenceDate, 'demo_cli_builder', 'Build Local Markdown Note CLI', 'weekend-builds', 'weekend-builds', 'medium', 'weekend', [
      mkSub(referenceDate, 'demo_cb1', 'Scaffold argument parser & commands', 45, { doneOffset: -2 }),
      mkSub(referenceDate, 'demo_cb2', 'Frontmatter search index with fuzzy tags', 75, { rev: true, revCount: 1 }),
      mkSub(referenceDate, 'demo_cb3', 'Publish binary & README demo GIF', 45),
    ], { start: -5, end: 10, resources: [mkRes('demo_r5', 'Node Docs', 'https://nodejs.org/docs/latest/api/', 'docs')] }),

    // Active anytime reading task
    mkTask(referenceDate, 'demo_ddia_reading', 'Designing Data-Intensive Applications', 'reading', 'reading', 'low', 'anytime', [
      mkSub(referenceDate, 'demo_dd1', 'Ch 5: Replication lag & leaderless reads', 50, { doneOffset: -1 }),
      mkSub(referenceDate, 'demo_dd2', 'Ch 7: Transactions & snapshot isolation anomalies', 75, { rev: true, revCount: 2 }),
      mkSub(referenceDate, 'demo_dd3', 'Ch 9: Consensus & linearizability notes', 60),
    ], { start: -14, end: 20, resources: [mkRes('demo_r6', 'Book Notes', 'https://dataintensive.net', 'article')] }),

    // Upcoming scheduled tasks
    mkTask(referenceDate, 'demo_pg_indexing', 'PostgreSQL Indexing & Query Tuning', 'backend', 'backend', 'medium', 'weekday', [
      mkSub(referenceDate, 'demo_pg1', 'B-Tree vs GIN vs GiST internals', 60),
      mkSub(referenceDate, 'demo_pg2', 'EXPLAIN ANALYZE real workload labs', 90),
    ], { start: 3, end: 14, resources: [mkRes('demo_r7', 'Postgres Docs', 'https://www.postgresql.org/docs/current/indexes.html')] }),

    mkTask(referenceDate, 'demo_svg_lab', 'Interactive SVG Shader & Motion Lab', 'weekend-builds', 'weekend-builds', 'low', 'weekend', [
      mkSub(referenceDate, 'demo_sv1', 'Keyframe path morphing prototypes', 60),
      mkSub(referenceDate, 'demo_sv2', 'Reduced-motion accessible fallbacks', 45),
    ], { start: 6, end: 22 }),

    mkTask(referenceDate, 'demo_ts_patterns', 'TypeScript Advanced Type Gymnastics', 'frontend', 'frontend', 'medium', 'anytime', [
      mkSub(referenceDate, 'demo_ts1', 'Distributive conditional types & infer', 45),
      mkSub(referenceDate, 'demo_ts2', 'Template literal API route validation', 60),
    ], { start: 4, end: 18 }),

    // Govt Exams study tasks
    mkTask(referenceDate, 'demo_govt_quant', 'Quantitative Aptitude & DI Mastery', 'dsa', 'dsa', 'high', 'weekday', [
      mkSub(referenceDate, 'demo_gq1', 'Percentages, Ratios & Profit/Loss drills', 45, { doneOffset: -1, sessionMinutes: 50 }),
      mkSub(referenceDate, 'demo_gq2', 'Time, Speed, Distance & Boat problems', 60, { rev: true, revCount: 2 }),
      mkSub(referenceDate, 'demo_gq3', 'Data Interpretation timed mock set', 45),
    ], { profileId: 'govt', start: -7, end: 6, rev: true, revCount: 1 }),

    mkTask(referenceDate, 'demo_govt_gs', 'Indian Polity & Modern History Notes', 'reading', 'reading', 'medium', 'weekend', [
      mkSub(referenceDate, 'demo_gs1', 'Fundamental Rights & Directive Principles', 45, { doneOffset: -2 }),
      mkSub(referenceDate, 'demo_gs2', 'Constitutional Amendments quick sheet', 35, { rev: true, revCount: 1 }),
      mkSub(referenceDate, 'demo_gs3', '1857–1947 timeline revision', 60),
    ], { profileId: 'govt', start: -4, end: 12 }),

    mkTask(referenceDate, 'demo_govt_mock', 'Full-Length Tier-1 Mock Test Series', 'backend', 'backend', 'urgent', 'weekend', [
      mkSub(referenceDate, 'demo_gm1', 'Mock Test #14 + error log review', 90, { doneOffset: 0, sessionMinutes: 90 }),
      mkSub(referenceDate, 'demo_gm2', 'Mock Test #15 timed run', 60),
    ], { profileId: 'govt', start: -2, end: 4 }),

    // Completed tasks (auto-appended last; seed 12-month GitHub heatmap)
    mkTask(referenceDate, 'demo_done_css', 'CSS Grid & Container Queries Mastery', 'frontend', 'frontend', 'medium', 'anytime', archiveC, { start: -20, end: -1, desc: 'Completed visual layout sprint.' }),
    mkTask(referenceDate, 'demo_done_api', 'REST & Rate Limiting Foundations', 'backend', 'backend', 'high', 'weekday', archiveB, { start: -130, end: -24, desc: 'Historical backend foundation logs.' }),
    mkTask(referenceDate, 'demo_done_dsa', 'Core DSA Annual Practice Archive', 'dsa', 'dsa', 'medium', 'anytime', archiveA, { start: -355, end: -140, desc: 'Completed yearly study history.' }),
    ...buildSeedBooks(referenceDate),
  ];

  const headerMottos = [
    DEFAULT_HEADER_MOTTO,
    GITA_SHLOKAS[0].devanagari,
    GITA_SHLOKAS[1].devanagari,
    GITA_SHLOKAS[4].devanagari,
  ];

  return { categories, tasks, checklists: buildDemoChecklists(isoAt(referenceDate, 0)), headerMottos };
}

