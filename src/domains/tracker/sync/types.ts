/**
 * Domain types for BYOK Private GitHub Gist synchronization.
 */

import type { Checklist, DeletedChecklist } from '../checklists/types';
import type { Profile } from '../core/profiles';
import type {
  AppView, Category, DateFormatPreset, DeletedTask,
  MottoRotationMode, ScheduleMode, TaskItem, TaskLayoutMode, TimeFormat,
} from '../core/types';

export type SyncProvider = 'none' | 'github-gist';
export type TokenStorageMode = 'session' | 'device';
export type SyncStatus = 'idle' | 'pulling' | 'pushing' | 'synced' | 'conflict' | 'error';
export type ConflictStrategy = 'keep-local' | 'use-remote' | 'smart-merge';

export interface SyncConfig {
  readonly provider: SyncProvider;
  readonly gistId: string;
  readonly fileName?: string;
  readonly relayUrl?: string;
  readonly youtubeRelayUrl?: string;
  readonly tokenStorageMode: TokenStorageMode;
  readonly autoPullOnOpen: boolean;
  readonly lastSyncedAt?: string;
  readonly remoteRevision?: string;
}

export interface SyncPreferences {
  readonly neonAccent: string;
  readonly headerMottos: readonly string[];
  readonly mottoRotationMode: MottoRotationMode;
  readonly mottoIntervalMinutes: number;
  readonly activeMottoIndex: number;
  readonly scheduleMode: ScheduleMode;
  readonly taskLayoutMode: TaskLayoutMode;
  readonly defaultView: AppView;
  readonly timeFormat: TimeFormat;
  readonly dateFormatPreset: DateFormatPreset;
  readonly showNavClock: boolean;
  readonly clock24h: boolean;
  readonly requireTwoStepDelete: boolean;
  readonly themeMode?: 'light' | 'dark' | 'warm' | 'oled';
}

export interface SyncSnapshot {
  readonly version: 1;
  readonly exportedAt: string;
  readonly tasks: readonly TaskItem[];
  readonly deletedTasks: readonly DeletedTask[];
  readonly categories: readonly Category[];
  readonly profiles?: readonly Profile[];
  readonly activeProfileIds?: readonly string[];
  readonly checklists?: readonly Checklist[];
  readonly deletedChecklists?: readonly DeletedChecklist[];
  readonly preferences: SyncPreferences;
}

export interface ConflictSummary {
  readonly localCount: number;
  readonly remoteCount: number;
  readonly localOnlyIds: readonly string[];
  readonly remoteOnlyIds: readonly string[];
}

export interface ConflictPayload {
  readonly localSnapshot: SyncSnapshot;
  readonly remoteSnapshot?: SyncSnapshot;
  readonly remoteRevision: string;
  readonly remoteUpdatedAt?: string;
  readonly message?: string;
  readonly summary: ConflictSummary;
}

export type GistPullResult =
  | { readonly ok: true; readonly snapshot: SyncSnapshot; readonly remoteRevision: string; readonly remoteUpdatedAt?: string; readonly resolvedFileName: string }
  | { readonly ok: false; readonly error: string };

export type GistPushResult =
  | { readonly ok: true; readonly remoteRevision: string; readonly remoteUpdatedAt?: string; readonly resolvedFileName: string }
  | { readonly ok: false; readonly conflict: true; readonly status: 'conflict'; readonly remoteRevision: string; readonly message?: string; readonly remoteSnapshot?: SyncSnapshot; readonly remoteUpdatedAt?: string }
  | { readonly ok: false; readonly conflict: false; readonly error: string; readonly corsBlocked?: boolean };
