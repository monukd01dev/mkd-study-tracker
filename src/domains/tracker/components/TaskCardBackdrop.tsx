/**
 * Multi-layered poster background for TaskCard & TaskDetailModal:
 * 1. Theme-aware CSS gradient preset (switches cleanly between OLED dark & soft light)
 *    OR user-provided safe HTTPS image (always framed with a dark scrim).
 */

import { useEffect, useState } from 'react';
import { presetCssVars, resolveTaskBackgroundPreset, sanitizeBackgroundUrl } from '../core/backgroundPresets';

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
      {/* Layer 1: Theme-aware gradient preset or lazy-loaded HTTPS poster image */}
      <div className="bg-preset absolute inset-0" style={presetCssVars(preset)} />
      {showImage && (
        <img
          src={safeUrl!}
          alt=""
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover opacity-90"
        />
      )}

      {/* Layer 2: Image always uses dark scrim; presets adapt to dark/light mode */}
      <div className={`absolute inset-0 ${showImage ? 'bg-scrim--image' : 'bg-scrim'}`} />
    </div>
  );
}
