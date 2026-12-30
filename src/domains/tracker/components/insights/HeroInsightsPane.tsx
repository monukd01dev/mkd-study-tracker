/**
 * Mode-aware Hero Insights Pane:
 * - Pure study: Daily/Weekly/Monthly/Streak tabs
 * - Pure reading: ReadingInsights + Streak (with All/Minutes/Pages filter)
 * - Mixed: Split Insights Bar keeping minutes & pages strictly separate.
 */

import { useMemo, useState } from 'react';
import { m, useReducedMotion } from 'framer-motion';
import { BarChart3, BookOpen, ChevronDown, ChevronUp, Flame, Sparkles, Target, TrendingUp } from 'lucide-react';
import { SmoothHeight } from '../../../../components/ui/SmoothHeight';
import type { ThemeMode } from '../../../../hooks/useTheme';
import { formatDisplayDate } from '../../core/dateFormat';
import { buildDailyInsight, buildMonthlyInsight, buildWeeklyInsight, getDayBucket } from '../../insights/heroInsights';
import { computeTaskHours, formatDuration } from '../../insights/metrics';
import { getActiveAppMode } from '../../core/profiles';
import { buildReadingInsights } from '../../insights/readingInsights';
import { buildRollingYearHeatmap, type HeatmapMetric } from '../../insights/rollingYearHeatmap';
import { useTrackerStore } from '../../state/store';
import type { Category, DateFormatPreset, TaskItem, TimeFormat } from '../../core/types';
import { DailyInsightView } from './DailyInsightView';
import { ReadingInsights } from './ReadingInsights';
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

const STUDY_TABS: readonly { id: InsightTab; label: string; Icon: typeof Target }[] = [
  { id: 'daily', label: 'Daily', Icon: Target }, { id: 'weekly', label: 'Weekly', Icon: BarChart3 },
  { id: 'monthly', label: 'Monthly', Icon: TrendingUp }, { id: 'streak', label: 'Streak', Icon: Flame },
];
const READING_TABS: readonly { id: InsightTab; label: string; Icon: typeof Target }[] = [
  { id: 'daily', label: 'Reading', Icon: BookOpen }, { id: 'streak', label: 'Streak', Icon: Flame },
];

const readCollapsed = (): boolean => { try { return window.localStorage.getItem(COLLAPSE_KEY) === '1'; } catch { return false; } };

