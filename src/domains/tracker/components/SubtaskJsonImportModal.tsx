/**
 * Subtasks & Sections JSON import modal delegating to the shared JsonPromptImportModal.
 */

import { formatDuration } from '../insights/metrics';
import { parseSubtasksAndSectionsJson } from '../core/schema';
import { countSections, flattenSectionSubtasks } from '../sections/sectionUtils';
import { useTrackerStore } from '../state/store';
import { JsonPromptImportModal, type JsonPromptMode } from '../io/JsonPromptImportModal';
import type { Subtask, SubtaskSection, TaskItem, TimeFormat } from '../core/types';
import { IMPORT_AI_PROMPTS, IMPORT_FORMAT_EXAMPLES } from './subtaskImportTemplates';

interface SubtaskJsonImportModalProps {
  readonly task: TaskItem | null;
  readonly timeFormat: TimeFormat;
  readonly onClose: () => void;
  readonly onImportBundle?: (taskId: string, subtasks: readonly Subtask[], sections: readonly SubtaskSection[], mode: 'append' | 'replace') => void;
}

const FORMATS: Readonly<Record<JsonPromptMode, string>> = {
  both: IMPORT_FORMAT_EXAMPLES.both,
  sections: IMPORT_FORMAT_EXAMPLES.sections,
  items: IMPORT_FORMAT_EXAMPLES.subtasks,
};

const PROMPTS: Readonly<Record<JsonPromptMode, string>> = {
  both: IMPORT_AI_PROMPTS.both,
  sections: IMPORT_AI_PROMPTS.sections,
  items: IMPORT_AI_PROMPTS.subtasks,
};

export function SubtaskJsonImportModal({ task, timeFormat, onClose, onImportBundle }: SubtaskJsonImportModalProps) {
  const storeImportBundle = useTrackerStore((s) => s.importSubtaskBundle);

  return (
    <JsonPromptImportModal
      isOpen={Boolean(task)}
      heading="Import Sections & Subtasks (JSON)"
      targetLabel={task?.title}
      itemPluralLabel="Subtasks"
      formats={FORMATS}
      prompts={PROMPTS}
      parse={parseSubtasksAndSectionsJson}
      summarize={(data) => {
        const allSubs = [...data.subtasks, ...flattenSectionSubtasks(data.sections)];
        const sc = countSections(data.sections);
        const mins = allSubs.reduce((sum, s) => sum + s.estimatedMinutes, 0);
        return {
          primary: `${sc} ${sc === 1 ? 'section' : 'sections'}, ${allSubs.length} ${allSubs.length === 1 ? 'subtask' : 'subtasks'} ready`,
          secondary: `Total: ${formatDuration(mins, timeFormat)}`,
        };
      }}
      onApply={(data, mode) => {
        if (!task) return;
        (onImportBundle ?? storeImportBundle)(task.id, data.subtasks, data.sections, mode);
      }}
      onClose={onClose}
    />
  );
}
