/**
 * Top Hero Insights Pane combining Daily, Weekly, Monthly, and Streak heatmap
 * tabs with a dynamic summary takeaway headline.
 */

import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BarChart3, Flame, Sparkles, Target, TrendingUp } from 'lucide-react';
import type { ThemeMode } from '../../../../hooks/useTheme';
import { formatDisplayDate } from '../../dateFormat';
import {
  buildDailyInsight, buildMonthlyInsight, buildWeeklyInsight, getDayBucket,
} from '../../heroInsights';
import { formatDuration } from '../../metrics';
import { buildRollingYearHeatmap } from '../../rollingYearHeatmap';
import type { Category, DateFormatPreset, TaskItem, TimeFormat } from '../../types';
import { DailyInsightView } from './DailyInsightView';
import { StreakHeatmapView } from './StreakHeatmapView';
import { WeeklyMonthlyInsightView } from './WeeklyMonthlyInsightView';

type InsightTab = 'daily' | 'weekly' | 'monthly' | 'streak';

interface HeroInsightsPaneProps {
  readonly tasks: readonly TaskItem[];
  readonly categories: readonly Category[];
  readonly theme: ThemeMode;
  readonly neonAccent: string;
  readonly timeFormat: TimeFormat;
  readonly dateFormatPreset: DateFormatPreset;
}

const TABS: readonly { id: InsightTab; label: string; Icon: typeof Target }[] = [
  { id: 'daily', label: 'Daily', Icon: Target },
  { id: 'weekly', label: 'Weekly', Icon: BarChart3 },
  { id: 'monthly', label: 'Monthly', Icon: TrendingUp },
  { id: 'streak', label: 'Streak', Icon: Flame },
];

export function HeroInsightsPane({ tasks, categories, theme, neonAccent, timeFormat, dateFormatPreset }: HeroInsightsPaneProps) {
  const [tab, setTab] = useState<InsightTab>('daily');
  const reduceMotion = useReducedMotion();

  const daily = useMemo(() => buildDailyInsight(tasks), [tasks]);
  const weekly = useMemo(() => buildWeeklyInsight(tasks), [tasks]);
  const monthly = useMemo(() => buildMonthlyInsight(tasks, categories), [tasks, categories]);
  const heatmap = useMemo(() => buildRollingYearHeatmap(tasks), [tasks]);
  const todayLabel = formatDisplayDate(new Date(), dateFormatPreset);

  const bucketLabel = getDayBucket() === 'weekend' ? 'Weekend pace' : 'Weekday pace';
  const headline = `${bucketLabel}: ${formatDuration(weekly.totalCompleted, timeFormat)} logged this week • Revision debt: ${formatDuration(monthly.revisionDebtMinutes, timeFormat)}`;
  const transition = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <section aria-label="Hero Insights" className="card space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="accent-main h-3.5 w-3.5" aria-hidden="true" />
            <span>Hero Insights</span>
          </p>
          <p data-hero-date className="heading-ink mt-1 text-3xl font-bold tracking-tight sm:text-4xl">
            {todayLabel}
          </p>
          <p className="mt-1.5 text-sm font-medium">{headline}</p>
        </div>

        <div role="tablist" aria-label="Insights views" className="flex flex-wrap gap-1.5 rounded-lg border p-1" style={{ borderColor: 'var(--oled-border)', backgroundColor: 'var(--oled-surface)' }}>
          {TABS.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${active ? 'button px-3 py-1.5' : 'heading-ink opacity-75 hover:opacity-100'}`}
                style={active ? { boxShadow: 'none' } : undefined}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          role="tabpanel"
          initial={reduceMotion ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
          transition={transition}
        >
          {tab === 'daily' && <DailyInsightView {...daily} timeFormat={timeFormat} />}
          {tab === 'weekly' && (
            <WeeklyMonthlyInsightView
              mode="weekly"
              bars={weekly.days}
              weekdayMinutes={weekly.weekdayMinutes}
              weekendMinutes={weekly.weekendMinutes}
              timeFormat={timeFormat}
            />
          )}
          {tab === 'monthly' && (
            <WeeklyMonthlyInsightView
              mode="monthly"
              bars={monthly.weeks}
              categories={monthly.categories}
              revisionDebtMinutes={monthly.revisionDebtMinutes}
              totalMinutes={monthly.totalMinutes}
              timeFormat={timeFormat}
            />
          )}
          {tab === 'streak' && (
            <StreakHeatmapView heatmap={heatmap} theme={theme} neonAccent={neonAccent} timeFormat={timeFormat} dateFormatPreset={dateFormatPreset} />
          )}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}

