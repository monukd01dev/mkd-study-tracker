/**
 * Dedicated Hero Insights view for pure Book Reader mode:
 * Pages Read Today, Books Completed, Currently Reading + Pace, and Streak / ETA.
 */

import { BookCheck, BookOpen, Flame, TrendingUp } from 'lucide-react';
import type { ReadingInsightsSummary } from '../../insights/readingInsights';

interface ReadingInsightsProps {
  readonly summary: ReadingInsightsSummary;
}

const BORDER = { borderColor: 'var(--oled-border)', backgroundColor: 'var(--oled-surface)' } as const;

export function ReadingInsights({ summary }: ReadingInsightsProps) {
  const goalPct = summary.dailyPageGoal > 0
    ? Math.min(100, Math.round((summary.pagesToday / summary.dailyPageGoal) * 100))
    : 0;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {/* 1. Pages Read Today */}
      <div className="theme-surface space-y-2 rounded-lg border p-4" style={BORDER}>
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider opacity-80">
          <TrendingUp className="accent-main h-3.5 w-3.5" aria-hidden="true" />
          <span>Pages Today</span>
        </p>
        <p className="heading-ink text-2xl font-bold">
          {summary.pagesToday} <span className="text-sm font-medium opacity-60">/ {summary.dailyPageGoal}</span>
        </p>
        <div className="h-1.5 w-full overflow-hidden rounded-full border" style={{ borderColor: 'var(--oled-border)', backgroundColor: 'var(--oled-black)' }} role="progressbar" aria-valuenow={goalPct} aria-valuemin={0} aria-valuemax={100} aria-label="Daily page goal progress">
          <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${goalPct}%`, backgroundColor: 'var(--oled-accent)' }} />
        </div>
      </div>

      {/* 2. Books Completed */}
      <div className="theme-surface space-y-1.5 rounded-lg border p-4" style={BORDER}>
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider opacity-80">
          <BookCheck className="accent-blue h-3.5 w-3.5" aria-hidden="true" />
          <span>Books Completed</span>
        </p>
        <p className="accent-blue text-2xl font-bold">{summary.booksCompleted}</p>
        <p className="text-xs opacity-75">{summary.booksCompletedThisYear} finished this year</p>
      </div>

      {/* 3. Currently Reading */}
      <div className="theme-surface space-y-1.5 rounded-lg border p-4" style={BORDER}>
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider opacity-80">
          <BookOpen className="accent-gold h-3.5 w-3.5" aria-hidden="true" />
          <span>Currently Reading</span>
        </p>
        <p className="accent-gold text-2xl font-bold">{summary.currentlyReading}</p>
        <p className="text-xs opacity-75">Avg {summary.avgPagesPerDay} pages / day • {summary.queuedCount} queued</p>
      </div>

      {/* 4. Active Streak / ETA */}
      <div className="theme-surface space-y-1.5 rounded-lg border p-4" style={BORDER}>
        <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider opacity-80">
          <Flame className="accent-purple h-3.5 w-3.5" aria-hidden="true" />
          <span>Streak &amp; Pace</span>
        </p>
        <p className="accent-purple text-2xl font-bold">{summary.activeStreak}d</p>
        <p className="text-xs opacity-75">
          {summary.estimatedFinishDays !== null
            ? `~${summary.estimatedFinishDays}d to finish active books`
            : 'Log pages to estimate finish ETA'}
        </p>
      </div>
    </div>
  );
}
