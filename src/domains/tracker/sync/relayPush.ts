/**
 * Optional server-to-GitHub relay client.
 * Sends POST { gistId, fileName, snapshot, expectedRevision } with Bearer token
 * so a user-hosted relay can perform the PATCH without browser CORS preflight blocks.
 */

import { parseSyncSnapshot } from './snapshot';
import type { GistPushResult, SyncSnapshot } from './types';

export async function pushViaRelay(params: {
  relayUrl: string;
  gistId: string;
  fileName: string;
  token: string;
  snapshot: SyncSnapshot;
  expectedRevision?: string;
  force: boolean;
}): Promise<GistPushResult> {
  const { relayUrl, gistId, fileName, token, snapshot, expectedRevision, force } = params;
  let res: Response;
  try {
    res = await fetch(relayUrl, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token.trim()}`,
      },
      body: JSON.stringify({ gistId, fileName, snapshot, expectedRevision, force }),
    });
  } catch (err) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      return { ok: false, conflict: false, error: 'You appear to be offline. Reconnect and try again.' };
    }
    const detail = err instanceof Error ? err.message : String(err);
    return { ok: false, conflict: false, error: `Relay request failed: ${detail || 'Unknown network error.'}` };
  }

  let body: Record<string, unknown> = {};
  try { body = (await res.json()) as Record<string, unknown>; } catch { /* non-JSON body */ }

  if (res.status === 409 || body.conflict === true) {
    const rawRemote = body.remoteSnapshot;
    const parsed = rawRemote ? parseSyncSnapshot(typeof rawRemote === 'string' ? rawRemote : JSON.stringify(rawRemote), snapshot.preferences) : null;
    if (parsed?.ok) {
      return {
        ok: false,
        conflict: true,
        remoteSnapshot: parsed.data,
        remoteRevision: typeof body.remoteRevision === 'string' ? body.remoteRevision : '',
        remoteUpdatedAt: typeof body.remoteUpdatedAt === 'string' ? body.remoteUpdatedAt : undefined,
      };
    }
  }

  if (!res.ok) {
    const msg = typeof body.error === 'string' ? body.error : typeof body.message === 'string' ? body.message : '';
    return { ok: false, conflict: false, error: `Relay HTTP ${res.status}${msg ? ` — ${msg}` : ''}.` };
  }

  return {
    ok: true,
    remoteRevision: typeof body.remoteRevision === 'string' ? body.remoteRevision : '',
    remoteUpdatedAt: typeof body.remoteUpdatedAt === 'string' ? body.remoteUpdatedAt : undefined,
    resolvedFileName: typeof body.fileName === 'string' && body.fileName.trim() ? body.fileName.trim() : fileName,
  };
}
