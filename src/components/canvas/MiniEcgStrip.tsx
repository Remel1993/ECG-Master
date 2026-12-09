import React, { useEffect, useRef } from 'react';
import {
  DEFAULT_ECG_PARAMS,
  applyNoisePreset,
  generateLeadSeries,
  getDisplayedHeartRate,
} from '../../engine/ecgMath';
import { useAppStore } from '../../store/useAppStore';
import { EcgParameters, LeadName } from '../../types/ecg';
import { getEcgPalette } from '../../utils/ecgCanvasTheme';
import { processMonitorAudioSweep } from '../../utils/monitorAudio';

interface MiniEcgStripProps {
  params?: Partial<EcgParameters>;
  lead?: LeadName;
  durationSec?: number;
  height?: number;
  animate?: boolean;
  label?: string;
  hideHeartRate?: boolean;
  alignFirstRToGrid?: boolean;
  sixSecondMode?: boolean;
  audioEnabled?: boolean;
  spo2?: number;
}

export const MiniEcgStrip: React.FC<MiniEcgStripProps> = ({
  params,
  lead = 'II',
  height = 116,
  animate = false,
  label,
  hideHeartRate = false,
  alignFirstRToGrid = false,
  sixSecondMode = false,
  audioEnabled = false,
  spo2 = 98,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const noisePreset = useAppStore((s) => s.persisted.settings.noisePreset);
  const displayTheme = useAppStore((s) => s.monitorSettings.displayTheme ?? 'monitor');
  const audioRef = useRef(audioEnabled);
  const spo2Ref = useRef(spo2);
  audioRef.current = audioEnabled;
  spo2Ref.current = spo2;

  const mergedParams: EcgParameters = applyNoisePreset(
    { ...DEFAULT_ECG_PARAMS, ...params },
    noisePreset
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const palette = getEcgPalette(displayTheme);
    let rafId = 0;
    let tOffset = 0;
    let lastBeepT = -10;
    let lastPerf = performance.now();

    const getStaticStartOffset = (): number => {
      if (animate || !alignFirstRToGrid) return 0;
      const hr = Math.max(20, mergedParams.heartRate);
      const baseRr = 60 / hr;
      const noPrecedingP = mergedParams.pWaveMv <= 0.01;
      if (noPrecedingP) {
        return Math.max(0, 0.11 + baseRr - 0.2);
      }
      const pOnset = 0.045;
      const prSec = Math.min(mergedParams.prIntervalMs / 1000, Math.max(0.085, baseRr * 0.48));
      const qrsCenter = pOnset + prSec + 0.024;
      return qrsCenter >= 0.2 ? qrsCenter - 0.2 : Math.max(0, qrsCenter + baseRr - 0.2);
    };

    const draw = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastPerf) / 1000));
      lastPerf = now;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(200, container.clientWidth);
      const h = height;

      // Standard calibrated ECG paper proportions: 25 mm/s & 10 mm/mV
      // 1 small square (1 mm) = 40 ms horizontal, 0.1 mV vertical
      // 1 large square (5 mm) = 200 ms horizontal, 0.5 mV vertical
      const basePxPerMm = w < 420 ? 2.8 : 3.5;
      const pxPerMm = sixSecondMode
        ? Math.min(basePxPerMm, Math.max(1.85, (w - 30) / 156))
        : basePxPerMm;
      const pxPerSec = 25 * pxPerMm;
      const pxPerMv = 10 * pxPerMm;

      const pulseW = 5 * pxPerMm; // 200 ms standard calibration pulse
      const pulseH = 1.0 * pxPerMv; // 1.0 mV standard calibration pulse
      const pulseStartX = 10;
      const traceStartX = pulseStartX + pulseW + 4;
      const availableTraceW = Math.max(60, w - traceStartX);
      const traceWidth = sixSecondMode
        ? Math.min(availableTraceW, 150 * pxPerMm)
        : availableTraceW;
      const baseline = h * 0.58;
      const calibratedDurationSec = sixSecondMode ? 6.0 : traceWidth / pxPerSec;

      if (animate) {
        const prevT = tOffset;
        const nextT = prevT + dt;
        tOffset = nextT;
        if (audioRef.current && dt > 0) {
          lastBeepT = processMonitorAudioSweep(
            prevT + calibratedDurationSec,
            nextT + calibratedDurationSec,
            lastBeepT,
            mergedParams,
            spo2Ref.current
          );
        }
      }

      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, w, h);

      const drawAlignedGrid = (step: number, strokeStyle: string, lineWidth: number) => {
        ctx.beginPath();
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = lineWidth;
        for (let x = traceStartX; x < w; x += step) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
        }
        for (let x = traceStartX - step; x >= 0; x -= step) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
        }
        for (let y = baseline; y < h; y += step) {
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
        }
        for (let y = baseline - step; y >= 0; y -= step) {
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
        }
        ctx.stroke();
      };

      if (pxPerMm >= 2.2) {
        drawAlignedGrid(pxPerMm, palette.gridMinor, 0.5);
      }
      drawAlignedGrid(pxPerMm * 5, palette.gridMajor, 0.85);

      // Standard 1.0 mV × 200 ms rectangular calibration pulse
      ctx.beginPath();
      ctx.strokeStyle = palette.tracePrimary;
      ctx.lineWidth = 1.0;
      ctx.moveTo(6, baseline);
      ctx.lineTo(pulseStartX, baseline);
      ctx.lineTo(pulseStartX, baseline - pulseH);
      ctx.lineTo(pulseStartX + pulseW, baseline - pulseH);
      ctx.lineTo(pulseStartX + pulseW, baseline);
      ctx.lineTo(traceStartX, baseline);
      ctx.stroke();

      // Exact duration matched to traceWidth at 25 mm/s (500 Hz sampling)
      const hz = 500;
      const startSec = animate ? tOffset : getStaticStartOffset();
      const samples = generateLeadSeries(lead, mergedParams, calibratedDurationSec, hz, startSec);
      const denom = Math.max(1, samples.length - 1);

      ctx.beginPath();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      for (let i = 0; i < samples.length; i++) {
        const x = traceStartX + (i / denom) * traceWidth;
        const y = baseline - samples[i] * pxPerMv;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      // Subtle tight phosphor glow (OLED only) + razor-sharp clinical trace
      if (palette.traceGlow !== 'transparent') {
        ctx.strokeStyle = palette.traceGlow;
        ctx.lineWidth = 1.75;
        ctx.stroke();
      }

      ctx.strokeStyle = palette.tracePrimary;
      ctx.lineWidth = displayTheme === 'paper' ? 1.05 : 1.0;
      ctx.stroke();

      // In 6-second irregular counting mode, draw clear 0s / 3s / 6s (30 big squares) markers
      if (sixSecondMode) {
        const x0 = traceStartX;
        const x3 = traceStartX + 75 * pxPerMm;
        const x6 = traceStartX + traceWidth;
        const markerY = h - 7;
        ctx.strokeStyle = palette.textAccent;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x0, markerY - 5);
        ctx.lineTo(x0, markerY);
        ctx.lineTo(x6, markerY);
        ctx.lineTo(x6, markerY - 5);
        ctx.moveTo(x3, markerY - 4);
        ctx.lineTo(x3, markerY);
        ctx.stroke();

        ctx.font = '600 9.5px "IBM Plex Mono", monospace';
        ctx.fillStyle = palette.textAccent;
        ctx.fillText('0 s', x0 + 3, markerY - 4);
        ctx.fillText('3 s', x3 + 3, markerY - 4);
        ctx.textAlign = 'right';
        ctx.fillText('6 s (30 cuadros grandes)', x6 - 3, markerY - 4);
        ctx.textAlign = 'left';
      }

      let hrWidth = 0;
      if (!hideHeartRate) {
        // Top-right corner heart rate monitor readout
        const displayedHr = getDisplayedHeartRate(mergedParams);
        const hrText = displayedHr !== null ? `FC ${displayedHr} lpm` : 'FC —';
        ctx.font = '700 11px "IBM Plex Mono", monospace';
        hrWidth = ctx.measureText(hrText).width;
        ctx.fillStyle = displayedHr !== null ? palette.hrColor : palette.alertColor;
        ctx.textAlign = 'right';
        ctx.fillText(hrText, w - 8, 15);
        ctx.textAlign = 'left';
      }

      if (label) {
        ctx.font = '600 10.5px "IBM Plex Mono", monospace';
        ctx.fillStyle = palette.textMuted;
        const maxW = Math.max(80, w - (hideHeartRate ? 16 : hrWidth + 26));
        if (ctx.measureText(label).width <= maxW) {
          ctx.fillText(label, 8, 15);
        } else {
          const parts = label.split(' · ');
          if (parts.length > 1) {
            const line1 = parts.slice(0, Math.ceil(parts.length / 2)).join(' · ');
            const line2 = parts.slice(Math.ceil(parts.length / 2)).join(' · ');
            ctx.fillText(line1, 8, 14, maxW);
            ctx.fillText(line2, 8, 27, maxW);
          } else {
            ctx.fillText(label, 8, 15, maxW);
          }
        }
      }

      ctx.restore();

      if (animate) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);

    const observer =
      !animate && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            requestAnimationFrame(draw);
          })
        : null;
    observer?.observe(container);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [
    JSON.stringify(mergedParams),
    lead,
    height,
    animate,
    label,
    hideHeartRate,
    alignFirstRToGrid,
    sixSecondMode,
    displayTheme,
  ]);

  return (
    <div ref={containerRef} className="w-full overflow-hidden border border-[#24344D] bg-[#060C0A]">
      <canvas ref={canvasRef} data-ecg-export="true" style={{ height: `${height}px` }} className="block w-full" />
    </div>
  );
};
