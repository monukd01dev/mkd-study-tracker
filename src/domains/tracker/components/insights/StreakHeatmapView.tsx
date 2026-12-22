/**
 * Full-year (Jan–Dec) study activity heatmap powered by `react-activity-calendar`.
 * Separates each month with a 1-cell gap so month boundaries are unmistakable.
 */

import { ActivityCalendar } from 'react-activity-calendar';
import type { ThemeMode } from '../../../../hooks/useTheme';
import { formatDisplayDate } from '../../dateFormat';
import { hexToRgbString } from '../../defaults';
import { formatDuration } from '../../metrics';
import type { RollingYearHeatmap } from '../../rollingYearHeatmap';
import type { DateFormatPreset, TimeFormat } from '../../types';

interface StreakHeatmapViewProps {
  readonly heatmap: RollingYearHeatmap;
  readonly theme: ThemeMode;
  readonly neonAccent: string;
  readonly timeFormat: TimeFormat;
  readonly dateFormatPreset: DateFormatPreset;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;
const BLOCK_SIZE = 10;
const BLOCK_MARGIN = 2;

export function StreakHeatmapView({
  heatmap, theme, neonAccent, timeFormat, dateFormatPreset,
}: StreakHeatmapViewProps) {
  const { year, months, currentStreak, bestStreak, activeDays, bestDayLabel, totalMinutes } = heatmap;
  const rgb = hexToRgbString(neonAccent);

  const calendarTheme = {
    dark: ['#161b22', `rgba(${rgb}, 0.28)`, `rgba(${rgb}, 0.52)`, `rgba(${rgb}, 0.78)`, neonAccent],
    light: ['#dfe4ea', '#bbf7d0', '#4ade80', '#22c55e', '#15803d'],
  };
  const activeScale = theme === 'dark' ? calendarTheme.dark : calendarTheme.light;

  return (
    <div className="space-y-4">
      {/* Summary KPI Pills */}
      <div className="flex flex-wrap gap-2.5 text-xs font-semibold">
        <span className="theme-surface inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
          <span className="opacity-75">Current streak</span><span className="accent-main">{currentStreak}d</span>
        </span>
        <span className="theme-surface inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
          <span className="opacity-75">Best streak</span><span className="accent-gold">{bestStreak}d</span>
        </span>
        <span className="theme-surface inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
          <span className="opacity-75">Active days</span><span className="accent-blue">{activeDays}</span>
        </span>
        <span className="theme-surface inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
          <span className="opacity-75">{year} total</span><span className="heading-ink">{formatDuration(totalMinutes, timeFormat)}</span>
        </span>
        <span className="theme-surface inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5" style={{ ...BORDER, backgroundColor: 'var(--oled-surface)' }}>
          <span className="opacity-75">Best day</span><span className="accent-purple">{bestDayLabel === '—' ? '—' : formatDisplayDate(bestDayLabel, dateFormatPreset)}</span>
        </span>
      </div>

      {/* Full Jan–Dec Month-Separated Activity Calendar */}
      <div
        className="theme-surface overflow-x-auto rounded-lg border p-4"
        style={{ ...BORDER, backgroundColor: 'var(--oled-black)', color: 'var(--oled-text)' }}
      >
        <div className="inline-flex items-end" style={{ gap: BLOCK_SIZE }}>
          {/* Shared weekday labels aligned to Mon, Wed, Fri rows */}
          <div
            className="grid shrink-0 pr-1 text-right text-[10px] font-medium leading-none"
            style={{ gridTemplateRows: `repeat(7, ${BLOCK_SIZE}px)`, gap: BLOCK_MARGIN, color: 'var(--oled-text)' }}
            aria-hidden="true"
          >
            <span className="flex items-center justify-end" style={{ gridRow: 2 }}>Mon</span>
            <span className="flex items-center justify-end" style={{ gridRow: 4 }}>Wed</span>
            <span className="flex items-center justify-end" style={{ gridRow: 6 }}>Fri</span>
          </div>

          {/* 12 complete month blocks (Jan -> Dec) separated by a 1-cell gap */}
          {months.map((group) => (
            <div key={group.key} className="flex shrink-0 flex-col gap-1.5">
              <span className="text-[11px] font-semibold leading-none" style={{ color: 'var(--oled-text)' }}>
                {group.label}
              </span>
              <ActivityCalendar
                data={group.activities}
                colorScheme={theme}
                theme={calendarTheme}
                blockSize={BLOCK_SIZE}
                blockMargin={BLOCK_MARGIN}
                blockRadius={2}
                showMonthLabels={false}
                showWeekdayLabels={false}
                showColorLegend={false}
                showTotalCount={false}
                tooltips={{
                  activity: {
                    text: (activity) => `${formatDisplayDate(activity.date, dateFormatPreset)} • ${formatDuration(activity.count, timeFormat)}`,
                    withArrow: true,
                  },
                }}
              />
            </div>
          ))}
        </div>

        {/* Shared Total & Color Legend */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>{formatDuration(totalMinutes, timeFormat)} logged in {year}</span>
          <div className="flex items-center gap-1 text-[11px]">
            <span>Less</span>
            {activeScale.map((bg, i) => (
              <span key={i} className="h-2.5 w-2.5 rounded-[2px]" style={{ backgroundColor: bg }} aria-hidden="true" />
            ))}
            <span>More</span>
          </div>
        </div>
      </div>
    </div>
  );
}
