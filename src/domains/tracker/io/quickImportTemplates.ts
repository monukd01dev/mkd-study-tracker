/**
 * Frozen copy, format templates, and AI prompts for QuickImportItemModal.
 * Strictly separates task-share, checklist-share, and book-share payloads.
 */

export type QuickImportKind = 'task' | 'checklist';

export const QUICK_IMPORT_COPY = Object.freeze({
  modalAria: 'Quick import from JSON',
  kindGroupAria: 'Select import item type',
  taskLabel: 'Task',
  checklistLabel: 'Checklist',
  titleBook: 'Import Book JSON',
  titleTask: 'Import Task JSON',
  titleChecklist: 'Import Checklist JSON',
  dropHint: 'Drop a .json file here or tap to browse',
  pasteLabel: 'Or Paste JSON',
  copyFormat: 'Copy Format',
  copiedFormat: 'Copied ✓',
  aiPrompt: 'AI Prompt',
  copiedPrompt: 'Prompt Copied ✓',
  cancelButton: 'Cancel',
  importButton: 'Import & Create',
  emptyError: 'Paste or drop a valid JSON pack first.',
  readFileError: 'Could not read file.',
  noProfileError: 'No active profile available.',
  noStudyProfileError: 'Switch to a Study profile to import a checklist.',
  importedChecklist: 'Checklist imported',
  importedTask: 'Task imported',
  importedBook: 'Book imported',
  movedToTasksHint: 'Imported as a Task — switch to Tasks tab to view',
  movedToChecklistsHint: 'Imported as a Checklist — switch to Checklists tab to view',
});

export const QUICK_IMPORT_FORMATS = Object.freeze({
  task: JSON.stringify({
    schemaVersion: 1,
    packType: 'task-share',
    item: {
      title: 'Sample Course',
      instructor: 'Mentor',
      category: 'playlist',
      priority: 'medium',
      sections: [{ title: 'Module 1', subtasks: [{ title: 'Intro Lecture', durationMinutes: 30 }] }],
      subtasks: [],
    },
  }, null, 2),
  checklist: JSON.stringify({
    schemaVersion: 1,
    packType: 'checklist-share',
    item: {
      title: 'Sample Checklist',
      tag: 'Revision',
      note: 'Quick description',
      sections: [{ title: 'Phase 1', items: [{ text: 'First item', checked: false }] }],
      items: [{ text: 'Standalone item', checked: false }],
    },
  }, null, 2),
  book: JSON.stringify({
    schemaVersion: 1,
    packType: 'book-share',
    item: {
      title: 'Clean Code',
      category: 'tech',
      reading: { author: 'Robert C. Martin', totalPages: 464, currentPage: 0, format: 'book', status: 'queued' },
      subtasks: [],
    },
  }, null, 2),
});

export const QUICK_IMPORT_PROMPTS = Object.freeze({
  task: 'Convert this text into ONLY raw JSON matching {"schemaVersion":1,"packType":"task-share","item":{"title":"...","instructor":"...","category":"playlist","priority":"medium","sections":[{"title":"...","subtasks":[{"title":"...","durationMinutes":30}]}],"subtasks":[]}}. No markdown fences.',
  checklist: 'Convert this text into ONLY raw JSON matching {"schemaVersion":1,"packType":"checklist-share","item":{"title":"...","tag":"...","note":"...","sections":[{"title":"...","items":[{"text":"...","checked":false}]}],"items":[{"text":"...","checked":false}]}}. No markdown fences.',
  book: 'Convert this book list/info into ONLY raw JSON matching {"schemaVersion":1,"packType":"book-share","item":{"title":"...","reading":{"author":"...","totalPages":300,"currentPage":0,"format":"book","status":"queued"},"subtasks":[]}}. No markdown fences.',
});
