/**
 * YouTube Playlist -> Task & Subtasks importer.
 * Supports YouTube Data API v3 (BYOK key, never hardcoded), pasted playlist JSON,
 * and URL-only starter task fallback.
 */

import { parseSubtasksJson } from '../core/schema';
import type { ParseResult, Subtask } from '../core/types';

export interface ParsedPlaylistUrl { readonly playlistId: string; readonly canonicalUrl: string; }
export interface PlaylistImportResult { readonly taskInput: Record<string, unknown>; readonly notice?: string; readonly source: 'relay' | 'api' | 'json' | 'url-fallback'; }

const YT_KEY_STORAGE = 'kd-tracker-yt-api-key';
export const readYoutubeApiKey = (): string => { try { return window.sessionStorage.getItem(YT_KEY_STORAGE)?.trim() ?? ''; } catch { return ''; } };
export const saveYoutubeApiKey = (key: string): void => {
  try { const c = key.trim(); if (c) window.sessionStorage.setItem(YT_KEY_STORAGE, c); else window.sessionStorage.removeItem(YT_KEY_STORAGE); } catch { /* ignore */ }
};

/** Extract playlist ID from youtube.com/playlist, watch?v=...&list=..., or music.youtube.com URLs. */
export function parseYoutubePlaylistUrl(rawUrl: string): ParsedPlaylistUrl | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const u = new URL(trimmed);
    const host = u.hostname.toLowerCase();
    const isYt = host === 'youtube.com' || host === 'www.youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com';
    if (!isYt) return null;
    const listId = u.searchParams.get('list')?.trim();
    if (!listId || !/^[a-zA-Z0-9_-]{8,}$/.test(listId)) return null;
    const base = host === 'music.youtube.com' ? 'https://music.youtube.com' : 'https://www.youtube.com';
    return { playlistId: listId, canonicalUrl: `${base}/playlist?list=${encodeURIComponent(listId)}` };
  } catch {
    return null;
  }
}

/** Convert YouTube ISO-8601 duration (e.g. PT1H12M35S) into rounded base-60 minutes. */
export function parseIsoDurationToMinutes(iso: string): number {
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i.exec(iso.trim());
  if (!m) return 0;
  const hrs = Number(m[1] ?? 0);
  const mins = Number(m[2] ?? 0);
  const secs = Number(m[3] ?? 0);
  return Math.max(0, Math.round(hrs * 60 + mins + secs / 60));
}

export { fetchYoutubePlaylistViaRelay } from './youtubePlaylistRelay';

