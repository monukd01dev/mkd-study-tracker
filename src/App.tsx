/**
 * Root application shell syncing the OLED neon accent, running initial Gist
 * auto-pull, guarding unsaved exits, and wiring views, DnD grid, and modals.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'framer-motion';
import { ChevronDown, ChevronUp, FileJson, ListTodo, ListVideo, Plus, Sparkles } from 'lucide-react';
import { AppHeader } from './components/layout/AppHeader';
import { TaskFilterBar } from './components/layout/TaskFilterBar';
import { AddTaskModal } from './domains/tracker/components/AddTaskModal';
import { AppendSubtasksModal } from './domains/tracker/components/AppendSubtasksModal';
import { CategoryBoardView } from './domains/tracker/components/CategoryBoardView';
import { DeleteTaskDialog } from './domains/tracker/components/DeleteTaskDialog';
import { FloatingSyncFab } from './domains/tracker/components/FloatingSyncFab';
import { ImportJsonModal } from './domains/tracker/components/ImportJsonModal';
import { HeroInsightsPane } from './domains/tracker/components/insights/HeroInsightsPane';
import { PlaylistImportModal } from './domains/tracker/components/PlaylistImportModal';
import { SettingsView } from './domains/tracker/components/SettingsView';
import { SortableTaskGrid } from './domains/tracker/components/SortableTaskGrid';
import { SyncConflictModal } from './domains/tracker/components/SyncConflictModal';
import { SyncLoadingOverlay } from './domains/tracker/components/SyncLoadingOverlay';
import { TaskDetailModal } from './domains/tracker/components/TaskDetailModal';
import { TrashBinView } from './domains/tracker/components/TrashBinView';
import { UpcomingSection } from './domains/tracker/components/UpcomingSection';
import { contrastTextForHex, hexToRgbString } from './domains/tracker/defaults';
import { partitionTasksBySchedule } from './domains/tracker/heroInsights';
import { useTrackerStore } from './domains/tracker/store';
import { readToken } from './domains/tracker/sync/tokenVault';
import { filterTasksByQuery, sortTasksCompletedLast } from './domains/tracker/taskOrdering';
import type { AppView, DeletedTask, TaskFilter, TaskItem, TaskPriority } from './domains/tracker/types';
import { useHeroVisibility } from './hooks/useHeroVisibility';
import { useTheme } from './hooks/useTheme';
import { useUnsavedSyncGuard } from './hooks/useUnsavedSyncGuard';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const reduceMotion = useReducedMotion();
  const {
    tasks, deletedTasks, categories, neonAccent, headerMottos, mottoRotationMode, mottoIntervalMinutes, activeMottoIndex,
    scheduleMode, taskLayoutMode, defaultView, timeFormat, dateFormatPreset, showNavClock, clock24h, requireTwoStepDelete,
    syncConfig, syncStatus, hasUnsyncedChanges, lastSyncError, conflictData,
    addTask, updateTask, importJsonTasks, appendSubtasksFromJson, toggleSubtask, toggleRevision,
    removeTask, restoreTask, deleteTaskPermanently, reorderTasks, emptyTrash, setScheduleMode, setTaskLayoutMode, loadDemoData,
    syncPull, syncPush, resolveConflict, dismissConflict,
  } = useTrackerStore();

  const [activeView, setActiveView] = useState<AppView>(defaultView);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | string>('all');
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskItem | null>(null);
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);
  const [appendTarget, setAppendTarget] = useState<TaskItem | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ task: TaskItem; permanent: boolean } | null>(null);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [isPlaylistOpen, setIsPlaylistOpen] = useState(false);
  const [showOffDay, setShowOffDay] = useState(false);
  const [isInitialPull, setIsInitialPull] = useState(false);
  const didAutoPullRef = useRef(false);
  const isHeroDateVisible = useHeroVisibility(activeView === 'tasks');

  useUnsavedSyncGuard(syncConfig.provider === 'github-gist', hasUnsyncedChanges);

  useEffect(() => {
    if (didAutoPullRef.current) return;
    didAutoPullRef.current = true;
    const token = readToken(syncConfig.tokenStorageMode);
    if (syncConfig.provider === 'github-gist' && syncConfig.autoPullOnOpen && syncConfig.gistId.trim() && token) {
      setIsInitialPull(true);
      void syncPull({ silent: true }).finally(() => setIsInitialPull(false));
    }
  }, [syncConfig.provider, syncConfig.autoPullOnOpen, syncConfig.gistId, syncConfig.tokenStorageMode, syncPull]);

  useEffect(() => {
    const root = document.documentElement.style;
    if (theme === 'dark') {
      root.setProperty('--oled-accent', neonAccent); root.setProperty('--oled-green', neonAccent);
      root.setProperty('--oled-accent-rgb', hexToRgbString(neonAccent));
      root.setProperty('--oled-btn-bg', neonAccent); root.setProperty('--oled-btn-text', contrastTextForHex(neonAccent));
    } else {
      ['--oled-accent', '--oled-green', '--oled-accent-rgb', '--oled-btn-bg', '--oled-btn-text'].forEach((k) => root.removeProperty(k));
    }
  }, [neonAccent, theme]);

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);
  const detailTask = useMemo(() => (detailTaskId ? tasks.find((t) => t.id === detailTaskId) ?? null : null), [detailTaskId, tasks]);
  const filtered = useMemo(() => filterTasksByQuery(tasks, { query: searchQuery, status: statusFilter, priority: priorityFilter, categoryId: categoryFilter }, categories), [tasks, searchQuery, statusFilter, priorityFilter, categoryFilter, categories]);
  const { primary, secondary, activeBucket, isAuto } = useMemo(() => {
    const part = partitionTasksBySchedule(filtered, scheduleMode);
    return { ...part, primary: sortTasksCompletedLast(part.primary), secondary: sortTasksCompletedLast(part.secondary) };
  }, [filtered, scheduleMode]);

  const requestDelete = (taskId: string) => {
    if (!requireTwoStepDelete) return removeTask(taskId);
    const target = tasks.find((t) => t.id === taskId);
    if (target) setPendingDelete({ task: target, permanent: false });
  };
  const requestPermanentDelete = (task: DeletedTask) => requireTwoStepDelete ? setPendingDelete({ task, permanent: true }) : deleteTaskPermanently(task.id);
  const confirmDelete = (taskId: string) => { if (pendingDelete?.permanent) deleteTaskPermanently(taskId); else removeTask(taskId); setPendingDelete(null); };

  const contextLabel = activeBucket === 'all' ? 'All Tasks' : `${isAuto ? 'Auto: ' : ''}${activeBucket === 'weekend' ? 'Weekend Mode' : 'Weekday Mode'}`;
  const openAddModal = () => { setEditingTask(null); setIsTaskModalOpen(true); };
  const openEditModal = (task: TaskItem) => { setEditingTask(task); setIsTaskModalOpen(true); };
  const openDetailModal = (task: TaskItem) => setDetailTaskId(task.id);
  const transition = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };
  const sharedGridProps = { catMap, timeFormat, dateFormatPreset, taskLayoutMode, onReorder: reorderTasks, onOpenDetail: openDetailModal, onEditTask: openEditModal, onOpenAppendSubtasks: setAppendTarget, onToggleSubtask: toggleSubtask, onToggleRevision: toggleRevision, onRemoveTask: requestDelete };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen" style={{ backgroundColor: 'var(--oled-black)' }}>
        <AppHeader
          theme={theme} activeView={activeView} deletedCount={deletedTasks.length} isHeroDateVisible={isHeroDateVisible}
          dateFormatPreset={dateFormatPreset} showNavClock={showNavClock} clock24h={clock24h}
          headerMottos={headerMottos} mottoRotationMode={mottoRotationMode} mottoIntervalMinutes={mottoIntervalMinutes} activeMottoIndex={activeMottoIndex}
          onSelectView={setActiveView} onToggleTheme={toggleTheme} onOpenAddModal={openAddModal} onOpenImportModal={() => setIsImportOpen(true)} onOpenPlaylistModal={() => setIsPlaylistOpen(true)}
        />

        <main className="mx-auto w-full max-w-6xl px-4 py-7 pb-24 sm:px-6 lg:px-8">
          <AnimatePresence mode="wait">
            {activeView === 'settings' ? (
              <motion.div key="settings" initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -6 }} transition={transition}><SettingsView /></motion.div>
            ) : activeView === 'trash' ? (
              <motion.div key="trash" initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -6 }} transition={transition}><TrashBinView deletedTasks={deletedTasks} categories={categories} dateFormatPreset={dateFormatPreset} clock24h={clock24h} onRestore={restoreTask} onDeleteForever={requestPermanentDelete} onEmptyTrash={emptyTrash} /></motion.div>
            ) : activeView === 'categories' ? (
              <motion.div key="categories" initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -6 }} transition={transition}><CategoryBoardView tasks={tasks} categories={categories} timeFormat={timeFormat} dateFormatPreset={dateFormatPreset} taskLayoutMode={taskLayoutMode} onOpenDetail={openDetailModal} onEditTask={openEditModal} onOpenAppendSubtasks={setAppendTarget} onToggleSubtask={toggleSubtask} onToggleRevision={toggleRevision} onRemoveTask={requestDelete} /></motion.div>
            ) : activeView === 'upcoming' ? (
              <motion.div key="upcoming" initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -6 }} transition={transition}><UpcomingSection tasks={tasks} categories={categories} timeFormat={timeFormat} onEditTask={openEditModal} onOpenAppendSubtasks={setAppendTarget} /></motion.div>
            ) : (
              <motion.div key="tasks" initial={reduceMotion ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -6 }} transition={transition} className="space-y-6">
                <HeroInsightsPane tasks={tasks} categories={categories} theme={theme} neonAccent={neonAccent} timeFormat={timeFormat} dateFormatPreset={dateFormatPreset} />
                <TaskFilterBar contextLabel={contextLabel} activeCount={primary.length} totalCount={tasks.length} categories={categories} searchQuery={searchQuery} statusFilter={statusFilter} priorityFilter={priorityFilter} categoryFilter={categoryFilter} scheduleMode={scheduleMode} taskLayoutMode={taskLayoutMode} onSearchChange={setSearchQuery} onStatusChange={setStatusFilter} onPriorityChange={setPriorityFilter} onCategoryChange={setCategoryFilter} onSetScheduleMode={setScheduleMode} onSetTaskLayoutMode={setTaskLayoutMode} />
                {tasks.length === 0 ? (
                  <section aria-label="Empty task list" className="card mx-auto flex max-w-xl flex-col items-center p-10 text-center sm:p-12">
                    <span className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl border" style={{ backgroundColor: 'var(--oled-surface)', borderColor: 'var(--oled-border)' }}><ListTodo className="accent-main h-7 w-7" aria-hidden="true" /></span>
                    <h2 className="text-2xl font-semibold sm:text-3xl">No Tasks Queued Yet</h2>
                    <p className="mt-2 max-w-md text-sm">Add a task manually, import a YouTube playlist, or preview with demo data.</p>
                    <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
                      <button type="button" onClick={openAddModal} className="button text-sm"><Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" /><span>Add Task</span></button>
                      <button type="button" onClick={() => setIsPlaylistOpen(true)} className="button button--ghost text-sm"><ListVideo className="h-4 w-4 text-red-400" aria-hidden="true" /><span>YT Playlist</span></button>
                      <button type="button" onClick={() => setIsImportOpen(true)} className="button button--ghost text-sm"><FileJson className="accent-blue h-4 w-4" aria-hidden="true" /><span>Import JSON</span></button>
                      <button type="button" onClick={() => loadDemoData('replace')} className="button button--ghost text-sm"><Sparkles className="accent-gold h-4 w-4" aria-hidden="true" /><span>Try Demo</span></button>
                    </div>
                  </section>
                ) : primary.length === 0 && secondary.length === 0 ? (
                  <div className="card p-8 text-center"><p className="heading-ink text-base font-semibold">No matching tasks</p><p className="mt-1 text-xs">Try clearing your search or adjusting filters.</p></div>
                ) : (
                  <>
                    <section aria-label="Active schedule tasks"><SortableTaskGrid {...sharedGridProps} tasks={primary} enableDrag /></section>
                    {secondary.length > 0 && (
                      <section aria-label="Off-day tasks" className="space-y-3">
                        <button type="button" onClick={() => setShowOffDay((p) => !p)} aria-expanded={showOffDay} className="button button--ghost w-full justify-between text-xs uppercase tracking-wider"><span>Other-day tasks ({secondary.length})</span>{showOffDay ? <ChevronUp className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}</button>
                        {showOffDay && <div className="opacity-85"><SortableTaskGrid {...sharedGridProps} tasks={secondary} enableDrag={false} /></div>}
                      </section>
                    )}
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <FloatingSyncFab syncConfig={syncConfig} syncStatus={syncStatus} hasUnsyncedChanges={hasUnsyncedChanges} lastSyncError={lastSyncError} onPull={() => void syncPull()} onPush={() => void syncPush(false)} onOpenSettings={() => setActiveView('settings')} />
        <SyncLoadingOverlay isOpen={isInitialPull} />
        <SyncConflictModal conflict={conflictData} dateFormatPreset={dateFormatPreset} clock24h={clock24h} onResolve={(st) => void resolveConflict(st)} onDismiss={dismissConflict} />
        <TaskDetailModal task={detailTask} category={detailTask ? catMap.get(detailTask.categoryId) : undefined} timeFormat={timeFormat} dateFormatPreset={dateFormatPreset} onClose={() => setDetailTaskId(null)} onEditTask={openEditModal} onOpenAppendSubtasks={setAppendTarget} onToggleSubtask={toggleSubtask} onToggleRevision={toggleRevision} />
        <AddTaskModal isOpen={isTaskModalOpen} editingTask={editingTask} categories={categories} onClose={() => { setIsTaskModalOpen(false); setEditingTask(null); }} onAddTask={addTask} onUpdateTask={updateTask} />
        <PlaylistImportModal isOpen={isPlaylistOpen} onClose={() => setIsPlaylistOpen(false)} onAddTask={addTask} />
        <AppendSubtasksModal task={appendTarget} timeFormat={timeFormat} onClose={() => setAppendTarget(null)} onAppend={appendSubtasksFromJson} />
        <ImportJsonModal isOpen={isImportOpen} onClose={() => setIsImportOpen(false)} onImport={importJsonTasks} />
        <DeleteTaskDialog task={pendingDelete?.task ?? null} permanent={pendingDelete?.permanent} onCancel={() => setPendingDelete(null)} onConfirm={confirmDelete} />
      </div>
    </MotionConfig>
  );
}

export default App;
