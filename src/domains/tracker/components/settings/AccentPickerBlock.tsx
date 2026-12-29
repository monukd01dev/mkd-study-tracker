/**
 * Accent color picker section with calm OLED presets, custom hex input,
 * and one-click "Reset to Calm Default" button.
 */

import { Palette, RotateCcw } from 'lucide-react';
import { deriveThemeAccent } from '../../core/colorSystem';
import { DEFAULT_NEON_ACCENT, NEON_PRESETS } from '../../core/defaults';

interface AccentPickerBlockProps {
  readonly neonAccent: string;
  readonly customHex: string;
  readonly onSelectHex: (hex: string) => void;
  readonly onCustomHexChange: (raw: string) => void;
}

const BORDER = { borderColor: 'var(--oled-border)' } as const;

export function AccentPickerBlock({ neonAccent, customHex, onSelectHex, onCustomHexChange }: AccentPickerBlockProps) {
  const isDefault = neonAccent.toUpperCase() === DEFAULT_NEON_ACCENT;
  const lightTone = deriveThemeAccent(neonAccent, 'light');
  const darkTone = deriveThemeAccent(neonAccent, 'dark');

  return (
    <div className="space-y-3 border-t pt-4" style={BORDER}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Palette className="accent-main h-4 w-4" aria-hidden="true" />
          <h3 className="text-sm font-semibold">Primary Accent Color</h3>
        </div>
        <button
          type="button"
          disabled={isDefault}
          onClick={() => onSelectHex(DEFAULT_NEON_ACCENT)}
          className="button button--ghost px-2.5 py-1 text-xs disabled:opacity-40"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Reset to Calm Default</span>
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {NEON_PRESETS.map((p) => {
          const active = neonAccent.toUpperCase() === p.hex;
          return (
            <button
              key={p.hex} type="button" onClick={() => onSelectHex(p.hex)} aria-pressed={active}
              className="button button--ghost px-3 py-1.5 text-xs"
              style={active ? { backgroundColor: 'var(--accent-soft)', borderColor: 'var(--accent-border)', color: 'var(--accent)' } : undefined}
            >
              <span className="h-3 w-3 rounded-full" style={{ backgroundColor: p.hex }} aria-hidden="true" />
              <span>{p.label}</span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
        <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5" style={{ backgroundColor: lightTone.accentSoft, borderColor: lightTone.accentBorder, color: lightTone.accentText }}><span className="h-2 w-2 rounded-full" style={{ backgroundColor: lightTone.accent }} aria-hidden="true" />Light &amp; Warm tone</span>
        <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5" style={{ backgroundColor: darkTone.accentSoft, borderColor: darkTone.accentBorder, color: darkTone.accentText }}><span className="h-2 w-2 rounded-full" style={{ backgroundColor: darkTone.accent }} aria-hidden="true" />Dark &amp; OLED tone</span>
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        <input
          type="color"
          value={neonAccent}
          aria-label="Pick custom accent color"
          onChange={(e) => onSelectHex(e.target.value.toUpperCase())}
          className="h-9 w-12 cursor-pointer rounded border bg-transparent p-0.5"
          style={BORDER}
        />
        <input
          value={customHex}
          aria-label="Custom accent hex code"
          placeholder={DEFAULT_NEON_ACCENT}
          onChange={(e) => onCustomHexChange(e.target.value)}
          className="input code w-36 text-sm"
        />
      </div>
    </div>
  );
}
