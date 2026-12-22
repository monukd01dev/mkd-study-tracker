/**
 * Modal form for creating or editing a task with category color swatches,
 * priority selector, schedule dates, resource links, and base-60 subtasks.
 */

import { type FormEvent, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, Plus, Save, Trash2, X } from 'lucide-react';
import { parseTaskItem } from '../schema';
import type { Category, ParseResult, ScheduleType, TaskItem, TaskPriority, ValidationIssue } from '../types';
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
const PANEL = { ...BORDER, backgroundColor: 'var(--oled-surface)' } as const;
const PRIORITIES: readonly TaskPriority[] = ['low', 'medium', 'high', 'urgent'];
const SCHEDULES: readonly ScheduleType[] = ['anytime', 'weekday', 'weekend'];

export function AddTaskModal({ isOpen, editingTask = null, categories, onClose, onAddTask, onUpdateTask }: AddTaskModalProps) {
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? 'general');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [scheduleType, setScheduleType] = useState<ScheduleType>('anytime');
  const [startDate, setStartDate] = useState('');
  const [targetEndDate, setTargetEndDate] = useState('');
  const [estimatedHours, setEstimatedHours] = useState('');
  const [links, setLinks] = useState<LinkDraft[]>([]); const [subtasks, setSubtasks] = useState<SubDraft[]>([blankSub(1)]);
  const [nextRowId, setNextRowId] = useState(2); const [errors, setErrors] = useState<readonly ValidationIssue[]>([]);
  const reduceMotion = useReducedMotion(); const isEditing = Boolean(editingTask);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTask) {
      const d = taskToDrafts(editingTask);
      setTitle(editingTask.title); setCategoryId(editingTask.categoryId || categories[0]?.id || 'general');
      setPriority(editingTask.priority); setScheduleType(editingTask.scheduleType ?? 'anytime');
      setStartDate(editingTask.startDate ?? ''); setTargetEndDate(editingTask.targetEndDate ?? '');
      setEstimatedHours(editingTask.estimatedHours > 0 ? String(editingTask.estimatedHours) : '');
      setLinks(d.links); setSubtasks(d.subtasks); setNextRowId(d.nextRowId);
    } else {
      setTitle(''); setCategoryId(categories[0]?.id ?? 'general'); setPriority('medium'); setScheduleType('anytime');
      setStartDate(''); setTargetEndDate(''); setEstimatedHours('');
      setLinks([]); setSubtasks([blankSub(1)]); setNextRowId(2);
    }
    setErrors([]);
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, editingTask, categories, onClose]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === categoryId);
    const payload = draftsToPayload({ editingTask, title, categoryId, categoryName: cat?.name ?? 'general', priority, scheduleType, startDate, targetEndDate, estimatedHours, links, subtasks });
    if (editingTask && onUpdateTask) {
      const parsed = parseTaskItem(payload, 'task');
      if (!parsed.ok) { setErrors(parsed.errors); return; }
      onUpdateTask(editingTask.id, parsed.data); onClose(); return;
    }
    const result = onAddTask(payload);
    if (!result.ok) { setErrors(result.errors); return; }
    onClose();
  };

  const updateLink = (id: number, patch: Partial<LinkDraft>) => setLinks((p) => p.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const updateSub = (id: number, patch: Partial<SubDraft>) => setSubtasks((p) => p.map((s) => (s.id === id ? { ...s, ...patch } : s)));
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
            transition={transition} className="card flex max-h-[90vh] w-full max-w-2xl flex-col p-0"
          >
            <div className="flex items-center justify-between gap-3 border-b px-6 py-4" style={BORDER}>
              <h2 id="add-task-title" className="text-xl font-semibold">{isEditing ? 'Edit Task' : 'Add New Task'}</h2>
              <button type="button" onClick={onClose} aria-label="Close task modal" className="button button--ghost button--icon"><X className="h-4 w-4" aria-hidden="true" /></button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div>
                <label htmlFor="task-title-input" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider">Task Title *</label>
                <input id="task-title-input" aria-required="true" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., System Design Playlist" className="input" />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wider">Category</span>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => (
                    <button
                      key={cat.id} type="button" onClick={() => setCategoryId(cat.id)} aria-pressed={categoryId === cat.id}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold"
                      style={{ borderColor: categoryId === cat.id ? cat.color : 'var(--oled-border)', backgroundColor: 'var(--oled-surface)', color: categoryId === cat.id ? 'var(--oled-heading)' : 'var(--oled-text)' }}
                    >
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cat.color }} aria-hidden="true" />
                      <span>{cat.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div><label htmlFor="task-priority-select" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider">Priority</label>
                  <select id="task-priority-select" value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} className="input capitalize">{PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}</select></div>
                <div><label htmlFor="task-schedule-select" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider">Schedule</label>
                  <select id="task-schedule-select" value={scheduleType} onChange={(e) => setScheduleType(e.target.value as ScheduleType)} className="input capitalize">{SCHEDULES.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>
                <div><label htmlFor="task-start-date" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider">Start Date</label>
                  <input id="task-start-date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input" /></div>
                <div><label htmlFor="task-end-date" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider">Target End</label>
                  <input id="task-end-date" type="date" value={targetEndDate} onChange={(e) => setTargetEndDate(e.target.value)} className="input" /></div>
              </div>

              <div className="rounded-lg border p-4" style={PANEL}>
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider">Resource Links</span>
                  <button type="button" onClick={() => { setLinks((p) => [...p, blankLink(nextRowId)]); setNextRowId((n) => n + 1); }} className="button button--ghost px-2.5 py-1 text-xs"><Plus className="accent-blue h-3.5 w-3.5" aria-hidden="true" /> Add Link</button>
                </div>
                {links.length === 0 ? <p className="text-xs opacity-75">No links added yet.</p> : (
                  <div className="space-y-2">{links.map((r) => (
                    <div key={r.id} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
                      <input value={r.label} onChange={(e) => updateLink(r.id, { label: e.target.value })} placeholder="Label" aria-label="Resource link label" className="input text-sm" />
                      <input value={r.url} onChange={(e) => updateLink(r.id, { url: e.target.value })} placeholder="https://..." aria-label="Resource link URL" className="input text-sm" />
                      <button type="button" onClick={() => setLinks((p) => p.filter((x) => x.id !== r.id))} aria-label="Remove resource link" className="button button--ghost button--icon"><Trash2 className="h-4 w-4" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /></button>
                    </div>
                  ))}</div>
                )}
              </div>

              <div className="rounded-lg border p-4" style={PANEL}>
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider">Subtasks (Minutes)</span>
                  <button type="button" onClick={() => { setSubtasks((p) => [...p, blankSub(nextRowId)]); setNextRowId((n) => n + 1); }} className="button button--ghost px-2.5 py-1 text-xs"><Plus className="accent-main h-3.5 w-3.5" aria-hidden="true" /> Add Row</button>
                </div>
                <div className="space-y-2">{subtasks.map((s) => (
                  <div key={s.id} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[1.4fr_0.6fr_1.2fr_auto]">
                    <input value={s.title} onChange={(e) => updateSub(s.id, { title: e.target.value })} placeholder="Subtask title" aria-label="Subtask title" className="input text-sm" />
                    <input type="number" min="0" step="1" value={s.minutes} onChange={(e) => updateSub(s.id, { minutes: e.target.value })} placeholder="Min" aria-label="Subtask duration in minutes" className="input text-sm" />
                    <input value={s.url} onChange={(e) => updateSub(s.id, { url: e.target.value })} placeholder="Video/Link URL" aria-label="Subtask link URL" className="input text-sm" />
                    <button type="button" onClick={() => setSubtasks((p) => p.filter((x) => x.id !== s.id))} aria-label="Remove subtask row" className="button button--ghost button--icon"><Trash2 className="h-4 w-4" style={{ color: 'var(--oled-danger)' }} aria-hidden="true" /></button>
                  </div>
                ))}</div>
              </div>

              {errors.length > 0 && (
                <div role="alert" className="rounded-lg border p-3" style={{ borderColor: 'var(--oled-gold)', backgroundColor: 'var(--oled-surface)' }}>
                  <div className="accent-gold flex items-center gap-2 text-sm font-semibold"><AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" /><span>Fix these fields:</span></div>
                  <ul className="accent-gold mt-1 list-disc space-y-0.5 pl-5 text-xs">{errors.map((err, i) => <li key={`${err.path}-${i}`}><span className="font-mono font-semibold">{err.path}</span>: {err.message}</li>)}</ul>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 border-t px-6 py-4" style={BORDER}>
              <button type="button" onClick={onClose} className="button button--ghost text-sm">Cancel</button>
              <button type="submit" className="button text-sm">{isEditing ? <Save className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />}<span>{isEditing ? 'Save Changes' : 'Save Task'}</span></button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