export function HeroInsightsPane({ tasks, categories, theme, neonAccent, timeFormat, dateFormatPreset }: HeroInsightsPaneProps) {
  const profiles = useTrackerStore((s) => s.profiles);
  const activeProfileIds = useTrackerStore((s) => s.activeProfileIds);
  const viewMode = useMemo(() => (getActiveAppMode(profiles, activeProfileIds) === 'reader' ? 'reading' : 'study'), [profiles, activeProfileIds]);

  const [tab, setTab] = useState<InsightTab>('daily');
  const [heatMetric, setHeatMetric] = useState<HeatmapMetric>('all');
  const [collapsed, setCollapsed] = useState<boolean>(readCollapsed);
  const reduceMotion = useReducedMotion();

  const effectiveTab: InsightTab = viewMode === 'reading' && tab !== 'streak' ? 'daily' : tab;
  const effectiveHeatMetric: HeatmapMetric = viewMode === 'reading' ? 'pages' : heatMetric;
  const studyOnlyTasks = useMemo(() => tasks.filter((t) => !t.reading), [tasks]);

  const daily = useMemo(() => buildDailyInsight(studyOnlyTasks), [studyOnlyTasks]);
  const weekly = useMemo(() => buildWeeklyInsight(studyOnlyTasks), [studyOnlyTasks]);
  const monthly = useMemo(() => buildMonthlyInsight(studyOnlyTasks, categories), [studyOnlyTasks, categories]);
  const reading = useMemo(() => buildReadingInsights(tasks, profiles), [tasks, profiles]);
  const heatmap = useMemo(() => buildRollingYearHeatmap(tasks, new Date(), effectiveHeatMetric), [tasks, effectiveHeatMetric]);
  const studyHours = useMemo(() => computeTaskHours(studyOnlyTasks), [studyOnlyTasks]);
  const overallPct = viewMode === 'reading'
    ? (reading.booksTotal > 0 ? Math.round((reading.booksCompleted / reading.booksTotal) * 100) : 0)
    : (studyHours.total > 0 ? Math.min(100, Math.round((studyHours.completed / studyHours.total) * 100)) : 0);
  const todayLabel = formatDisplayDate(new Date(), dateFormatPreset);

  const toggleCollapsed = () => setCollapsed((prev) => {
    const next = !prev;
    try { window.localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0'); } catch { /* ignore */ }
    return next;
  });

  const bucketLabel = getDayBucket() === 'weekend' ? 'Weekend pace' : 'Weekday pace';
  const headline = viewMode === 'reading'
    ? `${reading.pagesToday} pages today • ${reading.currentlyReading} active • ${reading.booksCompleted} completed`
    : `${bucketLabel}: ${formatDuration(weekly.totalCompleted, timeFormat)} logged this week • Revision debt: ${formatDuration(monthly.revisionDebtMinutes, timeFormat)}`;
  const tabs = viewMode === 'reading' ? READING_TABS : STUDY_TABS;
  const activeTabIdx = Math.max(0, tabs.findIndex((t) => t.id === effectiveTab));
  const enterAnim = reduceMotion ? { initial: false, animate: { opacity: 1 } } : { initial: { opacity: 0, y: 4 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const } };

  if (collapsed) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button" onClick={toggleCollapsed} aria-expanded={false} aria-label="Toggle Hero Insights"
          className="theme-surface inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold hover:border-[var(--oled-accent)]"
          style={{ borderColor: 'var(--oled-border)', backgroundColor: 'var(--oled-surface)' }}
        >
          <Sparkles className="accent-main h-3.5 w-3.5" aria-hidden="true" /><span className="heading-ink">Show Insights</span><span className="opacity-50">•</span>
          <span className="accent-main">{viewMode === 'reading' ? `${reading.booksCompleted}/${reading.booksTotal} books` : `${overallPct}% done`}</span>
          <span className="hidden opacity-60 sm:inline">• {todayLabel}</span><ChevronDown className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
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
              {viewMode === 'reading' ? <BookOpen className="accent-gold h-3.5 w-3.5" aria-hidden="true" /> : <Sparkles className="accent-main h-3.5 w-3.5" aria-hidden="true" />}
              <span>{viewMode === 'reading' ? 'Reading Insights' : 'Hero Insights'}</span>
            </p>
            <button type="button" onClick={toggleCollapsed} aria-expanded={true} aria-label="Toggle Hero Insights" className="inline-flex cursor-pointer items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium opacity-75 hover:opacity-100" style={{ borderColor: 'var(--oled-border)', backgroundColor: 'var(--oled-surface)' }}>
              <span>Collapse</span><ChevronUp className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
          <p data-hero-date className="heading-ink mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{todayLabel}</p>
          <p className="mt-1.5 text-sm font-medium">{headline}</p>
        </div>

        <div role="tablist" aria-label="Insights views" className={`relative grid rounded-lg border p-1 ${tabs.length === 2 ? 'grid-cols-2' : 'grid-cols-4'}`} style={{ borderColor: 'var(--oled-border)', backgroundColor: 'var(--oled-surface)' }}>
          <span aria-hidden="true" className={`pointer-events-none absolute bottom-1 left-1 top-1 rounded-md ${reduceMotion ? '' : 'transition-transform duration-200 ease-out will-change-transform'}`} style={{ width: `calc((100% - 0.5rem) / ${tabs.length})`, transform: `translateX(${activeTabIdx * 100}%)`, backgroundColor: 'var(--accent)' }} />
          {tabs.map(({ id, label, Icon }) => {
            const active = effectiveTab === id;
            return (
              <button key={id} type="button" role="tab" aria-selected={active} onClick={() => setTab(id)} className={`relative z-10 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${active ? '' : 'heading-ink opacity-75 hover:opacity-100'}`} style={active ? { color: 'var(--accent-fg)' } : undefined}>
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /><span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <SmoothHeight>
        <m.div key={`${viewMode}-${effectiveTab}`} role="tabpanel" {...enterAnim}>
          {viewMode === 'reading' && effectiveTab === 'daily' && <ReadingInsights summary={reading} />}
          {viewMode !== 'reading' && effectiveTab === 'daily' && <DailyInsightView {...daily} timeFormat={timeFormat} />}
          {viewMode !== 'reading' && effectiveTab === 'weekly' && <WeeklyMonthlyInsightView mode="weekly" bars={weekly.days} weekdayMinutes={weekly.weekdayMinutes} weekendMinutes={weekly.weekendMinutes} timeFormat={timeFormat} />}
          {viewMode !== 'reading' && effectiveTab === 'monthly' && <WeeklyMonthlyInsightView mode="monthly" bars={monthly.weeks} categories={monthly.categories} revisionDebtMinutes={monthly.revisionDebtMinutes} totalMinutes={monthly.totalMinutes} timeFormat={timeFormat} />}
          {effectiveTab === 'streak' && <StreakHeatmapView heatmap={heatmap} theme={theme} neonAccent={neonAccent} timeFormat={timeFormat} dateFormatPreset={dateFormatPreset} metric={effectiveHeatMetric} onMetricChange={viewMode === 'reading' ? undefined : setHeatMetric} />}
        </m.div>
      </SmoothHeight>
    </section>
  );
}
