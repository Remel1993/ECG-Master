import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  generateExtendedLeadChunk,
  getDisplayedHeartRate,
  validateEcgCoherence,
} from '../../engine/ecgMath';
import {
  EcgParameters,
  ExtendedLeadName,
  LeadName,
  MonitorSettings,
  POSTERIOR_EXTENDED_LEADS,
  RIGHT_EXTENDED_LEADS,
} from '../../types/ecg';
import { EcgCanvasPalette, getEcgPalette } from '../../utils/ecgCanvasTheme';
import { processMonitorAudioSweep } from '../../utils/monitorAudio';

interface EcgExtendedLeadsViewProps {
  params: EcgParameters;
  settings: MonitorSettings;
  running?: boolean;
  resetToken?: number;
  sweepEffect?: boolean;
  onSelectLead?: (lead: LeadName) => void;
  audioEnabled?: boolean;
  spo2?: number;
}

type ExtendedGridCell = ExtendedLeadName | null;

const SAMPLE_HZ = 500;

function getExtendedGeometry(
  cssWidth: number,
  cssHeight: number,
  isPortrait: boolean,
  isCompactLandscape: boolean,
  curSettings: MonitorSettings
) {
  const cols = isPortrait ? 2 : 4;
  const rows = isPortrait ? 4 : 2;
  const rhythmStripHeight = isCompactLandscape ? 70 : 84;
  const pxPerMm = (isPortrait ? 2.0 : isCompactLandscape ? 2.1 : 2.45) * curSettings.zoom;
  const pxPerSec = curSettings.speedMmPerSec * pxPerMm;
  const gainPxPerMv = curSettings.gainMmPerMv * pxPerMm;
  const pulseW = (curSettings.speedMmPerSec === 50 ? 10 : 5) * pxPerMm;
  const calMargin = curSettings.showCalibration ? Math.ceil(10 + pulseW + 6) : 6;
  const gridHeight = cssHeight - rhythmStripHeight;
  const traceAreaW = Math.max(80, cssWidth - calMargin - 6);
  const colW = traceAreaW / cols;
  const rowH = gridHeight / rows;
  return {
    cols,
    rows,
    rhythmStripHeight,
    pxPerMm,
    pxPerSec,
    gainPxPerMv,
    pulseW,
    calMargin,
    gridHeight,
    traceAreaW,
    colW,
    rowH,
  };
}

function drawCellAlignedGrid(
  bctx: CanvasRenderingContext2D,
  clipX: number,
  clipY: number,
  clipW: number,
  clipH: number,
  anchorX: number,
  anchorY: number,
  pxPerMm: number,
  palette: EcgCanvasPalette
) {
  bctx.save();
  bctx.beginPath();
  bctx.rect(clipX, clipY, clipW, clipH);
  bctx.clip();

  const drawPass = (step: number, strokeStyle: string, lineWidth: number) => {
    bctx.beginPath();
    bctx.strokeStyle = strokeStyle;
    bctx.lineWidth = lineWidth;
    for (let x = anchorX; x < clipX + clipW; x += step) {
      bctx.moveTo(x, clipY);
      bctx.lineTo(x, clipY + clipH);
    }
    for (let x = anchorX - step; x >= clipX; x -= step) {
      bctx.moveTo(x, clipY);
      bctx.lineTo(x, clipY + clipH);
    }
    for (let y = anchorY; y < clipY + clipH; y += step) {
      bctx.moveTo(clipX, y);
      bctx.lineTo(clipX + clipW, y);
    }
    for (let y = anchorY - step; y >= clipY; y -= step) {
      bctx.moveTo(clipX, y);
      bctx.lineTo(clipX + clipW, y);
    }
    bctx.stroke();
  };

  if (pxPerMm >= 2.2) {
    drawPass(pxPerMm, palette.gridMinor, 0.5);
  }
  drawPass(pxPerMm * 5, palette.gridMajor, 0.75);
  bctx.restore();
}

