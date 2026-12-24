/**
 * Dedicated modal for creating, editing, recoloring, and deleting profiles
 * (study, reading, custom) with circular swatches and safe task reassignment.
 */

import { type FormEvent, useState } from 'react';
import { BookOpen, Layers, Plus, Trash2 } from 'lucide-react';
import { ActionTooltip } from '../../../../components/ui/ActionTooltip';
import { DEFAULT_PROFILE_ID, type ProfileTemplate } from '../../profiles';
import { useTrackerStore } from '../../store';
import { SettingsModalShell } from './SettingsModalShell';

interface ProfilesSettingsModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const SWATCHES = ['#39FF14', '#0080FF', '#FFD700', '#BF00FF', '#F87171', '#2DD4BF'] as const;
const TEMPLATES: readonly { id: ProfileTemplate; label: string }[] = [
  { id: 'study', label: 'Study' },
  { id: 'reading', label: 'Reading' },
  { id: 'custom', label: 'Custom' },
];

export function ProfilesSettingsModal({ isOpen, onClose }: ProfilesSettingsModalProps) {
  const { profiles, tasks, createProfile, updateProfile, deleteProfile } = useTrackerStore();
  const [name, setName] = useState('');
  const [template, setTemplate] = useState<ProfileTemplate>('study');
  const [accentColor, setAccentColor] = useState('#39FF14');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [reassignToId, setReassignToId] = useState('');

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    createProfile({ name, template, accentColor, defaultDurationUnit: template === 'reading' ? 'pages' : 'minutes' });
    setName('');
  };

  const startDelete = (id: string, taskCount: number) => {
    if (profiles.length <= 1) return;
    if (taskCount === 0) { deleteProfile(id); setPendingDeleteId(null); return; }
    const fallback = profiles.find((p) => p.id !== id);
    setReassignToId(fallback?.id ?? '');
    setPendingDeleteId(id);
  };

  return (
    <SettingsModalShell
      isOpen={isOpen}
      onClose={onClose}
      title="Profiles"
      subtitle="Separate GATE Prep, Govt Exams, Book Reader, or custom workspaces—and mix any combination."
      icon={<Layers className="accent-main h-5 w-5" aria-hidden="true" />}
    >
      {/* Create New Profile */}
      <form onSubmit={handleCreate} className="space-y-2.5 rounded-lg border p-3.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
        <div className="flex flex-wrap items-center gap-2">
          <label aria-label="New profile accent color" className="relative h-7 w-7 shrink-0 cursor-pointer rounded-full border-2" style={{ backgroundColor: accentColor, borderColor: 'var(--oled-focus)' }}>
            <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="sr-only" />
          </label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New profile name (e.g., SSC CGL)" aria-label="New profile name" className="input min-w-[160px] flex-1 text-sm" />
          <select value={template} onChange={(e) => setTemplate(e.target.value as ProfileTemplate)} aria-label="Profile template" className="input w-28 text-xs">
            {TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
          <button type="submit" className="button text-xs"><Plus className="h-4 w-4" aria-hidden="true" /><span>Add</span></button>
        </div>
        <div className="flex flex-wrap items-center gap-2 pl-1">
          {SWATCHES.map((hex) => (
            <button
              key={hex} type="button" onClick={() => setAccentColor(hex)} aria-label={`Pick ${hex}`} aria-pressed={accentColor.toUpperCase() === hex}
              className={`h-4 w-4 cursor-pointer rounded-full ${accentColor.toUpperCase() === hex ? 'ring-2 ring-[var(--oled-focus)] ring-offset-2 ring-offset-[var(--oled-surface)]' : ''}`}
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </form>

      {/* Existing Profiles */}
      <ul className="divide-y rounded-lg border" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
        {profiles.map((p) => {
          const count = tasks.filter((t) => (t.profileId ?? DEFAULT_PROFILE_ID) === p.id).length;
          const isLast = profiles.length <= 1;
          const isPending = pendingDeleteId === p.id;
          const others = profiles.filter((x) => x.id !== p.id);

          return (
            <li key={p.id} className="space-y-2 px-3 py-2.5" style={BORDER}>
              <div className="flex flex-wrap items-center gap-2">
                <label className="relative h-6 w-6 shrink-0 cursor-pointer rounded-full border border-white/25" style={{ backgroundColor: p.accentColor }} title="Change accent">
                  <input type="color" value={p.accentColor} aria-label={`Color for ${p.name}`} onChange={(e) => updateProfile(p.id, { accentColor: e.target.value })} className="sr-only" />
                </label>

                <input
                  defaultValue={p.name} key={`${p.id}-${p.name}`} aria-label={`Name for ${p.name}`}
                  onBlur={(e) => { const next = e.target.value.trim(); if (next && next !== p.name) updateProfile(p.id, { name: next }); else e.target.value = p.name; }}
                  onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                  className="input min-w-[120px] flex-1 py-1 text-sm font-medium"
                />

                <select
                  value={p.template}
                  onChange={(e) => {
                    const tpl = e.target.value as ProfileTemplate;
                    updateProfile(p.id, { template: tpl, defaultDurationUnit: tpl === 'reading' ? 'pages' : 'minutes' });
                  }}
                  aria-label={`Template for ${p.name}`}
                  className="input w-24 py-1 text-xs"
                >
                  {TEMPLATES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                </select>

                <span className="code inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 text-[11px]">
                  {p.template === 'reading' && <BookOpen className="h-3 w-3" aria-hidden="true" />}
                  {count} {count === 1 ? 'task' : 'tasks'}
                </span>

                <ActionTooltip label={isLast ? 'Cannot delete last profile' : `Delete ${p.name}`}>
                  <button type="button" disabled={isLast} onClick={() => startDelete(p.id, count)} aria-label={`Delete profile ${p.name}`} className="button button--ghost button--icon shrink-0 disabled:cursor-not-allowed disabled:opacity-35">
                    <Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
                  </button>
                </ActionTooltip>
              </div>

              {isPending && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs" style={{ borderColor: 'color-mix(in srgb, var(--oled-danger) 35%, var(--oled-border))', backgroundColor: 'color-mix(in srgb, var(--oled-danger) 8%, var(--oled-black))' }}>
                  <span className="heading-ink">Move {count} {count === 1 ? 'task' : 'tasks'} to:</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <select value={reassignToId} onChange={(e) => setReassignToId(e.target.value)} aria-label={`Reassign tasks from ${p.name}`} className="input py-1 text-xs">
                      {others.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                    </select>
                    <button type="button" onClick={() => { deleteProfile(p.id, reassignToId || undefined); setPendingDeleteId(null); }} className="button px-2.5 py-1 text-xs" style={{ backgroundColor: 'var(--oled-danger)', color: '#000000', boxShadow: 'none' }}>Move &amp; Delete</button>
                    <button type="button" onClick={() => setPendingDeleteId(null)} className="button button--ghost px-2.5 py-1 text-xs">Cancel</button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="text-xs opacity-70">Use the Profile Switcher pill in the header to switch or mix multiple profiles at once.</p>
    </SettingsModalShell>
  );
}
