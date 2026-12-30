/**
 * Private GitHub Gist REST API adapter with automatic `.json` filename fallback,
 * optional POST relay push (to avoid browser PATCH CORS preflight), and honest errors.
 */

import { SAFETY_VAULT_COPY } from '../../cloud/config/safetyVaultCopy';
import { useCloudSyncStore } from '../../cloud/state/useCloudSyncStore';
import { pushViaRelay } from './relayPush';
import { parseSyncSnapshot } from './snapshot';
import type { GistPullResult, GistPushResult, SyncPreferences, SyncSnapshot } from './types';

export const DEFAULT_GIST_FILENAME = 'kd-tracker.json';

interface GistFileEntry { content?: string; truncated?: boolean; raw_url?: string; }
interface GistApiResponse {
  updated_at?: string;
  history?: Array<{ version?: string }>;
  files?: Record<string, GistFileEntry>;
}

const extractRevision = (gist: GistApiResponse): string =>
  gist.updated_at || gist.history?.[0]?.version || '';

const buildHeaders = (token: string, json = false): HeadersInit => ({
  Accept: 'application/vnd.github+json',
  Authorization: `Bearer ${token.trim()}`,
  ...(json ? { 'Content-Type': 'application/json' } : {}),
});

function resolveGistJsonFile(
  files: Record<string, GistFileEntry> | undefined,
  preferredName?: string,
): { name: string; file: GistFileEntry } | null {
  if (!files) return null;
  const preferred = preferredName?.trim() || DEFAULT_GIST_FILENAME;
  if (files[preferred]) return { name: preferred, file: files[preferred] };
  const firstJson = Object.keys(files).find((k) => k.toLowerCase().endsWith('.json'));
  return firstJson ? { name: firstJson, file: files[firstJson] } : null;
}

async function readHttpError(res: Response): Promise<string> {
  let apiMsg = '';
  try {
    const body = (await res.json()) as { message?: unknown };
    if (typeof body?.message === 'string' && body.message.trim()) apiMsg = body.message.trim();
  } catch { /* non-JSON error body */ }
  const suffix = apiMsg ? ` — ${apiMsg}` : '';
  if (res.status === 401) return `HTTP 401: Unauthorized${suffix} (check token validity & "gist" scope).`;
  if (res.status === 403) return `HTTP 403: Forbidden${suffix} (missing "gist" scope or rate limit).`;
  if (res.status === 404) return `HTTP 404: Not Found${suffix} (check Gist ID and token access).`;
  if (res.status === 422) return `HTTP 422: Validation failed${suffix}.`;
  return `HTTP ${res.status}${suffix || ': GitHub API request failed.'}`;
}

function formatFetchError(err: unknown, isPatch = false): { error: string; corsBlocked?: boolean } {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { error: 'You appear to be offline. Reconnect and try again.' };
  }
  const detail = err instanceof Error ? err.message : String(err);
  if (isPatch) {
    return {
      corsBlocked: true,
      error: `Browser PATCH blocked by GitHub CORS preflight (${detail || 'Failed to fetch'}). Configure a Relay URL or export a Snapshot JSON backup.`,
    };
  }
  return { error: `Request failed: ${detail || 'Unknown network error.'}` };
}

async function fetchGistMeta(gistId: string, token: string): Promise<{ ok: true; gist: GistApiResponse } | { ok: false; error: string }> {
  let res: Response;
  try {
    res = await fetch(`https://api.github.com/gists/${encodeURIComponent(gistId)}`, {
      method: 'GET', headers: buildHeaders(token), cache: 'no-store',
    });
  } catch (err) {
    return { ok: false, error: formatFetchError(err).error };
  }
  if (!res.ok) return { ok: false, error: await readHttpError(res) };
  return { ok: true, gist: (await res.json()) as GistApiResponse };
}

