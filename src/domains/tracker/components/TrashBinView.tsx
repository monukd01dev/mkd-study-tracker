/**
 * Mode- & profile-scoped Recycle Bin view displaying soft-deleted:
 * - Reader mode: Books only
 * - Study mode: Tasks & Checklists matching active study profile(s)
 * Supports Restore, permanent Delete (two-step for checklists / dialog for tasks), and scoped Empty Bin.
 */

import { useState } from 'react';
import { BookOpen, ListChecks, RotateCcw, Trash2 } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import { useActiveTheme } from '../../../hooks/useTheme';
import { countChecklistStats } from '../checklists/schema';
import type { DeletedChecklist } from '../checklists/types';
import { deriveBadgeStyle } from '../core/colorSystem';
import { formatDisplayDate, formatDisplayTime } from '../core/dateFormat';
import { getProfileName } from '../state/profileGuards';
import type { Profile } from '../core/profiles';
import type { AppMode, Category, DateFormatPreset, DeletedTask } from '../core/types';

interface TrashBinViewProps {
  readonly appMode: AppMode;
  readonly profiles: readonly Profile[];
  readonly deletedTasks: readonly DeletedTask[];
  readonly deletedChecklists: readonly DeletedChecklist[];
  readonly categories: readonly Category[];
  readonly dateFormatPreset: DateFormatPreset;
  readonly clock24h: boolean;
  readonly onRestoreTask: (taskId: string) => void;
  readonly onDeleteTaskForever: (task: DeletedTask) => void;
  readonly onRestoreChecklist: (checklistId: string) => void;
  readonly onDeleteChecklistForever: (checklistId: string) => void;
  readonly onEmptyTrash: () => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function TrashBinView({
  appMode, profiles, deletedTasks, deletedChecklists, categories, dateFormatPreset, clock24h,
  onRestoreTask, onDeleteTaskForever, onRestoreChecklist, onDeleteChecklistForever, onEmptyTrash,
}: TrashBinViewProps) {
  const theme = useActiveTheme();
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const [confirmDelChkId, setConfirmDelChkId] = useState<string | null>(null);
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const isReader = appMode === 'reader';
  const totalCount = deletedTasks.length + (isReader ? 0 : deletedChecklists.length);
  const fmtStamp = (iso: string) => {
    const d = new Date(iso);
    return `${formatDisplayDate(d, dateFormatPreset)} • ${formatDisplayTime(d, clock24h)}`;
  };

  return (
    <section aria-label="Recycle Bin" className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Trash2 className="h-5 w-5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
          <h2 className="text-xl font-semibold">{isReader ? 'Bookshelf Bin' : 'Study Recycle Bin'}</h2>
          <span className="code rounded-md px-2 py-0.5 text-xs">{totalCount}</span>
        </div>

        {totalCount > 0 && (
          confirmEmpty ? (
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setConfirmEmpty(false)} className="button button--ghost text-xs">Cancel</button>
              <button
                type="button" onClick={() => { onEmptyTrash(); setConfirmEmpty(false); }} className="button text-xs"
                style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)', boxShadow: 'none' }}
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

      {totalCount === 0 ? (
        <div className="card flex flex-col items-center p-10 text-center">
          <Trash2 className="mb-3 h-7 w-7 opacity-55" aria-hidden="true" />
          <h3 className="text-lg font-semibold">Bin Is Empty</h3>
          <p className="mt-1 max-w-md text-sm">
            {isReader
              ? 'Deleted books from your active Reader profile appear here so you can restore or remove them permanently.'
              : 'Deleted tasks and checklists from your active Study profile(s) appear here so you can restore or remove them permanently.'}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Tasks / Books */}
          {deletedTasks.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">{isReader ? `Books (${deletedTasks.length})` : `Tasks (${deletedTasks.length})`}</h3>
              <ul className="space-y-3">
                {deletedTasks.map((task) => {
                  const cat = catMap.get(task.categoryId);
                  const badgeStyle = deriveBadgeStyle(cat?.color ?? '#38bdf8', theme);
                  return (
                    <li key={task.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="code inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold">{isReader && <BookOpen className="h-3 w-3" aria-hidden="true" />}{getProfileName(profiles, task.profileId)}</span>
                          <span className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold" style={badgeStyle}><span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: badgeStyle.color }} aria-hidden="true" />{cat?.name ?? task.category}</span>
                          <span className="code rounded px-2 py-0.5 text-[11px]">{isReader ? `${task.reading?.totalPages ?? 0} pages` : `${task.subtasks.length} subtasks`}</span>
                          <span className="text-[11px] opacity-75">Deleted {fmtStamp(task.deletedAt)}</span>
                        </div>
                        <h4 className="mt-2 truncate text-base font-semibold heading-ink">{task.title}</h4>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <ActionTooltip label={isReader ? 'Restore book' : 'Restore task'}><button type="button" onClick={() => onRestoreTask(task.id)} aria-label={`Restore ${task.title}`} className="button button--ghost px-3 py-1.5 text-xs"><RotateCcw className="accent-main h-3.5 w-3.5" aria-hidden="true" /><span>Restore</span></button></ActionTooltip>
                        <ActionTooltip label="Delete forever"><button type="button" onClick={() => onDeleteTaskForever(task)} aria-label={`Delete ${task.title} forever`} className="button button--ghost px-3 py-1.5 text-xs" style={BORDER}><Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /><span>Delete Forever</span></button></ActionTooltip>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Checklists (Study mode only) */}
          {!isReader && deletedChecklists.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">Checklists ({deletedChecklists.length})</h3>
              <ul className="space-y-3">
                {deletedChecklists.map((chk) => {
                  const stats = countChecklistStats(chk);
                  return (
                    <li key={chk.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="code inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-semibold">
                            <ListChecks className="accent-main h-3 w-3" aria-hidden="true" />
                            {getProfileName(profiles, chk.profileId)}
                          </span>
                          {chk.tag && <span className="accent-pill rounded-md border px-2 py-0.5 text-[10px] font-semibold">{chk.tag}</span>}
                          <span className="code rounded px-2 py-0.5 text-[11px]">{stats.total} {stats.total === 1 ? 'item' : 'items'}</span>
                          <span className="text-[11px] opacity-75">Deleted {fmtStamp(chk.deletedAt)}</span>
                        </div>
                        <h4 className="mt-2 truncate text-base font-semibold heading-ink">{chk.title}</h4>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button type="button" onClick={() => onRestoreChecklist(chk.id)} aria-label={`Restore checklist ${chk.title}`} className="button button--ghost px-3 py-1.5 text-xs">
                          <RotateCcw className="accent-main h-3.5 w-3.5" aria-hidden="true" /><span>Restore</span>
                        </button>
                        {confirmDelChkId === chk.id ? (
                          <div className="flex items-center gap-1.5">
                            <button type="button" onClick={() => setConfirmDelChkId(null)} className="button button--ghost px-2 py-1 text-xs">Cancel</button>
                            <button type="button" onClick={() => { onDeleteChecklistForever(chk.id); setConfirmDelChkId(null); }} className="button px-2.5 py-1 text-xs" style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)', boxShadow: 'none' }}>Confirm</button>
                          </div>
                        ) : (
                          <button type="button" onClick={() => setConfirmDelChkId(chk.id)} aria-label={`Delete checklist ${chk.title} forever`} className="button button--ghost px-3 py-1.5 text-xs" style={BORDER}>
                            <Trash2 className="h-3.5 w-3.5" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /><span>Delete Forever</span>
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