/** Fetch full playlist metadata, items, and video durations via YouTube Data API v3. */
export async function fetchYoutubePlaylistViaApi(
  playlistUrl: string, apiKey: string, targetProfileId: string,
): Promise<{ ok: true; data: PlaylistImportResult } | { ok: false; error: string }> {
  const parsed = parseYoutubePlaylistUrl(playlistUrl);
  if (!parsed) return { ok: false, error: 'Enter a valid YouTube or YouTube Music playlist URL containing list=...' };
  const key = apiKey.trim();
  if (!key) return { ok: false, error: 'YouTube Data API v3 key is required for automatic fetching.' };
  if (!targetProfileId.trim()) return { ok: false, error: 'No active study profile selected.' };

  const base = 'https://www.googleapis.com/youtube/v3';
  try {
    const metaRes = await fetch(`${base}/playlists?part=snippet&id=${encodeURIComponent(parsed.playlistId)}&key=${encodeURIComponent(key)}`);
    if (!metaRes.ok) {
      const body = (await metaRes.json().catch(() => ({}))) as { error?: { message?: string } };
      return { ok: false, error: body.error?.message || `YouTube API HTTP ${metaRes.status}.` };
    }
    const metaJson = (await metaRes.json()) as { items?: Array<{ snippet?: { title?: string; description?: string; thumbnails?: { maxres?: { url?: string }; high?: { url?: string }; medium?: { url?: string } } } }> };
    const info = metaJson.items?.[0]?.snippet;
    const items: Array<{ videoId: string; title: string }> = [];
    let pageToken = '';
    for (let page = 0; page < 10; page++) {
      const url = `${base}/playlistItems?part=snippet,contentDetails&maxResults=50&playlistId=${encodeURIComponent(parsed.playlistId)}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}&key=${encodeURIComponent(key)}`;
      const res = await fetch(url);
      if (!res.ok) return { ok: false, error: `Failed fetching playlist items (HTTP ${res.status}).` };
      const json = (await res.json()) as { nextPageToken?: string; items?: Array<{ snippet?: { title?: string }; contentDetails?: { videoId?: string } }> };
      for (const it of json.items ?? []) {
        const videoId = it.contentDetails?.videoId;
        const title = it.snippet?.title?.trim() ?? '';
        if (videoId && title && title !== 'Deleted video' && title !== 'Private video') items.push({ videoId, title });
      }
      if (!json.nextPageToken) break;
      pageToken = json.nextPageToken;
    }

    const durationById = new Map<string, number>();
    for (let i = 0; i < items.length; i += 50) {
      const batch = items.slice(i, i + 50).map((x) => x.videoId).join(',');
      const vRes = await fetch(`${base}/videos?part=contentDetails&id=${encodeURIComponent(batch)}&key=${encodeURIComponent(key)}`);
      if (!vRes.ok) continue;
      const vJson = (await vRes.json()) as { items?: Array<{ id?: string; contentDetails?: { duration?: string } }> };
      for (const v of vJson.items ?? []) {
        if (v.id && v.contentDetails?.duration) durationById.set(v.id, parseIsoDurationToMinutes(v.contentDetails.duration));
      }
    }

    const thumb = info?.thumbnails?.maxres?.url ?? info?.thumbnails?.high?.url ?? info?.thumbnails?.medium?.url;
    const subtasks = items.map((it) => ({
      title: it.title,
      durationMinutes: durationById.get(it.videoId) ?? 0,
      url: `https://www.youtube.com/watch?v=${encodeURIComponent(it.videoId)}&list=${encodeURIComponent(parsed.playlistId)}`,
    }));

    return {
      ok: true,
      data: {
        source: 'api',
        taskInput: {
          title: info?.title?.trim() || `YouTube Playlist (${parsed.playlistId})`,
          description: info?.description?.slice(0, 220) ?? '',
          category: 'playlist', categoryId: 'playlist', profileId: targetProfileId, priority: 'medium', scheduleType: 'anytime',
          sourcePlaylistId: parsed.playlistId, sourcePlaylistUrl: parsed.canonicalUrl,
          ...(thumb?.startsWith('https://') ? { backgroundUrl: thumb } : {}),
          resources: [{ label: 'YouTube Playlist', url: parsed.canonicalUrl, type: 'playlist' }],
          subtasks,
        },
        notice: `Imported ${subtasks.length} videos from YouTube Data API v3.`,
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, error: `Could not reach YouTube API: ${msg}` };
  }
}

/** Build a task from pasted playlist JSON (title + subtasks array, offline friendly). */
export function buildPlaylistFromPastedJson(rawJson: string, fallbackTitle: string, targetProfileId: string, playlistUrl?: string): ParseResult<PlaylistImportResult> {
  let title = fallbackTitle.trim();
  let subtasksSource = rawJson;
  try {
    const obj = JSON.parse(rawJson) as Record<string, unknown>;
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
      if (typeof obj.title === 'string' && obj.title.trim()) title = obj.title.trim();
      if (Array.isArray(obj.subtasks)) subtasksSource = JSON.stringify(obj.subtasks);
      else if (Array.isArray(obj.videos)) subtasksSource = JSON.stringify(obj.videos);
    }
  } catch { /* let parseSubtasksJson report exact JSON error */ }
  const parsedSubs = parseSubtasksJson(subtasksSource);
  if (!parsedSubs.ok) return parsedSubs;
  const urlMeta = playlistUrl ? parseYoutubePlaylistUrl(playlistUrl) : null;
  const subtasks: Subtask[] = parsedSubs.data;
  return {
    ok: true,
    data: {
      source: 'json',
      taskInput: {
        title: title || 'Imported Playlist', category: 'playlist', categoryId: 'playlist', profileId: targetProfileId,
        priority: 'medium', scheduleType: 'anytime',
        ...(urlMeta ? { sourcePlaylistId: urlMeta.playlistId, sourcePlaylistUrl: urlMeta.canonicalUrl, resources: [{ label: 'YouTube Playlist', url: urlMeta.canonicalUrl, type: 'playlist' }] } : {}),
        subtasks,
      },
      notice: `Parsed ${subtasks.length} videos from pasted JSON.`,
    },
  };
}

/** URL-only starter task fallback when no API key is provided. */
export function buildStarterPlaylistTask(playlistUrl: string, targetProfileId: string, customTitle?: string): ParseResult<PlaylistImportResult> {
  const parsed = parseYoutubePlaylistUrl(playlistUrl);
  if (!parsed) return { ok: false, errors: [{ path: 'url', message: 'Enter a valid YouTube or YouTube Music playlist URL with list=...' }] };
  return {
    ok: true,
    data: {
      source: 'url-fallback',
      taskInput: {
        title: customTitle?.trim() || `YouTube Playlist (${parsed.playlistId.slice(0, 12)})`,
        category: 'playlist', categoryId: 'playlist', profileId: targetProfileId, priority: 'medium', scheduleType: 'anytime',
        sourcePlaylistId: parsed.playlistId, sourcePlaylistUrl: parsed.canonicalUrl,
        resources: [{ label: 'Open Playlist', url: parsed.canonicalUrl, type: 'playlist' }],
        subtasks: [],
      },
      notice: 'Created starter task from playlist URL. Add an API key or paste JSON anytime to populate all videos.',
    },
  };
}
