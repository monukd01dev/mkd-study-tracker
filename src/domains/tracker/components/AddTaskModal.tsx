/**
 * Create / Edit Task Modal with category swatches, priority, schedule, dates,
 * card background picker, dual-button SubtaskEditorList + JSON import, and docked footer.
 */

import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, Plus, Save, Trash2, X } from 'lucide-react';
import { parseTaskItem } from '../core/schema';
import { clampSectionsToMaxDepth } from '../sections/sectionUtils';
import { useTrackerStore } from '../state/store';
import type { Category, ParseResult, ScheduleType, SubtaskSection, TaskItem, TaskPriority, TimelineRef, ValidationIssue } from '../core/types';
import { BackgroundPickerField } from './BackgroundPickerField';
import { SubtaskEditorList } from './SubtaskEditorList';
import { blankLink, blankSub, draftsToPayload, type LinkDraft, type SubDraft, taskToDrafts } from './taskDrafts';

interface AddTaskModalProps {
  readonly isOpen: boolean;
  readonly editingTask?: TaskItem | null;
  readonly categories: readonly Category[];
  readonly onClose: () => void;
  readonly onAddTask: (input: unknown) => ParseResult<TaskItem>;
  readonly onUpdateTask?: (taskId: string, updated: TaskItem) => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const PRIORITIES: readonly TaskPriority[] = ['low', 'medium', 'high', 'urgent'];
const SCHEDULES: readonly ScheduleType[] = ['anytime', 'weekday', 'weekend'];

export function AddTaskModal({ isOpen, editingTask = null, categories, onClose, onAddTask, onUpdateTask }: AddTaskModalProps) {
  const [title, setTitle] = useState(''); const [instructor, setInstructor] = useState(''); const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 'general');
  const [priority, setPriority] = useState<TaskPriority>('medium'); const [scheduleType, setScheduleType] = useState<ScheduleType>('anytime');
  const [startDate, setStartDate] = useState(''); const [targetEndDate, setTargetEndDate] = useState('');
  const [backgroundUrl, setBackgroundUrl] = useState(''); const [backgroundPresetId, setBackgroundPresetId] = useState('');
  const [estimatedHours, setEstimatedHours] = useState(''); const [links, setLinks] = useState<LinkDraft[]>([]);
  const [subtasks, setSubtasks] = useState<SubDraft[]>([blankSub(1)]); const [sections, setSections] = useState<SubtaskSection[]>([]); const [timelineOrder, setTimelineOrder] = useState<TimelineRef[]>([]); const nextIdRef = useRef(2);
  const [errors, setErrors] = useState<readonly ValidationIssue[]>([]); const reduceMotion = useReducedMotion(); const isEditing = Boolean(editingTask);
  const onCloseRef = useRef(onClose); onCloseRef.current = onClose;
  const editingTaskId = editingTask?.id ?? null;

