/**
 * Bento Settings Hub with motion-driven summary cards that open dedicated modals.
 * Keeps activeModal local (no localStorage bloat) and preserves OLED/Light tokens.
 */

import { Suspense, useState } from 'react';
import { AlertTriangle, Calendar, Cloud, Database, FolderKanban, Layers, Palette, ScrollText, Settings } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { LazyChunkBoundary } from '../../../components/ui/LazyChunkBoundary';
import { AccountSettingsCard } from '../../auth/components/AccountSettingsCard';
import { CLOUD_SYNC_MODES } from '../../cloud/config/cloudSyncCopy';
import { useCloudSyncStore } from '../../cloud/state/useCloudSyncStore';
import { formatDisplayDate } from '../core/dateFormat';
import { formatActiveProfileSummary } from '../core/profiles';
import { useTrackerStore } from '../state/store';
import { LazyCategoriesSettingsModal, LazyDataResetModal, LazyDateTimeSettingsModal, LazyMottosSettingsModal, LazyProfilesSettingsModal, LazyScheduleAccentModal, LazySyncSettingsModal } from '../ui/lazyViews';
import { SettingsBentoCard } from './settings/SettingsBentoCard';

type SettingsSectionId = 'profiles' | 'mottos' | 'datetime' | 'appearance' | 'categories' | 'sync' | 'data' | 'danger';

const MODE_LABELS = { manual: 'Manual', daily: 'Daily', interval: 'Interval' } as const;
const SCHEDULE_LABELS = { auto: 'Auto', weekday: 'Weekday', weekend: 'Weekend', all: 'All Tasks' } as const;
const PILL_CLS = 'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium';
const PILL_STYLE = { borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-mist)', color: 'var(--text-supporting)' } as const;

