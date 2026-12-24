/**
 * Multi-layered poster background for TaskCard:
 * 1. User-provided safe HTTPS image (lazy-loaded) OR deterministic CSS gradient preset
 * 2. Directional obsidian scrim guaranteeing WCAG AA foreground contrast.
 */

import { useEffect, useState } from 'react';
import { resolveTaskBackgroundPreset, sanitizeBackgroundUrl } from '../backgroundPresets';

interface TaskCardBackdropProps {
  readonly taskId: string;
  readonly categoryId: string;
  readonly backgroundUrl?: string;
  readonly backgroundPresetId?: string;
}

export function TaskCardBackdrop({
  taskId,
  categoryId,
  backgroundUrl,
  backgroundPresetId,
}: TaskCardBackdropProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeUrl = sanitizeBackgroundUrl(backgroundUrl);
  useEffect(() => { setImgFailed(false); }, [safeUrl]);
  const preset = resolveTaskBackgroundPreset(taskId, categoryId, backgroundPresetId);
  const showImage = Boolean(safeUrl) && !imgFailed;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]" aria-hidden="true">
      {/* Layer 1: Preset gradient or lazy-loaded HTTPS poster image */}
      <div className="absolute inset-0" style={{ background: preset.css }} />
      {showImage && (
        <img
          src={safeUrl!}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover opacity-80"
        />
      )}

      {/* Layer 2: Directional OLED obsidian scrim for strict WCAG AA text contrast */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(0, 0, 0, 0.72) 0%, rgba(0, 0, 0, 0.62) 42%, rgba(0, 0, 0, 0.88) 100%)',
        }}
      />
    </div>
  );
}
