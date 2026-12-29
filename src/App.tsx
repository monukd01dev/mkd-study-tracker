/**
 * Root application shell with HARD isolation between Study and Book Reader modes.
 * Decouples editingTaskId (AddTaskModal) from editingBookId (EditBookModal).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { BookOpen, ChevronDown, ChevronUp, FileJson, ListTodo, ListVideo, Plus, Sparkles } from 'lucide-react';
import { AppHeader } from './components/layout/AppHeader';
import { TaskFilterBar } from './components/layout/TaskFilterBar';
import { ChecklistWorkspace } from './domains/tracker/checklists/components/ChecklistWorkspace';
import { StudyWorkspaceSwitch } from './domains/tracker/checklists/components/StudyWorkspaceSwitch';
import { AddBookModal } from './domains/tracker/components/AddBookModal'; import { AddTaskModal } from './domains/tracker/components/AddTaskModal';
import { SubtaskJsonImportModal } from './domains/tracker/components/SubtaskJsonImportModal'; import { BookDetailModal } from './domains/tracker/components/BookDetailModal';
import { CategoryBoardView } from './domains/tracker/components/CategoryBoardView'; import { DeleteTaskDialog } from './domains/tracker/components/DeleteTaskDialog';
import { EditBookModal } from './domains/tracker/components/EditBookModal'; import { FloatingSyncFab } from './domains/tracker/components/FloatingSyncFab';
import { ImportBooksJsonModal } from './domains/tracker/components/ImportBooksJsonModal'; import { ImportJsonModal } from './domains/tracker/components/ImportJsonModal';
import { QuickImportItemModal } from './domains/tracker/io/QuickImportItemModal'; import { ShareItemModal } from './domains/tracker/io/ShareItemModal';
import { HeroInsightsPane } from './domains/tracker/components/insights/HeroInsightsPane'; import { PlaylistImportModal } from './domains/tracker/components/PlaylistImportModal';
import { SettingsView } from './domains/tracker/components/SettingsView'; import { SortableTaskGrid } from './domains/tracker/components/SortableTaskGrid';
import { SyncConflictModal } from './domains/tracker/components/SyncConflictModal'; import { SyncLoadingOverlay } from './domains/tracker/components/SyncLoadingOverlay';
import { TaskDetailModal } from './domains/tracker/components/TaskDetailModal'; import { ToastBanner } from './domains/tracker/components/ToastBanner';
import { TrashBinView } from './domains/tracker/components/TrashBinView'; import { UpcomingSection } from './domains/tracker/components/UpcomingSection';
import { contrastTextForHex, hexToRgbString } from './domains/tracker/core/defaults'; import { partitionTasksBySchedule } from './domains/tracker/insights/heroInsights';
import { filterCategoriesByMode, filterTasksByProfiles, getActiveAppMode, isReadingTask } from './domains/tracker/core/profiles'; import { useTrackerStore } from './domains/tracker/state/store';
import { readToken } from './domains/tracker/sync/tokenVault';
import { filterBooksByQuery, filterTasksByQuery, sortTasksCompletedLast } from './domains/tracker/state/taskOrdering';
import type { AppView, DeletedTask, ReadingFormat, ReadingStatus, TaskFilter, TaskItem, TaskPriority } from './domains/tracker/core/types';
import { useHeroVisibility } from './hooks/useHeroVisibility';
import { useTheme } from './hooks/useTheme';
import { useUnsavedSyncGuard } from './hooks/useUnsavedSyncGuard';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const reduceMotion = useReducedMotion();
  const {
    tasks, checklists, deletedChecklists, activeStudyTab, setActiveStudyTab, deletedTasks, categories, profiles, activeProfileIds, neonAccent, headerMottos, mottoRotationMode, mottoIntervalMinutes, activeMottoIndex,
    scheduleMode, taskLayoutMode, defaultView, timeFormat, dateFormatPreset, showNavClock, clock24h, requireTwoStepDelete,
    syncConfig, syncStatus, hasUnsyncedChanges, lastSyncError, conflictData,
    addTask, updateTask, importJsonTasks, toggleSubtask, toggleRevision,
    removeTask, restoreTask, deleteTaskPermanently, restoreChecklist, deleteChecklistPermanently, reorderTasks, emptyTrash, setScheduleMode, setTaskLayoutMode, loadDemoData, seedFirstRunIfNeeded,
    syncPull, syncPush, resolveConflict, dismissConflict,
  } = useTrackerStore();

  const [activeView, setActiveView] = useState<AppView>(defaultView);
  const [searchQuery, setSearchQuery] = useState(''); const [statusFilter, setStatusFilter] = useState<TaskFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all'); const [categoryFilter, setCategoryFilter] = useState<'all' | string>('all');
  const [bookStatusFilter, setBookStatusFilter] = useState<'all' | ReadingStatus>('all'); const [bookFormatFilter, setBookFormatFilter] = useState<'all' | ReadingFormat>('all');
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false); const [isAddBookOpen, setIsAddBookOpen] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null); const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null); const [appendTarget, setAppendTarget] = useState<TaskItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ task: TaskItem; permanent: boolean } | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false); const [isImportBooksOpen, setIsImportBooksOpen] = useState(false);
  const [isPlaylistOpen, setIsPlaylistOpen] = useState(false); const [showOffDay, setShowOffDay] = useState(false); const [isQuickImportOpen, setIsQuickImportOpen] = useState(false);
  const [isInitialPull, setIsInitialPull] = useState(false); const didAutoPullRef = useRef(false);
  const isHeroDateVisible = useHeroVisibility(activeView === 'tasks');

  useUnsavedSyncGuard(syncConfig.provider === 'github-gist', hasUnsyncedChanges);
  useEffect(() => { seedFirstRunIfNeeded(); }, [seedFirstRunIfNeeded]);
  useEffect(() => {
    if (didAutoPullRef.current) return; didAutoPullRef.current = true;
    const token = readToken(syncConfig.tokenStorageMode);
    if (syncConfig.provider === 'github-gist' && syncConfig.autoPullOnOpen && syncConfig.gistId.trim() && token) { setIsInitialPull(true); void syncPull({ silent: true }).finally(() => setIsInitialPull(false)); }
  }, [syncConfig.provider, syncConfig.autoPullOnOpen, syncConfig.gistId, syncConfig.tokenStorageMode, syncPull]);

  useEffect(() => {
    const root = document.documentElement.style;
    if (theme === 'dark') { root.setProperty('--oled-accent', neonAccent); root.setProperty('--oled-green', neonAccent); root.setProperty('--oled-accent-rgb', hexToRgbString(neonAccent)); root.setProperty('--oled-btn-bg', neonAccent); root.setProperty('--oled-btn-text', contrastTextForHex(neonAccent)); }
    else ['--oled-accent', '--oled-green', '--oled-accent-rgb', '--oled-btn-bg', '--oled-btn-text'].forEach((k) => root.removeProperty(k));
  }, [neonAccent, theme]);

  const appMode = useMemo(() => getActiveAppMode(profiles, activeProfileIds), [profiles, activeProfileIds]);
  const isReader = appMode === 'reader'; const studyTab = isReader ? 'tasks' : activeStudyTab;
  const activeChecklistCount = useMemo(() => (isReader ? 0 : checklists.filter((c) => activeProfileIds.includes(c.profileId)).length), [isReader, checklists, activeProfileIds]);
  const visibleDeletedTasks = useMemo(() => deletedTasks.filter((t) => Boolean(t.profileId && activeProfileIds.includes(t.profileId)) && isReadingTask(t, profiles) === isReader), [deletedTasks, activeProfileIds, profiles, isReader]);
  const visibleDeletedChecklists = useMemo(() => (isReader ? [] : deletedChecklists.filter((c) => activeProfileIds.includes(c.profileId))), [isReader, deletedChecklists, activeProfileIds]);
  const scopedDeletedCount = visibleDeletedTasks.length + visibleDeletedChecklists.length;
  useEffect(() => { setCategoryFilter('all'); setSearchQuery(''); setDetailTaskId(null); setEditingTaskId(null); setEditingBookId(null); if (isReader) setActiveStudyTab('tasks'); }, [appMode, isReader, setActiveStudyTab]);

  const modeCats = useMemo(() => filterCategoriesByMode(categories, appMode), [categories, appMode]);
  const catMap = useMemo(() => new Map(modeCats.map((c) => [c.id, c])), [modeCats]);
  const visibleTasks = useMemo(() => filterTasksByProfiles(tasks, activeProfileIds).filter((t) => isReadingTask(t, profiles) === isReader), [tasks, activeProfileIds, profiles, isReader]);
  const detailTask = useMemo(() => (detailTaskId ? visibleTasks.find((t) => t.id === detailTaskId) ?? null : null), [detailTaskId, visibleTasks]);
  const editingTask = useMemo(() => (editingTaskId ? visibleTasks.find((t) => t.id === editingTaskId && !isReadingTask(t, profiles)) ?? null : null), [editingTaskId, visibleTasks, profiles]);
  const editingBook = useMemo(() => (editingBookId ? visibleTasks.find((t) => t.id === editingBookId && isReadingTask(t, profiles)) ?? null : null), [editingBookId, visibleTasks, profiles]);

  const filtered = useMemo(() => isReader
    ? filterBooksByQuery(visibleTasks, { query: searchQuery, status: bookStatusFilter, format: bookFormatFilter, categoryId: categoryFilter }, modeCats)
    : filterTasksByQuery(visibleTasks, { query: searchQuery, status: statusFilter, priority: priorityFilter, categoryId: categoryFilter }, modeCats),
  [isReader, visibleTasks, searchQuery, bookStatusFilter, bookFormatFilter, statusFilter, priorityFilter, categoryFilter, modeCats]);

  const { primary, secondary, activeBucket, isAuto } = useMemo(() => {
    if (isReader) return { primary: sortTasksCompletedLast(filtered), secondary: [] as TaskItem[], activeBucket: 'all' as const, isAuto: false };
    const p = partitionTasksBySchedule(filtered, scheduleMode);
    return { ...p, primary: sortTasksCompletedLast(p.primary), secondary: sortTasksCompletedLast(p.secondary) };
  }, [isReader, filtered, scheduleMode]);

  const requestDelete = (taskId: string) => { if (!requireTwoStepDelete) return removeTask(taskId); const target = tasks.find((t) => t.id === taskId); if (target) setPendingDelete({ task: target, permanent: false }); };
  const requestPermanentDelete = (task: DeletedTask) => requireTwoStepDelete ? setPendingDelete({ task, permanent: true }) : deleteTaskPermanently(task.id);
  const confirmDelete = (taskId: string) => { if (pendingDelete?.permanent) deleteTaskPermanently(taskId); else removeTask(taskId); setPendingDelete(null); };

  const openAdd = () => { if (isReader) setIsAddBookOpen(true); else { setEditingTaskId(null); setIsTaskModalOpen(true); } };
  const openImport = () => setIsQuickImportOpen(true);
  const openEditStudyTask = (task: TaskItem) => { if (isReadingTask(task, profiles)) setEditingBookId(task.id); else { setEditingTaskId(task.id); setIsTaskModalOpen(true); } };
  const activeProfileId = activeProfileIds[0] ?? '';
  const contextLabel = isReader ? 'Bookshelf' : activeBucket === 'all' ? 'All Tasks' : `${isAuto ? 'Auto: ' : ''}${activeBucket === 'weekend' ? 'Weekend Mode' : 'Weekday Mode'}`;
  const transition = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };
  const sharedGridProps = { catMap, timeFormat, dateFormatPreset, taskLayoutMode, onReorder: reorderTasks, onOpenDetail: (t: TaskItem) => setDetailTaskId(t.id), onEditTask: openEditStudyTask, onOpenAppendSubtasks: setAppendTarget, onToggleSubtask: toggleSubtask, onToggleRevision: toggleRevision, onRemoveTask: requestDelete };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen" style={{ backgroundColor: 'var(--oled-black)' }}>
        <AppHeader theme={theme} activeView={activeView} deletedCount={scopedDeletedCount} isHeroDateVisible={isHeroDateVisible} dateFormatPreset={dateFormatPreset} showNavClock={showNavClock} clock24h={clock24h} headerMottos={headerMottos} mottoRotationMode={mottoRotationMode} mottoIntervalMinutes={mottoIntervalMinutes} activeMottoIndex={activeMottoIndex} onSelectView={setActiveView} onToggleTheme={toggleTheme} onOpenAddModal={openAdd} onOpenImportModal={openImport} onOpenPlaylistModal={() => setIsPlaylistOpen(true)} />
        <main className="mx-auto w-full max-w-6xl px-4 py-7 pb-24 sm:px-6 lg:px-8">
          <AnimatePresence mode="wait">
            {activeView === 'settings' ? (
              <motion.div key="settings" initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -6 }} transition={transition}><SettingsView /></motion.div>
            ) : activeView === 'trash' ? (
              <motion.div key="trash" initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -6 }} transition={transition}><TrashBinView appMode={appMode} profiles={profiles} deletedTasks={visibleDeletedTasks} deletedChecklists={visibleDeletedChecklists} categories={modeCats} dateFormatPreset={dateFormatPreset} clock24h={clock24h} onRestoreTask={restoreTask} onDeleteTaskForever={requestPermanentDelete} onRestoreChecklist={restoreChecklist} onDeleteChecklistForever={deleteChecklistPermanently} onEmptyTrash={emptyTrash} /></motion.div>
            ) : activeView === 'categories' ? (
              <motion.div key={`categories-${appMode}`} initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -6 }} transition={transition}><CategoryBoardView appMode={appMode} tasks={visibleTasks} categories={modeCats} timeFormat={timeFormat} dateFormatPreset={dateFormatPreset} taskLayoutMode={taskLayoutMode} onOpenDetail={(t) => setDetailTaskId(t.id)} onEditTask={openEditStudyTask} onOpenAppendSubtasks={setAppendTarget} onToggleSubtask={toggleSubtask} onToggleRevision={toggleRevision} onRemoveTask={requestDelete} /></motion.div>
            ) : activeView === 'upcoming' ? (
              <motion.div key="upcoming" initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -6 }} transition={transition}><UpcomingSection tasks={visibleTasks} categories={modeCats} timeFormat={timeFormat} onEditTask={openEditStudyTask} onOpenAppendSubtasks={setAppendTarget} /></motion.div>
            ) : (
              <motion.div key={`home-${appMode}`} initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -6 }} transition={transition} className="space-y-6">
                {!isReader && <StudyWorkspaceSwitch activeTab={studyTab} checklistCount={activeChecklistCount} onChange={setActiveStudyTab} />}
                {studyTab === 'checklists' ? <ChecklistWorkspace /> : (<>
                <HeroInsightsPane tasks={visibleTasks} categories={modeCats} theme={theme} neonAccent={neonAccent} timeFormat={timeFormat} dateFormatPreset={dateFormatPreset} />
                <TaskFilterBar appMode={appMode} contextLabel={contextLabel} activeCount={primary.length} totalCount={visibleTasks.length} categories={modeCats} searchQuery={searchQuery} statusFilter={statusFilter} priorityFilter={priorityFilter} bookStatusFilter={bookStatusFilter} bookFormatFilter={bookFormatFilter} categoryFilter={categoryFilter} scheduleMode={scheduleMode} taskLayoutMode={taskLayoutMode} onSearchChange={setSearchQuery} onStatusChange={setStatusFilter} onPriorityChange={setPriorityFilter} onBookStatusChange={setBookStatusFilter} onBookFormatChange={setBookFormatFilter} onCategoryChange={setCategoryFilter} onSetScheduleMode={setScheduleMode} onSetTaskLayoutMode={setTaskLayoutMode} />
                {visibleTasks.length === 0 ? (
                  <section aria-label="Empty list" className="card mx-auto flex max-w-xl flex-col items-center p-10 text-center sm:p-12">
                    <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl border" style={{ backgroundColor: 'var(--oled-surface)', borderColor: 'var(--oled-border)' }}>{isReader ? <BookOpen className="accent-gold h-7 w-7" aria-hidden="true" /> : <ListTodo className="accent-main h-7 w-7" aria-hidden="true" />}</span>
                    <h2 className="text-2xl font-semibold sm:text-3xl">{isReader ? 'Your Bookshelf Is Empty' : 'No Tasks Queued Yet'}</h2>
                    <p className="mt-2 max-w-md text-sm">{isReader ? 'Add a book manually or import a list of books via JSON.' : 'Add a task manually, import a YouTube playlist, or preview with demo data.'}</p>
                    <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
                      <button type="button" onClick={openAdd} className="button text-sm"><Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" /><span>{isReader ? 'Add Book' : 'Add Task'}</span></button>
                      {!isReader && <button type="button" onClick={() => setIsPlaylistOpen(true)} className="button button--ghost text-sm"><ListVideo className="h-4 w-4 text-red-400" aria-hidden="true" /><span>YT Playlist</span></button>}
                      <button type="button" onClick={openImport} className="button button--ghost text-sm"><FileJson className="accent-blue h-4 w-4" aria-hidden="true" /><span>{isReader ? 'Import Books (JSON)' : 'Import JSON'}</span></button>
                      {tasks.length === 0 && <button type="button" onClick={() => loadDemoData('replace')} className="button button--ghost text-sm"><Sparkles className="accent-gold h-4 w-4" aria-hidden="true" /><span>Try Demo</span></button>}
                    </div>
                  </section>
                ) : primary.length === 0 && secondary.length === 0 ? (
                  <div className="card p-8 text-center"><p className="heading-ink text-base font-semibold">No matching {isReader ? 'books' : 'tasks'}</p><p className="mt-1 text-xs">Try clearing your search or adjusting filters.</p></div>
                ) : (
                  <>
                    <section aria-label={isReader ? 'Bookshelf' : 'Active tasks'}><SortableTaskGrid {...sharedGridProps} tasks={primary} enableDrag /></section>
                    {secondary.length > 0 && (
                      <section aria-label="Off-day tasks" className="space-y-3">
                        <button type="button" onClick={() => setShowOffDay((p) => !p)} aria-expanded={showOffDay} className="button button--ghost w-full justify-between text-xs uppercase tracking-wider"><span>Other-day tasks ({secondary.length})</span>{showOffDay ? <ChevronUp className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}</button>
                        {showOffDay && <div className="opacity-85"><SortableTaskGrid {...sharedGridProps} tasks={secondary} enableDrag={false} /></div>}
                      </section>
                    )}
                  </>
                )}
                </>)}
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <FloatingSyncFab syncConfig={syncConfig} syncStatus={syncStatus} hasUnsyncedChanges={hasUnsyncedChanges} lastSyncError={lastSyncError} onPull={() => void syncPull()} onPush={() => void syncPush(false)} onOpenSettings={() => setActiveView('settings')} /><ToastBanner />
        <SyncLoadingOverlay isOpen={isInitialPull} />
        <SyncConflictModal conflict={conflictData} dateFormatPreset={dateFormatPreset} clock24h={clock24h} onResolve={(st) => void resolveConflict(st)} onDismiss={dismissConflict} />
        {isReader ? <BookDetailModal task={detailTask} timeFormat={timeFormat} onClose={() => setDetailTaskId(null)} onEditBook={(b) => setEditingBookId(b.id)} onRemoveTask={requestDelete} onToggleSubtask={toggleSubtask} onToggleRevision={toggleRevision} /> : <TaskDetailModal task={detailTask} category={detailTask ? catMap.get(detailTask.categoryId) : undefined} timeFormat={timeFormat} dateFormatPreset={dateFormatPreset} onClose={() => setDetailTaskId(null)} onEditTask={openEditStudyTask} onOpenAppendSubtasks={setAppendTarget} onToggleSubtask={toggleSubtask} onToggleRevision={toggleRevision} />}
        <EditBookModal book={editingBook} categories={modeCats} onClose={() => setEditingBookId(null)} />
        <AddTaskModal isOpen={isTaskModalOpen} editingTask={editingTask} categories={modeCats} onClose={() => { setIsTaskModalOpen(false); setEditingTaskId(null); }} onAddTask={addTask} onUpdateTask={updateTask} />
        <AddBookModal isOpen={isAddBookOpen} profileId={activeProfileId} onClose={() => setIsAddBookOpen(false)} onAddTask={addTask} />
        <ImportBooksJsonModal isOpen={isImportBooksOpen} profileId={activeProfileId} onClose={() => setIsImportBooksOpen(false)} onAddTask={addTask} />
        <PlaylistImportModal isOpen={isPlaylistOpen} onClose={() => setIsPlaylistOpen(false)} onAddTask={addTask} />
        <SubtaskJsonImportModal task={appendTarget} timeFormat={timeFormat} onClose={() => setAppendTarget(null)} />
        <ImportJsonModal isOpen={isImportOpen} onClose={() => setIsImportOpen(false)} onImport={importJsonTasks} />
        <QuickImportItemModal isOpen={isQuickImportOpen} onClose={() => setIsQuickImportOpen(false)} /><ShareItemModal />
        <DeleteTaskDialog task={pendingDelete?.task ?? null} permanent={pendingDelete?.permanent} onCancel={() => setPendingDelete(null)} onConfirm={confirmDelete} />
      </div>
    </MotionConfig>
  );
}

export default App;
