/**
 * Lazy-loaded modal stack extracted from App.tsx and wrapped in LazyChunkBoundary
 * so offline dynamic import() failures never crash the app shell.
 */

import { Suspense } from 'react';
import { LazyChunkBoundary } from '../../../components/ui/LazyChunkBoundary';
import type { Category, DateFormatPreset, ParseResult, TaskItem, TimeFormat } from '../core/types';
import type { ConflictPayload, ConflictStrategy } from '../sync/types';
import {
  LazyAddBookModal, LazyAddTaskModal, LazyBookDetailModal, LazyDeleteTaskDialog,
  LazyEditBookModal, LazyImportBooksJsonModal, LazyImportJsonModal, LazyPlaylistImportModal,
  LazyQuickImportItemModal, LazyShareItemModal, LazySubtaskJsonImportModal, LazySyncConflictModal,
  LazyTaskDetailModal,
} from '../ui/lazyViews';

interface AppModalsProps {
  readonly isReader: boolean; readonly activeProfileId: string; readonly modeCats: Category[];
  readonly catMap: Map<string, Category>; readonly timeFormat: TimeFormat;
  readonly dateFormatPreset: DateFormatPreset; readonly clock24h: boolean;
  readonly conflictData: ConflictPayload | null; readonly detailTask: TaskItem | null;
  readonly editingBook: TaskItem | null; readonly editingTask: TaskItem | null;
  readonly isTaskModalOpen: boolean; readonly isAddBookOpen: boolean; readonly isImportBooksOpen: boolean;
  readonly isPlaylistOpen: boolean; readonly appendTarget: TaskItem | null; readonly isImportOpen: boolean;
  readonly isQuickImportOpen: boolean; readonly quickImportDefaultKind: 'task' | 'checklist'; readonly shareOpen: boolean;
  readonly pendingDelete: { task: TaskItem; permanent: boolean } | null;
  readonly resetKey: string; readonly onCloseAll: () => void;
  readonly onResolveConflict: (st: ConflictStrategy) => void; readonly onDismissConflict: () => void;
  readonly onCloseDetail: () => void; readonly onEditBook: (id: string) => void;
  readonly onEditStudyTask: (t: TaskItem) => void; readonly onOpenAppend: (t: TaskItem) => void;
  readonly onRemoveTask: (id: string) => void; readonly onToggleSubtask: (taskId: string, subId: string) => void;
  readonly onToggleRevision: (taskId: string, subId?: string) => void;
  readonly onCloseEditBook: () => void; readonly onCloseTaskModal: () => void;
  readonly onAddTask: (input: unknown) => ParseResult<TaskItem>; readonly onUpdateTask: (id: string, updated: TaskItem) => void;
  readonly onCloseAddBook: () => void; readonly onCloseImportBooks: () => void; readonly onClosePlaylist: () => void;
  readonly onCloseAppend: () => void; readonly onCloseImport: () => void;
  readonly onImportJson: (rawJson: string) => ParseResult<TaskItem[]>;
  readonly onCloseQuickImport: () => void; readonly onQuickImported: (kind: 'task' | 'book' | 'checklist') => void; readonly onCancelDelete: () => void; readonly onConfirmDelete: (id: string) => void;
}

export function AppModals(p: AppModalsProps) {
  return (
    <LazyChunkBoundary resetKey={p.resetKey} onErrorReset={p.onCloseAll}>
      <Suspense fallback={null}>
        {p.conflictData && <LazySyncConflictModal conflict={p.conflictData} dateFormatPreset={p.dateFormatPreset} clock24h={p.clock24h} onResolve={p.onResolveConflict} onDismiss={p.onDismissConflict} />}
        {p.detailTask && (p.isReader
          ? <LazyBookDetailModal task={p.detailTask} timeFormat={p.timeFormat} onClose={p.onCloseDetail} onEditBook={(b) => p.onEditBook(b.id)} onRemoveTask={p.onRemoveTask} onToggleSubtask={p.onToggleSubtask} onToggleRevision={p.onToggleRevision} />
          : <LazyTaskDetailModal task={p.detailTask} category={p.catMap.get(p.detailTask.categoryId)} timeFormat={p.timeFormat} dateFormatPreset={p.dateFormatPreset} onClose={p.onCloseDetail} onEditTask={p.onEditStudyTask} onOpenAppendSubtasks={p.onOpenAppend} onToggleSubtask={p.onToggleSubtask} onToggleRevision={p.onToggleRevision} />)}
        {p.editingBook && <LazyEditBookModal book={p.editingBook} categories={p.modeCats} onClose={p.onCloseEditBook} />}
        {p.isTaskModalOpen && <LazyAddTaskModal isOpen editingTask={p.editingTask} categories={p.modeCats} onClose={p.onCloseTaskModal} onAddTask={p.onAddTask} onUpdateTask={p.onUpdateTask} />}
        {p.isAddBookOpen && <LazyAddBookModal isOpen profileId={p.activeProfileId} onClose={p.onCloseAddBook} onAddTask={p.onAddTask} />}
        {p.isImportBooksOpen && <LazyImportBooksJsonModal isOpen profileId={p.activeProfileId} onClose={p.onCloseImportBooks} onAddTask={p.onAddTask} />}
        {p.isPlaylistOpen && <LazyPlaylistImportModal isOpen onClose={p.onClosePlaylist} onAddTask={p.onAddTask} />}
        {p.appendTarget && <LazySubtaskJsonImportModal task={p.appendTarget} timeFormat={p.timeFormat} onClose={p.onCloseAppend} />}
        {p.isImportOpen && <LazyImportJsonModal isOpen onClose={p.onCloseImport} onImport={p.onImportJson} />}
        {p.isQuickImportOpen && <LazyQuickImportItemModal isOpen defaultKind={p.quickImportDefaultKind} onClose={p.onCloseQuickImport} onImported={p.onQuickImported} />}
        {p.shareOpen && <LazyShareItemModal />}
        {p.pendingDelete && <LazyDeleteTaskDialog task={p.pendingDelete.task} permanent={p.pendingDelete.permanent} onCancel={p.onCancelDelete} onConfirm={p.onConfirmDelete} />}
      </Suspense>
    </LazyChunkBoundary>
  );
}
