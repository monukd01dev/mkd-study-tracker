/**
 * Category management card extracted from SettingsView to keep files modular.
 */

import { type FormEvent, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import type { Category, TaskItem } from '../core/types';

interface CategorySettingsCardProps {
  readonly categories: readonly Category[];
  readonly tasks: readonly TaskItem[];
  readonly onAdd: (name: string, color: string) => void;
  readonly onUpdate: (id: string, patch: { name?: string; color?: string }) => void;
  readonly onRemove: (id: string) => boolean;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function CategorySettingsCard({ categories, tasks, onAdd, onUpdate, onRemove }: CategorySettingsCardProps) {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#0080FF');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAdd(newName, newColor);
    setNewName('');
  };

  return (
    <div className="card space-y-4">
      <h3 className="text-base font-semibold">Categories</h3>
      <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2">
        <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="New category name" aria-label="New category name" className="input min-w-[180px] flex-1 text-sm" />
        <input type="color" value={newColor} onChange={(e) => setNewColor(e.target.value)} aria-label="New category color" className="h-9 w-11 cursor-pointer rounded border bg-transparent p-0.5" style={BORDER} />
        <button type="submit" className="button text-xs"><Plus className="h-4 w-4" aria-hidden="true" /><span>Add</span></button>
      </form>
      <ul className="divide-y rounded-lg border" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
        {categories.map((cat) => {
          const count = tasks.filter((t) => t.categoryId === cat.id).length;
          const canDelete = !cat.isDefault && count === 0;
          return (
            <li key={cat.id} className="flex items-center justify-between gap-2 px-3 py-2" style={BORDER}>
              <div className="flex items-center gap-2.5">
                <input
                  type="color" value={cat.color} aria-label={`Color for ${cat.name}`}
                  onChange={(e) => onUpdate(cat.id, { color: e.target.value })}
                  className="h-6 w-7 cursor-pointer rounded border bg-transparent p-0" style={BORDER}
                />
                <span className="heading-ink text-sm font-medium">{cat.name}</span>
                <span className="text-xs opacity-70">{count} {count === 1 ? 'task' : 'tasks'}</span>
              </div>
              {canDelete && (
                <ActionTooltip label="Delete category">
                  <button type="button" onClick={() => onRemove(cat.id)} aria-label={`Delete category ${cat.name}`} className="button button--ghost button--icon">
                    <Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
                  </button>
                </ActionTooltip>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

