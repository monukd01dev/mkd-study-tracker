/**
 * Drag-and-drop + file-picker JSON Pack Importer supporting 3 safe modes:
 * - 'app-backup': Merge or Replace All (2-step confirm)
 * - 'reader-pack': Merge or Replace into active Reader profile only
 * - 'profile-pack': Create as New Profile (safe default) or Merge into selected Study profile
 */

import { type DragEvent, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Upload, X } from 'lucide-react';
import { getProfileMode } from '../core/profiles';
import { saveSafetyBackup } from '../../cloud/services/safetyVault';
import { useCloudSyncStore } from '../../cloud/state/useCloudSyncStore';
import { buildSyncSnapshot } from '../sync/snapshot';
import { useTrackerStore } from '../state/store';
import { applyAppBackupPatch, applyProfilePackPatch, applyReaderPackPatch } from './jsonPackActions';
import { type ExportPack, parseExportPack, summarizeExportPack } from './jsonPackSchema';

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function PackImportDropzone() {
  const profiles = useTrackerStore((s) => s.profiles);
  const applyPackPatch = useTrackerStore((s) => s.applyPackPatch);
  const showToast = useTrackerStore((s) => s.showToast);
  const inputRef = useRef<HTMLInputElement>(null);

  const studyProfiles = profiles.filter((p) => getProfileMode(p) === 'study');
  const readerProfiles = profiles.filter((p) => getProfileMode(p) === 'reader');

  const [dragging, setDragging] = useState(false);
  const [pack, setPack] = useState<ExportPack | null>(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [confirmReplaceApp, setConfirmReplaceApp] = useState(false);
  const [profileMode, setProfileMode] = useState<'new' | 'merge'>('new');
  const [newProfileName, setNewProfileName] = useState('');
  const [targetStudyId, setTargetStudyId] = useState(studyProfiles[0]?.id ?? '');

  const loadFile = async (file: File | undefined) => {
    if (!file) return;
    setError(''); setConfirmReplaceApp(false);
    try {
      const text = await file.text();
      const parsed = parseExportPack(text);
      if (!parsed.ok) { setPack(null); setError(parsed.errors.map((e) => `${e.path}: ${e.message}`).join(' • ')); return; }
      setPack(parsed.data); setFileName(file.name);
      setNewProfileName(parsed.data.sourceProfileName || parsed.data.profiles?.[0]?.name || 'Imported Profile');
      setProfileMode('new');
    } catch { setPack(null); setError('Could not read file.'); }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault(); setDragging(false);
    void loadFile(e.dataTransfer.files?.[0]);
  };

  const resetLoaded = () => { setPack(null); setFileName(''); setError(''); setConfirmReplaceApp(false); if (inputRef.current) inputRef.current.value = ''; };

  const backupBeforeImport = () => {
    saveSafetyBackup('json-import', JSON.stringify(buildSyncSnapshot(useTrackerStore.getState())));
    useCloudSyncStore.getState().bumpVaultRevision();
  };

  const runAppImport = (mode: 'merge' | 'replace') => {
    if (!pack) return;
    backupBeforeImport();
    const state = useTrackerStore.getState();
    applyPackPatch(applyAppBackupPatch(state, pack, mode), mode === 'replace' ? 'Replaced all data from backup pack' : 'Merged backup pack into tracker');
    resetLoaded();
  };

  const runReaderImport = (mode: 'merge' | 'replace') => {
    if (!pack) return;
    const target = readerProfiles[0];
    if (!target) { showToast('Create a Book Reader profile first.', { tone: 'warning' }); return; }
    backupBeforeImport();
    applyPackPatch(applyReaderPackPatch(useTrackerStore.getState(), pack, target.id, mode), `${mode === 'replace' ? 'Replaced' : 'Merged'} books in ${target.name}`);
    resetLoaded();
  };

  const runProfileImport = () => {
    if (!pack) return;
    const res = applyProfilePackPatch(useTrackerStore.getState(), pack, {
      createNew: profileMode === 'new', newName: newProfileName, targetProfileId: targetStudyId || studyProfiles[0]?.id,
    });
    if (!res) { showToast('Select a valid Study profile.', { tone: 'warning' }); return; }
    backupBeforeImport();
    applyPackPatch(res.patch, profileMode === 'new' ? `Created profile "${res.profileName}" from pack` : `Merged pack into "${res.profileName}"`);
    resetLoaded();
  };

  const sum = pack ? summarizeExportPack(pack) : null;

  return (
    <div className="space-y-3 rounded-lg border p-4" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
      <div>
        <h3 className="text-sm font-semibold">Import JSON Pack</h3>
        <p className="text-[11px] opacity-70">Drop any <code className="code rounded px-1">app-backup</code>, <code className="code rounded px-1">reader-pack</code>, or <code className="code rounded px-1">profile-pack</code> file to preview before importing.</p>
      </div>

      {!pack ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          role="button" tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click(); } }}
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 text-center transition-colors"
          style={{ borderColor: dragging ? 'var(--oled-accent)' : 'var(--oled-hover-border)', backgroundColor: dragging ? 'rgba(var(--oled-accent-rgb), 0.08)' : 'var(--oled-black)' }}
        >
          <Upload className="accent-main h-5 w-5" aria-hidden="true" />
          <span className="text-xs font-semibold">Drag &amp; drop a JSON pack here, or click to browse</span>
          <input ref={inputRef} type="file" accept=".json,application/json" className="hidden" onChange={(e) => void loadFile(e.target.files?.[0])} />
        </div>
      ) : (
        <div className="space-y-3 rounded-lg border p-3" style={{ ...BORDER, backgroundColor: 'var(--oled-black)' }}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <CheckCircle2 className="accent-main h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate text-xs font-semibold">{fileName}</span>
                <span className="code rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase">{pack.packType}</span>
              </div>
              {sum && <p className="text-[11px] opacity-80">{sum.profiles} profiles • {sum.tasks} tasks • {sum.checklists} checklists • {sum.books} books • {sum.categories} categories</p>}
            </div>
            <button type="button" onClick={resetLoaded} aria-label="Remove loaded file" className="button button--ghost button--icon"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>
          </div>

          {pack.packType === 'app-backup' && (
            confirmReplaceApp ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded border px-3 py-2 text-xs" style={{ borderColor: 'var(--oled-danger)' }}>
                <span>Replace ALL local data with this backup?</span>
                <div className="flex gap-1.5"><button type="button" onClick={() => setConfirmReplaceApp(false)} className="button button--ghost px-2 py-1 text-xs">Cancel</button><button type="button" onClick={() => runAppImport('replace')} className="button px-2.5 py-1 text-xs" style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)', boxShadow: 'none' }}>Confirm Replace</button></div>
              </div>
            ) : (
              <div className="flex flex-wrap justify-end gap-2">
                <button type="button" onClick={() => setConfirmReplaceApp(true)} className="button button--ghost text-xs">Replace All</button>
                <button type="button" onClick={() => runAppImport('merge')} className="button text-xs" style={{ boxShadow: 'none' }}>Merge</button>
              </div>
            )
          )}

          {pack.packType === 'reader-pack' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs opacity-75">Target: <strong>{readerProfiles[0]?.name ?? 'No Reader profile'}</strong></span>
              <div className="flex gap-2">
                <button type="button" onClick={() => runReaderImport('replace')} disabled={!readerProfiles.length} className="button button--ghost text-xs disabled:opacity-40">Replace Books</button>
                <button type="button" onClick={() => runReaderImport('merge')} disabled={!readerProfiles.length} className="button text-xs disabled:opacity-40" style={{ boxShadow: 'none' }}>Merge Books</button>
              </div>
            </div>
          )}

          {pack.packType === 'profile-pack' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap gap-2 text-xs">
                <button type="button" onClick={() => setProfileMode('new')} aria-pressed={profileMode === 'new'} className={profileMode === 'new' ? 'button px-2.5 py-1 text-xs' : 'button button--ghost px-2.5 py-1 text-xs'} style={profileMode === 'new' ? { boxShadow: 'none' } : undefined}>Create as New Profile</button>
                <button type="button" onClick={() => setProfileMode('merge')} aria-pressed={profileMode === 'merge'} disabled={!studyProfiles.length} className={profileMode === 'merge' ? 'button px-2.5 py-1 text-xs' : 'button button--ghost px-2.5 py-1 text-xs'} style={profileMode === 'merge' ? { boxShadow: 'none' } : undefined}>Merge into Existing</button>
              </div>
              {profileMode === 'new' ? (
                <input value={newProfileName} onChange={(e) => setNewProfileName(e.target.value)} placeholder="New profile name..." aria-label="New profile name" className="input py-1.5 text-xs" />
              ) : (
                <select value={targetStudyId} onChange={(e) => setTargetStudyId(e.target.value)} aria-label="Select target study profile" className="input py-1.5 text-xs">{studyProfiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
              )}
              <div className="flex justify-end"><button type="button" onClick={runProfileImport} className="button text-xs" style={{ boxShadow: 'none' }}>Import Profile Pack</button></div>
            </div>
          )}
        </div>
      )}

      {error && (
        <div role="alert" className="accent-gold flex items-start gap-2 rounded-lg border p-2.5 text-xs" style={{ borderColor: 'var(--oled-gold)', backgroundColor: 'var(--oled-black)' }}>
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span>{error}</span>
        </div>
      )}
    </div>
  );
}
