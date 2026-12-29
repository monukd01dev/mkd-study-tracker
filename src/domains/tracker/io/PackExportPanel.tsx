/**
 * Selective community-shareable JSON Export panel:
 * - Whole App ('app-backup') -> mkd-full-backup.json
 * - Book Reader ('reader-pack') -> selective Books, Categories, Progress, Notes
 * - Single Study Profile ('profile-pack') -> dropdown + selective Tasks, Checklists, Categories, Progress
 * Secrets (API keys, PAT tokens, relay secrets) are always stripped automatically.
 */

import { useState } from 'react';
import { Download } from 'lucide-react';
import { getProfileMode } from '../core/profiles';
import { useTrackerStore } from '../state/store';
import { buildAppBackupPack, buildProfileExportPack, buildReaderExportPack } from './jsonPackActions';
import { buildPackFilename, downloadJsonPack, type PackType, summarizeExportPack } from './jsonPackSchema';

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function PackExportPanel() {
  const profiles = useTrackerStore((s) => s.profiles);
  const showToast = useTrackerStore((s) => s.showToast);
  const studyProfiles = profiles.filter((p) => getProfileMode(p) === 'study');

  const [packType, setPackType] = useState<PackType>('app-backup');
  const [selectedProfileId, setSelectedProfileId] = useState(studyProfiles[0]?.id ?? '');
  const [appResetProgress, setAppResetProgress] = useState(false);
  const [rBooks, setRBooks] = useState(true); const [rCats, setRCats] = useState(true);
  const [rProg, setRProg] = useState(true); const [rNotes, setRNotes] = useState(true);
  const [pTasks, setPTasks] = useState(true); const [pChk, setPChk] = useState(true);
  const [pCats, setPCats] = useState(true); const [pProg, setPProg] = useState(false);

  const handleExport = () => {
    const state = useTrackerStore.getState();
    let pack;
    let filename;
    if (packType === 'app-backup') {
      pack = buildAppBackupPack(state, appResetProgress);
      filename = buildPackFilename('app-backup');
    } else if (packType === 'reader-pack') {
      pack = buildReaderExportPack(state, { includeBooks: rBooks, includeCats: rCats, includeProgress: rProg, includeNotes: rNotes });
      filename = buildPackFilename('reader-pack');
    } else {
      const pid = selectedProfileId || studyProfiles[0]?.id;
      if (!pid) { showToast('No Study profile available to export.', { tone: 'warning' }); return; }
      const prof = profiles.find((p) => p.id === pid);
      pack = buildProfileExportPack(state, pid, { includeTasks: pTasks, includeChecklists: pChk, includeCats: pCats, includeProgress: pProg });
      filename = buildPackFilename('profile-pack', prof?.name);
    }
    downloadJsonPack(pack, filename);
    const sum = summarizeExportPack(pack);
    showToast(`Exported ${filename} (${sum.tasks} tasks, ${sum.checklists} checklists, ${sum.books} books)`, { tone: 'success' });
  };

  const tabs: readonly { id: PackType; label: string }[] = [
    { id: 'app-backup', label: 'Whole App' },
    { id: 'reader-pack', label: 'Book Reader' },
    { id: 'profile-pack', label: 'Study Profile' },
  ];

  return (
    <div className="space-y-3 rounded-lg border p-4" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">Selective JSON Export</h3>
          <p className="text-[11px] opacity-70">Share packs safely — API keys, PATs, and relay secrets are always stripped.</p>
        </div>
        <div role="group" aria-label="Export pack type" className="flex gap-1 rounded-lg border p-0.5" style={{ ...BORDER, backgroundColor: 'var(--oled-black)' }}>
          {tabs.map((t) => (
            <button key={t.id} type="button" onClick={() => setPackType(t.id)} aria-pressed={packType === t.id} className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${packType === t.id ? 'button px-2.5 py-1' : 'cursor-pointer opacity-75 hover:opacity-100'}`} style={packType === t.id ? { boxShadow: 'none' } : undefined}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {packType === 'app-backup' && (
        <label className="flex cursor-pointer items-center gap-2 text-xs">
          <input type="checkbox" checked={appResetProgress} onChange={(e) => setAppResetProgress(e.target.checked)} className="oled-checkbox" />
          <span>Export as clean template (reset all completion progress &amp; checks)</span>
        </label>
      )}

      {packType === 'reader-pack' && (
        <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={rBooks} onChange={(e) => setRBooks(e.target.checked)} className="oled-checkbox" /><span>Books</span></label>
          <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={rCats} onChange={(e) => setRCats(e.target.checked)} className="oled-checkbox" /><span>Reader Categories</span></label>
          <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={rProg} onChange={(e) => setRProg(e.target.checked)} className="oled-checkbox" /><span>Reading Progress</span></label>
          <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={rNotes} onChange={(e) => setRNotes(e.target.checked)} className="oled-checkbox" /><span>Notes</span></label>
        </div>
      )}

      {packType === 'profile-pack' && (
        <div className="space-y-2.5">
          <select value={selectedProfileId} onChange={(e) => setSelectedProfileId(e.target.value)} aria-label="Select study profile to export" className="input py-1.5 text-xs">
            {studyProfiles.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
            <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={pTasks} onChange={(e) => setPTasks(e.target.checked)} className="oled-checkbox" /><span>Tasks &amp; Sections</span></label>
            <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={pChk} onChange={(e) => setPChk(e.target.checked)} className="oled-checkbox" /><span>Checklists</span></label>
            <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={pCats} onChange={(e) => setPCats(e.target.checked)} className="oled-checkbox" /><span>Categories</span></label>
            <label className="flex cursor-pointer items-center gap-2"><input type="checkbox" checked={pProg} onChange={(e) => setPProg(e.target.checked)} className="oled-checkbox" /><span>Completion Progress</span></label>
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button type="button" onClick={handleExport} className="button text-xs">
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export {packType === 'app-backup' ? 'Full Backup' : packType === 'reader-pack' ? 'Reader Pack' : 'Profile Pack'}</span>
        </button>
      </div>
    </div>
  );
}
