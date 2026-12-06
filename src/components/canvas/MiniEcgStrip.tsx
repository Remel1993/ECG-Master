import React, { useEffect, useRef } from 'react';
import { DEFAULT_ECG_PARAMS, generateLeadSeries } from '../../engine/ecgMath';
import { EcgParameters, LeadName } from '../../types/ecg';

interface MiniEcgStripProps {
  params?: Partial<EcgParameters>;
  lead?: LeadName;
  durationSec?: number;
  height?: number;
  animate?: boolean;
  label?: string;
}

export const MiniEcgStrip: React.FC<MiniEcgStripProps> = ({
  params,
  lead = 'II',
  durationSec = 3.5,
  height = 116,
  animate = false,
  label,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const mergedParams: EcgParameters = { ...DEFAULT_ECG_PARAMS, ...params };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    let rafId = 0;
    let tOffset = 0;
    let lastPerf = performance.now();
    let lastDrawPerf = 0;

    const draw = (now: number) => {
      if (animate && now - lastDrawPerf < 32) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      lastDrawPerf = now;

      const dt = Math.min(0.08, (now - lastPerf) / 1000);
      lastPerf = now;
      if (animate) {
        tOffset += dt;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(200, container.clientWidth);
      const h = height;

      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      ctx.fillStyle = '#03080C';
      ctx.fillRect(0, 0, w, h);

      // Calibrated subtle clinical graticule
      const big = 20;
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(46, 92, 115, 0.28)';
      ctx.lineWidth = 0.75;
      for (let x = 0; x < w; x += big) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y < h; y += big) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      // 500 Hz sampling preserves razor-sharp R-peaks without starving software canvas
      const hz = 500;
      const samples = generateLeadSeries(lead, mergedParams, durationSec, hz, tOffset);
      const baseline = h * 0.58;
      const pxPerMv = h * 0.28;

      ctx.beginPath();
      ctx.lineJoin = 'round';
      for (let i = 0; i < samples.length; i++) {
        const x = (i / samples.length) * w;
        const y = baseline - samples[i] * pxPerMv;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      // Subtle phosphor halo + crisp clinical trace
      ctx.strokeStyle = 'rgba(0, 240, 104, 0.13)';
      ctx.lineWidth = 3.0;
      ctx.stroke();

      ctx.strokeStyle = '#00F068';
      ctx.lineWidth = 1.45;
      ctx.stroke();

      if (label) {
        ctx.font = '600 11px "IBM Plex Mono", monospace';
        ctx.fillStyle = '#839BA8';
        ctx.fillText(label, 8, 16);
      }

      ctx.restore();

      if (animate) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [JSON.stringify(mergedParams), lead, durationSec, height, animate, label]);

  return (
    <div ref={containerRef} className="w-full overflow-hidden border border-[#192A37] bg-[#03080C]">
      <canvas ref={canvasRef} style={{ height: `${height}px` }} className="block w-full" />
    </div>
  );
};
