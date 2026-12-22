/**
 * Recycle Bin view displaying soft-deleted tasks with restore, permanent
 * delete, and inline-confirmed Empty Bin actions.
 */

import { useState } from 'react';
import { RotateCcw, Trash2 } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import { formatDisplayDate, formatDisplayTime } from '../dateFormat';
import type { Category, DateFormatPreset, DeletedTask } from '../types';

interface TrashBinViewProps {
  readonly deletedTasks: readonly DeletedTask[];
  readonly categories: readonly Category[];
  readonly dateFormatPreset: DateFormatPreset;
  readonly clock24h: boolean;
  readonly onRestore: (taskId: string) => void;
  readonly onDeleteForever: (task: DeletedTask) => void;
  readonly onEmptyTrash: () => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function TrashBinView({
  deletedTasks, categories, dateFormatPreset, clock24h,
  onRestore, onDeleteForever, onEmptyTrash,
}: TrashBinViewProps) {
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const catMap = new Map(categories.map((c) => [c.id, c]));

  return (
    <section aria-label="Recycle Bin" className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Trash2 className="h-5 w-5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
          <h2 className="text-xl font-semibold">Recycle Bin</h2>
          <span className="code rounded-md px-2 py-0.5 text-xs">{deletedTasks.length}</span>
        </div>

        {deletedTasks.length > 0 && (
          confirmEmpty ? (
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setConfirmEmpty(false)} className="button button--ghost text-xs">Cancel</button>
              <button
                type="button" onClick={() => { onEmptyTrash(); setConfirmEmpty(false); }} className="button text-xs"
                style={{ backgroundColor: 'var(--oled-danger)', color: '#000000', boxShadow: 'none' }}
              >
                Confirm Empty Bin
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirmEmpty(true)} className="button button--ghost text-xs">
              <Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
              <span>Empty Bin</span>
            </button>
          )
        )}
      </div>

      {deletedTasks.length === 0 ? (
        <div className="card flex flex-col items-center p-10 text-center">
          <Trash2 className="mb-3 h-7 w-7 opacity-55" aria-hidden="true" />
          <h3 className="text-lg font-semibold">Bin Is Empty</h3>
          <p className="mt-1 max-w-md text-sm">Deleted tasks appear here so you can restore them anytime or delete them permanently.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {deletedTasks.map((task) => {
            const cat = catMap.get(task.categoryId);
            const catColor = cat?.color ?? 'var(--oled-blue)';
            const deletedDate = new Date(task.deletedAt);
            const stamp = `${formatDisplayDate(deletedDate, dateFormatPreset)} • ${formatDisplayTime(deletedDate, clock24h)}`;

            return (
              <li key={task.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold" style={{ borderColor: catColor, color: catColor }}>
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: catColor }} aria-hidden="true" />
                      {cat?.name ?? task.category}
                    </span>
                    <span className="code rounded px-2 py-0.5 text-[11px]">{task.subtasks.length} subtasks</span>
                    <span className="text-[11px] opacity-75">Deleted {stamp}</span>
                  </div>
                  <h3 className="mt-2 truncate text-base font-semibold">{task.title}</h3>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <ActionTooltip label="Restore task">
                    <button type="button" onClick={() => onRestore(task.id)} aria-label={`Restore ${task.title}`} className="button button--ghost px-3 py-1.5 text-xs">
                      <RotateCcw className="accent-main h-3.5 w-3.5" aria-hidden="true" />
                      <span>Restore</span>
                    </button>
                  </ActionTooltip>
                  <ActionTooltip label="Delete forever">
                    <button type="button" onClick={() => onDeleteForever(task)} aria-label={`Delete ${task.title} forever`} className="button button--ghost px-3 py-1.5 text-xs" style={BORDER}>
                      <Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
                      <span>Delete Forever</span>
                    </button>
                  </ActionTooltip>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

