/**
 * Zustand slice for profile-isolated Checklists (strictly study mode only).
 * Supports soft delete into deletedChecklists, profile-safe restore, and scoped empty.
 */

import { createToast, getProfileName, resolveTargetProfileId } from '../state/profileGuards';
import type { TimelineRef } from '../core/types';
import { getActiveAppMode, getProfileMode } from '../core/profiles';
import { moveItemBetweenContainers, reorderById, toggleAllItems } from '../sections/sectionMath';
import { moveTimelineRef, normalizeTimelineOrder } from '../sections/timelineUtils';
import type { TrackerState } from '../state/store';
import { makeChecklistId } from './schema';
import type { Checklist, ChecklistItem, ChecklistSection, DeletedChecklist, StudyWorkspaceTab } from './types';

export interface ChecklistSlice {
  readonly checklists: readonly Checklist[];
  readonly deletedChecklists: readonly DeletedChecklist[];
  readonly activeStudyTab: StudyWorkspaceTab;
  setActiveStudyTab: (tab: StudyWorkspaceTab) => void;
  addChecklist: (input: { title: string; tag?: string; note?: string; sections?: readonly ChecklistSection[]; items?: readonly ChecklistItem[]; timelineOrder?: readonly TimelineRef[]; profileId?: string }) => Checklist | null;
  updateChecklist: (id: string, patch: Omit<Checklist, 'id' | 'profileId' | 'createdAt' | 'updatedAt'>) => void;
  deleteChecklist: (id: string) => void;
  restoreChecklist: (id: string) => boolean;
  deleteChecklistPermanently: (id: string) => void;
  toggleChecklistItem: (checklistId: string, itemId: string) => void;
  toggleChecklistSectionDone: (checklistId: string, sectionId: string, checked: boolean) => void;
  resetChecklistChecks: (checklistId: string) => void;
  reorderChecklists: (activeId: string, overId: string) => void;
  reorderChecklistRoot: (checklistId: string, activeId: string, overId: string) => void;
  reorderChecklistSectionItems: (checklistId: string, sectionId: string, activeId: string, overId: string) => void;
  moveChecklistItem: (checklistId: string, itemId: string, targetSectionId: string | null) => boolean;
  importChecklistBundle: (checklistId: string, sections: readonly ChecklistSection[], items: readonly ChecklistItem[], mode: 'append' | 'replace') => void;
}

const dirtyFlag = (s: TrackerState) => (s.syncConfig.provider === 'github-gist' ? { hasUnsyncedChanges: true } : {});
const owns = (s: TrackerState, c: Checklist | undefined): boolean =>
  Boolean(c && getActiveAppMode(s.profiles, s.activeProfileIds) === 'study' && s.activeProfileIds.includes(c.profileId));

