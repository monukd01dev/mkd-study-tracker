/**
 * Fast Vitest regression suite guarding core domain separation invariants:
 * - Tasks vs Checklists import routing, ID regeneration, orphan rescue
 * - Study vs Book Reader isolation
 * - Sync mode isolation & secret stripping
 * - Safety Vault LZ-String compression & legacy backward compatibility
 * - Safe Mode persistence lock & 4-theme HSLA contrast tokens
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QUICK_IMPORT_FORMATS, QUICK_IMPORT_PROMPTS } from '../tracker/io/quickImportTemplates';
import { materializeSharedItem, parseSharedItemJson } from '../tracker/io/shareItemSchema';
import { normalizeChecklists } from '../tracker/checklists/schema';
import { applyThemeAccentVars, deriveThemeAccent, getReadableTextColor } from '../tracker/core/colorSystem';
import { DEFAULT_PROFILES, getActiveAppMode } from '../tracker/core/profiles';
import { resolveTargetProfileId } from '../tracker/state/profileGuards';
import { pullGist, pushGist } from '../tracker/sync/gistAdapter';
import { DEFAULT_SYNC_CONFIG } from '../tracker/sync/syncSlice';
import { pullSnapshotFromCloud, pushSnapshotToCloud, sanitizeSnapshotForCloud } from '../cloud/services/firestoreSyncService';
import { createSafeLocalStorage, isPersistenceLocked, setPersistenceLocked } from '../cloud/services/persistenceLock';
import { listSafetyBackups, readSafetyBackupJson, SAFETY_VAULT_STORAGE_KEY, saveSafetyBackup } from '../cloud/services/safetyVault';
import { useCloudSyncStore } from '../cloud/state/useCloudSyncStore';
import type { SyncSnapshot } from '../tracker/sync/types';

function createMemoryStorage() {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); }, removeItem: (k: string) => { map.delete(k); }, clear: () => { map.clear(); } };
}

describe('Domain Separation & Safety Regression Suite', () => {
  beforeEach(() => {
    setPersistenceLocked(false);
    useCloudSyncStore.setState({ syncMode: 'local' });
    const ls = createMemoryStorage();
    vi.stubGlobal('window', { localStorage: ls });
    vi.stubGlobal('localStorage', ls);
  });

  it('keeps Task and Checklist quick-import templates strictly separated', () => {
    expect(JSON.parse(QUICK_IMPORT_FORMATS.task).packType).toBe('task-share');
    expect(JSON.parse(QUICK_IMPORT_FORMATS.checklist).packType).toBe('checklist-share');
    expect(QUICK_IMPORT_PROMPTS.checklist).toContain('checklist-share');
    expect(QUICK_IMPORT_PROMPTS.checklist).not.toContain('task-share');
    expect(QUICK_IMPORT_PROMPTS.task).toContain('task-share');
  });

  it('stamps activeProfileId, regenerates IDs, and strips stale deletedAt/trashedAt on checklist import', () => {
    const raw = JSON.stringify({
      schemaVersion: 1, packType: 'checklist-share',
      item: {
        id: 'old_chk_1', profileId: 'foreign_profile', title: 'Exam Prep',
        deletedAt: '2026-01-01T00:00:00Z', trashedAt: '2026-01-01T00:00:00Z',
        sections: [{ id: 'old_sec', title: 'Phase 1', items: [{ id: 'old_i1', text: 'Read notes', checked: false }] }],
        items: [{ id: 'old_i2', text: 'Pack ID card', checked: true }],
      },
    });
    const parsed = parseSharedItemJson(raw);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const mat = materializeSharedItem(parsed.data, 'study_active');
    expect(mat.packType).toBe('checklist-share');
    if (mat.packType !== 'checklist-share') return;
    expect(mat.item.profileId).toBe('study_active');
    expect(mat.item.id).not.toBe('old_chk_1');
    expect(mat.item.sections[0].id).not.toBe('old_sec');
    expect(mat.item.items[0].id).not.toBe('old_i2');
    expect('deletedAt' in mat.item).toBe(false);
    expect('trashedAt' in mat.item).toBe(false);
  });

  it('rescues orphaned checklists missing profileId when fallbackProfileId is provided', () => {
    const out = normalizeChecklists([{ title: 'Orphaned', items: [{ text: 'Keep me', checked: false }] }], 'study_fallback');
    expect(out).toHaveLength(1);
    expect(out[0].profileId).toBe('study_fallback');
  });

  it('enforces hard Study vs Book Reader mode isolation', () => {
    const reader = DEFAULT_PROFILES.find((p) => p.template === 'reading')!;
    const study = DEFAULT_PROFILES.find((p) => p.template === 'study')!;
    expect(getActiveAppMode(DEFAULT_PROFILES, [reader.id])).toBe('reader');
    expect(getActiveAppMode(DEFAULT_PROFILES, [study.id])).toBe('study');
    expect(resolveTargetProfileId(DEFAULT_PROFILES, [reader.id], undefined, 'study')).toBeNull();
    expect(resolveTargetProfileId(DEFAULT_PROFILES, [study.id], undefined, 'reader')).toBeNull();
  });

  it('blocks Gist outside gist mode, blocks Firebase outside firebase mode, and defaults autoPullOnOpen OFF', async () => {
    expect(DEFAULT_SYNC_CONFIG.autoPullOnOpen).toBe(false);
    useCloudSyncStore.setState({ syncMode: 'firebase' });
    expect((await pullGist('id', 'tok', {} as SyncSnapshot['preferences'])).ok).toBe(false);
    expect((await pushGist('id', 'tok', {} as SyncSnapshot)).ok).toBe(false);
    useCloudSyncStore.setState({ syncMode: 'gist' });
    expect((await pushSnapshotToCloud({ uid: 'u1', displayName: null, email: null, photoURL: null, providerId: 'password' }, {} as SyncSnapshot)).ok).toBe(false);
    expect((await pullSnapshotFromCloud('u1', {} as SyncSnapshot['preferences'])).ok).toBe(false);
  });

  it('strips local-only secrets before any Firestore cloud push', () => {
    const dirty = { version: 1, exportedAt: '', tasks: [], deletedTasks: [], categories: [], preferences: { youtubeApiKey: 'AIzaSECRET', pat: 'ghp_SECRET', githubToken: 'ghp_OTHER', themeMode: 'dark' } } as unknown as SyncSnapshot;
    const clean = sanitizeSnapshotForCloud(dirty) as unknown as { preferences: Record<string, unknown> };
    expect(clean.preferences.youtubeApiKey).toBeUndefined();
    expect(clean.preferences.pat).toBeUndefined();
    expect(clean.preferences.githubToken).toBeUndefined();
    expect(clean.preferences.themeMode).toBe('dark');
  });

  it('compresses Safety Vault snapshots with LZ-String and reads legacy uncompressed entries', () => {
    const big = JSON.stringify({ tasks: Array.from({ length: 25 }, (_, i) => ({ id: `t${i}`, title: `System Design Module ${i}`, desc: 'Distributed consensus, sharding, replication.' })) });
    const saved = saveSafetyBackup('firebase-pull', big);
    expect(saved?.compressed).toBe(true);
    expect(saved!.storedBytes).toBeLessThan(saved!.originalBytes);
    expect(readSafetyBackupJson(saved!.id)).toBe(big);
    const legacyJson = JSON.stringify({ tasks: [{ id: 'leg1', title: 'Legacy task' }] });
    window.localStorage.setItem(SAFETY_VAULT_STORAGE_KEY, JSON.stringify([{ id: 'old_v0', createdAt: new Date().toISOString(), reason: 'gist-pull', bytes: legacyJson.length, snapshotJson: legacyJson }]));
    expect(listSafetyBackups()[0].compressed).toBe(false);
    expect(readSafetyBackupJson('old_v0')).toBe(legacyJson);
  });

  it('pauses all localStorage writes while Safe Mode persistence lock is active', () => {
    const adapter = createSafeLocalStorage();
    adapter.setItem('kd-tracker-store', '{"live":true}');
    setPersistenceLocked(true);
    expect(isPersistenceLocked()).toBe(true);
    adapter.setItem('kd-tracker-store', '{"history":true}');
    adapter.removeItem('kd-tracker-store');
    expect(adapter.getItem('kd-tracker-store')).toBe('{"live":true}');
    setPersistenceLocked(false);
    adapter.setItem('kd-tracker-store', '{"updated":true}');
    expect(adapter.getItem('kd-tracker-store')).toBe('{"updated":true}');
  });

  it('computes accessible accent and foreground contrast tokens for all 4 themes', () => {
    for (const theme of ['light', 'dark', 'warm', 'oled'] as const) {
      const tokens = deriveThemeAccent('#38BDF8', theme);
      expect(tokens.accent).toMatch(/^hsl\(/);
      expect(['#FFFFFF', '#0F172A']).toContain(tokens.accentFg);
      expect(applyThemeAccentVars('#BF00FF', theme).accentText).toMatch(/^hsl\(/);
    }
    expect(getReadableTextColor('#FFFF00')).toBe('#0F172A');
    expect(getReadableTextColor('#0F172A')).toBe('#FFFFFF');
  });
});
