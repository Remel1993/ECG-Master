import React, { Suspense, lazy } from 'react';

interface LazyHeart3DPanelProps {
  compact?: boolean;
  mirrorOnly?: boolean;
}

let heart3DPromise: Promise<{ default: React.ComponentType<LazyHeart3DPanelProps> }> | null = null;

function loadHeart3DPanel() {
  if (!heart3DPromise) {
    heart3DPromise = import('./Heart3DTerritoriesPanel')
      .then((m) => ({ default: m.Heart3DTerritoriesPanel }))
      .catch((err) => {
        heart3DPromise = null;
        throw err;
      });
  }
  return heart3DPromise;
}

export function preloadHeart3D(): void {
  if (typeof window === 'undefined') return;
  void loadHeart3DPanel().catch(() => {});
}

const Heart3DTerritoriesLazy = lazy(loadHeart3DPanel);

const Heart3DFallback: React.FC<{ compact?: boolean }> = ({ compact }) => (
  <div
    className={`w-full rounded-lg border border-[#24344D] bg-[#0B1220] flex items-center justify-center ${
      compact ? 'min-h-[220px]' : 'min-h-[320px] sm:min-h-[380px]'
    }`}
  >
    <div className="flex items-center gap-2 text-xs font-mono-tabular text-[#889DBB]">
      <span className="w-2 h-2 rounded-full bg-[#38BDF8] animate-pulse" aria-hidden="true" />
      <span>Preparando modelo 3D...</span>
    </div>
  </div>
);

export const LazyHeart3DPanel: React.FC<LazyHeart3DPanelProps> = React.memo(
  ({ compact, mirrorOnly }) => (
    <Suspense fallback={<Heart3DFallback compact={compact} />}>
      <Heart3DTerritoriesLazy compact={compact} mirrorOnly={mirrorOnly} />
    </Suspense>
  )
);

LazyHeart3DPanel.displayName = 'LazyHeart3DPanel';
