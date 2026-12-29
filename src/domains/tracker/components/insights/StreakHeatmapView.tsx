/**
 * Full-year (Jan–Dec) activity heatmap powered by `react-activity-calendar`.
 * Includes All | Minutes | Pages filter pills when reading data exists.
 */

import { ActivityCalendar } from 'react-activity-calendar';
import type { ThemeMode } from '../../../../hooks/useTheme';
import { deriveHeatmapScale } from '../../core/colorSystem';
import { formatDisplayDate } from '../../core/dateFormat';
import { formatDuration } from '../../insights/metrics';
import type { HeatmapMetric, RollingYearHeatmap } from '../../insights/rollingYearHeatmap';
import type { DateFormatPreset, TimeFormat } from '../../core/types';

interface StreakHeatmapViewProps {
  readonly heatmap: RollingYearHeatmap;
  readonly theme: ThemeMode;
  readonly neonAccent: string;
  readonly timeFormat: TimeFormat;
  readonly dateFormatPreset: DateFormatPreset;
  readonly metric?: HeatmapMetric;
  readonly onMetricChange?: (metric: HeatmapMetric) => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const BLOCK_SIZE = 10;
const BLOCK_MARGIN = 2;
const METRICS: readonly { id: HeatmapMetric; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'minutes', label: 'Minutes' }, { id: 'pages', label: 'Pages' },
];

export function StreakHeatmapView({
  heatmap, theme, neonAccent, timeFormat, dateFormatPreset, metric = 'all', onMetricChange,
}: StreakHeatmapViewProps) {
  const { year, months, currentStreak, bestStreak, activeDays, bestDayLabel, totalMinutes, totalPages, minutesByDay, pagesByDay } = heatmap;
  const isDarkLike = theme === 'dark' || theme === 'oled';
  const calendarTheme = {
    dark: deriveHeatmapScale(neonAccent, theme === 'oled' ? 'oled' : 'dark'),
    light: deriveHeatmapScale(neonAccent, theme === 'warm' ? 'warm' : 'light'),
  };
  const activeScale = isDarkLike ? calendarTheme.dark : calendarTheme.light;
  const calScheme = isDarkLike ? 'dark' : 'light';

  const formatTip = (date: string) => {
    const mins = minutesByDay[date] ?? 0;
    const pages = pagesByDay[date] ?? 0;
    if (metric === 'pages') return `${formatDisplayDate(date, dateFormatPreset)} • ${pages} pages`;
    if (metric === 'minutes') return `${formatDisplayDate(date, dateFormatPreset)} • ${formatDuration(mins, timeFormat)}`;
    const parts: string[] = [];
    if (mins > 0) parts.push(formatDuration(mins, timeFormat));
    if (pages > 0) parts.push(`${pages}p`);
    return `${formatDisplayDate(date, dateFormatPreset)} • ${parts.length > 0 ? parts.join(' + ') : '0m'}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className="theme-surface inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}><span className="opacity-75">Current streak</span><span className="accent-main">{currentStreak}d</span></span>
          <span className="theme-surface inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}><span className="opacity-75">Best streak</span><span className="accent-gold">{bestStreak}d</span></span>
          <span className="theme-surface inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}><span className="opacity-75">Active days</span><span className="accent-blue">{activeDays}</span></span>
          <span className="theme-surface inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}><span className="opacity-75">{year}</span><span className="heading-ink">{metric === 'pages' ? `${totalPages}p` : metric === 'minutes' ? formatDuration(totalMinutes, timeFormat) : `${formatDuration(totalMinutes, timeFormat)}${totalPages > 0 ? ` • ${totalPages}p` : ''}`}</span></span>
          <span className="theme-surface inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}><span className="opacity-75">Best day</span><span className="accent-purple">{bestDayLabel === '—' ? '—' : formatDisplayDate(bestDayLabel, dateFormatPreset)}</span></span>
        </div>

        {totalPages > 0 && onMetricChange && (
          <div role="group" aria-label="Heatmap metric filter" className="flex gap-1 rounded-lg border p-1" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
            {METRICS.map((m) => (
              <button
                key={m.id} type="button" onClick={() => onMetricChange(m.id)} aria-pressed={metric === m.id}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${metric === m.id ? 'button px-2.5 py-1' : 'cursor-pointer opacity-75 hover:opacity-100'}`}
                style={metric === m.id ? { boxShadow: 'none' } : undefined}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="theme-surface overflow-x-auto rounded-lg border p-4" style={{ ...BORDER, backgroundColor: 'var(--bg-surface)', color: 'var(--text-supporting)', boxShadow: 'var(--shadow-card)' }}>
        <div className="inline-flex items-end" style={{ gap: BLOCK_SIZE }}>
          <div className="grid shrink-0 pr-1 text-right text-[10px] font-medium leading-none" style={{ gridTemplateRows: `repeat(7, ${BLOCK_SIZE}px)`, gap: BLOCK_MARGIN, color: 'var(--oled-text)' }} aria-hidden="true">
            <span className="flex items-center justify-end" style={{ gridRow: 2 }}>Mon</span>
            <span className="flex items-center justify-end" style={{ gridRow: 4 }}>Wed</span>
            <span className="flex items-center justify-end" style={{ gridRow: 6 }}>Fri</span>
          </div>
          {months.map((group) => (
            <div key={group.key} className="flex shrink-0 flex-col gap-1.5">
              <span className="text-[11px] font-semibold leading-none" style={{ color: 'var(--oled-text)' }}>{group.label}</span>
              <ActivityCalendar
                data={group.activities} colorScheme={calScheme} theme={calendarTheme}
                blockSize={BLOCK_SIZE} blockMargin={BLOCK_MARGIN} blockRadius={2}
                showMonthLabels={false} showWeekdayLabels={false} showColorLegend={false} showTotalCount={false}
                tooltips={{ activity: { text: (a) => formatTip(a.date), withArrow: true } }}
              />
            </div>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>{metric === 'pages' ? `${totalPages} pages logged in ${year}` : `${formatDuration(totalMinutes, timeFormat)}${totalPages > 0 ? ` + ${totalPages} pages` : ''} logged in ${year}`}</span>
          <div className="flex items-center gap-1 text-[11px]">
            <span>Less</span>{activeScale.map((bg, i) => <span key={i} className="h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: bg }} aria-hidden="true" />)}<span>More</span>
          </div>
        </div>
      </div>
    </div>
  );
}
