/**
 * Mode-scoped Categories manager with circular color swatches, inline rename,
 * and safe same-mode reassignment on delete.
 */

import { type FormEvent, useState } from 'react';
import { FolderKanban, Plus, Trash2 } from 'lucide-react';
import { ActionTooltip } from '../../../../components/ui/ActionTooltip';
import { filterCategoriesByMode, filterTasksByProfiles, getActiveAppMode } from '../../core/profiles';
import { useTrackerStore } from '../../state/store';
import { SettingsModalShell } from './SettingsModalShell';

interface CategoriesSettingsModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly onOpenAppearance?: () => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const SWATCH_PRESETS = ['#0080FF', '#39FF14', '#FFD700', '#BF00FF', '#F87171', '#2DD4BF', '#FB923C', '#9CA3AF'] as const;

export function CategoriesSettingsModal({ isOpen, onClose, onOpenAppearance }: CategoriesSettingsModalProps) {
  const { categories, tasks, profiles, activeProfileIds, addCategory, updateCategory, removeCategory } = useTrackerStore();
  const mode = getActiveAppMode(profiles, activeProfileIds);
  const scopedCats = filterCategoriesByMode(categories, mode);
  const scopedTasks = filterTasksByProfiles(tasks, activeProfileIds);

  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(mode === 'reader' ? '#FFD700' : '#0080FF');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [reassignToId, setReassignToId] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addCategory(newName, newColor, mode);
    setNewName('');
  };

  const handleStartDelete = (id: string, count: number) => {
    if (scopedCats.length <= 1) return;
    if (count === 0) { removeCategory(id); setPendingDeleteId(null); return; }
    const fallback = scopedCats.find((c) => c.id === (mode === 'reader' ? 'reader-general' : 'general') && c.id !== id) ?? scopedCats.find((c) => c.id !== id);
    setReassignToId(fallback?.id ?? '');
    setPendingDeleteId(id);
  };

  return (
    <SettingsModalShell
      isOpen={isOpen} onClose={onClose}
      title={mode === 'reader' ? 'Reader Categories' : 'Study Categories'}
      subtitle={mode === 'reader' ? 'Dedicated genres for Book Reader mode (isolated from Study).' : 'Categories for Study tasks & playlists (isolated from Book Reader).'}
      icon={<FolderKanban className="accent-blue h-5 w-5" aria-hidden="true" />}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          {onOpenAppearance ? <button type="button" onClick={onOpenAppearance} className="button button--ghost text-xs">Edit Duration &amp; Landing View</button> : <span />}
          <button type="button" onClick={onClose} className="button text-xs">Done</button>
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <label aria-label="Pick new category color" className="relative h-8 w-8 shrink-0 cursor-pointer rounded-full border-2 shadow-sm hover:scale-105" style={{ backgroundColor: newColor, borderColor: 'var(--oled-focus)' }}>
            <input type="color" value={newColor} onChange={(e) => setNewColor(e.target.value)} aria-label="New category color" className="sr-only" />
          </label>
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={mode === 'reader' ? 'New genre (e.g., Sci-Fi)' : 'New study category'} aria-label="New category name" className="input min-w-[180px] flex-1 text-sm" />
          <button type="submit" className="button text-xs"><Plus className="h-4 w-4" aria-hidden="true" /><span>Add</span></button>
        </div>
        <div className="flex flex-wrap items-center gap-2 pl-1">
          {SWATCH_PRESETS.map((hex) => (
            <button
              key={hex} type="button" onClick={() => setNewColor(hex)} aria-label={`Select color ${hex}`} aria-pressed={newColor.toUpperCase() === hex}
              className={`h-5 w-5 cursor-pointer rounded-full transition-transform hover:scale-110 ${newColor.toUpperCase() === hex ? 'ring-2 ring-[var(--oled-focus)] ring-offset-2 ring-offset-[var(--oled-black)]' : ''}`}
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </form>

      <ul className="divide-y rounded-lg border" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
        {scopedCats.map((cat) => {
          const count = scopedTasks.filter((t) => t.categoryId === cat.id).length;
          const isLast = scopedCats.length <= 1;
          const isPending = pendingDeleteId === cat.id;
          const otherCats = scopedCats.filter((c) => c.id !== cat.id);

          return (
            <li key={cat.id} className="space-y-2 px-3 py-2.5" style={BORDER}>
              <div className="flex items-center justify-between gap-2.5">
                <label title="Pick color" className="relative h-6 w-6 shrink-0 cursor-pointer rounded-full border border-white/25 hover:scale-110" style={{ backgroundColor: cat.color }}>
                  <input type="color" value={cat.color} aria-label={`Color for ${cat.name}`} onChange={(e) => updateCategory(cat.id, { color: e.target.value })} className="sr-only" />
                </label>
                <input
                  defaultValue={cat.name} key={`${cat.id}-${cat.name}`} aria-label={`Name for ${cat.name}`}
                  onBlur={(e) => { const next = e.target.value.trim(); if (next && next !== cat.name) updateCategory(cat.id, { name: next }); else e.target.value = cat.name; }}
                  onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                  className="input min-w-0 flex-1 py-1 text-sm font-medium"
                />
                <span className="code shrink-0 rounded px-2 py-0.5 text-[11px]">{count} {mode === 'reader' ? (count === 1 ? 'book' : 'books') : (count === 1 ? 'task' : 'tasks')}</span>
                <ActionTooltip label={isLast ? 'Cannot delete last category' : `Delete ${cat.name}`}>
                  <button type="button" disabled={isLast} onClick={() => handleStartDelete(cat.id, count)} aria-label={`Delete category ${cat.name}`} className="button button--ghost button--icon shrink-0 disabled:cursor-not-allowed disabled:opacity-35">
                    <Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
                  </button>
                </ActionTooltip>
              </div>
              {isPending && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs" style={{ borderColor: 'color-mix(in srgb, var(--oled-danger) 35%, var(--oled-border))', backgroundColor: 'color-mix(in srgb, var(--oled-danger) 8%, var(--oled-black))' }}>
                  <span className="heading-ink">Move {count} {mode === 'reader' ? 'books' : 'tasks'} to:</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <select value={reassignToId} onChange={(e) => setReassignToId(e.target.value)} aria-label={`Reassign from ${cat.name}`} className="input py-1 text-xs">
                      {otherCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <button type="button" onClick={() => { removeCategory(cat.id, reassignToId || undefined); setPendingDeleteId(null); }} className="button px-2.5 py-1 text-xs" style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)', boxShadow: 'none' }}>Move &amp; Delete</button>
                    <button type="button" onClick={() => setPendingDeleteId(null)} className="button button--ghost px-2.5 py-1 text-xs">Cancel</button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-xs opacity-70">Showing {mode === 'reader' ? 'Reader' : 'Study'} categories only. Switch profiles in the header to manage the other mode.</p>
    </SettingsModalShell>
  );
}
