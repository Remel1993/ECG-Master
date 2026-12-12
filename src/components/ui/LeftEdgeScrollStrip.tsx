import React, { useRef, useState } from 'react';
import { ChevronDown, ChevronUp, GripVertical } from 'lucide-react';

interface LeftEdgeScrollStripProps {
  className?: string;
  label?: string;
}

function findScrollContainer(startEl: HTMLElement | null): HTMLElement | Window {
  let cur: HTMLElement | null = startEl?.parentElement ?? null;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const style = window.getComputedStyle(cur);
    const oy = style.overflowY;
    if ((oy === 'auto' || oy === 'scroll') && cur.scrollHeight > cur.clientHeight + 4) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return window;
}

function scrollTargetBy(target: HTMLElement | Window, deltaY: number, behavior: ScrollBehavior = 'auto') {
  if (target === window) {
    window.scrollBy({ top: deltaY, behavior });
  } else {
    (target as HTMLElement).scrollBy({ top: deltaY, behavior });
  }
}

/**
 * Dedicated left-edge vertical scroll strip placed alongside full-width interactive
 * touch-capturing stages (3D WebGL heart, paused/measuring ECG monitor, drawing canvas,
 * hexaxial wheel) so mobile & mouse users can always scroll the screen smoothly.
 */
export const LeftEdgeScrollStrip: React.FC<LeftEdgeScrollStripProps> = ({
  className = '',
  label = 'Borde lateral para deslizar la pantalla',
}) => {
  const stripRef = useRef<HTMLDivElement>(null);
  const mouseDragRef = useRef<{
    pointerId: number;
    lastY: number;
    target: HTMLElement | Window;
  } | null>(null);
  const [draggingMouse, setDraggingMouse] = useState(false);

  const handleStepScroll = (deltaY: number) => {
    const target = findScrollContainer(stripRef.current);
    scrollTargetBy(target, deltaY, 'smooth');
  };

  return (
    <div
      ref={stripRef}
      data-no-board-pan="true"
      aria-label={label}
      title="Desliza arriba o abajo sobre este borde izquierdo para mover la pantalla sin tocar el área interactiva"
      onTouchStart={(e) => e.stopPropagation()}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.pointerType === 'mouse') {
          if (e.button !== 0) return;
          e.preventDefault();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore synthetic pointer capture errors
          }
          mouseDragRef.current = {
            pointerId: e.pointerId,
            lastY: e.clientY,
            target: findScrollContainer(stripRef.current),
          };
          setDraggingMouse(true);
        }
      }}
      onPointerMove={(e) => {
        const drag = mouseDragRef.current;
        if (!drag || drag.pointerId !== e.pointerId) return;
        e.stopPropagation();
        const dy = e.clientY - drag.lastY;
        drag.lastY = e.clientY;
        if (Math.abs(dy) > 0) {
          scrollTargetBy(drag.target, -dy * 1.4, 'auto');
        }
      }}
      onPointerUp={(e) => {
        if (mouseDragRef.current?.pointerId === e.pointerId) {
          e.stopPropagation();
          try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          } catch {
            // Ignore release errors
          }
          mouseDragRef.current = null;
          setDraggingMouse(false);
        }
      }}
      onPointerCancel={(e) => {
        if (mouseDragRef.current?.pointerId === e.pointerId) {
          mouseDragRef.current = null;
          setDraggingMouse(false);
        }
      }}
      className={`w-7 sm:w-8 shrink-0 border-r border-[#24344D] bg-[#131E33] flex flex-col items-center justify-between py-1 select-none touch-pan-y transition-colors ${
        draggingMouse ? 'bg-[#1B2942] cursor-ns-resize' : 'hover:bg-[#1B2942]/80 cursor-ns-resize'
      } ${className}`}
    >
      <button
        type="button"
        aria-label="Subir pantalla"
        title="Subir"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          handleStepScroll(-240);
        }}
        className="w-full h-7 flex items-center justify-center text-[#38BDF8] hover:bg-[#1B2942] active:bg-[#233452] transition-colors"
      >
        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
      </button>

      <div className="flex flex-col items-center justify-center gap-2 py-2 pointer-events-none">
        <GripVertical className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
        <span className="text-[8.5px] font-mono-tabular font-bold tracking-widest uppercase text-[#889DBB] [writing-mode:vertical-rl] rotate-180">
          Deslizar
        </span>
        <GripVertical className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
      </div>

      <button
        type="button"
        aria-label="Bajar pantalla"
        title="Bajar"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          handleStepScroll(240);
        }}
        className="w-full h-7 flex items-center justify-center text-[#38BDF8] hover:bg-[#1B2942] active:bg-[#233452] transition-colors"
      >
        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
};