/** Pull and validate preferred (or first available `.json`) file directly via GET. */
export async function pullGist(
  gistId: string, token: string, fallbackPrefs: SyncPreferences, preferredFileName?: string,
): Promise<GistPullResult> {
  if (useCloudSyncStore.getState().syncMode !== 'gist') return { ok: false, error: SAFETY_VAULT_COPY.gistModeInactiveError };
  const id = gistId.trim();
  if (!id) return { ok: false, error: 'Gist ID is required.' };
  if (!token.trim()) return { ok: false, error: 'GitHub Personal Access Token is missing.' };

  const meta = await fetchGistMeta(id, token);
  if (!meta.ok) return meta;
  const resolved = resolveGistJsonFile(meta.gist.files, preferredFileName);
  if (!resolved) {
    return { ok: false, error: `No .json file found in Gist (expected "${preferredFileName?.trim() || DEFAULT_GIST_FILENAME}"). Click Push Now to create it.` };
  }

  let content = resolved.file.content ?? '';
  if (resolved.file.truncated && resolved.file.raw_url) {
    try {
      const rawRes = await fetch(resolved.file.raw_url, { headers: buildHeaders(token), cache: 'no-store' });
      if (!rawRes.ok) return { ok: false, error: await readHttpError(rawRes) };
      content = await rawRes.text();
    } catch (err) {
      return { ok: false, error: formatFetchError(err).error };
    }
  }

  const parsed = parseSyncSnapshot(content, fallbackPrefs);
  if (!parsed.ok) return { ok: false, error: `Invalid JSON in "${resolved.name}": ${parsed.error}` };
  return {
    ok: true, snapshot: parsed.data, remoteRevision: extractRevision(meta.gist),
    remoteUpdatedAt: meta.gist.updated_at, resolvedFileName: resolved.name,
  };
}

/**
 * Push snapshot via optional POST relayUrl, or direct PATCH against api.github.com.
 */
export async function pushGist(
  gistId: string, token: string, snapshot: SyncSnapshot,
  expectedRevision?: string, force = false, preferredFileName?: string, relayUrl?: string,
): Promise<GistPushResult> {
  if (useCloudSyncStore.getState().syncMode !== 'gist') return { ok: false, conflict: false, error: SAFETY_VAULT_COPY.gistModeInactiveError };
  const id = gistId.trim();
  if (!id) return { ok: false, conflict: false, error: 'Gist ID is required.' };
  if (!token.trim()) return { ok: false, conflict: false, error: 'GitHub Personal Access Token is missing.' };

  let targetName = preferredFileName?.trim() || DEFAULT_GIST_FILENAME;
  const cleanRelay = relayUrl?.trim() ?? '';
  if (cleanRelay) {
    return pushViaRelay({ relayUrl: cleanRelay, gistId: id, fileName: targetName, token, snapshot, expectedRevision, force });
  }

  if (!force) {
    const meta = await fetchGistMeta(id, token);
    if (meta.ok) {
      const resolved = resolveGistJsonFile(meta.gist.files, targetName);
      if (resolved) targetName = resolved.name;
      const latestRev = extractRevision(meta.gist);
      if (expectedRevision && latestRev && latestRev !== expectedRevision) {
        const pull = await pullGist(id, token, snapshot.preferences, targetName);
        return {
          ok: false, conflict: true, status: 'conflict',
          remoteRevision: pull.ok ? pull.remoteRevision : latestRev,
          message: 'Remote Gist was updated since your last sync.',
          ...(pull.ok ? { remoteSnapshot: pull.snapshot, remoteUpdatedAt: pull.remoteUpdatedAt } : {}),
        };
      }
    }
  }

  let res: Response;
  try {
    res = await fetch(`https://api.github.com/gists/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: buildHeaders(token, true),
      body: JSON.stringify({ files: { [targetName]: { content: JSON.stringify(snapshot, null, 2) } } }),
    });
  } catch (err) {
    return { ok: false, conflict: false, ...formatFetchError(err, true) };
  }

  if (res.status === 409) {
    let body: { error?: unknown; message?: unknown; remoteRevision?: unknown } = {};
    try { body = (await res.json()) as typeof body; } catch { /* non-JSON body */ }
    return {
      ok: false, conflict: true, status: 'conflict',
      remoteRevision: typeof body.remoteRevision === 'string' ? body.remoteRevision : '',
      message: typeof body.error === 'string' ? body.error : typeof body.message === 'string' ? body.message : 'Conflict detected (HTTP 409).',
    };
  }
  if (!res.ok) return { ok: false, conflict: false, error: await readHttpError(res) };
  const updated = (await res.json()) as GistApiResponse;
  return { ok: true, remoteRevision: updated.updated_at || extractRevision(updated), remoteUpdatedAt: updated.updated_at, resolvedFileName: targetName };
}
