/**
 * Compact "Tasks | Checklists" segmented switch rendered strictly in Study mode.
 */

import { ListChecks, ListTodo } from 'lucide-react';
import type { StudyWorkspaceTab } from '../types';

interface StudyWorkspaceSwitchProps {
  readonly activeTab: StudyWorkspaceTab;
  readonly checklistCount: number;
  readonly onChange: (tab: StudyWorkspaceTab) => void;
}

export function StudyWorkspaceSwitch({ activeTab, checklistCount, onChange }: StudyWorkspaceSwitchProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div
        role="tablist"
        aria-label="Study workspace view"
        className="inline-flex gap-1 rounded-xl border p-1"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-mist)' }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'tasks'}
          onClick={() => onChange('tasks')}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${activeTab === 'tasks' ? 'accent-pill' : 'border-transparent text-shy hover:text-[var(--text-primary)]'}`}
        >
          <ListTodo className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tasks</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'checklists'}
          onClick={() => onChange('checklists')}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${activeTab === 'checklists' ? 'accent-pill' : 'border-transparent text-shy hover:text-[var(--text-primary)]'}`}
        >
          <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Checklists</span>
          {checklistCount > 0 && <span className="rounded-full px-1.5 py-0.5 text-[10px] leading-none" style={{ backgroundColor: activeTab === 'checklists' ? 'var(--accent-border)' : 'var(--bg-mist-hover)' }}>{checklistCount}</span>}
        </button>
      </div>
    </div>
  );
}
