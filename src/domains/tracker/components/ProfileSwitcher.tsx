/**
 * Compact profile switcher enforcing HARD isolation between Study and Book Reader.
 * Study profiles can be mixed with each other; Book Reader profiles are always exclusive.
 */

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BookOpen, Check, ChevronDown, Layers, Settings } from 'lucide-react';
import { getReadableTextColor } from '../core/colorSystem';
import { formatActiveProfileSummary, getProfileMode } from '../core/profiles';
import { useTrackerStore } from '../state/store';

interface ProfileSwitcherProps {
  readonly onOpenManageProfiles?: () => void;
}

export function ProfileSwitcher({ onOpenManageProfiles }: ProfileSwitcherProps) {
  const {
    profiles, activeProfileIds, selectSingleProfile, toggleMixedProfile, selectAllStudyProfiles,
  } = useTrackerStore();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!wrapRef.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onDown); window.removeEventListener('keydown', onKey); };
  }, [open]);

  const studyProfiles = profiles.filter((p) => getProfileMode(p) === 'study');
  const readerProfiles = profiles.filter((p) => getProfileMode(p) === 'reader');
  const summary = formatActiveProfileSummary(profiles, activeProfileIds);
  const primary = profiles.find((p) => p.id === activeProfileIds[0]) ?? profiles[0];
  const isMixed = activeProfileIds.length > 1;
  const isReaderActive = getProfileMode(primary) === 'reader';
  const transition = reduceMotion ? { duration: 0 } : { duration: 0.14, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button" onClick={() => setOpen((p) => !p)} aria-expanded={open} aria-haspopup="menu"
        aria-label={`Active profile: ${summary}. Click to switch or mix study profiles.`}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors hover:border-[var(--oled-hover-border)]"
        style={{ backgroundColor: 'var(--oled-surface)', borderColor: isMixed || isReaderActive ? (primary?.accentColor ?? 'var(--oled-accent)') : 'var(--oled-border)' }}
      >
        {isReaderActive ? (
          <BookOpen className="h-3 w-3 shrink-0" style={{ color: primary?.accentColor ?? '#ffd700' }} aria-hidden="true" />
        ) : isMixed ? (
          <Layers className="accent-main h-3 w-3 shrink-0" aria-hidden="true" />
        ) : (
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: primary?.accentColor ?? 'var(--oled-accent)' }} aria-hidden="true" />
        )}
        <span className="heading-ink max-w-[118px] truncate">{summary}</span>
        <ChevronDown className="h-3 w-3 shrink-0 opacity-70" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <>
            {/* Mobile backdrop (< md modal sheet) */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }}
              transition={transition} onClick={() => setOpen(false)}
              className="fixed inset-0 z-50 backdrop-blur-xs md:hidden" style={{ backgroundColor: 'var(--oled-backdrop)' }}
            />
            <motion.div
              role="menu" aria-label="Profile switcher"
              initial={reduceMotion ? false : { opacity: 0, y: -4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -4, scale: 0.98 }}
              transition={transition}
              className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,320px)] -translate-x-1/2 -translate-y-1/2 space-y-2 rounded-xl border p-3 shadow-2xl md:absolute md:left-0 md:top-full md:mt-2 md:w-64 md:translate-x-0 md:translate-y-0 md:p-2"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-elevated)', boxShadow: 'var(--shadow-elevated)' }}
            >
            {/* Study Mode Group (Mixable) */}
            {studyProfiles.length > 0 && (
              <div>
                <div className="mb-1 flex items-center justify-between px-2 py-0.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider opacity-70">Study Mode (Mixable)</span>
                  {studyProfiles.length > 1 && (
                    <button type="button" onClick={selectAllStudyProfiles} className="accent-blue cursor-pointer text-[11px] font-semibold hover:underline">Mix All</button>
                  )}
                </div>
                <ul className="space-y-0.5">
                  {studyProfiles.map((p) => {
                    const checked = activeProfileIds.includes(p.id);
                    const onlyOneLeft = checked && activeProfileIds.length <= 1;
                    return (
                      <li key={p.id} className="flex items-center gap-1 rounded-lg px-1.5 py-1 hover:bg-[var(--bg-mist-hover)]">
                        <button
                          type="button" disabled={onlyOneLeft} onClick={() => toggleMixedProfile(p.id)}
                          aria-label={`${checked ? 'Exclude' : 'Include'} ${p.name} in study view`} aria-pressed={checked}
                          className="flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border disabled:cursor-not-allowed disabled:opacity-50"
                          style={{ borderColor: checked ? p.accentColor : 'var(--border-elevated)', backgroundColor: checked ? p.accentColor : 'transparent', color: getReadableTextColor(p.accentColor) }}
                        >
                          {checked && <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />}
                        </button>
                        <button type="button" onClick={() => { selectSingleProfile(p.id); setOpen(false); }} className="heading-ink min-w-0 flex-1 cursor-pointer truncate px-1.5 py-0.5 text-left text-xs font-medium">
                          {p.name}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Book Reader Mode Group (Strictly Exclusive) */}
            {readerProfiles.length > 0 && (
              <div className="border-t pt-2" style={{ borderColor: 'var(--oled-border)' }}>
                <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wider opacity-70">Book Reader (Dedicated)</p>
                <ul className="space-y-0.5">
                  {readerProfiles.map((p) => {
                    const active = activeProfileIds.length === 1 && activeProfileIds[0] === p.id;
                    return (
                      <li key={p.id}>
                        <button
                          type="button" onClick={() => { selectSingleProfile(p.id); setOpen(false); }} aria-pressed={active}
                          className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium hover:bg-[var(--bg-mist-hover)]"
                          style={active ? { backgroundColor: 'color-mix(in srgb, var(--oled-gold) 14%, transparent)' } : undefined}
                        >
                          <span className="heading-ink flex min-w-0 items-center gap-2 truncate">
                            <BookOpen className="h-3.5 w-3.5 shrink-0" style={{ color: p.accentColor }} aria-hidden="true" />
                            <span className="truncate">{p.name}</span>
                          </span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0" style={{ color: p.accentColor }} aria-hidden="true" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {onOpenManageProfiles && (
              <div className="border-t pt-1.5" style={{ borderColor: 'var(--oled-border)' }}>
                <button type="button" onClick={() => { setOpen(false); onOpenManageProfiles(); }} className="heading-ink flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--bg-mist-hover)]">
                  <Settings className="h-3.5 w-3.5 opacity-75" aria-hidden="true" /><span>Manage Profiles</span>
                </button>
              </div>
            )}
          </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
