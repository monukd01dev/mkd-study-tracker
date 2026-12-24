/**
 * Minimal 3-column OLED header bar with scroll-aware date fallback chip,
 * optional minute-aligned live clock, and smooth motto crossfade.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { CalendarClock, Clock, FileJson, FolderKanban, ListVideo, Moon, Plus, Settings, SquarePlus, Sun, Trash2 } from 'lucide-react';
import { formatDisplayDate, formatDisplayTime, msUntilNextMinute } from '../../domains/tracker/dateFormat';
import { msUntilNextMottoTick, resolveActiveMotto } from '../../domains/tracker/mottoSelector';
import type { AppView, DateFormatPreset, MottoRotationMode } from '../../domains/tracker/types';
import type { ThemeMode } from '../../hooks/useTheme';
import { ActionTooltip } from '../ui/ActionTooltip';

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
  const [nowMs, setNowMs] = useState(() => Date.now());
  const headerRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const isDark = theme === 'dark';

  // Publish exact header height so the sticky task filter bar sits flush below it.
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const sync = () => document.documentElement.style.setProperty('--app-header-h', `${el.offsetHeight}px`);
    sync();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Align minute clock tick strictly to the next :00 second when enabled.
  useEffect(() => {
    if (!showNavClock && isHeroDateVisible) return;
    let id: number;
    const tick = () => {
      id = window.setTimeout(() => { setNowMs(Date.now()); tick(); }, msUntilNextMinute(Date.now()));
    };
    tick();
    return () => window.clearTimeout(id);
  }, [showNavClock, isHeroDateVisible]);

  // Align motto slideshow tick strictly to the next interval boundary when active.
  useEffect(() => {
    if (mottoRotationMode !== 'interval' || headerMottos.length <= 1) return;
    let id: number;
    const schedule = () => {
      id = window.setTimeout(() => { setNowMs(Date.now()); schedule(); }, msUntilNextMottoTick(mottoIntervalMinutes, Date.now()));
    };
    schedule();
    return () => window.clearTimeout(id);
  }, [mottoRotationMode, mottoIntervalMinutes, headerMottos.length]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('mousedown', onDown); window.removeEventListener('keydown', onKey); };
  }, [menuOpen]);

  const activeMotto = useMemo(
    () => resolveActiveMotto(headerMottos, mottoRotationMode, mottoIntervalMinutes, activeMottoIndex, nowMs),
    [headerMottos, mottoRotationMode, mottoIntervalMinutes, activeMottoIndex, nowMs],
  );
  const nowDate = useMemo(() => new Date(nowMs), [nowMs]);
  const runAction = (cb: () => void) => { setMenuOpen(false); cb(); };
  const fade = reduceMotion ? { duration: 0 } : { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <header ref={headerRef} className="sticky top-0 z-40 border-b px-4 py-3 sm:px-6 lg:px-8" style={{ backgroundColor: 'var(--oled-black)', borderColor: 'var(--oled-border)' }}>
      <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-3 md:grid-cols-[1fr_auto_1fr]">
        {/* Left: Brand + scroll-aware date / live clock */}
        <div className="flex min-w-0 items-center gap-2.5 justify-self-start">
          <button type="button" onClick={() => onSelectView('tasks')} className="shrink-0 cursor-pointer text-left text-lg font-bold tracking-tight sm:text-xl">
            <span className="accent-main glow">KD&apos;s</span> <span className="heading-ink">Tracker</span>
          </button>

          <AnimatePresence initial={false}>
            {!isHeroDateVisible && (
              <motion.span
                key="nav-date" initial={reduceMotion ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -4 }} transition={fade}
                className="code hidden truncate rounded-md px-2 py-0.5 text-[11px] font-semibold sm:inline-block"
              >
                {formatDisplayDate(nowDate, dateFormatPreset)}
              </motion.span>
            )}
          </AnimatePresence>

          {showNavClock && (
            <span className="code accent-main inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold">
              <Clock className="h-3 w-3" aria-hidden="true" />
              <span>{formatDisplayTime(nowDate, clock24h)}</span>
            </span>
          )}
        </div>

        {/* Middle: Centered Motto crossfade (hidden below 768px) */}
        <div className="hidden overflow-hidden md:flex md:items-center md:justify-center">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={activeMotto} initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -6 }} transition={fade}
              className="font-deva accent-gold text-center text-base font-semibold tracking-wide"
            >
              {activeMotto}
            </motion.p>
          </AnimatePresence>
        </div>

        {/* Right: Quick Menu, Settings & Theme Toggle */}
        <div className="flex items-center gap-2 justify-self-end">
          <div ref={menuRef} className="relative">
            <ActionTooltip label="Add or Import" disabled={menuOpen}>
              <button type="button" onClick={() => setMenuOpen((p) => !p)} aria-label="Open quick actions menu" aria-haspopup="menu" aria-expanded={menuOpen} className="button button--ghost button--icon">
                <SquarePlus className="accent-main h-5 w-5" aria-hidden="true" />
              </button>
            </ActionTooltip>
            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  role="menu" initial={reduceMotion ? false : { opacity: 0, y: -4, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduceMotion ? undefined : { opacity: 0, y: -4, scale: 0.98 }} transition={reduceMotion ? { duration: 0 } : { duration: 0.14 }}
                  className="absolute right-0 mt-2 flex w-52 flex-col gap-1 rounded-xl border p-1.5 shadow-2xl"
                  style={{ backgroundColor: 'var(--oled-surface)', borderColor: 'var(--oled-hover-border)' }}
                >
                  <button type="button" role="menuitem" onClick={() => runAction(onOpenAddModal)} className="heading-ink flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-black/15"><Plus className="accent-main h-4 w-4 shrink-0" aria-hidden="true" /><span>Add Task</span></button>
                  <button type="button" role="menuitem" onClick={() => runAction(onOpenPlaylistModal)} className="heading-ink flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-black/15"><ListVideo className="h-4 w-4 shrink-0 text-red-400" aria-hidden="true" /><span>Import YT Playlist</span></button>
                  <button type="button" role="menuitem" onClick={() => runAction(onOpenImportModal)} className="heading-ink flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-black/15"><FileJson className="accent-blue h-4 w-4 shrink-0" aria-hidden="true" /><span>Import JSON</span></button>
                  <button type="button" role="menuitem" onClick={() => runAction(() => onSelectView(activeView === 'categories' ? 'tasks' : 'categories'))} className="heading-ink flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-black/15"><FolderKanban className="accent-purple h-4 w-4 shrink-0" aria-hidden="true" /><span>{activeView === 'categories' ? 'All Tasks' : 'Categories Board'}</span></button>
                  <button type="button" role="menuitem" onClick={() => runAction(() => onSelectView(activeView === 'upcoming' ? 'tasks' : 'upcoming'))} className="heading-ink flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-black/15"><CalendarClock className="accent-gold h-4 w-4 shrink-0" aria-hidden="true" /><span>{activeView === 'upcoming' ? 'All Tasks' : 'Upcoming Queue'}</span></button>
                  <button type="button" role="menuitem" onClick={() => runAction(() => onSelectView(activeView === 'trash' ? 'tasks' : 'trash'))} className="heading-ink flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-black/15"><Trash2 className="h-4 w-4 shrink-0" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /><span>{activeView === 'trash' ? 'All Tasks' : `Recycle Bin (${deletedCount})`}</span></button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <ActionTooltip label={activeView === 'categories' ? 'Back to tasks' : 'Categories'}>
            <button type="button" onClick={() => onSelectView(activeView === 'categories' ? 'tasks' : 'categories')} aria-label={activeView === 'categories' ? 'Back to tasks' : 'Open categories board'} aria-pressed={activeView === 'categories'} className="button button--ghost button--icon" style={activeView === 'categories' ? { borderColor: 'var(--oled-accent)' } : undefined}>
              <FolderKanban className={`h-5 w-5 ${activeView === 'categories' ? 'accent-main' : ''}`} aria-hidden="true" />
            </button>
          </ActionTooltip>
          <ActionTooltip label={activeView === 'trash' ? 'Back to tasks' : `Recycle Bin (${deletedCount})`}>
            <button type="button" onClick={() => onSelectView(activeView === 'trash' ? 'tasks' : 'trash')} aria-label={activeView === 'trash' ? 'Back to tasks' : `Open Recycle Bin (${deletedCount} deleted)`} aria-pressed={activeView === 'trash'} className="button button--ghost button--icon relative" style={activeView === 'trash' ? { borderColor: 'var(--oled-danger)' } : undefined}>
              <Trash2 className="h-5 w-5" style={deletedCount > 0 || activeView === 'trash' ? { color: 'var(--oled-danger)' } : undefined} aria-hidden="true" />
              {deletedCount > 0 && <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold" style={{ backgroundColor: 'var(--oled-danger)', color: '#000000' }}>{deletedCount}</span>}
            </button>
          </ActionTooltip>
          <ActionTooltip label={activeView === 'settings' ? 'Back to tasks' : 'Settings'}>
            <button type="button" onClick={() => onSelectView(activeView === 'settings' ? 'tasks' : 'settings')} aria-label={activeView === 'settings' ? 'Back to tasks' : 'Open settings'} aria-pressed={activeView === 'settings'} className="button button--ghost button--icon" style={activeView === 'settings' ? { borderColor: 'var(--oled-accent)' } : undefined}>
              <Settings className={`h-5 w-5 ${activeView === 'settings' ? 'accent-main' : ''}`} aria-hidden="true" />
            </button>
          </ActionTooltip>
          <ActionTooltip label={isDark ? 'Light mode' : 'Dark mode (OLED)'}>
            <button type="button" onClick={onToggleTheme} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} className="button button--ghost button--icon">
              {isDark ? <Sun className="accent-gold h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
            </button>
          </ActionTooltip>
        </div>
      </div>
    </header>
  );
}
