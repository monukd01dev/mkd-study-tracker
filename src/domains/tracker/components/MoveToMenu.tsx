/**
 * Portal-based accessible "Move to" popover menu anchored to the trigger button
 * via fixed positioning (zero clipping from section cards, overflow, or content-visibility).
 * Auto-flips above when near the bottom viewport edge; closes on outside click, Escape, or scroll.
 */

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, FolderInput } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';

export interface MoveTargetOption {
  readonly id: string;
  readonly title: string;
}

interface MoveToMenuProps {
  readonly itemTitle: string;
  readonly currentSectionId: string | null;
  readonly sections: readonly MoveTargetOption[];
  readonly disabled?: boolean;
  readonly onMoveTo: (targetSectionId: string | null) => void;
}

interface MenuCoords {
  readonly top: number;
  readonly left: number;
  readonly flipUp: boolean;
}

const MENU_WIDTH = 220;
const MENU_MAX_H = 260;
const VIEW_PAD = 8;

export function MoveToMenu({ itemTitle, currentSectionId, sections, disabled = false, onMoveTo }: MoveToMenuProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<MenuCoords | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - VIEW_PAD;
    const spaceAbove = rect.top - VIEW_PAD;
    const flipUp = spaceBelow < Math.min(MENU_MAX_H, 200) && spaceAbove > spaceBelow;
    const left = Math.max(VIEW_PAD, Math.min(rect.right - MENU_WIDTH, window.innerWidth - MENU_WIDTH - VIEW_PAD));
    const top = flipUp ? Math.max(VIEW_PAD, rect.top - 6) : Math.min(window.innerHeight - VIEW_PAD, rect.bottom + 6);
    setCoords({ top, left, flipUp });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); triggerRef.current?.focus(); }
    };
    const onScroll = (e: Event) => {
      // Allow scrolling inside the menu itself; close if any outer container or modal scrolls.
      if (menuRef.current && menuRef.current.contains(e.target as Node)) return;
      close();
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  if (sections.length === 0) return null;

  const pick = (targetId: string | null) => {
    setOpen(false);
    if (targetId === currentSectionId) return;
    onMoveTo(targetId);
  };

  return (
    <>
      <ActionTooltip label="Move to section" disabled={disabled || open}>
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          onClick={() => setOpen((p) => !p)}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={`Move ${itemTitle || 'subtask'} to another section`}
          className={`button button--ghost button--icon shrink-0 ${open ? 'ring-1 ring-[var(--oled-accent)]' : ''}`}
        >
          <FolderInput className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </ActionTooltip>

      {open && coords && typeof document !== 'undefined' && createPortal(
        <div
          ref={menuRef}
          role="menu"
          aria-label={`Move ${itemTitle || 'subtask'} destination`}
          className="fixed z-[90] rounded-lg border p-1 shadow-2xl"
          style={{
            width: `${MENU_WIDTH}px`,
            maxHeight: `${MENU_MAX_H}px`,
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            transform: coords.flipUp ? 'translateY(-100%)' : undefined,
            borderColor: 'var(--oled-hover-border)',
            backgroundColor: 'var(--oled-surface)',
          }}
        >
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider opacity-65">Move to</div>
          <button
            type="button" role="menuitem" onClick={() => pick(null)} disabled={currentSectionId === null}
            className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-[var(--oled-black)] disabled:cursor-default disabled:opacity-60"
            style={{ color: currentSectionId === null ? 'var(--oled-accent)' : 'var(--oled-heading)' }}
          >
            <span className="truncate">Ungrouped</span>
            {currentSectionId === null && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
          </button>
          <div className="my-1 border-t" style={{ borderColor: 'var(--oled-border)' }} />
          <div className="max-h-48 space-y-0.5 overflow-y-auto">
            {sections.map((sec) => {
              const active = currentSectionId === sec.id;
              return (
                <button
                  key={sec.id} type="button" role="menuitem" onClick={() => pick(sec.id)} disabled={active}
                  className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-[var(--oled-black)] disabled:cursor-default disabled:opacity-60"
                  style={{ color: active ? 'var(--oled-accent)' : 'var(--oled-heading)' }}
                >
                  <span className="truncate">{sec.title}</span>
                  {active && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
