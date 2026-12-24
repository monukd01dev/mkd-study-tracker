/**
 * Card background URL input, curated preset swatches, live mini preview,
 * and Reset to Auto button for Add/Edit Task modal.
 */

import { Image, RotateCcw } from 'lucide-react';
import { BACKGROUND_PRESETS, isSafeBackgroundUrl, resolveTaskBackgroundPreset } from '../backgroundPresets';

interface BackgroundPickerFieldProps {
  readonly taskId: string;
  readonly categoryId: string;
  readonly backgroundUrl: string;
  readonly backgroundPresetId: string;
  readonly onChangeUrl: (url: string) => void;
  readonly onChangePreset: (presetId: string) => void;
  readonly onReset: () => void;
}

export function BackgroundPickerField({
  taskId, categoryId, backgroundUrl, backgroundPresetId,
  onChangeUrl, onChangePreset, onReset,
}: BackgroundPickerFieldProps) {
  const hasUrl = backgroundUrl.trim().length > 0;
  const urlValid = !hasUrl || isSafeBackgroundUrl(backgroundUrl);
  const activePreset = resolveTaskBackgroundPreset(taskId || 'preview', categoryId, backgroundPresetId || undefined);

  return (
    <div className="space-y-3 rounded-lg border p-4" style={{ borderColor: 'var(--oled-border)', backgroundColor: 'var(--oled-surface)' }}>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
          <Image className="accent-purple h-3.5 w-3.5" aria-hidden="true" />
          Card Background
        </span>
        <button type="button" onClick={onReset} className="button button--ghost px-2.5 py-1 text-xs">
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          <span>Reset to Auto</span>
        </button>
      </div>

      {/* Live Mini Preview */}
      <div className="relative h-16 w-full overflow-hidden rounded-lg border" style={{ borderColor: 'var(--oled-border)', background: activePreset.css }}>
        {hasUrl && urlValid && (
          <img src={backgroundUrl.trim()} alt="Background preview" loading="lazy" decoding="async" className="h-full w-full object-cover opacity-80" />
        )}
        <div className="absolute inset-0 flex items-end p-2.5" style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.45), rgba(0,0,0,0.85))' }}>
          <span className="text-xs font-semibold text-white">Preview • {hasUrl && urlValid ? 'Custom HTTPS image' : activePreset.label}</span>
        </div>
      </div>

      {/* HTTPS Image URL Input */}
      <div>
        <input
          type="url"
          value={backgroundUrl}
          onChange={(e) => onChangeUrl(e.target.value)}
          placeholder="https://... (optional poster image URL)"
          aria-label="Card background image URL"
          className="input text-xs"
        />
        {!urlValid && (
          <p className="mt-1 text-[11px] font-medium" style={{ color: 'var(--oled-danger)' }}>
            Only https:// URLs are allowed (falling back to gradient preset).
          </p>
        )}
      </div>

      {/* Preset Swatches */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Background gradient presets">
        {BACKGROUND_PRESETS.map((p) => {
          const selected = !(hasUrl && urlValid) && backgroundPresetId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => { onChangePreset(p.id); onChangeUrl(''); }}
              aria-pressed={selected}
              aria-label={`Select ${p.label} preset`}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium"
              style={{ borderColor: selected ? 'var(--oled-accent)' : 'var(--oled-border)', backgroundColor: 'var(--oled-black)' }}
            >
              <span className="h-3 w-3 rounded-sm border border-white/20" style={{ background: p.css }} aria-hidden="true" />
              <span className="heading-ink">{p.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
