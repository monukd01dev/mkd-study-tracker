/**
 * Shared SVG bar chart view for Weekly (7-day) and Monthly (4-week) insights,
 * paired with a horizontal stacked category and revision-debt breakdown bar.
 */

import { formatDuration } from '../../insights/metrics';
import type { TimeFormat } from '../../core/types';

interface BarPoint {
  readonly label: string;
  readonly estimatedMinutes: number;
  readonly completedMinutes: number;
}

interface CategorySlice {
  readonly name: string;
  readonly color: string;
  readonly minutes: number;
}

interface WeeklyMonthlyInsightViewProps {
  readonly mode: 'weekly' | 'monthly';
  readonly bars: readonly BarPoint[];
  readonly timeFormat: TimeFormat;
  readonly weekdayMinutes?: number;
  readonly weekendMinutes?: number;
  readonly categories?: readonly CategorySlice[];
  readonly revisionDebtMinutes?: number;
  readonly totalMinutes?: number;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const STACK_COLORS = ['#0080FF', '#FFD700', '#BF00FF'] as const;

export function WeeklyMonthlyInsightView({
  mode,
  bars,
  timeFormat,
  weekdayMinutes = 0,
  weekendMinutes = 0,
  categories = [],
  revisionDebtMinutes = 0,
  totalMinutes = 0,
}: WeeklyMonthlyInsightViewProps) {
  const maxVal = Math.max(60, ...bars.map((b) => Math.max(b.estimatedMinutes, b.completedMinutes)));
  const chartW = 520;
  const chartH = 118;
  const slotW = chartW / Math.max(1, bars.length);
  const barW = Math.min(24, slotW * 0.3);

  const splitTotal = weekdayMinutes + weekendMinutes;
  const weekdayPct = splitTotal > 0 ? Math.round((weekdayMinutes / splitTotal) * 100) : 50;
  const debtPct = totalMinutes > 0 ? Math.round((revisionDebtMinutes / totalMinutes) * 100) : 0;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_1fr]">
      {/* Custom SVG Grouped Bar Chart (Estimated vs Completed) */}
      <div className="rounded-lg border p-3.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-semibold uppercase tracking-wider">{mode === 'weekly' ? '7-Day Pace' : '4-Week Pace'}</span>
          <span className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm" style={{ backgroundColor: 'var(--oled-hover-border)' }} />Est</span>
            <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-sm" style={{ backgroundColor: 'var(--oled-accent)' }} />Done</span>
          </span>
        </div>
        <svg viewBox={`0 0 ${chartW} ${chartH + 22}`} className="w-full" role="img" aria-label={`${mode} estimated versus completed minutes bar chart`}>
          {bars.map((b, i) => {
            const cx = i * slotW + slotW / 2;
            const estH = Math.max(3, (b.estimatedMinutes / maxVal) * (chartH - 10));
            const doneH = b.completedMinutes > 0 ? Math.max(4, (b.completedMinutes / maxVal) * (chartH - 10)) : 2;
            return (
              <g key={b.label}>
                <rect x={cx - barW - 2} y={chartH - estH} width={barW} height={estH} rx="3" fill="var(--oled-hover-border)" opacity="0.7" />
                <rect x={cx + 2} y={chartH - doneH} width={barW} height={doneH} rx="3" fill="var(--oled-accent)" />
                <text x={cx} y={chartH + 16} textAnchor="middle" fill="var(--oled-text)" fontSize="11">{b.label}</text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Right Panel: Weekday/Weekend Ratio OR Category + Revision Debt Stack */}
      <div className="flex flex-col justify-between gap-4 rounded-lg border p-3.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
        {mode === 'weekly' ? (
          <>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider">Weekday vs. Weekend Split</p>
              <div className="mt-3 flex h-3 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--oled-black)' }}>
                <div style={{ width: `${weekdayPct}%`, backgroundColor: '#0080FF' }} />
                <div style={{ width: `${100 - weekdayPct}%`, backgroundColor: '#BF00FF' }} />
              </div>
              <div className="mt-2.5 flex items-center justify-between text-xs font-medium">
                <span className="accent-blue">Weekdays: {formatDuration(weekdayMinutes, timeFormat)}</span>
                <span className="accent-purple">Weekends: {formatDuration(weekendMinutes, timeFormat)}</span>
              </div>
            </div>
            <p className="text-xs">Total logged across 7 days: <span className="heading-ink font-semibold">{formatDuration(splitTotal, timeFormat)}</span></p>
          </>
        ) : (
          <>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider">Category Mix</p>
              <div className="mt-2.5 flex h-3 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--oled-black)' }}>
                {categories.map((cat, idx) => {
                  const w = totalMinutes > 0 ? (cat.minutes / totalMinutes) * 100 : 0;
                  return <div key={cat.name} title={`${cat.name}: ${formatDuration(cat.minutes, timeFormat)}`} style={{ width: `${w}%`, backgroundColor: cat.color || STACK_COLORS[idx % STACK_COLORS.length] }} />;
                })}
              </div>
              <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                {categories.slice(0, 4).map((cat) => (
                  <span key={cat.name} className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: cat.color }} aria-hidden="true" />
                    <span>{cat.name}: {formatDuration(cat.minutes, timeFormat)}</span>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-medium">
                <span className="accent-gold">Revision Debt</span>
                <span>{formatDuration(revisionDebtMinutes, timeFormat)} ({debtPct}%)</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--oled-black)' }}>
                <div className="h-full" style={{ width: `${debtPct}%`, backgroundColor: '#FFD700' }} />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

