/**
 * Explicit @dnd-kit droppable zones with dashed neon highlight & "Drop here"
 * feedback for SectionTreeView (root-drop, section-drop:<id>, section-nest:<id>).
 */

import { useDroppable } from '@dnd-kit/core';
import { ArrowDownToLine } from 'lucide-react';

interface DropZoneProps {
  readonly id: string;
  readonly label: string;
  readonly active?: boolean;
  readonly compact?: boolean;
}

export function ExplicitDropZone({ id, label, active = true, compact = false }: DropZoneProps) {
  const { setNodeRef, isOver } = useDroppable({ id, disabled: !active });
  if (!active) return null;

  return (
    <div
      ref={setNodeRef}
      className={`flex items-center justify-center gap-1.5 rounded-md border border-dashed text-[10px] font-semibold uppercase tracking-wider transition-colors ${
        compact ? 'px-2 py-1' : 'px-3 py-2'
      }`}
      style={{
        borderColor: isOver ? 'var(--oled-accent)' : 'var(--oled-border)',
        backgroundColor: isOver ? 'rgba(var(--oled-accent-rgb), 0.14)' : 'transparent',
        color: isOver ? 'var(--oled-accent)' : 'var(--oled-text)',
        opacity: isOver ? 1 : 0.72,
      }}
    >
      <ArrowDownToLine className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{isOver ? 'Drop here' : label}</span>
    </div>
  );
}
