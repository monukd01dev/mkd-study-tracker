/**
 * Zustand slice encapsulating multi-profile CRUD with HARD reader/study isolation,
 * study-only mixing, safe fallback reassignment on delete, and reading updates.
 */

import { normalizeHexColor, slugifyCategory } from '../core/defaults';
import { createToast, type ToastNotice, type ToastTone } from './profileGuards';
import {
  DEFAULT_PROFILE_ID, DEFAULT_PROFILES, getProfileMode, normalizeActiveProfileIds,
  type DurationUnit, type Profile, type ProfileTemplate,
} from '../core/profiles';
import { localDayKey } from '../insights/readingInsights';
import type { TrackerState } from './store';
import type { AppMode, ReadingProgress } from '../core/types';

export interface CreateProfileInput {
  readonly name: string;
  readonly template: ProfileTemplate;
  readonly accentColor: string;
  readonly mottoOverride?: string;
  readonly defaultDurationUnit?: DurationUnit;
}

export interface ProfileSlice {
  readonly profiles: readonly Profile[];
  readonly activeProfileIds: readonly string[];
  readonly lastToast: ToastNotice | null;
  showToast: (message: string, opts?: { profileName?: string; mode?: AppMode; tone?: ToastTone }) => void;
  dismissToast: () => void;
  createProfile: (input: CreateProfileInput) => Profile | null;
  renameProfile: (id: string, name: string) => void;
  updateProfile: (id: string, patch: Partial<Omit<Profile, 'id'>>) => void;
  deleteProfile: (id: string, reassignToId?: string) => boolean;
  setActiveProfileIds: (ids: readonly string[]) => void;
  selectSingleProfile: (id: string) => void;
  toggleMixedProfile: (id: string) => void;
  selectAllStudyProfiles: () => void;
  updateTaskReading: (taskId: string, reading: ReadingProgress) => void;
}

const dirtyFlag = (s: TrackerState) => (s.syncConfig.provider === 'github-gist' ? { hasUnsyncedChanges: true } : {});

