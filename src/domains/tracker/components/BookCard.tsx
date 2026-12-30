/**
 * Distinct 2:3 vertical BookCard with bottom-anchored title/author/chips/progress
 * over a lower-half gradient scrim for strong WCAG AA contrast on bright covers.
 */

import { memo } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useReducedMotion } from 'framer-motion';
import { BookOpen, GripVertical, Headphones, Share2, Tablet } from 'lucide-react';
import { useActiveTheme } from '../../../hooks/useTheme';
import { sanitizeBackgroundUrl } from '../core/backgroundPresets';
import { deriveBadgeStyle } from '../core/colorSystem';
import { useShareUiStore } from '../io/shareUiStore';
import { computeReadingPercent } from '../core/profiles';
import { resolveBookStatus } from '../insights/readingInsights';
import type { Category, TaskItem } from '../core/types';
import { TaskCardBackdrop } from './TaskCardBackdrop';

interface BookCardProps {
  readonly task: TaskItem;
  readonly category?: Category;
  readonly enableDrag?: boolean;
  readonly onOpenDetail: (task: TaskItem) => void;
}

const STATUS_STYLE = {
  queued: { label: 'Queued', color: '#94a3b8' },
  reading: { label: 'Reading', color: '#ffd700' },
  finished: { label: 'Finished', color: '#4ade80' },
} as const;

const FORMAT_META = {
  book: { label: 'Book', Icon: BookOpen },
  ebook: { label: 'eBook', Icon: Tablet },
  audiobook: { label: 'Audio', Icon: Headphones },
} as const;

export const BookCard = memo(function BookCard({ task, category, enableDrag = false, onOpenDetail }: BookCardProps) {
  const reduceMotion = useReducedMotion();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id, disabled: !enableDrag,
  });

  const theme = useActiveTheme();
  const hasImage = Boolean(sanitizeBackgroundUrl(task.backgroundUrl));
  const status = resolveBookStatus(task);
  const badge = STATUS_STYLE[status];
  const badgeStyle = category ? deriveBadgeStyle(category.color, hasImage ? 'dark' : theme) : undefined;
  const fmt = FORMAT_META[task.reading?.format ?? 'book'];
  const FormatIcon = fmt.Icon;
  const cur = task.reading?.currentPage ?? 0;
  const tot = task.reading?.totalPages ?? 0;
  const pct = computeReadingPercent(task.reading);
  const chDone = task.subtasks.filter((s) => s.completed).length;

  const cardStyle = {
    transform: CSS.Translate.toString(transform),
    transition: reduceMotion || isDragging ? undefined : transition,
    opacity: isDragging ? 0.3 : 1,
    zIndex: isDragging ? 15 : undefined,
    borderColor: isDragging ? 'var(--accent)' : 'var(--poster-card-border)',
    boxShadow: 'var(--shadow-card)',
  };

  return (
    <article
      ref={setNodeRef} style={cardStyle} data-poster={hasImage ? 'image' : 'preset'}
      role="button" tabIndex={0} aria-label={`Open book ${task.title}`}
      onClick={() => onOpenDetail(task)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpenDetail(task); } }}
      className={`group relative isolate flex aspect-[2/3] cursor-pointer flex-col justify-between overflow-hidden rounded-xl border p-3.5 shadow-md transition-[border-color,box-shadow,transform] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 sm:p-4 ${!isDragging && !reduceMotion ? 'hover:-translate-y-1 hover:shadow-xl active:scale-[0.985]' : ''}`}
    >
      <TaskCardBackdrop taskId={task.id} categoryId={task.categoryId} backgroundUrl={task.backgroundUrl} backgroundPresetId={task.backgroundPresetId} />

      {/* Bottom-anchored gradient scrim covering lower ~60% for bright cover legibility */}
      {hasImage ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-[62%] bg-gradient-to-t from-black/95 via-black/75 via-45% to-transparent backdrop-blur-[1px]"
        />
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-[58%]"
          style={{ background: 'linear-gradient(to top, color-mix(in srgb, var(--poster-chip-bg) 82%, transparent), transparent)' }}
        />
      )}

      {/* Subtle left-edge book spine highlight */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-[1] w-2" style={{ background: 'linear-gradient(90deg, rgba(255,255,255,0.18) 0%, rgba(0,0,0,0.22) 65%, transparent 100%)' }} />

      {/* Minimal Top Row: Status pill + drag handle */}
      <div className="relative z-[6] flex items-start justify-between gap-2 pl-1.5">
        <span className="poster-chip inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide backdrop-blur-xs" style={{ borderColor: badge.color }}>
          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: badge.color }} aria-hidden="true" />{badge.label}
        </span>
        <div className="flex shrink-0 items-center gap-1" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
          <button
            type="button" onClick={() => useShareUiStore.getState().openShare({ kind: 'book', item: task })}
            aria-label={`Share ${task.title}`}
            className="poster-chip cursor-pointer rounded-md border p-1 opacity-80 hover:opacity-100"
          >
            <Share2 className="h-3 w-3" aria-hidden="true" />
          </button>
          {enableDrag && (
            <button
              type="button" {...attributes} {...listeners}
              aria-label={`Reorder book ${task.title}`}
              className="poster-chip cursor-grab touch-none rounded-md border p-1 opacity-75 hover:opacity-100 active:cursor-grabbing"
            >
              <GripVertical className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Bottom Stack: Title + Author -> Chips -> Page X / Y Progress Bar */}
      <div className="relative z-[6] mt-auto space-y-2 pl-1.5">
        <div className="space-y-0.5">
          <h3 className={`line-clamp-2 text-sm font-bold leading-snug sm:text-base ${status === 'finished' ? 'opacity-85' : ''}`} style={{ color: 'var(--poster-fg)' }}>
            {task.title}
          </h3>
          {task.reading?.author && (
            <p className="line-clamp-1 text-[11px] font-medium opacity-90" style={{ color: 'var(--poster-muted)' }}>
              {task.reading.author}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <span className="poster-chip inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold backdrop-blur-xs">
            <FormatIcon className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />{fmt.label}
          </span>
          {task.subtasks.length > 0 && (
            <span className="poster-chip rounded border px-1.5 py-0.5 text-[10px] font-semibold backdrop-blur-xs">{chDone}/{task.subtasks.length} ch</span>
          )}
          {category && badgeStyle && (
            <span className="inline-flex max-w-[105px] items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold backdrop-blur-xs" style={badgeStyle}>
              <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: badgeStyle.color }} aria-hidden="true" />
              <span className="truncate">{category.name}</span>
            </span>
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-semibold">
            <span style={{ color: 'var(--poster-done)' }}>Page {cur} / {tot || '—'}</span>
            <span style={{ color: 'var(--poster-muted)' }}>{pct}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--poster-track)' }} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${task.title} reading progress`}>
            <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${pct}%`, backgroundColor: 'var(--accent)' }} />
          </div>
        </div>
      </div>
    </article>
  );
});
