/**
 * Daily Hero Insight view featuring a custom SVG radial ring for today's
 * minute goal and KPI cards for completed time, queue remaining, and revisions.
 */

import { formatDuration } from '../../insights/metrics';
import type { TimeFormat } from '../../core/types';

interface DailyInsightViewProps {
  readonly goalMinutes: number;
  readonly actualMinutes: number;
  readonly remainingMinutes: number;
  readonly completedSubtasks: number;
  readonly revisionTouches: number;
  readonly topCategory: string;
  readonly timeFormat: TimeFormat;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function DailyInsightView({
  goalMinutes,
  actualMinutes,
  remainingMinutes,
  completedSubtasks,
  revisionTouches,
  topCategory,
  timeFormat,
}: DailyInsightViewProps) {
  const ratio = goalMinutes > 0 ? Math.min(1, actualMinutes / goalMinutes) : 0;
  const pct = Math.round(ratio * 100);
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - ratio);

  return (
    <div className="grid grid-cols-1 items-center gap-5 md:grid-cols-[auto_1fr]">
      {/* Radial SVG Progress Ring */}
      <div className="flex items-center justify-center">
        <div className="relative h-36 w-36">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" role="img" aria-label={`Daily goal ${pct}% complete`}>
            <circle cx="60" cy="60" r={radius} fill="none" stroke="var(--oled-surface)" strokeWidth="10" />
            <circle
              cx="60" cy="60" r={radius} fill="none"
              stroke="var(--oled-accent)" strokeWidth="10" strokeLinecap="round"
              strokeDasharray={circumference} strokeDashoffset={offset}
              style={{ transition: 'stroke-dashoffset 220ms ease' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="accent-main glow text-2xl font-bold">{pct}%</span>
            <span className="text-[11px] font-medium">of {formatDuration(goalMinutes, timeFormat)}</span>
          </div>
        </div>
      </div>

      {/* Split KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border p-3.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
          <p className="text-[11px] font-semibold uppercase tracking-wider">Completed Today</p>
          <p className="accent-main mt-1.5 text-xl font-bold">{formatDuration(actualMinutes, timeFormat)}</p>
          <p className="mt-0.5 text-xs">{completedSubtasks} subtasks</p>
        </div>
        <div className="rounded-lg border p-3.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
          <p className="text-[11px] font-semibold uppercase tracking-wider">Queue Left</p>
          <p className="accent-blue mt-1.5 text-xl font-bold">{formatDuration(remainingMinutes, timeFormat)}</p>
          <p className="mt-0.5 text-xs">Active backlog</p>
        </div>
        <div className="rounded-lg border p-3.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
          <p className="text-[11px] font-semibold uppercase tracking-wider">Revision Items</p>
          <p className="accent-gold mt-1.5 text-xl font-bold">{revisionTouches}</p>
          <p className="mt-0.5 text-xs">Currently flagged</p>
        </div>
        <div className="rounded-lg border p-3.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
          <p className="text-[11px] font-semibold uppercase tracking-wider">Top Category</p>
          <p className="accent-purple mt-1.5 truncate text-xl font-bold capitalize">{topCategory}</p>
          <p className="mt-0.5 text-xs">Most logged today</p>
        </div>
      </div>
    </div>
  );
}