interface CycleCache {
  cycleIndex: number;
  durationSec: number;
  paramsKey: string;
  buffers: Record<ExtendedLeadName | 'II', Float32Array>;
}

function sampleBufferLinear(buf: Float32Array, normRatio: number): number {
  const maxIdx = buf.length - 1;
  const clamped = Math.max(0, Math.min(maxIdx, normRatio * maxIdx));
  const i0 = Math.floor(clamped);
  const i1 = Math.min(maxIdx, i0 + 1);
  const frac = clamped - i0;
  return buf[i0] * (1 - frac) + buf[i1] * frac;
}

function strokeFixedIndexSlice(
  ctx: CanvasRenderingContext2D,
  buf: Float32Array,
  startPx: number,
  endPx: number,
  originX: number,
  spanW: number,
  baselineY: number,
  gainPxPerMv: number,
  lineWidth: number,
  alpha: number,
  strokeColor = '#20D69A'
): void {
  if (endPx <= startPx || spanW <= 1 || buf.length < 2) return;
  const maxIdx = buf.length - 1;
  const startRatio = Math.max(0, Math.min(1, startPx / spanW));
  const endRatio = Math.max(0, Math.min(1, endPx / spanW));
  if (endRatio <= startRatio) return;

  const startIdx = Math.max(0, Math.floor(startRatio * maxIdx));
  const endIdx = Math.min(maxIdx, Math.ceil(endRatio * maxIdx));
  if (endIdx <= startIdx) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();

  const x0 = originX + (startIdx / maxIdx) * spanW;
  const y0 = baselineY - buf[startIdx] * gainPxPerMv;
  ctx.moveTo(x0, y0);
  for (let i = startIdx + 1; i <= endIdx; i++) {
    const x = originX + (i / maxIdx) * spanW;
    const y = baselineY - buf[i] * gainPxPerMv;
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

export const EcgExtendedLeadsView: React.FC<EcgExtendedLeadsViewProps> = ({
  params,
  settings,
  running = true,
  resetToken = 0,
  sweepEffect = true,
  onSelectLead,
  audioEnabled = false,
  spo2 = 98,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgKeyRef = useRef('');

  const simTimeRef = useRef(0);
  const lastFrameTsRef = useRef<number | null>(null);
  const colCacheRef = useRef<Map<number, CycleCache>>(new Map());
  const stripCacheRef = useRef<Map<number, CycleCache>>(new Map());
  const cellHitboxesRef = useRef<Array<{ lead: LeadName; x: number; y: number; w: number; h: number }>>([]);
  const [resizeTick, setResizeTick] = useState(0);

  const paramsRef = useRef(params);
  paramsRef.current = params;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const runningRef = useRef(running);
  runningRef.current = running;
  const sweepRef = useRef(sweepEffect);
  sweepRef.current = sweepEffect;
  const audioRef = useRef(audioEnabled);
  audioRef.current = audioEnabled;
  const spo2Ref = useRef(spo2);
  spo2Ref.current = spo2;
  const lastAudioSimTimeRef = useRef<number>(-1);
  const onSelectLeadRef = useRef(onSelectLead);
  onSelectLeadRef.current = onSelectLead;

  const coherence = useMemo(() => validateEcgCoherence(params), [params]);

  useEffect(() => {
    simTimeRef.current = 0;
    lastFrameTsRef.current = null;
    lastAudioSimTimeRef.current = -1;
    colCacheRef.current.clear();
    stripCacheRef.current.clear();
  }, [resetToken]);

  useEffect(() => {
    colCacheRef.current.clear();
    stripCacheRef.current.clear();
  }, [params]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      bgKeyRef.current = '';
      setResizeTick((t) => t + 1);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let rafId = 0;
    lastFrameTsRef.current = null;

    const getChannelBuffers = (
      cacheRef: React.MutableRefObject<Map<number, CycleCache>>,
      cycleIndex: number,
      durationSec: number,
      curParams: EcgParameters,
      paramsKey: string
    ): CycleCache => {
      const existing = cacheRef.current.get(cycleIndex);
      if (existing && existing.paramsKey === paramsKey && Math.abs(existing.durationSec - durationSec) < 1e-6) {
        return existing;
      }
      const sampleCount = Math.max(40, Math.round(durationSec * SAMPLE_HZ) + 1);
      const buffers = generateExtendedLeadChunk(curParams, cycleIndex * durationSec, sampleCount, SAMPLE_HZ);
      const entry: CycleCache = { cycleIndex, durationSec, paramsKey, buffers };
      cacheRef.current.set(cycleIndex, entry);
      if (cacheRef.current.size > 4) {
        const oldestKey = Array.from(cacheRef.current.keys())[0];
        if (oldestKey !== undefined && oldestKey !== cycleIndex && oldestKey !== cycleIndex - 1) {
          cacheRef.current.delete(oldestKey);
        }
      }
      return entry;
    };

    const ensureBackgroundCanvas = (
      cssWidth: number,
      cssHeight: number,
      dpr: number,
      isPortrait: boolean,
      isCompactLandscape: boolean,
      curSettings: MonitorSettings,
      palette: EcgCanvasPalette
    ): HTMLCanvasElement | null => {
      const key = `${cssWidth}x${cssHeight}@${dpr}|${isPortrait}|${isCompactLandscape}|${curSettings.zoom}|${curSettings.speedMmPerSec}|${curSettings.gainMmPerMv}|${curSettings.showGrid}|${curSettings.showCalibration}|${curSettings.activeLead}|${curSettings.displayTheme ?? 'monitor'}`;
      if (bgCanvasRef.current && bgKeyRef.current === key) {
        return bgCanvasRef.current;
      }
      if (typeof document === 'undefined') return null;

      const bg = bgCanvasRef.current ?? document.createElement('canvas');
      bg.width = Math.max(1, Math.floor(cssWidth * dpr));
      bg.height = Math.max(1, Math.floor(cssHeight * dpr));
      const bctx = bg.getContext('2d');
      if (!bctx) return null;

      bctx.save();
      bctx.scale(dpr, dpr);
      bctx.fillStyle = palette.bg;
      bctx.fillRect(0, 0, cssWidth, cssHeight);

      const {
        cols,
        rows,
        rhythmStripHeight,
        pxPerMm,
        gainPxPerMv,
        pulseW,
        calMargin,
        gridHeight,
        colW,
        rowH,
      } = getExtendedGeometry(cssWidth, cssHeight, isPortrait, isCompactLandscape, curSettings);

      const orderedCells: ExtendedGridCell[] = isPortrait
        ? ['V3R', 'V7', 'V4R', 'V8', 'V5R', 'V9', 'V6R', null]
        : ['V3R', 'V4R', 'V5R', 'V6R', 'V7', 'V8', 'V9', null];

      if (curSettings.showGrid) {
        orderedCells.forEach((_cell, idx) => {
          const r = Math.floor(idx / cols);
          const c = idx % cols;
          const x0 = calMargin + c * colW;
          const y0 = r * rowH;
          const baseline = y0 + rowH * 0.58;
          drawCellAlignedGrid(bctx, x0, y0, colW, rowH, x0, baseline, pxPerMm, palette);
        });
        const ry0 = gridHeight;
        const rBaseline = ry0 + rhythmStripHeight * 0.58;
        drawCellAlignedGrid(
          bctx,
          0,
          ry0,
          cssWidth,
          rhythmStripHeight,
          calMargin,
          rBaseline,
          pxPerMm,
          palette
        );
      }

      if (curSettings.showCalibration) {
        const pulseH = Math.min(rowH * 0.62, 1.0 * gainPxPerMv);
        bctx.strokeStyle = palette.tracePrimary;
        bctx.lineWidth = 1.25;
        for (let r = 0; r < rows; r++) {
          const y0 = r * rowH;
          const baseline = y0 + rowH * 0.58;
          bctx.beginPath();
          bctx.moveTo(4, baseline);
          bctx.lineTo(10, baseline);
          bctx.lineTo(10, baseline - pulseH);
          bctx.lineTo(10 + pulseW, baseline - pulseH);
          bctx.lineTo(10 + pulseW, baseline);
          bctx.lineTo(calMargin, baseline);
          bctx.stroke();
        }
        const rBaseline = gridHeight + rhythmStripHeight * 0.58;
        const rPulseH = Math.min(rhythmStripHeight * 0.62, 1.0 * gainPxPerMv);
        bctx.beginPath();
        bctx.moveTo(4, rBaseline);
        bctx.lineTo(10, rBaseline);
        bctx.lineTo(10, rBaseline - rPulseH);
        bctx.lineTo(10 + pulseW, rBaseline - rPulseH);
        bctx.lineTo(10 + pulseW, rBaseline);
        bctx.lineTo(calMargin, rBaseline);
        bctx.stroke();
      }

      bctx.strokeStyle = palette.divider;
      bctx.lineWidth = 1;
      for (let c = 1; c < cols; c++) {
        const vx = calMargin + c * colW;
        bctx.beginPath();
        bctx.moveTo(vx, 0);
        bctx.lineTo(vx, gridHeight);
        bctx.stroke();
      }
      for (let r = 1; r < rows; r++) {
        const hy = r * rowH;
        bctx.beginPath();
        bctx.moveTo(0, hy);
        bctx.lineTo(cssWidth, hy);
        bctx.stroke();
      }

      bctx.strokeStyle = palette.divider;
      bctx.lineWidth = 1.5;
      bctx.beginPath();
      bctx.moveTo(0, gridHeight);
      bctx.lineTo(cssWidth, gridHeight);
      bctx.stroke();

      if (palette.activeBorder !== 'transparent') {
        orderedCells.forEach((lead, idx) => {
          if (lead && curSettings.activeLead === lead) {
            const r = Math.floor(idx / cols);
            const c = idx % cols;
            const x0 = calMargin + c * colW;
            const y0 = r * rowH;
            bctx.strokeStyle = palette.activeBorder;
            bctx.lineWidth = 1;
            bctx.strokeRect(x0 + 0.5, y0 + 0.5, colW - 1, rowH - 1);
          }
        });
      }

      bctx.restore();
      bgCanvasRef.current = bg;
      bgKeyRef.current = key;
      return bg;
    };

    const drawFrame = (now: number) => {
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) {
        if (runningRef.current) rafId = requestAnimationFrame(drawFrame);
        return;
      }

      const curParams = paramsRef.current;
      const curSettings = settingsRef.current;

      if (runningRef.current) {
        const prevT = simTimeRef.current;
        const dt = lastFrameTsRef.current !== null
          ? Math.min(0.05, Math.max(0.001, (now - lastFrameTsRef.current) / 1000))
          : 0;
        const nextT = prevT + dt;
        simTimeRef.current = nextT;
        lastFrameTsRef.current = now;
        if (audioRef.current && dt > 0) {
          lastAudioSimTimeRef.current = processMonitorAudioSweep(
            prevT,
            nextT,
            lastAudioSimTimeRef.current,
            curParams,
            spo2Ref.current
          );
        }
      } else {
        lastFrameTsRef.current = now;
        lastAudioSimTimeRef.current = -1;
      }

      const dpr = window.devicePixelRatio || 1;
      const cssWidth = Math.max(300, Math.floor(container.clientWidth));
      const isPortrait = cssWidth < 520;
      const isCompactLandscape =
        !isPortrait && typeof window !== 'undefined' && window.innerHeight <= 480;
      const cssHeight = isCompactLandscape ? 320 : isPortrait ? 430 : 368;
      const palette = getEcgPalette(curSettings.displayTheme);
      const isPaper = curSettings.displayTheme === 'paper';
      const useSweep = sweepRef.current && !isPaper;

      if (canvas.style.height !== `${cssHeight}px`) {
        canvas.style.height = `${cssHeight}px`;
      }

      const targetW = Math.floor(cssWidth * dpr);
      const targetH = Math.floor(cssHeight * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        if (runningRef.current) rafId = requestAnimationFrame(drawFrame);
        return;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const bgCanvas = ensureBackgroundCanvas(
        cssWidth,
        cssHeight,
        dpr,
        isPortrait,
        isCompactLandscape,
        curSettings,
        palette
      );
      if (bgCanvas) {
        ctx.drawImage(bgCanvas, 0, 0, cssWidth, cssHeight);
      } else {
        ctx.fillStyle = palette.bg;
        ctx.fillRect(0, 0, cssWidth, cssHeight);
      }

      const {
        cols,
        pxPerSec,
        gainPxPerMv,
        calMargin,
        gridHeight,
        traceAreaW,
        colW,
        rowH,
        rhythmStripHeight,
      } = getExtendedGeometry(cssWidth, cssHeight, isPortrait, isCompactLandscape, curSettings);

      const paramsKey = JSON.stringify(curParams);
      const simT = simTimeRef.current;
      const gapPx = 14;

      const colInset = 3;
      const colSpanW = Math.max(24, colW - colInset * 2);
      const colSec = Math.max(0.2, Math.round((colSpanW / pxPerSec) * SAMPLE_HZ) / SAMPLE_HZ);
      const colCycleIdx = Math.floor(simT / colSec);
      const colCurrCh = getChannelBuffers(colCacheRef, colCycleIdx, colSec, curParams, paramsKey);
      const colPrevCh =
        colCycleIdx > 0
          ? getChannelBuffers(colCacheRef, colCycleIdx - 1, colSec, curParams, paramsKey)
          : null;
      const colSweepRatio = (simT % colSec) / colSec;
      const colSweepPx = colSweepRatio * colSpanW;

      const orderedCells: ExtendedGridCell[] = isPortrait
        ? ['V3R', 'V7', 'V4R', 'V8', 'V5R', 'V9', 'V6R', null]
        : ['V3R', 'V4R', 'V5R', 'V6R', 'V7', 'V8', 'V9', null];

      const hitboxes: Array<{ lead: LeadName; x: number; y: number; w: number; h: number }> = [];

      const zoomNorm = Math.max(0.75, Math.min(1.8, curSettings.zoom));
      const zoomCompact =
        zoomNorm > 1.0
          ? Math.max(0.84, 1 - (zoomNorm - 1) * 0.16)
          : Math.max(0.86, 0.9 + (zoomNorm - 0.75) * 0.4);
      const cellCompact = colW < 130 ? 0.92 : 1;
      const leadFontPx = Number((9.8 * zoomCompact * cellCompact).toFixed(1));
      const metaFontPx = Number((9.4 * zoomCompact).toFixed(1));
      const hrFontPx = Number((10.0 * zoomCompact).toFixed(1));

      orderedCells.forEach((lead, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const x0 = calMargin + c * colW;
        const y0 = r * rowH;
        const cellOriginX = x0 + colInset;
        const baseline = y0 + rowH * 0.58;

        if (!lead) {
          // Reference legend inside the 8th cell
          ctx.save();
          ctx.fillStyle = palette.stampBg;
          ctx.fillRect(x0 + 6, y0 + 6, Math.max(40, colW - 12), Math.max(36, rowH - 12));
          ctx.font = `600 ${Math.max(8.5, leadFontPx - 0.5)}px "IBM Plex Mono", monospace`;
          ctx.fillStyle = palette.textAccent;
          ctx.fillText('UMBRAL ↑ST EXTENDIDO', x0 + 12, y0 + 22, Math.max(30, colW - 24));
          ctx.font = `500 ${Math.max(8, metaFontPx - 0.8)}px "IBM Plex Mono", monospace`;
          ctx.fillStyle = palette.textPrimary;
          ctx.fillText('V3R–V6R: ≥ 0.5 mm (VD)', x0 + 12, y0 + 40, Math.max(30, colW - 24));
          ctx.fillText('V7–V9:   ≥ 0.5 mm (Post.)', x0 + 12, y0 + 56, Math.max(30, colW - 24));
          ctx.fillStyle = palette.textMuted;
          ctx.fillText('V4R máx. sensibilidad VD', x0 + 12, y0 + 74, Math.max(30, colW - 24));
          ctx.restore();
          return;
        }

        hitboxes.push({ lead, x: x0, y: y0, w: colW, h: rowH });

        ctx.save();
        ctx.beginPath();
        ctx.rect(x0 + 1, 0, colW - 2, cssHeight);
        ctx.clip();

        const currSamples = colCurrCh.buffers[lead];
        const prevSamples = colPrevCh?.buffers[lead] ?? null;

        if (useSweep) {
          if (colSweepPx > 0.5) {
            strokeFixedIndexSlice(
              ctx,
              currSamples,
              0,
              colSweepPx,
              cellOriginX,
              colSpanW,
              baseline,
              gainPxPerMv,
              0.9,
              1.0,
              palette.tracePrimary
            );
          }

          const prevStartPx = colSweepPx + gapPx;
          if (prevSamples && colSpanW > prevStartPx) {
            strokeFixedIndexSlice(
              ctx,
              prevSamples,
              prevStartPx,
              colSpanW,
              cellOriginX,
              colSpanW,
              baseline,
              gainPxPerMv,
              0.9,
              0.48,
              palette.tracePrimary
            );
          }
          if (runningRef.current) {
            const tipMv = sampleBufferLinear(currSamples, colSweepRatio);
            ctx.fillStyle = palette.traceTip;
            ctx.beginPath();
            ctx.arc(cellOriginX + colSweepPx, baseline - tipMv * gainPxPerMv, 1.3, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          strokeFixedIndexSlice(
            ctx,
            currSamples,
            0,
            colSpanW,
            cellOriginX,
            colSpanW,
            baseline,
            gainPxPerMv,
            0.9,
            1.0,
            palette.tracePrimary
          );
        }
        ctx.restore();
      });

      cellHitboxesRef.current = hitboxes;

      // Bottom Lead II rhythm strip
      const stripSpanW = Math.max(80, traceAreaW);
      const stripSec = Math.max(0.5, Math.round((stripSpanW / pxPerSec) * SAMPLE_HZ) / SAMPLE_HZ);
      const stripCycleIdx = Math.floor(simT / stripSec);
      const currCh = getChannelBuffers(stripCacheRef, stripCycleIdx, stripSec, curParams, paramsKey);
      const prevCh =
        stripCycleIdx > 0
          ? getChannelBuffers(stripCacheRef, stripCycleIdx - 1, stripSec, curParams, paramsKey)
          : null;
      const stripSweepRatio = (simT % stripSec) / stripSec;
      const sweepPx = stripSweepRatio * stripSpanW;

      const ry0 = gridHeight;
      const rBaseline = ry0 + rhythmStripHeight * 0.58;
      const currStripSamples = currCh.buffers.II;
      const prevStripSamples = prevCh?.buffers.II ?? null;

      ctx.save();
      ctx.beginPath();
      ctx.rect(calMargin, 0, stripSpanW, cssHeight);
      ctx.clip();

      if (useSweep) {
        strokeFixedIndexSlice(
          ctx,
          currStripSamples,
          0,
          sweepPx,
          calMargin,
          stripSpanW,
          rBaseline,
          gainPxPerMv,
          0.95,
          1.0,
          palette.tracePrimary
        );
        if (prevStripSamples && sweepPx + gapPx < stripSpanW) {
          strokeFixedIndexSlice(
            ctx,
            prevStripSamples,
            sweepPx + gapPx,
            stripSpanW,
            calMargin,
            stripSpanW,
            rBaseline,
            gainPxPerMv,
            0.95,
            0.48,
            palette.tracePrimary
          );
        }
        if (runningRef.current) {
          const tipMv = sampleBufferLinear(currStripSamples, stripSweepRatio);
          ctx.fillStyle = palette.traceTip;
          ctx.beginPath();
          ctx.arc(calMargin + sweepPx, rBaseline - tipMv * gainPxPerMv, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        strokeFixedIndexSlice(
          ctx,
          currStripSamples,
          0,
          stripSpanW,
          calMargin,
          stripSpanW,
          rBaseline,
          gainPxPerMv,
          isPaper ? 1.05 : 0.95,
          1.0,
          palette.tracePrimary
        );
      }
      ctx.restore();

      orderedCells.forEach((lead, idx) => {
        if (!lead) return;
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const x0 = calMargin + c * colW;
        const y0 = r * rowH;
        const regionLabel = lead.endsWith('R') ? `${lead} · VD` : `${lead} · Post.`;
        ctx.font = `600 ${leadFontPx}px "IBM Plex Mono", monospace`;
        const lw = ctx.measureText(regionLabel).width + 6;
        const lh = Math.ceil(leadFontPx + 3);
        ctx.fillStyle = palette.stampBg;
        ctx.fillRect(x0 + 3, y0 + 3, lw, lh);
        ctx.fillStyle =
          !isPaper && curSettings.activeLead === lead ? palette.hrColor : palette.textPrimary;
        ctx.fillText(regionLabel, x0 + 6, y0 + 3 + leadFontPx * 0.95);
      });

      if (curSettings.showGrid) {
        ctx.save();
        const rBotY = ry0 + rhythmStripHeight - 2;
        const show200ms = pxPerSec * 0.2 >= 18;
        const show200msLbl = pxPerSec * 0.2 >= 42;
        if (show200ms) {
          ctx.strokeStyle = palette.textAccent;
          ctx.globalAlpha = 0.55;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          for (let q = 1; calMargin + q * 0.2 * pxPerSec < cssWidth - 6; q++) {
            if (q % 5 === 0) continue;
            const x = calMargin + q * 0.2 * pxPerSec;
            ctx.moveTo(x, rBotY - 3.5);
            ctx.lineTo(x, rBotY);
          }
          ctx.stroke();
        }
        ctx.strokeStyle = palette.textAccent;
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let s = 0; calMargin + s * pxPerSec < cssWidth - 4; s++) {
          const x = calMargin + s * pxPerSec;
          ctx.moveTo(x, rBotY - 6);
          ctx.lineTo(x, rBotY);
        }
        ctx.stroke();

        const tickFontPx = Number((7.8 * zoomCompact).toFixed(1));
        ctx.font = `600 ${tickFontPx}px "IBM Plex Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        const secStep = pxPerSec >= 34 ? 1 : 2;
        for (let s = 0; calMargin + s * pxPerSec < cssWidth - 14; s += 0.2) {
          const secRound = Math.round(s * 10) / 10;
          const isWhole = Math.abs(secRound - Math.round(secRound)) < 1e-4;
          if (!isWhole && !show200msLbl) continue;
          if (isWhole && Math.round(secRound) % secStep !== 0) continue;
          const x = calMargin + secRound * pxPerSec;
          if (x < calMargin + 10) continue;
          const lbl = isWhole ? `${Math.round(secRound)}s` : `${secRound.toFixed(1)}s`;
          const tw = ctx.measureText(lbl).width + 3;
          ctx.globalAlpha = 0.68;
          ctx.fillStyle = palette.stampBg;
          ctx.fillRect(x - tw / 2, rBotY - 14, tw, 8.5);
          ctx.globalAlpha = isWhole ? 0.92 : 0.72;
          ctx.fillStyle = isWhole ? palette.textAccent : palette.textMuted;
          ctx.fillText(lbl, x, rBotY - 6);
        }
        ctx.restore();
      }

      let hrBoxW = 0;
      if (!curSettings.blindMode) {
        const displayedHr = getDisplayedHeartRate(curParams);
        const hrText = displayedHr !== null ? `FC ${displayedHr} lpm` : 'FC —';
        ctx.font = `700 ${hrFontPx}px "IBM Plex Mono", monospace`;
        hrBoxW = ctx.measureText(hrText).width + 10;
        const hrBoxH = Math.ceil(hrFontPx + 3.5);
        ctx.fillStyle = palette.stampBg;
        ctx.fillRect(cssWidth - hrBoxW - 6, ry0 + 3, hrBoxW, hrBoxH);
        ctx.fillStyle = displayedHr !== null ? palette.hrColor : palette.alertColor;
        ctx.textAlign = 'right';
        ctx.fillText(hrText, cssWidth - 10, ry0 + 3 + hrFontPx * 0.95);
        ctx.textAlign = 'left';
      }

      const stripLabel = isPortrait
        ? `II · Tira (${stripSec.toFixed(1)}s · ${curSettings.speedMmPerSec} mm/s)`
        : `II · Tira continua general (${stripSec.toFixed(1)} s · ${curSettings.speedMmPerSec} mm/s · ${curSettings.gainMmPerMv} mm/mV)`;
      ctx.font = `600 ${metaFontPx}px "IBM Plex Mono", monospace`;
      const maxLabelW = Math.max(60, cssWidth - calMargin - hrBoxW - 18);
      const labelW = Math.min(maxLabelW, ctx.measureText(stripLabel).width + 8);
      const labelH = Math.ceil(metaFontPx + 3.5);
      ctx.fillStyle = palette.stampBg;
      ctx.fillRect(calMargin + 2, ry0 + 3, labelW, labelH);
      ctx.fillStyle = palette.textAccent;
      ctx.fillText(stripLabel, calMargin + 5, ry0 + 3 + metaFontPx * 0.95, maxLabelW - 6);

      ctx.restore();
      if (runningRef.current) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [params, settings, running, resetToken, sweepEffect, resizeTick]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !onSelectLeadRef.current) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const hit = cellHitboxesRef.current.find(
      (box) => x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h
    );
    if (hit) {
      onSelectLeadRef.current(hit.lead);
    }
  };

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        data-testid="ecg-extended-container"
        className="w-full overflow-hidden border border-[#24344D] bg-[#060C0A]"
      >
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          data-ecg-export="true"
          data-sim-running={running ? 'true' : 'false'}
          style={{ height: '368px' }}
          className={`block w-full touch-pan-y ${onSelectLead ? 'cursor-pointer' : 'cursor-default'}`}
        />
      </div>

      <div className="border border-[#24344D] bg-[#131E33] p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="text-xs font-semibold text-[#EDF4FC]">
            Derivaciones Derechas (V3R–V6R) y Posteriores (V7–V9) + Tira II
          </div>
          <div className="text-[11px] text-[#889DBB] font-mono-tabular">
            IAM VD: ↑ST ≥ 0.5 mm en V3R–V4R · IAM Posterior: ↑ST ≥ 0.5 mm en V7–V9 · QTcF: {coherence.qtcFridericiaMs || '—'} ms
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[10px] font-mono-tabular text-[#889DBB] mr-0.5">Derechas:</span>
            {RIGHT_EXTENDED_LEADS.map((lead) => (
              <button
                key={lead}
                type="button"
                onClick={() => onSelectLead?.(lead)}
                className={`px-2 py-1 text-xs font-mono-tabular font-medium border transition-colors rounded-sm ${
                  settings.activeLead === lead
                    ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                    : 'bg-[#1B2942] border-[#24344D] text-[#EDF4FC] hover:border-[#BAE6FD]'
                }`}
              >
                {lead}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[10px] font-mono-tabular text-[#889DBB] mr-0.5">Post.:</span>
            {POSTERIOR_EXTENDED_LEADS.map((lead) => (
              <button
                key={lead}
                type="button"
                onClick={() => onSelectLead?.(lead)}
                className={`px-2 py-1 text-xs font-mono-tabular font-medium border transition-colors rounded-sm ${
                  settings.activeLead === lead
                    ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                    : 'bg-[#1B2942] border-[#24344D] text-[#EDF4FC] hover:border-[#20D69A]'
                }`}
              >
                {lead}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