export function createChecklistSlice(
  set: (partial: Partial<TrackerState> | ((s: TrackerState) => Partial<TrackerState>)) => void,
  get: () => TrackerState,
): ChecklistSlice {
  const patchOne = (id: string, fn: (c: Checklist, now: string) => Checklist) => {
    const now = new Date().toISOString();
    set((s) => ({ checklists: s.checklists.map((c) => (c.id === id && owns(s, c) ? fn(c, now) : c)), ...dirtyFlag(s) }));
  };

  return {
    checklists: [],
    deletedChecklists: [],
    activeStudyTab: 'tasks',
    setActiveStudyTab: (activeStudyTab) => set({ activeStudyTab }),

    addChecklist: (input) => {
      const s = get();
      const targetId = resolveTargetProfileId(s.profiles, s.activeProfileIds, input.profileId, 'study');
      if (!targetId) { set({ lastToast: createToast('Switch to a Study profile to create a checklist.', { tone: 'warning' }) }); return null; }
      const title = input.title.trim(); if (!title) return null;
      const now = new Date().toISOString();
      const sections = [...(input.sections ?? [])]; const items = [...(input.items ?? [])];
      const created: Checklist = {
        id: makeChecklistId('chk'), profileId: targetId, title,
        ...(input.tag?.trim() ? { tag: input.tag.trim() } : {}), ...(input.note?.trim() ? { note: input.note.trim() } : {}),
        sections, items, timelineOrder: normalizeTimelineOrder(sections, items, input.timelineOrder), createdAt: now, updatedAt: now,
      };
      const pName = getProfileName(s.profiles, targetId);
      set((cur) => ({ checklists: [created, ...cur.checklists], activeStudyTab: 'checklists', lastToast: createToast(`Created checklist "${title}" in ${pName}`, { profileName: pName, mode: 'study', tone: 'success' }), ...dirtyFlag(cur) }));
      return created;
    },

    updateChecklist: (id, patch) => {
      const s = get(); const existing = s.checklists.find((c) => c.id === id); if (!existing || !owns(s, existing)) return;
      const pName = getProfileName(s.profiles, existing.profileId); const now = new Date().toISOString();
      set((cur) => ({
        checklists: cur.checklists.map((c) => (c.id === id ? { ...patch, id: c.id, profileId: c.profileId, createdAt: c.createdAt, updatedAt: now } : c)),
        lastToast: createToast(`Saved checklist "${patch.title}"`, { profileName: pName, mode: 'study', tone: 'success' }), ...dirtyFlag(cur),
      }));
    },

    // Soft delete into deletedChecklists Recycle Bin.
    deleteChecklist: (id) => {
      const s = get(); const target = s.checklists.find((c) => c.id === id); if (!target || !owns(s, target)) return;
      const pName = getProfileName(s.profiles, target.profileId);
      const binned: DeletedChecklist = { ...target, deletedAt: new Date().toISOString() };
      set((cur) => ({
        checklists: cur.checklists.filter((c) => c.id !== id),
        deletedChecklists: [binned, ...cur.deletedChecklists.filter((d) => d.id !== id)],
        lastToast: createToast(`Moved "${target.title}" to Bin`, { profileName: pName, mode: 'study', tone: 'info' }),
        ...dirtyFlag(cur),
      }));
    },

    // Restore strictly into the checklist's original Study profile.
    restoreChecklist: (id) => {
      const s = get();
      if (getActiveAppMode(s.profiles, s.activeProfileIds) !== 'study') return false;
      const target = s.deletedChecklists.find((c) => c.id === id); if (!target) return false;
      const origProfile = s.profiles.find((p) => p.id === target.profileId);
      if (!origProfile || getProfileMode(origProfile) !== 'study') {
        set({ lastToast: createToast('Cannot restore checklist — original Study profile is unavailable.', { tone: 'warning' }) });
        return false;
      }
      const { deletedAt: _d, ...restored } = target;
      const updated = { ...restored, updatedAt: new Date().toISOString() };
      set((cur) => ({
        deletedChecklists: cur.deletedChecklists.filter((c) => c.id !== id),
        checklists: [updated, ...cur.checklists.filter((c) => c.id !== id)],
        lastToast: createToast(`Restored "${target.title}" to ${origProfile.name}`, { profileName: origProfile.name, mode: 'study', tone: 'success' }),
        ...dirtyFlag(cur),
      }));
      return true;
    },

    deleteChecklistPermanently: (id) => {
      const target = get().deletedChecklists.find((c) => c.id === id);
      if (!target || !owns(get(), target)) return;
      set((cur) => ({
        deletedChecklists: cur.deletedChecklists.filter((c) => c.id !== id),
        lastToast: createToast(`Deleted "${target.title}" permanently`, { tone: 'info' }),
        ...dirtyFlag(cur),
      }));
    },

    toggleChecklistItem: (cid, itemId) => patchOne(cid, (c, now) => ({
      ...c, updatedAt: now,
      items: c.items.map((i) => (i.id === itemId ? { ...i, checked: !i.checked } : i)),
      sections: c.sections.map((sec) => ({ ...sec, items: sec.items.map((i) => (i.id === itemId ? { ...i, checked: !i.checked } : i)) })),
    })),

    toggleChecklistSectionDone: (cid, secId, checked) => patchOne(cid, (c, now) => ({
      ...c, updatedAt: now,
      sections: c.sections.map((sec) => (sec.id === secId ? { ...sec, items: toggleAllItems(sec.items, checked, (it, v) => ({ ...it, checked: v })) } : sec)),
    })),

    resetChecklistChecks: (cid) => {
      const target = get().checklists.find((c) => c.id === cid); if (!target || !owns(get(), target)) return;
      patchOne(cid, (c, now) => ({ ...c, updatedAt: now, items: c.items.map((i) => ({ ...i, checked: false })), sections: c.sections.map((sec) => ({ ...sec, items: sec.items.map((i) => ({ ...i, checked: false })) })) }));
      set({ lastToast: createToast(`Reset all checks in "${target.title}"`, { tone: 'info' }) });
    },

    reorderChecklists: (activeId, overId) => set((s) => {
      if (activeId === overId || getActiveAppMode(s.profiles, s.activeProfileIds) !== 'study') return s;
      const a = s.checklists.find((c) => c.id === activeId); const b = s.checklists.find((c) => c.id === overId);
      if (!a || !b || !owns(s, a) || !owns(s, b)) return s;
      return { checklists: reorderById(s.checklists, activeId, overId), ...dirtyFlag(s) };
    }),

    reorderChecklistRoot: (cid, activeId, overId) => patchOne(cid, (c, now) => ({ ...c, updatedAt: now, timelineOrder: moveTimelineRef(normalizeTimelineOrder(c.sections, c.items, c.timelineOrder), activeId, overId) })),
    reorderChecklistSectionItems: (cid, secId, activeId, overId) => patchOne(cid, (c, now) => ({ ...c, updatedAt: now, sections: c.sections.map((sec) => (sec.id === secId ? { ...sec, items: reorderById(sec.items, activeId, overId) } : sec)) })),

    moveChecklistItem: (cid, itemId, targetSectionId) => {
      const s = get(); const cur = s.checklists.find((c) => c.id === cid); if (!cur || !owns(s, cur)) return false;
      const moved = moveItemBetweenContainers(cur.sections, cur.items, itemId, targetSectionId); if (!moved) return false;
      patchOne(cid, (c, now) => ({ ...c, sections: moved.sections, items: moved.rootItems, timelineOrder: normalizeTimelineOrder(moved.sections, moved.rootItems, c.timelineOrder), updatedAt: now }));
      set({ lastToast: createToast(`Moved "${moved.moved.text}" to ${moved.targetTitle}`, { tone: 'success' }) });
      return true;
    },

    importChecklistBundle: (cid, incomingSections, incomingItems, mode) => {
      const cur = get().checklists.find((c) => c.id === cid); if (!cur || !owns(get(), cur)) return;
      patchOne(cid, (c, now) => {
        const nextSecs = mode === 'replace' ? [...incomingSections] : [...c.sections, ...incomingSections];
        const nextItems = mode === 'replace' ? [...incomingItems] : [...c.items, ...incomingItems];
        return { ...c, sections: nextSecs, items: nextItems, timelineOrder: normalizeTimelineOrder(nextSecs, nextItems, mode === 'replace' ? undefined : c.timelineOrder), updatedAt: now };
      });
      set({ lastToast: createToast(`Imported ${incomingSections.length} sections & ${incomingItems.length} items`, { tone: 'success' }) });
    },
  };
}
