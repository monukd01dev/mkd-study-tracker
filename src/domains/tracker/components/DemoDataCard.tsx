/**
 * Settings card for one-click Demo / Test Data loading (Merge or Replace)
 * and clearing all tasks with inline confirmation.
 */

import { useState } from 'react';
import { Database, Sparkles, Trash2 } from 'lucide-react';

interface DemoDataCardProps {
  readonly taskCount: number;
  readonly onLoadDemo: (mode: 'replace' | 'merge') => void;
  readonly onClearAllTasks: () => void;
}

export function DemoDataCard({ taskCount, onLoadDemo, onClearAllTasks, embedded = false }: DemoDataCardProps & { readonly embedded?: boolean }) {
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [notice, setNotice] = useState('');

  const handleLoad = (mode: 'replace' | 'merge') => {
    onLoadDemo(mode);
    setConfirmReplace(false);
    setConfirmClear(false);
    setNotice(mode === 'merge' ? 'Demo tasks merged into your queue.' : 'Demo dataset loaded.');
  };

  const handleClear = () => {
    onClearAllTasks();
    setConfirmClear(false);
    setConfirmReplace(false);
    setNotice('All tasks cleared.');
  };

  return (
    <div className={embedded ? 'space-y-3' : 'card space-y-3'}>
      {!embedded ? (
        <div className="flex items-center gap-2">
          <Database className="accent-purple h-4 w-4" aria-hidden="true" />
          <h3 className="text-base font-semibold">Demo / Test Data</h3>
        </div>
      ) : (
        <h3 className="text-sm font-semibold">Demo / Test Data</h3>
      )}
      <p className="text-xs">
        Seed or merge realistic mock data across <strong>GATE Prep</strong>, <strong>Govt Exams</strong>, and <strong>Book Reader</strong> (4 books with cover presets, page logs, and chapter checklists) plus a full-year heatmap.
      </p>

      <div className="flex flex-wrap items-center gap-2">
        {taskCount === 0 ? (
          <button type="button" onClick={() => handleLoad('replace')} className="button text-xs">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span>Load Demo Data</span>
          </button>
        ) : (
          <>
            <button type="button" onClick={() => handleLoad('merge')} className="button button--ghost text-xs">
              <Sparkles className="accent-main h-4 w-4" aria-hidden="true" />
              <span>Merge Demo Data</span>
            </button>
            {confirmReplace ? (
              <button
                type="button" onClick={() => handleLoad('replace')} className="button text-xs"
                style={{ backgroundColor: 'var(--oled-gold)', color: 'var(--gold-fg)', boxShadow: 'none' }}
              >
                Confirm Replace ({taskCount})
              </button>
            ) : (
              <button type="button" onClick={() => { setConfirmReplace(true); setConfirmClear(false); }} className="button text-xs">
                Replace with Demo
              </button>
            )}
          </>
        )}

        {confirmClear ? (
          <button
            type="button" onClick={handleClear} className="button text-xs"
            style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)', boxShadow: 'none' }}
          >
            Confirm Clear All
          </button>
        ) : (
          <button
            type="button" onClick={() => { setConfirmClear(true); setConfirmReplace(false); }} disabled={taskCount === 0}
            className="button button--ghost text-xs disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" />
            <span>Clear All Tasks</span>
          </button>
        )}
      </div>

      {notice && <p className="accent-main text-xs font-semibold" role="status">{notice}</p>}
    </div>
  );
}

