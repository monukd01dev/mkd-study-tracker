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
        style={{ borderColor: 'var(--oled-border)', backgroundColor: 'var(--oled-surface)' }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'tasks'}
          onClick={() => onChange('tasks')}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold ${activeTab === 'tasks' ? 'button px-3.5 py-1.5' : 'opacity-75 hover:opacity-100'}`}
          style={activeTab === 'tasks' ? { boxShadow: 'none' } : undefined}
        >
          <ListTodo className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tasks</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'checklists'}
          onClick={() => onChange('checklists')}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold ${activeTab === 'checklists' ? 'button px-3.5 py-1.5' : 'opacity-75 hover:opacity-100'}`}
          style={activeTab === 'checklists' ? { boxShadow: 'none' } : undefined}
        >
          <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Checklists</span>
          {checklistCount > 0 && <span className="rounded-full bg-black/25 px-1.5 py-0.5 text-[10px] leading-none">{checklistCount}</span>}
        </button>
      </div>
    </div>
  );
}
