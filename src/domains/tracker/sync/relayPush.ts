/**
 * Optional server-to-GitHub relay client.
 * Sends POST with Bearer token; omits expectedRevision on force overwrite pushes.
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
  // Omit expectedRevision completely on forced overwrite ("keep-local") pushes.
  const payload: Record<string, unknown> = {
    gistId,
    fileName,
    snapshot,
    ...(!force && expectedRevision ? { expectedRevision } : {}),
  };

  let res: Response;
  try {
    res = await fetch(relayUrl, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token.trim()}`,
      },
      body: JSON.stringify(payload),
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

  if (res.status === 409 || body.conflict === true || body.status === 'conflict') {
    const remoteRevision = typeof body.remoteRevision === 'string' ? body.remoteRevision : typeof body.updated_at === 'string' ? body.updated_at : '';
    const message = typeof body.error === 'string' ? body.error : typeof body.message === 'string' ? body.message : 'Remote Gist has newer changes.';
    const rawRemote = body.remoteSnapshot;
    const parsed = rawRemote ? parseSyncSnapshot(typeof rawRemote === 'string' ? rawRemote : JSON.stringify(rawRemote), snapshot.preferences) : null;
    return {
      ok: false,
      conflict: true,
      status: 'conflict',
      remoteRevision,
      message,
      ...(parsed?.ok ? { remoteSnapshot: parsed.data } : {}),
      remoteUpdatedAt: typeof body.remoteUpdatedAt === 'string' ? body.remoteUpdatedAt : remoteRevision || undefined,
    };
  }

  if (!res.ok) {
    const msg = typeof body.error === 'string' ? body.error : typeof body.message === 'string' ? body.message : '';
    return { ok: false, conflict: false, error: `Relay HTTP ${res.status}${msg ? ` — ${msg}` : ''}.` };
  }

  const updatedAt = typeof body.updated_at === 'string' ? body.updated_at : typeof body.remoteUpdatedAt === 'string' ? body.remoteUpdatedAt : undefined;
  const remoteRevision = updatedAt || (typeof body.remoteRevision === 'string' ? body.remoteRevision : '');
  return {
    ok: true,
    remoteRevision,
    remoteUpdatedAt: updatedAt,
    resolvedFileName: typeof body.fileName === 'string' && body.fileName.trim() ? body.fileName.trim() : fileName,
  };
}