  useEffect(() => {
    if (!isOpen) return;
    if (editingTask) {
      const d = taskToDrafts(editingTask);
      setTitle(editingTask.title); setInstructor(editingTask.instructor ?? ''); setCategoryId(editingTask.categoryId || categories[0]?.id || 'general');
      setPriority(editingTask.priority); setScheduleType(editingTask.scheduleType ?? 'anytime');
      setStartDate(editingTask.startDate ?? ''); setTargetEndDate(editingTask.targetEndDate ?? '');
      setBackgroundUrl(editingTask.backgroundUrl ?? ''); setBackgroundPresetId(editingTask.backgroundPresetId ?? '');
      setEstimatedHours(editingTask.estimatedHours > 0 ? String(editingTask.estimatedHours) : '');
      setLinks(d.links); setSubtasks(d.subtasks); setSections(editingTask.sections ? clampSectionsToMaxDepth(editingTask.sections) : []); setTimelineOrder(d.timelineOrder); nextIdRef.current = d.nextRowId;
    } else {
      setTitle(''); setInstructor(''); setCategoryId(categories[0]?.id ?? 'general'); setPriority('medium'); setScheduleType('anytime');
      setStartDate(''); setTargetEndDate(''); setBackgroundUrl(''); setBackgroundPresetId(''); setEstimatedHours('');
      setLinks([]); setSubtasks([blankSub(1)]); setSections([]); setTimelineOrder([]); nextIdRef.current = 2;
    }
    setErrors([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, editingTaskId]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current(); };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const clearAllItems = useCallback(() => { setSections([]); setSubtasks([]); setTimelineOrder([]); }, []);
  const addSubRow = useCallback(() => { const id = nextIdRef.current++; setSubtasks((p) => [...p, blankSub(id)]); setTimelineOrder((o) => [...o, { kind: 'subtask', id: `draft:${id}` }]); }, []);
  const updateSubRow = useCallback((id: number, patch: Partial<SubDraft>) => { setSubtasks((p) => p.map((s) => (s.id === id ? { ...s, ...patch } : s))); }, []);
  const removeSubRow = useCallback((id: number) => { setSubtasks((p) => p.filter((s) => s.id !== id)); setTimelineOrder((o) => o.filter((r) => !(r.kind === 'subtask' && r.id === `draft:${id}`))); }, []);
  const importSubRows = useCallback((incoming: Omit<SubDraft, 'id'>[], mode: 'append' | 'replace') => {
    const created = incoming.map((d) => ({ ...d, id: nextIdRef.current++ }));
    setSubtasks((p) => (mode === 'replace' ? created : [...p.filter((x) => x.title.trim() || x.url.trim() || x.minutes.trim()), ...created]));
    setTimelineOrder((o) => [...(mode === 'replace' ? [] : o), ...created.map((c) => ({ kind: 'subtask' as const, id: `draft:${c.id}` }))]);
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === categoryId);
    const targetId = editingTask?.profileId ?? useTrackerStore.getState().resolveTargetProfileId(undefined, 'study');
    if (!targetId) { setErrors([{ path: 'profileId', message: 'Switch to a Study profile before creating a task.' }]); return; }
    const payload = { profileId: targetId, ...draftsToPayload({ editingTask, title, instructor, categoryId, categoryName: cat?.name ?? 'general', priority, scheduleType, startDate, targetEndDate, backgroundUrl, backgroundPresetId, estimatedHours, links, subtasks, sections, timelineOrder }) };
    if (editingTask && onUpdateTask) {
      const parsed = parseTaskItem(payload, 'task');
      if (!parsed.ok) { setErrors(parsed.errors); return; }
      onUpdateTask(editingTask.id, parsed.data); onClose(); return;
    }
    const result = onAddTask(payload);
    if (!result.ok) { setErrors(result.errors); return; }
    onClose();
  };

  const transition = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reduceMotion ? undefined : { opacity: 0 }}
          transition={transition} onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs" style={{ backgroundColor: 'var(--oled-backdrop)' }}
        >
          <motion.form
            noValidate role="dialog" aria-modal="true" aria-labelledby="add-task-title"
            onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()}
            initial={reduceMotion ? false : { opacity: 0, y: 10, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={reduceMotion ? undefined : { opacity: 0, y: 6, scale: 0.98 }}
            transition={transition} className="card card--flush flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden"
          >
            <div className="flex shrink-0 items-center justify-between gap-3 border-b px-6 py-4" style={BORDER}>
              <h2 id="add-task-title" className="text-xl font-semibold">{isEditing ? 'Edit Task' : 'Add New Task'}</h2>
              <button type="button" onClick={onClose} aria-label="Close task modal" className="button button--ghost button--icon"><X className="h-4 w-4" aria-hidden="true" /></button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.4fr_1fr]">
                <div><label htmlFor="task-title-input" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider">Task Title *</label><input id="task-title-input" aria-required="true" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., System Design Playlist" className="input" /></div>
                <div><label htmlFor="task-instructor-input" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider">Instructor / Author</label><input id="task-instructor-input" value={instructor} onChange={(e) => setInstructor(e.target.value)} placeholder="e.g., Pankaj Sharma" className="input" /></div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider">Category</span>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <button key={cat.id} type="button" onClick={() => setCategoryId(cat.id)} aria-pressed={categoryId === cat.id} className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold" style={{ borderColor: categoryId === cat.id ? cat.color : 'var(--oled-border)', backgroundColor: 'var(--oled-surface)', color: categoryId === cat.id ? 'var(--oled-heading)' : 'var(--oled-text)' }}>
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cat.color }} aria-hidden="true" /><span>{cat.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div><label htmlFor="task-priority-select" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider">Priority</label><select id="task-priority-select" value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} className="input capitalize">{PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
                <div><label htmlFor="task-schedule-select" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider">Schedule</label><select id="task-schedule-select" value={scheduleType} onChange={(e) => setScheduleType(e.target.value as ScheduleType)} className="input capitalize">{SCHEDULES.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
                <div><label htmlFor="task-start-date" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider">Start Date</label><input id="task-start-date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input" /></div>
                <div><label htmlFor="task-end-date" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider">Target End</label><input id="task-end-date" type="date" value={targetEndDate} onChange={(e) => setTargetEndDate(e.target.value)} className="input" /></div>
              </div>

              <BackgroundPickerField taskId={editingTask?.id ?? 'new'} categoryId={categoryId} backgroundUrl={backgroundUrl} backgroundPresetId={backgroundPresetId} onChangeUrl={setBackgroundUrl} onChangePreset={setBackgroundPresetId} onReset={() => { setBackgroundUrl(''); setBackgroundPresetId(''); }} />

              <div className="rounded-lg border p-4" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider">Resource Links</span>
                  <button type="button" onClick={() => setLinks((p) => [...p, blankLink(nextIdRef.current++)])} className="button button--ghost px-2.5 py-1 text-xs"><Plus className="accent-blue h-3.5 w-3.5" aria-hidden="true" /> Add Link</button>
                </div>
                {links.length === 0 ? <p className="text-xs opacity-75">No links added yet.</p> : (
                  <div className="space-y-2">{links.map((r) => (
                    <div key={r.id} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
                      <input value={r.label} onChange={(e) => setLinks((p) => p.map((x) => (x.id === r.id ? { ...x, label: e.target.value } : x)))} placeholder="Label" aria-label="Resource link label" className="input text-sm" />
                      <input value={r.url} onChange={(e) => setLinks((p) => p.map((x) => (x.id === r.id ? { ...x, url: e.target.value } : x)))} placeholder="https://..." aria-label="Resource link URL" className="input text-sm" />
                      <button type="button" onClick={() => setLinks((p) => p.filter((x) => x.id !== r.id))} aria-label="Remove resource link" className="button button--ghost button--icon"><Trash2 className="h-4 w-4" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /></button>
                    </div>
                  ))}</div>
                )}
              </div>

              <SubtaskEditorList subtasks={subtasks} sections={sections} timelineOrder={timelineOrder} onChangeSections={setSections} onChangeTimeline={setTimelineOrder} onClearAll={clearAllItems} onAddRow={addSubRow} onUpdateRow={updateSubRow} onRemoveRow={removeSubRow} onImportSubtasks={importSubRows} />

              {errors.length > 0 && (
                <div role="alert" className="rounded-lg border p-3" style={{ borderColor: 'var(--oled-gold)', backgroundColor: 'var(--oled-surface)' }}>
                  <div className="accent-gold flex items-center gap-2 text-sm font-semibold"><AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" /><span>Fix these fields:</span></div>
                  <ul className="accent-gold mt-1 list-disc space-y-0.5 pl-5 text-xs">{errors.map((err, i) => <li key={`${err.path}-${i}`}><span className="font-mono font-semibold">{err.path}</span>: {err.message}</li>)}</ul>
                </div>
              )}
            </div>

            {/* Sticky Docked Footer */}
            <div className="flex shrink-0 items-center justify-end gap-3 border-t px-6 py-4" style={{ ...BORDER, backgroundColor: 'var(--oled-black)' }}>
              <button type="button" onClick={onClose} className="button button--ghost text-sm">Cancel</button>
              <button type="submit" className="button text-sm">{isEditing ? <Save className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />}<span>{isEditing ? 'Save Changes' : 'Save Task'}</span></button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