export function SettingsView() {
  const {
    tasks, categories, profiles, activeProfileIds, neonAccent, headerMottos, mottoRotationMode,
    scheduleMode, defaultView, timeFormat, dateFormatPreset, showNavClock, clock24h,
    syncConfig, syncStatus, hasUnsyncedChanges,
  } = useTrackerStore(useShallow((s) => ({
    tasks: s.tasks, categories: s.categories, profiles: s.profiles, activeProfileIds: s.activeProfileIds, neonAccent: s.neonAccent,
    headerMottos: s.headerMottos, mottoRotationMode: s.mottoRotationMode, scheduleMode: s.scheduleMode, defaultView: s.defaultView,
    timeFormat: s.timeFormat, dateFormatPreset: s.dateFormatPreset, showNavClock: s.showNavClock, clock24h: s.clock24h,
    syncConfig: s.syncConfig, syncStatus: s.syncStatus, hasUnsyncedChanges: s.hasUnsyncedChanges,
  })));
  const syncMode = useCloudSyncStore((s) => s.syncMode);
  const [activeModal, setActiveModal] = useState<SettingsSectionId | null>(null);

  const isConfigured = syncConfig.provider === 'github-gist' && Boolean(syncConfig.gistId);
  const syncBadge = !isConfigured
    ? { label: 'Not configured', color: 'var(--oled-text)' }
    : syncStatus === 'conflict' || syncStatus === 'error'
      ? { label: syncStatus === 'conflict' ? 'Conflict' : 'Error', color: 'var(--oled-danger)' }
      : hasUnsyncedChanges
        ? { label: 'Unsaved', color: 'var(--oled-gold)' }
        : { label: 'Synced', color: 'var(--oled-accent)' };

  const close = () => setActiveModal(null);

  return (
    <section aria-label="Tracker settings" className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Settings className="accent-main h-5 w-5" aria-hidden="true" />
          <h2 className="text-xl font-semibold">Settings</h2>
        </div>
        <span className="text-xs opacity-70">Click any card to configure</span>
      </div>

      <AccountSettingsCard />

      {/* Responsive Bento Card Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SettingsBentoCard
          title="Profiles"
          subtitle="Switch, mix, or configure GATE, Govt Exams & Book Reader workspaces."
          icon={<Layers className="accent-main h-5 w-5" aria-hidden="true" />}
          isActive={activeModal === 'profiles'}
          onClick={() => setActiveModal('profiles')}
          pills={<><span className={PILL_CLS} style={PILL_STYLE}>{formatActiveProfileSummary(profiles, activeProfileIds)}</span><span className={PILL_CLS} style={PILL_STYLE}>{profiles.length} profiles</span></>}
        />
        <SettingsBentoCard
          title="Header Mottos"
          subtitle="Manage sacred lines and rotating Bhagavad Gita shlokas."
          icon={<ScrollText className="accent-gold h-5 w-5" aria-hidden="true" />}
          isActive={activeModal === 'mottos'}
          onClick={() => setActiveModal('mottos')}
          pills={<><span className={PILL_CLS} style={PILL_STYLE}>{MODE_LABELS[mottoRotationMode]}</span><span className={PILL_CLS} style={PILL_STYLE}>{headerMottos.length} saved</span></>}
        />
        <SettingsBentoCard
          title="Date & Time"
          subtitle="Display format, navbar clock visibility, and 12h/24h style."
          icon={<Calendar className="accent-main h-5 w-5" aria-hidden="true" />}
          isActive={activeModal === 'datetime'}
          onClick={() => setActiveModal('datetime')}
          pills={<><span className={PILL_CLS} style={PILL_STYLE}>{formatDisplayDate(new Date(), dateFormatPreset)}</span><span className={PILL_CLS} style={PILL_STYLE}>{clock24h ? '24h' : '12h'} • {showNavClock ? 'Nav ON' : 'Nav OFF'}</span></>}
        />
        <SettingsBentoCard
          title="Schedule & Accent"
          subtitle="Auto weekday/weekend focus, delete safety, and neon accent."
          icon={<Palette className="accent-main h-5 w-5" aria-hidden="true" />}
          isActive={activeModal === 'appearance'}
          onClick={() => setActiveModal('appearance')}
          pills={<><span className={PILL_CLS} style={PILL_STYLE}>{SCHEDULE_LABELS[scheduleMode]}</span><span className={PILL_CLS} style={PILL_STYLE}><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: 'var(--accent)' }} aria-hidden="true" />{neonAccent.toUpperCase()}</span></>}
        />
        <SettingsBentoCard
          title="Categories & Layout"
          subtitle="Color-coded tags, duration notation, and landing view."
          icon={<FolderKanban className="accent-main h-5 w-5" aria-hidden="true" />}
          isActive={activeModal === 'categories'}
          onClick={() => setActiveModal('categories')}
          pills={<><span className={PILL_CLS} style={PILL_STYLE}>{categories.length} categories</span><span className={PILL_CLS} style={PILL_STYLE}>{timeFormat === 'base60' ? 'Base-60' : 'Decimal'}</span><span className={`${PILL_CLS} capitalize`} style={PILL_STYLE}>{defaultView}</span></>}
        />
        <SettingsBentoCard
          title="Cloud Sync"
          subtitle="Choose Local Only, GitHub Gist (BYOK), or Firebase Cloud Account."
          icon={<Cloud className="accent-main h-5 w-5" aria-hidden="true" />}
          isActive={activeModal === 'sync'}
          onClick={() => setActiveModal('sync')}
          pills={<><span className={PILL_CLS} style={PILL_STYLE}>{CLOUD_SYNC_MODES[syncMode].shortLabel}</span><span className={PILL_CLS} style={PILL_STYLE}><span className="h-2 w-2 rounded-full" style={{ backgroundColor: syncMode === 'gist' ? syncBadge.color : 'var(--accent)' }} aria-hidden="true" />{syncMode === 'gist' ? syncBadge.label : CLOUD_SYNC_MODES[syncMode].badge}</span></>}
        />
        <SettingsBentoCard
          title="Demo & Backup Data"
          subtitle="Seed sample playlists or download a local JSON backup."
          icon={<Database className="accent-purple h-5 w-5" aria-hidden="true" />}
          isActive={activeModal === 'data'}
          onClick={() => setActiveModal('data')}
          pills={<><span className={PILL_CLS} style={PILL_STYLE}>{tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}</span><span className={PILL_CLS} style={PILL_STYLE}>JSON Ready</span></>}
        />
        <SettingsBentoCard
          danger
          fullWidth
          title="Danger Zone — Reset Data"
          subtitle="Permanently wipe local tasks, recycle bin, categories, and settings."
          icon={<AlertTriangle className="h-5 w-5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />}
          isActive={activeModal === 'danger'}
          onClick={() => setActiveModal('danger')}
          pills={<span className={PILL_CLS} style={{ borderColor: 'color-mix(in srgb, var(--oled-danger) 40%, var(--oled-border))', color: 'var(--oled-danger)', backgroundColor: 'color-mix(in srgb, var(--oled-danger) 8%, var(--oled-surface))' }}>Type-to-confirm required</span>}
        />
      </div>

      {/* Dedicated Setting Modals (lazy-loaded on demand) */}
      <LazyChunkBoundary resetKey={activeModal} onErrorReset={close}>
        <Suspense fallback={null}>
          {activeModal === 'profiles' && <LazyProfilesSettingsModal isOpen onClose={close} />}
          {activeModal === 'mottos' && <LazyMottosSettingsModal isOpen onClose={close} />}
          {activeModal === 'datetime' && <LazyDateTimeSettingsModal isOpen onClose={close} />}
          {activeModal === 'appearance' && <LazyScheduleAccentModal isOpen onClose={close} />}
          {activeModal === 'categories' && <LazyCategoriesSettingsModal isOpen onClose={close} onOpenAppearance={() => setActiveModal('appearance')} />}
          {activeModal === 'sync' && <LazySyncSettingsModal isOpen onClose={close} />}
          {(activeModal === 'data' || activeModal === 'danger') && <LazyDataResetModal isOpen mode={activeModal === 'danger' ? 'danger' : 'data'} onClose={close} />}
        </Suspense>
      </LazyChunkBoundary>
    </section>
  );
}
