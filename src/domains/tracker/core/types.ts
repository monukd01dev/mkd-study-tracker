/**
 * Core domain types for the task and playlist tracker.
 * Kept framework-agnostic so schema validation, metrics, and state
 * share a single source of truth.
 */

export type ResourceType = 'video' | 'article' | 'playlist' | 'repo' | 'docs' | 'other';

export interface ResourceLink { readonly id: string; readonly label: string; readonly url: string; readonly type: ResourceType; }

/** Granular actionable unit or single playlist entry inside a task. */
export interface Subtask {
  readonly id: string;
  readonly title: string;
  /** Planned duration normalized in minutes (base-60, >= 0). */
  readonly estimatedMinutes: number;
  /** Optional actual logged duration in minutes (falls back to estimatedMinutes). */
  readonly sessionMinutes?: number;
  readonly completed: boolean;
  /** ISO timestamp when checked off, or null if incomplete. */
  readonly completedAt: string | null;
  readonly needsRevision: boolean;
  /** Cumulative number of times this subtask was flagged for revision. */
  readonly revisionCount?: number;
  readonly revisedAt?: string | null;
  readonly url?: string;
  readonly notes?: string;
}

/** Unified top-level timeline reference allowing free interleaving of sections and ungrouped subtasks. */
export type TimelineRef =
  | { readonly kind: 'section'; readonly id: string }
  | { readonly kind: 'subtask'; readonly id: string };

/** Flat 1-level subtask section node (MAX_SECTION_DEPTH = 1). */
export interface SubtaskSection {
  readonly id: string;
  readonly title: string;
  readonly collapsed?: boolean;
  readonly flagged?: boolean;
  readonly order: number;
  readonly childrenSections: readonly SubtaskSection[];
  readonly subtasks: readonly Subtask[];
}

export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';
export type ScheduleType = 'weekday' | 'weekend' | 'anytime';
export type ScheduleMode = 'auto' | 'weekday' | 'weekend' | 'all';

export type ReadingFormat = 'book' | 'ebook' | 'audiobook';
export type ReadingStatus = 'queued' | 'reading' | 'finished';

/** Optional page-based tracking metadata for Book Reader profile tasks. */
export interface ReadingProgress {
  readonly currentPage: number;
  readonly totalPages: number;
  readonly author?: string;
  readonly format?: ReadingFormat;
  readonly status?: ReadingStatus;
  readonly notes?: string;
  /** Local YYYY-MM-DD -> pages logged on that day for reading insights & heatmap. */
  readonly dailyLog?: Readonly<Record<string, number>>;
}

export type AppMode = 'reader' | 'study';

/** User-configurable or predefined category badge metadata. */
export interface Category {
  readonly id: string;
  readonly name: string;
  readonly color: string;
  readonly mode?: AppMode;
  readonly profileId?: string;
  readonly isDefault?: boolean;
}

export type TimeFormat = 'base60' | 'decimal';
export type DateFormatPreset = 'ddd_d_mmm_yyyy' | 'dd_mmm_yyyy' | 'full_short' | 'iso';
export type AppView = 'tasks' | 'categories' | 'upcoming' | 'trash' | 'settings';
export type MottoRotationMode = 'manual' | 'daily' | 'interval';
export type TaskLayoutMode = 'card' | 'row';

/** Primary aggregate root representing a study task or curated playlist. */
export interface TaskItem {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  /** Optional instructor, channel, or course author (study tasks). */
  readonly instructor?: string;
  readonly category: string;
  readonly categoryId: string;
  readonly profileId?: string;
  readonly reading?: ReadingProgress;
  readonly priority: TaskPriority;
  readonly scheduleType: ScheduleType;
  readonly startDate?: string;
  readonly targetEndDate?: string;
  /** Optional safe HTTPS card background image URL. */
  readonly backgroundUrl?: string;
  /** Optional curated CSS gradient preset ID fallback. */
  readonly backgroundPresetId?: string;
  /** Optional source YouTube playlist metadata for imported tasks. */
  readonly sourcePlaylistId?: string;
  readonly sourcePlaylistUrl?: string;
  /** Baseline effort estimate in hours when subtasks lack durations. */
  readonly estimatedHours: number;
  readonly completed: boolean;
  readonly completedAt: string | null;
  readonly needsRevision: boolean;
  readonly revisedAt: string | null;
  readonly revisionCount: number;
  readonly tags: readonly string[];
  readonly resources: readonly ResourceLink[];
  readonly subtasks: readonly Subtask[];
  /** Optional flat 1-level sections; coexists with flat `subtasks`. */
  readonly sections?: readonly SubtaskSection[];
  /** Optional interleaved top-level order of sections and ungrouped subtasks. */
  readonly timelineOrder?: readonly TimelineRef[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

/** Soft-deleted task stored in the Recycle Bin with deletion timestamp. */
export interface DeletedTask extends TaskItem {
  readonly deletedAt: string;
}

export type HeatmapIntensity = 0 | 1 | 2 | 3 | 4;

export interface DailyInsight {
  readonly date: string;
  readonly completedSubtasks: number;
  readonly completedTasks: number;
  readonly minutesLogged: number;
  readonly hoursLogged: number;
  readonly revisionsFlagged: number;
  readonly intensity: HeatmapIntensity;
}

export type DailyHeatmap = Readonly<Record<string, DailyInsight>>;

export interface TrackerSnapshot {
  readonly version: 1;
  readonly exportedAt: string;
  readonly tasks: readonly TaskItem[];
  readonly categories?: readonly Category[];
  readonly insights?: DailyHeatmap;
}

export interface TaskHoursBreakdown {
  readonly completed: number;
  readonly remaining: number;
  readonly total: number;
}

export interface RevisionQueueItem {
  readonly taskId: string;
  readonly taskTitle: string;
  readonly subtaskId: string | null;
  readonly title: string;
  readonly category: string;
  readonly priority: TaskPriority;
  readonly estimatedMinutes: number;
  readonly flaggedAt: string | null;
}

export type TaskFilter = 'all' | 'active' | 'completed' | 'revision';
export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error' | 'offline';

export interface ValidationIssue { readonly path: string; readonly message: string; }
export type ParseResult<T> = { readonly ok: true; readonly data: T } | { readonly ok: false; readonly errors: readonly ValidationIssue[] };
