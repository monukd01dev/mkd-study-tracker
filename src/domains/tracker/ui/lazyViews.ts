/**
 * Centralized React.lazy wrappers for non-critical modals, secondary views,
 * and Settings dialogs so initial bundle stays small and chunks load on demand.
 */

import { lazy } from 'react';

export const LazySettingsView = lazy(() =>
  import('../components/SettingsView').then((m) => ({ default: m.SettingsView })),
);
export const LazyTrashBinView = lazy(() =>
  import('../components/TrashBinView').then((m) => ({ default: m.TrashBinView })),
);
export const LazyCategoryBoardView = lazy(() =>
  import('../components/CategoryBoardView').then((m) => ({ default: m.CategoryBoardView })),
);
export const LazyUpcomingSection = lazy(() =>
  import('../components/UpcomingSection').then((m) => ({ default: m.UpcomingSection })),
);
export const LazyChecklistWorkspace = lazy(() =>
  import('../checklists/components/ChecklistWorkspace').then((m) => ({ default: m.ChecklistWorkspace })),
);

export const LazyAddTaskModal = lazy(() =>
  import('../components/AddTaskModal').then((m) => ({ default: m.AddTaskModal })),
);
export const LazyTaskDetailModal = lazy(() =>
  import('../components/TaskDetailModal').then((m) => ({ default: m.TaskDetailModal })),
);
export const LazyAddBookModal = lazy(() =>
  import('../components/AddBookModal').then((m) => ({ default: m.AddBookModal })),
);
export const LazyEditBookModal = lazy(() =>
  import('../components/EditBookModal').then((m) => ({ default: m.EditBookModal })),
);
export const LazyBookDetailModal = lazy(() =>
  import('../components/BookDetailModal').then((m) => ({ default: m.BookDetailModal })),
);
export const LazyImportBooksJsonModal = lazy(() =>
  import('../components/ImportBooksJsonModal').then((m) => ({ default: m.ImportBooksJsonModal })),
);
export const LazyImportJsonModal = lazy(() =>
  import('../components/ImportJsonModal').then((m) => ({ default: m.ImportJsonModal })),
);
export const LazySubtaskJsonImportModal = lazy(() =>
  import('../components/SubtaskJsonImportModal').then((m) => ({ default: m.SubtaskJsonImportModal })),
);
export const LazyPlaylistImportModal = lazy(() =>
  import('../components/PlaylistImportModal').then((m) => ({ default: m.PlaylistImportModal })),
);
export const LazyQuickImportItemModal = lazy(() =>
  import('../io/QuickImportItemModal').then((m) => ({ default: m.QuickImportItemModal })),
);
export const LazyShareItemModal = lazy(() =>
  import('../io/ShareItemModal').then((m) => ({ default: m.ShareItemModal })),
);
export const LazySyncConflictModal = lazy(() =>
  import('../components/SyncConflictModal').then((m) => ({ default: m.SyncConflictModal })),
);
export const LazyDeleteTaskDialog = lazy(() =>
  import('../components/DeleteTaskDialog').then((m) => ({ default: m.DeleteTaskDialog })),
);

export const LazyEditChecklistModal = lazy(() =>
  import('../checklists/components/EditChecklistModal').then((m) => ({ default: m.EditChecklistModal })),
);
export const LazyChecklistDetailModal = lazy(() =>
  import('../checklists/components/ChecklistDetailModal').then((m) => ({ default: m.ChecklistDetailModal })),
);
export const LazyExportChecklistPdfModal = lazy(() =>
  import('../checklists/components/ExportChecklistPdfModal').then((m) => ({ default: m.ExportChecklistPdfModal })),
);

export const LazyProfilesSettingsModal = lazy(() =>
  import('../components/settings/ProfilesSettingsModal').then((m) => ({ default: m.ProfilesSettingsModal })),
);
export const LazyMottosSettingsModal = lazy(() =>
  import('../components/settings/MottosSettingsModal').then((m) => ({ default: m.MottosSettingsModal })),
);
export const LazyDateTimeSettingsModal = lazy(() =>
  import('../components/settings/DateTimeSettingsModal').then((m) => ({ default: m.DateTimeSettingsModal })),
);
export const LazyScheduleAccentModal = lazy(() =>
  import('../components/settings/ScheduleAccentModal').then((m) => ({ default: m.ScheduleAccentModal })),
);
export const LazyCategoriesSettingsModal = lazy(() =>
  import('../components/settings/CategoriesSettingsModal').then((m) => ({ default: m.CategoriesSettingsModal })),
);
export const LazySyncSettingsModal = lazy(() =>
  import('../components/settings/SyncSettingsModal').then((m) => ({ default: m.SyncSettingsModal })),
);
export const LazyDataResetModal = lazy(() =>
  import('../components/settings/DataResetModal').then((m) => ({ default: m.DataResetModal })),
);

export const LazyAuthModal = lazy(() =>
  import('../../auth/components/AuthModal').then((m) => ({ default: m.AuthModal })),
);

export const LazyCloudMigrationModal = lazy(() =>
  import('../../cloud/components/CloudMigrationModal').then((m) => ({ default: m.CloudMigrationModal })),
);
