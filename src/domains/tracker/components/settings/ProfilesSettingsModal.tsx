/**
 * Compact Profiles Modal: single-line create bar (name, Study/Reader toggle,
 * circular color swatches, + Add) and slim rows with expandable edit toggle.
 * Preserves hard reader vs. study isolation on delete reassignment.
 */

import { type FormEvent, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BookOpen, GraduationCap, Layers, Pencil, Plus, Trash2, X } from 'lucide-react';
import { ActionTooltip } from '../../../../components/ui/ActionTooltip';
import { DEFAULT_PROFILE_ID, getProfileMode, type ProfileTemplate } from '../../core/profiles';
import { useTrackerStore } from '../../state/store';
import { SettingsModalShell } from './SettingsModalShell';

interface ProfilesSettingsModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const SWATCHES = ['#39FF14', '#0080FF', '#FFD700', '#BF00FF', '#F87171', '#2DD4BF'] as const;

export function ProfilesSettingsModal({ isOpen, onClose }: ProfilesSettingsModalProps) {
  const { profiles, tasks, createProfile, updateProfile, deleteProfile } = useTrackerStore();
  const reduceMotion = useReducedMotion();

  const [name, setName] = useState(''); const [template, setTemplate] = useState<ProfileTemplate>('study');
  const [accentColor, setAccentColor] = useState('#39FF14'); const [editingId, setEditingId] = useState<string | null>(null);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null); const [reassignToId, setReassignToId] = useState('');

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createProfile({ name, template, accentColor, defaultDurationUnit: template === 'reading' ? 'pages' : 'minutes' });
    setName('');
  };

  const startDelete = (id: string, count: number) => {
    const target = profiles.find((p) => p.id === id);
    if (!target || profiles.length <= 1) return;
    const targetMode = getProfileMode(target);
    const sameMode = profiles.filter((p) => p.id !== id && getProfileMode(p) === targetMode);
    if (count === 0) { deleteProfile(id); setPendingDeleteId(null); return; }
    const pool = sameMode.length > 0 ? sameMode : profiles.filter((p) => p.id !== id);
    setReassignToId(pool[0]?.id ?? '');
    setPendingDeleteId(id);
    setEditingId(null);
  };

  const expandTransition = reduceMotion ? { duration: 0 } : { duration: 0.15, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <SettingsModalShell
      isOpen={isOpen} onClose={onClose} title="Profiles"
      subtitle="Study profiles mix with each other; Book Reader stays isolated."
      icon={<Layers className="accent-main h-5 w-5" aria-hidden="true" />}
    >
      {/* Compact Single-Line Creation Bar */}
      <form onSubmit={handleCreate} className="space-y-2 rounded-lg border p-2.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={name} onChange={(e) => setName(e.target.value)}
            placeholder="New profile (e.g., College)" aria-label="New profile name"
            className="input min-w-[140px] flex-1 py-1.5 text-xs"
          />

          <div role="group" aria-label="Profile mode" className="flex shrink-0 rounded-lg border p-0.5" style={{ ...BORDER, backgroundColor: 'var(--oled-black)' }}>
            <button type="button" onClick={() => setTemplate('study')} aria-pressed={template !== 'reading'} className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${template !== 'reading' ? 'button px-2.5 py-1' : 'opacity-70 hover:opacity-100'}`} style={template !== 'reading' ? { boxShadow: 'none' } : undefined}><GraduationCap className="h-3 w-3" aria-hidden="true" /><span>Study</span></button>
            <button type="button" onClick={() => setTemplate('reading')} aria-pressed={template === 'reading'} className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold ${template === 'reading' ? 'button px-2.5 py-1' : 'opacity-70 hover:opacity-100'}`} style={template === 'reading' ? { boxShadow: 'none' } : undefined}><BookOpen className="h-3 w-3" aria-hidden="true" /><span>Reader</span></button>
          </div>

          <button type="submit" className="button shrink-0 px-3 py-1.5 text-xs" style={{ boxShadow: 'none' }}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /><span>Add</span>
          </button>
        </div>

        {/* Circular Color Swatches */}
        <div className="flex flex-wrap items-center gap-2 px-0.5">
          {SWATCHES.map((hex) => {
            const active = accentColor.toUpperCase() === hex;
            return (
              <button
                key={hex} type="button" onClick={() => setAccentColor(hex)} aria-label={`Pick ${hex}`} aria-pressed={active}
                className={`h-4 w-4 cursor-pointer rounded-full transition-transform hover:scale-110 ${active ? 'ring-2 ring-[var(--oled-focus)] ring-offset-2 ring-offset-[var(--oled-surface)]' : ''}`}
                style={{ backgroundColor: hex }}
              />
            );
          })}
          <label aria-label="Custom accent color" className="inline-flex cursor-pointer items-center gap-1 text-[10px] font-semibold uppercase opacity-70 hover:opacity-100">
            <span className="h-4 w-4 rounded-full border border-white/25" style={{ backgroundColor: accentColor }} aria-hidden="true" />
            <span>Custom</span>
            <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="sr-only" />
          </label>
        </div>
      </form>

      {/* Slim Profile Rows with Expandable Edit Toggle */}
      <ul className="divide-y rounded-lg border" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
        {profiles.map((p) => {
          const pMode = getProfileMode(p);
          const count = tasks.filter((t) => (t.profileId ?? DEFAULT_PROFILE_ID) === p.id).length;
          const isEditing = editingId === p.id;
          const isPending = pendingDeleteId === p.id;
          const isLast = profiles.length <= 1;
          const sameModeOthers = profiles.filter((x) => x.id !== p.id && getProfileMode(x) === pMode);
          const reassignPool = sameModeOthers.length > 0 ? sameModeOthers : profiles.filter((x) => x.id !== p.id);

          return (
            <li key={p.id} className="px-3 py-2" style={BORDER}>
              {/* Slim Summary Row */}
              <div className="flex items-center gap-2.5">
                <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: p.accentColor }} aria-hidden="true" />
                <span className="heading-ink min-w-0 flex-1 truncate text-sm font-medium">{p.name}</span>
                <span className="rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase opacity-80" style={BORDER}>{pMode === 'reader' ? 'Reader' : 'Study'}</span>
                <span className="code shrink-0 rounded px-2 py-0.5 text-[11px]">{count}</span>
                <ActionTooltip label={isEditing ? 'Close editor' : `Edit ${p.name}`}>
                  <button type="button" onClick={() => { setEditingId(isEditing ? null : p.id); setPendingDeleteId(null); }} aria-label={isEditing ? `Close editor for ${p.name}` : `Edit ${p.name}`} aria-expanded={isEditing} className="button button--ghost button--icon shrink-0 p-1">
                    {isEditing ? <X className="h-3.5 w-3.5" aria-hidden="true" /> : <Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                  </button>
                </ActionTooltip>
                <ActionTooltip label={isLast ? 'Cannot delete last profile' : `Delete ${p.name}`}>
                  <button type="button" disabled={isLast} onClick={() => startDelete(p.id, count)} aria-label={`Delete profile ${p.name}`} className="button button--ghost button--icon shrink-0 p-1 disabled:cursor-not-allowed disabled:opacity-35">
                    <Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
                  </button>
                </ActionTooltip>
              </div>

              {/* Expandable Inline Edit Row */}
              <AnimatePresence initial={false}>
                {isEditing && (
                  <motion.div initial={reduceMotion ? false : { opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={reduceMotion ? undefined : { opacity: 0, height: 0 }} transition={expandTransition} className="overflow-hidden">
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t pt-2.5" style={BORDER}>
                      <label title="Change accent" className="relative h-6 w-6 shrink-0 cursor-pointer rounded-full border border-white/25" style={{ backgroundColor: p.accentColor }}>
                        <input type="color" value={p.accentColor} aria-label={`Color for ${p.name}`} onChange={(e) => updateProfile(p.id, { accentColor: e.target.value })} className="sr-only" />
                      </label>
                      <input
                        defaultValue={p.name} key={`${p.id}-${p.name}`} aria-label={`Rename ${p.name}`}
                        onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== p.name) updateProfile(p.id, { name: v }); else e.target.value = p.name; }}
                        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                        className="input min-w-[120px] flex-1 py-1 text-xs"
                      />
                      <select value={p.template} onChange={(e) => { const tpl = e.target.value as ProfileTemplate; updateProfile(p.id, { template: tpl, defaultDurationUnit: tpl === 'reading' ? 'pages' : 'minutes' }); }} aria-label={`Template for ${p.name}`} className="input w-24 py-1 text-xs">
                        <option value="study">Study</option><option value="reading">Reader</option><option value="custom">Custom</option>
                      </select>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Safe Mode-Isolated Delete Reassignment */}
              {isPending && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs" style={{ borderColor: 'color-mix(in srgb, var(--oled-danger) 35%, var(--oled-border))', backgroundColor: 'color-mix(in srgb, var(--oled-danger) 8%, var(--oled-black))' }}>
                  <span className="heading-ink">Move {count} {pMode === 'reader' ? 'books' : 'tasks'} to:</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <select value={reassignToId} onChange={(e) => setReassignToId(e.target.value)} aria-label={`Reassign items from ${p.name}`} className="input py-1 text-xs">
                      {reassignPool.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                    </select>
                    <button type="button" onClick={() => { deleteProfile(p.id, reassignToId || undefined); setPendingDeleteId(null); }} className="button px-2.5 py-1 text-xs" style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)', boxShadow: 'none' }}>Move &amp; Delete</button>
                    <button type="button" onClick={() => setPendingDeleteId(null)} className="button button--ghost px-2.5 py-1 text-xs">Cancel</button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </SettingsModalShell>
  );
}
