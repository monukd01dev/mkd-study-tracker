/**
 * Collapsible Hero Insights Pane combining Daily, Weekly, Monthly, and Streak heatmap
 * tabs with a dynamic summary headline and compact docked pill when collapsed.
 */

import { useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BarChart3, ChevronDown, ChevronUp, Flame, Sparkles, Target, TrendingUp } from 'lucide-react';
import type { ThemeMode } from '../../../../hooks/useTheme';
import { formatDisplayDate } from '../../dateFormat';
import { buildDailyInsight, buildMonthlyInsight, buildWeeklyInsight, getDayBucket } from '../../heroInsights';
import { computeTaskHours, formatDuration } from '../../metrics';
import { buildRollingYearHeatmap } from '../../rollingYearHeatmap';
import type { Category, DateFormatPreset, TaskItem, TimeFormat } from '../../types';
import { DailyInsightView } from './DailyInsightView';
import { StreakHeatmapView } from './StreakHeatmapView';
import { WeeklyMonthlyInsightView } from './WeeklyMonthlyInsightView';

type InsightTab = 'daily' | 'weekly' | 'monthly' | 'streak';
const COLLAPSE_KEY = 'kd-tracker-hero-collapsed';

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

const readCollapsed = (): boolean => { try { return window.localStorage.getItem(COLLAPSE_KEY) === '1'; } catch { return false; } };

export function HeroInsightsPane({ tasks, categories, theme, neonAccent, timeFormat, dateFormatPreset }: HeroInsightsPaneProps) {
  const [tab, setTab] = useState<InsightTab>('daily');
  const [collapsed, setCollapsed] = useState<boolean>(readCollapsed);
  const reduceMotion = useReducedMotion();

  const daily = useMemo(() => buildDailyInsight(tasks), [tasks]);
  const weekly = useMemo(() => buildWeeklyInsight(tasks), [tasks]);
  const monthly = useMemo(() => buildMonthlyInsight(tasks, categories), [tasks, categories]);
  const heatmap = useMemo(() => buildRollingYearHeatmap(tasks), [tasks]);
  const overallHours = useMemo(() => computeTaskHours(tasks), [tasks]);
  const overallPct = overallHours.total > 0 ? Math.min(100, Math.round((overallHours.completed / overallHours.total) * 100)) : 0;
  const todayLabel = formatDisplayDate(new Date(), dateFormatPreset);

  const toggleCollapsed = () => setCollapsed((prev) => {
    const next = !prev;
    try { window.localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0'); } catch { /* ignore */ }
    return next;
  });

  const bucketLabel = getDayBucket() === 'weekend' ? 'Weekend pace' : 'Weekday pace';
  const headline = `${bucketLabel}: ${formatDuration(weekly.totalCompleted, timeFormat)} logged this week • Revision debt: ${formatDuration(monthly.revisionDebtMinutes, timeFormat)}`;
  const tabTransition = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };
  const panelTransition = reduceMotion ? { duration: 0 } : { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const };

  if (collapsed) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-expanded={false}
          aria-label="Toggle Hero Insights"
          className="theme-surface inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-colors hover:border-[var(--oled-accent)]"
          style={{ borderColor: 'var(--oled-border)', backgroundColor: 'var(--oled-surface)' }}
        >
          <Sparkles className="accent-main h-3.5 w-3.5" aria-hidden="true" />
          <span className="heading-ink">Show Insights</span>
          <span className="opacity-50">•</span>
          <span className="accent-main">{overallPct}% done</span>
          <span className="hidden opacity-60 sm:inline">• {todayLabel}</span>
          <ChevronDown className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
        </button>
        <span data-hero-date className="sr-only">{todayLabel}</span>
      </div>
    );
  }

  return (
    <section aria-label="Hero Insights" className="card space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="accent-main h-3.5 w-3.5" aria-hidden="true" />
              <span>Hero Insights</span>
            </p>
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-expanded={true}
              aria-label="Toggle Hero Insights"
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium opacity-75 hover:opacity-100"
              style={{ borderColor: 'var(--oled-border)', backgroundColor: 'var(--oled-surface)' }}
            >
              <span>Collapse</span>
              <ChevronUp className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
          <p data-hero-date className="heading-ink mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{todayLabel}</p>
          <p className="mt-1.5 text-sm font-medium">{headline}</p>
        </div>

        <div role="tablist" aria-label="Insights views" className="flex flex-wrap gap-1.5 rounded-lg border p-1" style={{ borderColor: 'var(--oled-border)', backgroundColor: 'var(--oled-surface)' }}>
          {TABS.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id} type="button" role="tab" aria-selected={active} onClick={() => setTab(id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${active ? 'button px-3 py-1.5' : 'heading-ink opacity-75 hover:opacity-100'}`}
                style={active ? { boxShadow: 'none' } : undefined}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" /><span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence initial={false}>
        <motion.div
          key="insights-body"
          initial={reduceMotion ? false : { opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={reduceMotion ? undefined : { opacity: 0, height: 0 }}
          transition={panelTransition}
          className="overflow-hidden"
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              role="tabpanel"
              initial={reduceMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? undefined : { opacity: 0, y: -4 }}
              transition={tabTransition}
            >
              {tab === 'daily' && <DailyInsightView {...daily} timeFormat={timeFormat} />}
              {tab === 'weekly' && (
                <WeeklyMonthlyInsightView mode="weekly" bars={weekly.days} weekdayMinutes={weekly.weekdayMinutes} weekendMinutes={weekly.weekendMinutes} timeFormat={timeFormat} />
              )}
              {tab === 'monthly' && (
                <WeeklyMonthlyInsightView mode="monthly" bars={monthly.weeks} categories={monthly.categories} revisionDebtMinutes={monthly.revisionDebtMinutes} totalMinutes={monthly.totalMinutes} timeFormat={timeFormat} />
              )}
              {tab === 'streak' && (
                <StreakHeatmapView heatmap={heatmap} theme={theme} neonAccent={neonAccent} timeFormat={timeFormat} dateFormatPreset={dateFormatPreset} />
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
