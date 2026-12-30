/**
 * Responsive OLED header bar:
 * - Mobile (< md): Minimal brand/profile pill, primary + Add action, and Hamburger drawer.
 * - Desktop (md+): 3-column bar with motto crossfade, date/clock chips, and quick actions.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BookOpen, CalendarClock, Clock, Coffee, Contrast, FileJson, FolderKanban, ListVideo, Menu, Moon, Plus, Settings, SquarePlus, Sun, Trash2 } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { HeaderAccountButton } from '../../domains/auth/components/HeaderAccountButton';
import { useIsSafeMode } from '../../domains/cloud/hooks/useIsSafeMode';
import { ProfileSwitcher } from '../../domains/tracker/components/ProfileSwitcher';
import { formatDisplayDate, formatDisplayTime, msUntilNextMinute } from '../../domains/tracker/core/dateFormat';
import { msUntilNextMottoTick, resolveActiveMotto } from '../../domains/tracker/core/mottoSelector';
import { getActiveAppMode } from '../../domains/tracker/core/profiles';
import { useTrackerStore } from '../../domains/tracker/state/store';
import type { AppView, DateFormatPreset, MottoRotationMode } from '../../domains/tracker/core/types';
import type { ThemeMode } from '../../hooks/useTheme';
import { ActionTooltip } from '../ui/ActionTooltip';
import { HeaderMotto } from './HeaderMotto';
import { MobileNavDrawer } from './MobileNavDrawer';

interface AppHeaderProps {
  readonly theme: ThemeMode; readonly activeView: AppView; readonly deletedCount: number;
  readonly isHeroDateVisible: boolean; readonly dateFormatPreset: DateFormatPreset;
  readonly showNavClock: boolean; readonly clock24h: boolean;
  readonly headerMottos: readonly string[]; readonly mottoRotationMode: MottoRotationMode;
  readonly mottoIntervalMinutes: number; readonly activeMottoIndex: number;
  readonly onSelectView: (view: AppView) => void; readonly onToggleTheme: () => void;
  readonly onOpenAddModal: () => void; readonly onOpenImportModal: () => void; readonly onOpenPlaylistModal: () => void;
}

export function AppHeader({
  theme, activeView, deletedCount, isHeroDateVisible, dateFormatPreset, showNavClock, clock24h,
  headerMottos, mottoRotationMode, mottoIntervalMinutes, activeMottoIndex,
  onSelectView, onToggleTheme, onOpenAddModal, onOpenImportModal, onOpenPlaylistModal,
}: AppHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const headerRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const isSafeMode = useIsSafeMode();
  const themeLabel = theme === 'dark' ? 'Switch to Light mode' : theme === 'light' ? 'Switch to Warm Paper' : theme === 'warm' ? 'Switch to Pure OLED' : 'Switch to Dark mode';
  const themeIcon = theme === 'dark' ? <Sun className="accent-gold h-5 w-5" aria-hidden="true" /> : theme === 'light' ? <Coffee className="accent-gold h-5 w-5" aria-hidden="true" /> : theme === 'warm' ? <Contrast className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />;
  const { profiles, activeProfileIds } = useTrackerStore(useShallow((s) => ({ profiles: s.profiles, activeProfileIds: s.activeProfileIds })));
  const isReadingMode = useMemo(() => getActiveAppMode(profiles, activeProfileIds) === 'reader', [profiles, activeProfileIds]);

  useEffect(() => {
    const el = headerRef.current; if (!el) return;
    const sync = () => document.documentElement.style.setProperty('--app-header-h', `${el.offsetHeight}px`);
    sync(); if (typeof ResizeObserver === 'undefined') return; const ro = new ResizeObserver(sync); ro.observe(el); return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!showNavClock && isHeroDateVisible) return; let id: number;
    const tick = () => { id = window.setTimeout(() => { setNowMs(Date.now()); tick(); }, msUntilNextMinute(Date.now())); };
    tick(); return () => window.clearTimeout(id);
  }, [showNavClock, isHeroDateVisible]);
  useEffect(() => {
    if (mottoRotationMode !== 'interval' || headerMottos.length <= 1) return; let id: number;
    const schedule = () => { id = window.setTimeout(() => { setNowMs(Date.now()); schedule(); }, msUntilNextMottoTick(mottoIntervalMinutes, Date.now())); };
    schedule(); return () => window.clearTimeout(id);
  }, [mottoRotationMode, mottoIntervalMinutes, headerMottos.length]);
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('mousedown', onDown); window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey); };
  }, [menuOpen]);

  const activeMotto = useMemo(() => resolveActiveMotto(headerMottos, mottoRotationMode, mottoIntervalMinutes, activeMottoIndex, nowMs), [headerMottos, mottoRotationMode, mottoIntervalMinutes, activeMottoIndex, nowMs]);
  const nowDate = useMemo(() => new Date(nowMs), [nowMs]);
  const runAction = (cb: () => void) => { setMenuOpen(false); cb(); };
  const fade = reduceMotion ? { duration: 0 } : { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <>
      <header ref={headerRef} className="sticky z-30 border-b px-4 py-3 sm:px-6 lg:px-8" style={{ top: isSafeMode ? 'var(--safe-mode-h, 0px)' : '0px', backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)', boxShadow: 'var(--shadow-card)' }}>
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-2.5 md:grid-cols-[1fr_auto_1fr]">
          {/* Left: Brand + Profile switcher + desktop date/clock chips */}
          <div className="flex min-w-0 items-center gap-2 justify-self-start">
            <button type="button" onClick={() => onSelectView('tasks')} className="shrink-0 cursor-pointer text-left text-base font-bold tracking-tight sm:text-xl"><span className="accent-main glow">KD&apos;s</span> <span className="heading-ink hidden sm:inline">Tracker</span></button>
            <ProfileSwitcher onOpenManageProfiles={() => onSelectView('settings')} />
            <AnimatePresence initial={false}>
              {!isHeroDateVisible && (
                <motion.span key="nav-date" initial={reduceMotion ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -4 }} transition={fade} className="code hidden truncate rounded-md px-2 py-0.5 text-[11px] font-semibold lg:inline-block">
                  {formatDisplayDate(nowDate, dateFormatPreset)}
                </motion.span>
              )}
            </AnimatePresence>
            {showNavClock && (
              <span className="code accent-main hidden shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold md:inline-flex">
                <Clock className="h-3 w-3" aria-hidden="true" /><span>{formatDisplayTime(nowDate, clock24h)}</span>
              </span>
            )}
          </div>

          {/* Middle: Devanagari-safe single-line motto (desktop only) */}
          <HeaderMotto motto={activeMotto} />

          {/* Mobile (< md): Primary + Add & Hamburger button */}
          <div className="flex items-center gap-2 justify-self-end md:hidden">
            <HeaderAccountButton onOpenSettings={() => onSelectView('settings')} />
            {!isSafeMode && (
              <button type="button" onClick={onOpenAddModal} aria-label={isReadingMode ? 'Add book' : 'Add task'} className="button px-2.5 py-1.5 text-xs" style={{ boxShadow: 'none' }}>
                <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                <span>{isReadingMode ? 'Book' : 'Add'}</span>
              </button>
            )}
            <button type="button" onClick={() => setDrawerOpen(true)} aria-expanded={drawerOpen} aria-controls="mobile-nav-drawer" aria-label="Open navigation menu" className="button button--ghost button--icon">
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Desktop (md+): Full toolbar */}
          <div className="hidden items-center gap-2 justify-self-end md:flex">
            {!isSafeMode && (
              <div ref={menuRef} className="relative">
                <ActionTooltip label="Add or Import" disabled={menuOpen}>
                  <button type="button" onClick={() => setMenuOpen((p) => !p)} aria-label="Open quick actions menu" aria-haspopup="menu" aria-expanded={menuOpen} className="button button--ghost button--icon">
                    <SquarePlus className="accent-main h-5 w-5" aria-hidden="true" />
                  </button>
                </ActionTooltip>
                <AnimatePresence>
                  {menuOpen && (
                    <motion.div role="menu" initial={reduceMotion ? false : { opacity: 0, y: -4, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduceMotion ? undefined : { opacity: 0, y: -4, scale: 0.98 }} transition={reduceMotion ? { duration: 0 } : { duration: 0.14 }} className="absolute right-0 mt-2 flex w-52 flex-col gap-1 rounded-xl border p-1.5" style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-elevated)', boxShadow: 'var(--shadow-elevated)' }}>
                      <button type="button" role="menuitem" onClick={() => runAction(onOpenAddModal)} className="heading-ink flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-[var(--bg-mist-hover)]">{isReadingMode ? <BookOpen className="accent-gold h-4 w-4 shrink-0" aria-hidden="true" /> : <Plus className="accent-main h-4 w-4 shrink-0" aria-hidden="true" />}<span>{isReadingMode ? 'Add Book' : 'Add Task'}</span></button>
                      {isReadingMode ? (
                        <button type="button" role="menuitem" onClick={() => runAction(onOpenImportModal)} className="heading-ink flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-[var(--bg-mist-hover)]"><FileJson className="accent-gold h-4 w-4 shrink-0" aria-hidden="true" /><span>Import Books (JSON)</span></button>
                      ) : (
                        <>
                          <button type="button" role="menuitem" onClick={() => runAction(onOpenPlaylistModal)} className="heading-ink flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-[var(--bg-mist-hover)]"><ListVideo className="h-4 w-4 shrink-0 text-red-400" aria-hidden="true" /><span>Import YT Playlist</span></button>
                          <button type="button" role="menuitem" onClick={() => runAction(onOpenImportModal)} className="heading-ink flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-[var(--bg-mist-hover)]"><FileJson className="accent-main h-4 w-4 shrink-0" aria-hidden="true" /><span>Import JSON</span></button>
                        </>
                      )}
                      <button type="button" role="menuitem" onClick={() => runAction(() => onSelectView(activeView === 'categories' ? 'tasks' : 'categories'))} className="heading-ink flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-[var(--bg-mist-hover)]"><FolderKanban className="accent-purple h-4 w-4 shrink-0" aria-hidden="true" /><span>{activeView === 'categories' ? 'All Items' : 'Categories Board'}</span></button>
                      {!isReadingMode && <button type="button" role="menuitem" onClick={() => runAction(() => onSelectView(activeView === 'upcoming' ? 'tasks' : 'upcoming'))} className="heading-ink flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-[var(--bg-mist-hover)]"><CalendarClock className="accent-gold h-4 w-4 shrink-0" aria-hidden="true" /><span>{activeView === 'upcoming' ? 'All Tasks' : 'Upcoming Queue'}</span></button>}
                      <button type="button" role="menuitem" onClick={() => runAction(() => onSelectView(activeView === 'trash' ? 'tasks' : 'trash'))} className="heading-ink flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-[var(--bg-mist-hover)]"><Trash2 className="h-4 w-4 shrink-0" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /><span>{activeView === 'trash' ? 'All Items' : `Recycle Bin (${deletedCount})`}</span></button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
            <ActionTooltip label={activeView === 'categories' ? 'Back' : 'Categories'}><button type="button" onClick={() => onSelectView(activeView === 'categories' ? 'tasks' : 'categories')} aria-label="Open categories board" aria-pressed={activeView === 'categories'} className="button button--ghost button--icon" style={activeView === 'categories' ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' } : undefined}><FolderKanban className={`h-5 w-5 ${activeView === 'categories' ? 'accent-main' : ''}`} aria-hidden="true" /></button></ActionTooltip>
            {!isSafeMode && <ActionTooltip label={`Recycle Bin (${deletedCount})`}><button type="button" onClick={() => onSelectView(activeView === 'trash' ? 'tasks' : 'trash')} aria-label={`Open Recycle Bin (${deletedCount} deleted)`} aria-pressed={activeView === 'trash'} className="button button--ghost button--icon relative" style={activeView === 'trash' ? { borderColor: 'var(--oled-danger)' } : undefined}><Trash2 className="h-5 w-5" style={deletedCount > 0 || activeView === 'trash' ? { color: 'var(--oled-danger)' } : undefined} aria-hidden="true" />{deletedCount > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold" style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)' }}>{deletedCount}</span>}</button></ActionTooltip>}
            <ActionTooltip label="Settings"><button type="button" onClick={() => onSelectView(activeView === 'settings' ? 'tasks' : 'settings')} aria-label="Open settings" aria-pressed={activeView === 'settings'} className="button button--ghost button--icon" style={activeView === 'settings' ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' } : undefined}><Settings className={`h-5 w-5 ${activeView === 'settings' ? 'accent-main' : ''}`} aria-hidden="true" /></button></ActionTooltip>
            <ActionTooltip label={themeLabel}><button type="button" onClick={onToggleTheme} aria-label={themeLabel} className="button button--ghost button--icon">{themeIcon}</button></ActionTooltip>
            <HeaderAccountButton onOpenSettings={() => onSelectView('settings')} />
          </div>
        </div>
      </header>

      <MobileNavDrawer
        isOpen={drawerOpen} theme={theme} activeView={activeView} deletedCount={deletedCount} isReadingMode={isReadingMode}
        onClose={() => setDrawerOpen(false)} onSelectView={onSelectView} onToggleTheme={onToggleTheme}
        onOpenImportModal={onOpenImportModal} onOpenPlaylistModal={onOpenPlaylistModal}
      />
    </>
  );
}
