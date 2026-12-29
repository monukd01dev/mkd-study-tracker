/**
 * Motion-driven Bento card tile for the Settings Hub.
 * Supports subtle hover lift, active tap compression, layoutId highlight ring,
 * danger styling, and strict prefers-reduced-motion compliance.
 */

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';

interface SettingsBentoCardProps {
  readonly title: string;
  readonly subtitle: string;
  readonly icon: ReactNode;
  readonly pills?: ReactNode;
  readonly isActive?: boolean;
  readonly danger?: boolean;
  readonly fullWidth?: boolean;
  readonly onClick: () => void;
}

export function SettingsBentoCard({
  title, subtitle, icon, pills, isActive = false, danger = false, fullWidth = false, onClick,
}: SettingsBentoCardProps) {
  const reduceMotion = useReducedMotion();

  const surfaceStyle = danger
    ? {
        borderColor: 'color-mix(in srgb, var(--oled-danger) 35%, var(--border-subtle))',
        backgroundColor: 'color-mix(in srgb, var(--oled-danger) 6%, var(--bg-surface))',
      }
    : undefined;

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={reduceMotion ? undefined : { y: -2 }}
      whileTap={reduceMotion ? undefined : { scale: 0.985 }}
      transition={reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      className={`card group relative flex w-full cursor-pointer flex-col justify-between gap-4 p-5 text-left ${
        fullWidth ? 'md:col-span-2' : ''
      }`}
      style={surfaceStyle}
    >
      {isActive && (
        <motion.span
          layoutId="settings-bento-active-ring"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl border-2"
          style={{ borderColor: danger ? 'var(--oled-danger)' : 'var(--oled-accent)' }}
        />
      )}

      <div className="flex w-full items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
            style={{
              borderColor: danger
                ? 'color-mix(in srgb, var(--oled-danger) 40%, var(--border-subtle))'
                : isActive ? 'var(--accent-border)' : 'var(--border-subtle)',
              backgroundColor: danger
                ? 'color-mix(in srgb, var(--oled-danger) 12%, var(--bg-surface))'
                : isActive ? 'var(--accent-soft)' : 'var(--bg-mist)',
            }}
          >
            {icon}
          </span>
          <div className="min-w-0">
            <h3
              className="text-base font-semibold leading-tight"
              style={danger ? { color: 'var(--oled-danger)' } : undefined}
            >
              {title}
            </h3>
            <p className="mt-1 line-clamp-1 text-xs opacity-80">{subtitle}</p>
          </div>
        </div>

        <ChevronRight
          className="mt-1 h-4 w-4 shrink-0 opacity-50 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:opacity-100"
          style={danger ? { color: 'var(--oled-danger)' } : undefined}
          aria-hidden="true"
        />
      </div>

      {pills && <div className="flex flex-wrap items-center gap-2">{pills}</div>}
    </motion.button>
  );
}