export function createProfileSlice(
  set: (partial: Partial<TrackerState> | ((s: TrackerState) => Partial<TrackerState>)) => void,
  get: () => TrackerState,
): ProfileSlice {
  return {
    profiles: DEFAULT_PROFILES,
    activeProfileIds: [DEFAULT_PROFILE_ID],
    lastToast: null,
    showToast: (message, opts) => set({ lastToast: createToast(message, opts) }),
    dismissToast: () => set({ lastToast: null }),

    createProfile: (input) => {
      const clean = input.name.trim();
      if (!clean) return null;
      const base = slugifyCategory(clean);
      const existing = new Set(get().profiles.map((p) => p.id));
      const id = existing.has(base) ? `${base}-${Date.now().toString(36).slice(-4)}` : base;
      const created: Profile = {
        id, name: clean, template: input.template,
        accentColor: normalizeHexColor(input.accentColor),
        defaultDurationUnit: input.defaultDurationUnit ?? (input.template === 'reading' ? 'pages' : 'minutes'),
        ...(input.mottoOverride?.trim() ? { mottoOverride: input.mottoOverride.trim() } : {}),
      };
      set((s) => ({ profiles: [...s.profiles, created], ...dirtyFlag(s) }));
      return created;
    },

    renameProfile: (id, name) => {
      const clean = name.trim();
      if (!clean) return;
      set((s) => ({ profiles: s.profiles.map((p) => (p.id === id ? { ...p, name: clean } : p)), ...dirtyFlag(s) }));
    },

    updateProfile: (id, patch) => set((s) => {
      const profiles = s.profiles.map((p) => {
        if (p.id !== id) return p;
        const name = patch.name !== undefined ? patch.name.trim() || p.name : p.name;
        const accentColor = patch.accentColor ? normalizeHexColor(patch.accentColor, p.accentColor) : p.accentColor;
        const template = patch.template ?? p.template;
        const defaultDurationUnit = patch.defaultDurationUnit ?? p.defaultDurationUnit;
        const mottoOverride = patch.mottoOverride !== undefined ? (patch.mottoOverride.trim() || undefined) : p.mottoOverride;
        return { id: p.id, name, template, accentColor, defaultDurationUnit, ...(mottoOverride ? { mottoOverride } : {}) };
      });
      return { profiles, activeProfileIds: normalizeActiveProfileIds(s.activeProfileIds, profiles), ...dirtyFlag(s) };
    }),

    deleteProfile: (id, reassignToId) => {
      const { profiles, tasks, deletedTasks, categories, activeProfileIds } = get();
      if (profiles.length <= 1 || !profiles.some((p) => p.id === id)) return false;
      const remaining = profiles.filter((p) => p.id !== id);
      const fallback = remaining.find((p) => p.id === reassignToId) ?? remaining[0];
      const nextActive = normalizeActiveProfileIds(activeProfileIds.filter((pid) => pid !== id), remaining);
      set((s) => ({
        profiles: remaining,
        activeProfileIds: nextActive,
        tasks: tasks.map((t) => ((t.profileId ?? DEFAULT_PROFILE_ID) === id ? { ...t, profileId: fallback.id, updatedAt: new Date().toISOString() } : t)),
        deletedTasks: deletedTasks.map((t) => ((t.profileId ?? DEFAULT_PROFILE_ID) === id ? { ...t, profileId: fallback.id } : t)),
        categories: categories.map((c) => (c.profileId === id ? { ...c, profileId: fallback.id } : c)),
        ...dirtyFlag(s),
      }));
      return true;
    },

    setActiveProfileIds: (ids) => set((s) => ({
      activeProfileIds: normalizeActiveProfileIds(ids, s.profiles), ...dirtyFlag(s),
    })),

    selectSingleProfile: (id) => set((s) => {
      const target = s.profiles.find((p) => p.id === id);
      if (!target) return s;
      return { activeProfileIds: [id], lastToast: createToast(`Switched to ${target.name}`, { profileName: target.name, mode: getProfileMode(target), tone: 'info' }), ...dirtyFlag(s) };
    }),

    /** Enforce HARD isolation: reader is always exclusive; study profiles can mix. */
    toggleMixedProfile: (id) => set((s) => {
      const target = s.profiles.find((p) => p.id === id);
      if (!target) return s;
      const targetMode = getProfileMode(target);
      if (targetMode === 'reader') return { activeProfileIds: [id], ...dirtyFlag(s) };

      const curProfiles = s.activeProfileIds.map((pid) => s.profiles.find((p) => p.id === pid)).filter((p): p is Profile => Boolean(p));
      const currentlyReader = curProfiles.some((p) => getProfileMode(p) === 'reader');
      if (currentlyReader) return { activeProfileIds: [id], ...dirtyFlag(s) };

      const has = s.activeProfileIds.includes(id);
      if (has && s.activeProfileIds.length <= 1) return s;
      const next = has ? s.activeProfileIds.filter((x) => x !== id) : [...s.activeProfileIds, id];
      return { activeProfileIds: normalizeActiveProfileIds(next, s.profiles), ...dirtyFlag(s) };
    }),

    selectAllStudyProfiles: () => set((s) => {
      const studyIds = s.profiles.filter((p) => getProfileMode(p) === 'study').map((p) => p.id);
      return studyIds.length > 0 ? { activeProfileIds: studyIds, ...dirtyFlag(s) } : s;
    }),

    updateTaskReading: (taskId, reading) => set((s) => {
      const now = new Date().toISOString();
      const todayKey = localDayKey(new Date());
      const total = Math.max(0, Math.floor(reading.totalPages));
      const current = total > 0 ? Math.min(total, Math.max(0, Math.floor(reading.currentPage))) : Math.max(0, Math.floor(reading.currentPage));
      const done = total > 0 && current >= total;
      return {
        tasks: s.tasks.map((t) => {
          if (t.id !== taskId) return t;
          const delta = Math.max(0, current - (t.reading?.currentPage ?? 0));
          const prevLog = reading.dailyLog ?? t.reading?.dailyLog ?? {};
          const dailyLog = delta > 0 ? { ...prevLog, [todayKey]: (prevLog[todayKey] ?? 0) + delta } : prevLog;
          const status = done ? 'finished' : (reading.status === 'finished' && !done ? 'reading' : (reading.status ?? (current > 0 ? 'reading' : 'queued')));
          const normalized: ReadingProgress = {
            currentPage: current, totalPages: total, status,
            ...(reading.author?.trim() ? { author: reading.author.trim() } : {}),
            ...(reading.format ? { format: reading.format } : {}),
            ...(reading.notes !== undefined ? { notes: reading.notes } : (t.reading?.notes !== undefined ? { notes: t.reading.notes } : {})),
            ...(Object.keys(dailyLog).length > 0 ? { dailyLog } : {}),
          };
          return {
            ...t, reading: normalized, updatedAt: now,
            completed: t.subtasks.length > 0 ? (t.subtasks.every((sub) => sub.completed) && (total === 0 || done)) : done,
            completedAt: done ? (t.completedAt ?? now) : (t.subtasks.length === 0 ? null : t.completedAt),
          };
        }),
        ...dirtyFlag(s),
      };
    }),
  };
}
