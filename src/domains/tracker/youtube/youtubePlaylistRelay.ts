/**
 * Dedicated YouTube Playlist Relay Worker client.
 * Explicitly stamps targetProfileId so playlists never leak into GATE.
 */

import type { PlaylistImportResult } from './youtubePlaylist';
import { parseYoutubePlaylistUrl } from './youtubePlaylist';

export async function fetchYoutubePlaylistViaRelay(
  playlistUrl: string,
  relayUrl: string,
  targetProfileId: string,
): Promise<{ ok: true; data: PlaylistImportResult } | { ok: false; error: string }> {
  const parsed = parseYoutubePlaylistUrl(playlistUrl);
  if (!parsed) return { ok: false, error: 'Enter a valid YouTube or YouTube Music playlist URL containing list=...' };
  const endpoint = relayUrl.trim();
  if (!endpoint) return { ok: false, error: 'No YouTube relay URL configured.' };
  if (!targetProfileId.trim()) return { ok: false, error: 'No active study profile selected.' };

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playlistId: parsed.playlistId, playlistUrl: parsed.canonicalUrl }),
    });
    const body = (await res.json().catch(() => ({}))) as {
      error?: string; title?: string; thumbnailUrl?: string;
      items?: Array<{ title?: string; durationMinutes?: number; url?: string; thumbnailUrl?: string }>;
    };
    if (!res.ok) return { ok: false, error: body.error || `YouTube relay HTTP ${res.status}.` };
    if (!Array.isArray(body.items)) return { ok: false, error: 'Relay response missing items array.' };

    const subtasks = body.items
      .filter((it) => it?.title?.trim())
      .map((it) => ({
        title: it.title!.trim(),
        durationMinutes: typeof it.durationMinutes === 'number' && Number.isFinite(it.durationMinutes)
          ? Math.max(0, Math.round(it.durationMinutes)) : 0,
        ...(it.url?.startsWith('https://') ? { url: it.url } : {}),
      }));

    const poster = body.thumbnailUrl ?? body.items.find((it) => it.thumbnailUrl?.startsWith('https://'))?.thumbnailUrl;
    return {
      ok: true,
      data: {
        source: 'relay',
        taskInput: {
          title: body.title?.trim() || `YouTube Playlist (${parsed.playlistId})`,
          category: 'playlist', categoryId: 'playlist', profileId: targetProfileId,
          priority: 'medium', scheduleType: 'anytime',
          sourcePlaylistId: parsed.playlistId, sourcePlaylistUrl: parsed.canonicalUrl,
          ...(poster?.startsWith('https://') ? { backgroundUrl: poster } : {}),
          resources: [{ label: 'YouTube Playlist', url: parsed.canonicalUrl, type: 'playlist' }],
          subtasks,
        },
        notice: `Imported ${subtasks.length} videos via YouTube relay worker.`,
      },
    };
  } catch (err) {
    return { ok: false, error: `Could not reach YouTube relay: ${err instanceof Error ? err.message : String(err)}` };
  }
}
