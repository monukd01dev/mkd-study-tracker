/**
 * Responsive slide-over mobile navigation drawer (< md viewports).
 * Houses secondary views, imports, profile switcher trigger, and theme toggle.
 */

import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  CalendarClock, Coffee, Contrast, FileJson, FolderKanban, ListVideo, Moon, Settings, Sun, Trash2, X,
} from 'lucide-react';
import { useIsSafeMode } from '../../domains/cloud/hooks/useIsSafeMode';
import type { AppView } from '../../domains/tracker/core/types';
import type { ThemeMode } from '../../hooks/useTheme';

interface MobileNavDrawerProps {
  readonly isOpen: boolean;
  readonly theme: ThemeMode;
  readonly activeView: AppView;
  readonly deletedCount: number;
  readonly isReadingMode: boolean;
  readonly onClose: () => void;
  readonly onSelectView: (view: AppView) => void;
  readonly onToggleTheme: () => void;
  readonly onOpenImportModal: () => void;
  readonly onOpenPlaylistModal: () => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function MobileNavDrawer({
  isOpen, theme, activeView, deletedCount, isReadingMode,
  onClose, onSelectView, onToggleTheme, onOpenImportModal, onOpenPlaylistModal,
}: MobileNavDrawerProps) {
  const reduceMotion = useReducedMotion();
  const isSafeMode = useIsSafeMode();
  const nextLabel = theme === 'dark' ? 'Switch to Light Mode' : theme === 'light' ? 'Switch to Warm Paper' : theme === 'warm' ? 'Switch to Pure OLED' : 'Switch to Dark Mode';
  const nextIcon = theme === 'dark' ? <Sun className="accent-gold h-4 w-4" aria-hidden="true" /> : theme === 'light' ? <Coffee className="accent-gold h-4 w-4" aria-hidden="true" /> : theme === 'warm' ? <Contrast className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />;

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const run = (fn: () => void) => { onClose(); fn(); };
  const fade = reduceMotion ? { duration: 0 } : { duration: 0.16 };
  const slide = reduceMotion ? { duration: 0 } : { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const };
  const itemCls = 'heading-ink flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium hover:bg-[var(--bg-mist-hover)]';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={fade}
          onClick={onClose}
          className="fixed inset-0 z-50 flex justify-end backdrop-blur-xs md:hidden"
          style={{ backgroundColor: 'var(--oled-backdrop)' }}
        >
          <motion.nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            onClick={(e) => e.stopPropagation()}
            initial={reduceMotion ? false : { x: '100%' }}
            animate={{ x: 0 }}
            exit={reduceMotion ? undefined : { x: '100%' }}
            transition={slide}
            className="flex h-full w-72 max-w-[85vw] flex-col border-l shadow-2xl"
            style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-elevated)' }}
          >
            <div className="flex items-center justify-between border-b px-5 py-4" style={BORDER}>
              <span className="text-base font-bold">
                <span className="accent-main glow">KD&apos;s</span> <span className="heading-ink">Menu</span>
              </span>
              <button type="button" onClick={onClose} aria-label="Close navigation menu" className="button button--ghost button--icon">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {/* Navigation Views */}
              <div className="space-y-1">
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider opacity-65">Views</p>
                <button type="button" onClick={() => run(() => onSelectView('tasks'))} className={itemCls} aria-current={activeView === 'tasks' ? 'page' : undefined}>
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: activeView === 'tasks' ? 'var(--oled-accent)' : 'var(--oled-border)' }} aria-hidden="true" />
                  <span>{isReadingMode ? 'Bookshelf' : 'All Tasks'}</span>
                </button>
                <button type="button" onClick={() => run(() => onSelectView('categories'))} className={itemCls} aria-current={activeView === 'categories' ? 'page' : undefined}>
                  <FolderKanban className="accent-purple h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isReadingMode ? 'Reader Categories' : 'Categories Board'}</span>
                </button>
                {!isReadingMode && (
                  <button type="button" onClick={() => run(() => onSelectView('upcoming'))} className={itemCls} aria-current={activeView === 'upcoming' ? 'page' : undefined}>
                    <CalendarClock className="accent-gold h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Upcoming Queue</span>
                  </button>
                )}
                {!isSafeMode && (
                  <button type="button" onClick={() => run(() => onSelectView('trash'))} className={itemCls} aria-current={activeView === 'trash' ? 'page' : undefined}>
                    <Trash2 className="h-4 w-4 shrink-0" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
                    <span>Recycle Bin ({deletedCount})</span>
                  </button>
                )}
                <button type="button" onClick={() => run(() => onSelectView('settings'))} className={itemCls} aria-current={activeView === 'settings' ? 'page' : undefined}>
                  <Settings className="accent-main h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Settings</span>
                </button>
              </div>

              {/* Imports */}
              {!isSafeMode && (
              <div className="space-y-1 border-t pt-4" style={BORDER}>
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider opacity-65">Import</p>
                {isReadingMode ? (
                  <button type="button" onClick={() => run(onOpenImportModal)} className={itemCls}>
                    <FileJson className="accent-gold h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Import Books (JSON)</span>
                  </button>
                ) : (
                  <>
                    <button type="button" onClick={() => run(onOpenPlaylistModal)} className={itemCls}>
                      <ListVideo className="h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                      <span>Import YT Playlist</span>
                    </button>
                    <button type="button" onClick={() => run(onOpenImportModal)} className={itemCls}>
                      <FileJson className="accent-blue h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Import JSON</span>
                    </button>
                  </>
                )}
              </div>
              )}
            </div>

            {/* Footer: Theme Toggle */}
            <div className="border-t p-4" style={BORDER}>
              <button type="button" onClick={() => { onToggleTheme(); }} className="button button--ghost w-full justify-between text-xs">
                <span className="inline-flex items-center gap-2">
                  {nextIcon}
                  <span>{nextLabel}</span>
                </span>
              </button>
            </div>
          </motion.nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
