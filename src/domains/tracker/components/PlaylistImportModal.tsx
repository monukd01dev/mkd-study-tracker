/**
 * YouTube Playlist -> Task & Subtasks Import Modal.
 * Auto Fetch tries optional youtubeRelayUrl first, then BYOK YouTube Data API v3;
 * also supports Paste JSON and URL Starter Fallback.
 */

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, FileJson, Link2, ListVideo, Loader2, X } from 'lucide-react';
import { useTrackerStore } from '../store';
import type { ParseResult, TaskItem } from '../types';
import {
  buildPlaylistFromPastedJson, buildStarterPlaylistTask, fetchYoutubePlaylistViaApi,
  fetchYoutubePlaylistViaRelay, readYoutubeApiKey, saveYoutubeApiKey,
} from '../youtubePlaylist';

interface PlaylistImportModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onAddTask: (input: unknown) => ParseResult<TaskItem>;
}

type ImportMode = 'api' | 'json' | 'url';
const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function PlaylistImportModal({ isOpen, onClose, onAddTask }: PlaylistImportModalProps) {
  const { syncConfig, setSyncConfig } = useTrackerStore();
  const [mode, setMode] = useState<ImportMode>('api');
  const [playlistUrl, setPlaylistUrl] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [relayUrl, setRelayUrl] = useState(syncConfig.youtubeRelayUrl ?? '');
  const [apiKey, setApiKey] = useState(() => readYoutubeApiKey());
  const [rawJson, setRawJson] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setRelayUrl(syncConfig.youtubeRelayUrl ?? '');
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose, syncConfig.youtubeRelayUrl]);

  const finishImport = (taskInput: Record<string, unknown>) => {
    const added = onAddTask(taskInput);
    if (!added.ok) { setError(added.errors.map((e) => e.message).join(' • ')); return; }
    setRawJson(''); setPlaylistUrl(''); setCustomTitle(''); onClose();
  };

  const handleImport = async () => {
    setError('');
    if (mode === 'api') {
      const cleanRelay = relayUrl.trim();
      setSyncConfig({ youtubeRelayUrl: cleanRelay || undefined });
      saveYoutubeApiKey(apiKey);
      setBusy(true);
      let relayErr = '';
      if (cleanRelay) {
        const viaRelay = await fetchYoutubePlaylistViaRelay(playlistUrl, cleanRelay);
        if (viaRelay.ok) { setBusy(false); finishImport(viaRelay.data.taskInput); return; }
        relayErr = viaRelay.error;
      }
      if (apiKey.trim()) {
        const viaApi = await fetchYoutubePlaylistViaApi(playlistUrl, apiKey);
        setBusy(false);
        if (viaApi.ok) { finishImport(viaApi.data.taskInput); return; }
        setError(relayErr ? `${relayErr} Fallback API failed: ${viaApi.error}` : viaApi.error);
        return;
      }
      setBusy(false);
      setError(relayErr || 'Provide a YouTube Relay URL or YouTube Data API v3 key, or switch to Paste JSON / URL Starter.');
      return;
    }

    if (mode === 'json') {
      const res = buildPlaylistFromPastedJson(rawJson, customTitle, playlistUrl);
      if (!res.ok) { setError(res.errors.map((e) => `${e.path}: ${e.message}`).join(' • ')); return; }
      finishImport(res.data.taskInput); return;
    }

    const res = buildStarterPlaylistTask(playlistUrl, customTitle);
    if (!res.ok) { setError(res.errors.map((e) => e.message).join(' • ')); return; }
    finishImport(res.data.taskInput);
  };

  const transition = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={transition} onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs" style={{ backgroundColor: 'var(--oled-backdrop)' }}
        >
          <motion.div
            role="dialog" aria-modal="true" aria-labelledby="yt-import-title"
            onClick={(e) => e.stopPropagation()}
            initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduceMotion ? undefined : { opacity: 0, y: 6, scale: 0.98 }}
            transition={transition} className="card card--flush flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3 border-b px-6 py-4" style={BORDER}>
              <div className="flex items-center gap-2.5">
                <ListVideo className="h-5 w-5 text-red-400" aria-hidden="true" />
                <h2 id="yt-import-title" className="text-lg font-semibold">Import YouTube Playlist</h2>
              </div>
              <button type="button" onClick={onClose} aria-label="Close playlist importer" className="button button--ghost button--icon"><X className="h-4 w-4" aria-hidden="true" /></button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Playlist import mode">
                <button type="button" role="tab" aria-selected={mode === 'api'} onClick={() => { setMode('api'); setError(''); }} className={`text-xs ${mode === 'api' ? 'button' : 'button button--ghost'}`} style={mode === 'api' ? { boxShadow: 'none' } : undefined}><ListVideo className="h-3.5 w-3.5" aria-hidden="true" /><span>Auto Fetch</span></button>
                <button type="button" role="tab" aria-selected={mode === 'json'} onClick={() => { setMode('json'); setError(''); }} className={`text-xs ${mode === 'json' ? 'button' : 'button button--ghost'}`} style={mode === 'json' ? { boxShadow: 'none' } : undefined}><FileJson className="h-3.5 w-3.5" aria-hidden="true" /><span>Paste JSON</span></button>
                <button type="button" role="tab" aria-selected={mode === 'url'} onClick={() => { setMode('url'); setError(''); }} className={`text-xs ${mode === 'url' ? 'button' : 'button button--ghost'}`} style={mode === 'url' ? { boxShadow: 'none' } : undefined}><Link2 className="h-3.5 w-3.5" aria-hidden="true" /><span>URL Starter</span></button>
              </div>

              <div>
                <label htmlFor="yt-url-input" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Playlist URL {mode !== 'json' && '*'}</label>
                <input id="yt-url-input" type="url" value={playlistUrl} onChange={(e) => setPlaylistUrl(e.target.value)} placeholder="https://www.youtube.com/playlist?list=..." className="input text-xs" />
              </div>

              {mode === 'api' && (
                <div className="space-y-3">
                  <div>
                    <label htmlFor="yt-relay-input" className="mb-1 block text-xs font-semibold uppercase tracking-wider">YouTube Relay Worker URL (Optional — tried first)</label>
                    <input id="yt-relay-input" type="url" value={relayUrl} onChange={(e) => setRelayUrl(e.target.value)} placeholder="https://your-yt-relay.example/playlist" className="input code text-xs" />
                  </div>
                  <div>
                    <label htmlFor="yt-key-input" className="mb-1 block text-xs font-semibold uppercase tracking-wider">YouTube Data API v3 Key (Fallback, Session Only)</label>
                    <input id="yt-key-input" type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="AIza... (never bundled or saved to Gist)" autoComplete="off" className="input code text-xs" />
                  </div>
                </div>
              )}

              {mode !== 'api' && (
                <div>
                  <label htmlFor="yt-title-input" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Task Title {mode === 'json' ? '(optional if in JSON)' : '(optional)'}</label>
                  <input id="yt-title-input" value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} placeholder="e.g., Full Stack Next.js Playlist" className="input text-xs" />
                </div>
              )}

              {mode === 'json' && (
                <div>
                  <label htmlFor="yt-json-input" className="mb-1 block text-xs font-semibold uppercase tracking-wider">Playlist JSON</label>
                  <textarea id="yt-json-input" rows={7} value={rawJson} onChange={(e) => setRawJson(e.target.value)} placeholder='{"title":"My Playlist","subtasks":[{"title":"Lesson 1","durationMinutes":35,"url":"https://youtube.com/watch?v=..."}]}' spellCheck={false} className="input code resize-y text-xs" />
                </div>
              )}

              {mode === 'url' && (
                <p className="rounded-lg border p-3 text-xs opacity-80" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                  Creates a starter playlist task with the link attached right away—handy without a relay or API key.
                </p>
              )}

              {error && (
                <p role="alert" className="accent-gold inline-flex items-start gap-1.5 text-xs font-medium">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span>{error}</span>
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t px-6 py-4" style={BORDER}>
              <button type="button" onClick={onClose} className="button button--ghost text-xs">Cancel</button>
              <button type="button" disabled={busy} onClick={() => void handleImport()} className="button text-xs disabled:opacity-50">
                {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                <span>{mode === 'api' ? 'Fetch & Import' : mode === 'json' ? 'Import Playlist JSON' : 'Create Starter Task'}</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
