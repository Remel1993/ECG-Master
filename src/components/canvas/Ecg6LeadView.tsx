import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  generateTwelveLeadChunk,
  getDisplayedHeartRate,
  validateEcgCoherence,
} from '../../engine/ecgMath';
import { EcgParameters, LeadName, MonitorSettings, StandardLeadName } from '../../types/ecg';
import { EcgCanvasPalette, getEcgPalette } from '../../utils/ecgCanvasTheme';
import { processMonitorAudioSweep } from '../../utils/monitorAudio';

interface Ecg6LeadViewProps {
  params: EcgParameters;
  settings: MonitorSettings;
  running?: boolean;
  resetToken?: number;
  sweepEffect?: boolean;
  onSelectLead?: (lead: LeadName) => void;
  audioEnabled?: boolean;
  spo2?: number;
}

const FRONTAL_LEADS: StandardLeadName[] = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF'];
const SAMPLE_HZ = 500;

function get6LeadGeometry(
  cssWidth: number,
  cssHeight: number,
  isPortrait: boolean,
  isCompactLandscape: boolean,
  curSettings: MonitorSettings
) {
  const cols = isPortrait ? 2 : 3;
  const rows = isPortrait ? 3 : 2;
  const rhythmStripHeight = isCompactLandscape ? 72 : 84;
  const pxPerMm = (isPortrait ? 2.15 : isCompactLandscape ? 2.2 : 2.55) * curSettings.zoom;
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
  buffers: Record<StandardLeadName, Float32Array>;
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

  const firstInteriorIdx = Math.ceil(startRatio * maxIdx);
  const lastInteriorIdx = Math.floor(endRatio * maxIdx);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const startMv = sampleBufferLinear(buf, startRatio);
  ctx.moveTo(originX + startPx, baselineY - startMv * gainPxPerMv);

  for (let i = firstInteriorIdx; i <= lastInteriorIdx; i++) {
    const x = originX + (i / maxIdx) * spanW;
    const y = baselineY - buf[i] * gainPxPerMv;
    ctx.lineTo(x, y);
  }

  const endMv = sampleBufferLinear(buf, endRatio);
  ctx.lineTo(originX + endPx, baselineY - endMv * gainPxPerMv);

  ctx.stroke();
  ctx.restore();
}

export const Ecg6LeadView: React.FC<Ecg6LeadViewProps> = ({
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
  const bgKeyRef = useRef<string>('');
  const coherence = useMemo(() => validateEcgCoherence(params), [params]);
  const [resizeTick, setResizeTick] = useState(0);

  const paramsRef = useRef(params);
  const settingsRef = useRef(settings);
  const runningRef = useRef(running);
  const sweepEffectRef = useRef(sweepEffect);
  const onSelectLeadRef = useRef(onSelectLead);
  const audioEnabledRef = useRef(audioEnabled);
  const spo2Ref = useRef(spo2);

  paramsRef.current = params;
  settingsRef.current = settings;
  runningRef.current = running;
  sweepEffectRef.current = sweepEffect;
  onSelectLeadRef.current = onSelectLead;
  audioEnabledRef.current = audioEnabled;
  spo2Ref.current = spo2;

  const simTimeRef = useRef(16.4);
  const lastBeepSimTimeRef = useRef(-10);
  const lastSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const colCacheRef = useRef<{ prev: CycleCache | null; curr: CycleCache | null }>({
    prev: null,
    curr: null,
  });
  const stripCacheRef = useRef<{ prev: CycleCache | null; curr: CycleCache | null }>({
    prev: null,
    curr: null,
  });
  const cellHitboxesRef = useRef<
    Array<{ lead: LeadName; x: number; y: number; w: number; h: number }>
  >([]);

  useEffect(() => {
    if (resetToken === 0) return;
    simTimeRef.current = 0;
    lastBeepSimTimeRef.current = -10;
    colCacheRef.current = { prev: null, curr: null };
    stripCacheRef.current = { prev: null, curr: null };
  }, [resetToken]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const handleResize = () => {
      const w = Math.round(el.clientWidth);
      const h = typeof window !== 'undefined' ? window.innerHeight : 800;
      if (Math.abs(w - lastSizeRef.current.w) >= 2 || Math.abs(h - lastSizeRef.current.h) >= 12) {
        lastSizeRef.current = { w, h };
        if (!runningRef.current) {
          setResizeTick((t) => t + 1);
        }
      }
    };
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    observer?.observe(el);
    window.addEventListener('resize', handleResize);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastPerf = performance.now();

    const getChannelBuffers = (
      cacheRef: React.MutableRefObject<{ prev: CycleCache | null; curr: CycleCache | null }>,
      cycleIndex: number,
      durationSec: number,
      p: EcgParameters,
      paramsKey: string
    ): CycleCache => {
      const cache = cacheRef.current;
      if (
        cache.curr &&
        cache.curr.cycleIndex === cycleIndex &&
        cache.curr.durationSec === durationSec &&
        cache.curr.paramsKey === paramsKey
      ) {
        return cache.curr;
      }
      if (
        cache.prev &&
        cache.prev.cycleIndex === cycleIndex &&
        cache.prev.durationSec === durationSec &&
        cache.prev.paramsKey === paramsKey
      ) {
        return cache.prev;
      }
      const sampleCount = Math.max(41, Math.round(durationSec * SAMPLE_HZ) + 1);
      const buffers = generateTwelveLeadChunk(
        p,
        Math.max(0, cycleIndex * durationSec),
        sampleCount,
        SAMPLE_HZ
      );
      const created: CycleCache = { cycleIndex, durationSec, paramsKey, buffers };
      if (
        cache.curr &&
        cache.curr.paramsKey === paramsKey &&
        cache.curr.durationSec === durationSec &&
        cache.curr.cycleIndex === cycleIndex - 1
      ) {
        cache.prev = cache.curr;
      } else if (
        !cache.curr ||
        cache.curr.paramsKey !== paramsKey ||
        cache.curr.durationSec !== durationSec
      ) {
        cache.prev = null;
      }
      cache.curr = created;
      return created;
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
      const key = `${cssWidth}|${cssHeight}|${dpr}|${isPortrait}|${isCompactLandscape}|${curSettings.showGrid}|${curSettings.showCalibration}|${curSettings.zoom}|${curSettings.speedMmPerSec}|${curSettings.gainMmPerMv}|${curSettings.activeLead}|${curSettings.displayTheme ?? 'monitor'}`;
      if (bgCanvasRef.current && bgKeyRef.current === key) {
        return bgCanvasRef.current;
      }

      const bg = bgCanvasRef.current ?? document.createElement('canvas');
      bgCanvasRef.current = bg;
      bg.width = Math.floor(cssWidth * dpr);
      bg.height = Math.floor(cssHeight * dpr);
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
      } = get6LeadGeometry(cssWidth, cssHeight, isPortrait, isCompactLandscape, curSettings);

      const ry0 = gridHeight;
      const rBaseline = ry0 + rhythmStripHeight * 0.58;

      if (curSettings.showGrid) {
        for (let r = 0; r < rows; r++) {
          const y0 = r * rowH;
          const baseline = y0 + rowH * 0.58;
          // Calibration left gutter aligned to row baseline
          if (calMargin > 0) {
            drawCellAlignedGrid(bctx, 0, y0, calMargin, rowH, calMargin, baseline, pxPerMm, palette);
          }
          for (let c = 0; c < cols; c++) {
            const x0 = calMargin + c * colW;
            drawCellAlignedGrid(bctx, x0, y0, colW, rowH, x0 + 3, baseline, pxPerMm, palette);
          }
        }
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

      const orderedLeads: LeadName[] = isPortrait
        ? ['I', 'aVR', 'II', 'aVL', 'III', 'aVF']
        : ['I', 'II', 'III', 'aVR', 'aVL', 'aVF'];
      if (palette.activeBorder !== 'transparent') {
        orderedLeads.forEach((lead, idx) => {
          if (curSettings.activeLead === lead) {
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

      if (curSettings.showCalibration) {
        const calH = 1.0 * gainPxPerMv;
        const pulseStartX = 6;
        bctx.strokeStyle = palette.tracePrimary;
        bctx.lineWidth = 0.95;
        for (let r = 0; r < rows; r++) {
          const baseline = r * rowH + rowH * 0.58;
          bctx.beginPath();
          bctx.moveTo(3, baseline);
          bctx.lineTo(pulseStartX, baseline);
          bctx.lineTo(pulseStartX, baseline - calH);
          bctx.lineTo(pulseStartX + pulseW, baseline - calH);
          bctx.lineTo(pulseStartX + pulseW, baseline);
          bctx.lineTo(pulseStartX + pulseW + 3, baseline);
          bctx.stroke();
        }
      }

      bctx.strokeStyle = palette.divider;
      bctx.lineWidth = 1;
      bctx.beginPath();
      bctx.moveTo(0, ry0);
      bctx.lineTo(cssWidth, ry0);
      bctx.stroke();

      if (curSettings.showCalibration) {
        const calH = 1.0 * gainPxPerMv;
        const pulseStartX = 6;
        bctx.beginPath();
        bctx.strokeStyle = palette.tracePrimary;
        bctx.lineWidth = 0.95;
        bctx.moveTo(3, rBaseline);
        bctx.lineTo(pulseStartX, rBaseline);
        bctx.lineTo(pulseStartX, rBaseline - calH);
        bctx.lineTo(pulseStartX + pulseW, rBaseline - calH);
        bctx.lineTo(pulseStartX + pulseW, rBaseline);
        bctx.lineTo(pulseStartX + pulseW + 3, rBaseline);
        bctx.stroke();
      }

      bctx.restore();
      bgKeyRef.current = key;
      return bg;
    };

    const drawFrame = (now: number) => {
      const dtReal = Math.min(0.05, Math.max(0, (now - lastPerf) / 1000));
      lastPerf = now;
      if (runningRef.current) {
        const prevT = simTimeRef.current;
        const nextT = prevT + dtReal;
        simTimeRef.current = nextT;
        if (audioEnabledRef.current && dtReal > 0) {
          lastBeepSimTimeRef.current = processMonitorAudioSweep(
            prevT,
            nextT,
            lastBeepSimTimeRef.current,
            paramsRef.current,
            spo2Ref.current
          );
        }
      }

      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) {
        if (runningRef.current) rafId = requestAnimationFrame(drawFrame);
        return;
      }

      const curParams = paramsRef.current;
      const curSettings = settingsRef.current;
      const isPaper = curSettings.displayTheme === 'paper';
      const useSweep = sweepEffectRef.current;
      const palette = getEcgPalette(curSettings.displayTheme);

      const cssWidth = Math.max(240, Math.round(container.clientWidth));
      const viewportH = typeof window !== 'undefined' ? window.innerHeight : 800;
      const isPortrait = cssWidth < 560;
      const isCompactLandscape = !isPortrait && viewportH < 520;

      const cols = isPortrait ? 2 : 3;
      const rows = isPortrait ? 3 : 2;
      const rhythmStripHeight = isCompactLandscape ? 72 : 84;
      const cssHeight = isCompactLandscape ? 290 : isPortrait ? 356 : 368;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.floor(cssWidth * dpr);
      const targetH = Math.floor(cssHeight * dpr);
      if (
        canvas.style.height !== `${cssHeight}px` ||
        canvas.width !== targetW ||
        canvas.height !== targetH
      ) {
        canvas.style.height = `${cssHeight}px`;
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
        pxPerSec,
        gainPxPerMv,
        calMargin,
        gridHeight,
        traceAreaW,
        colW,
        rowH,
      } = get6LeadGeometry(cssWidth, cssHeight, isPortrait, isCompactLandscape, curSettings);

      const paramsKey = JSON.stringify(curParams);
      const simT = simTimeRef.current;
      const gapPx = 14;

      // 1. All 6 frontal leads share the exact same simultaneous compás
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

      const orderedLeads: StandardLeadName[] = isPortrait
        ? ['I', 'aVR', 'II', 'aVL', 'III', 'aVF']
        : ['I', 'II', 'III', 'aVR', 'aVL', 'aVF'];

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

      orderedLeads.forEach((lead, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const x0 = calMargin + c * colW;
        const y0 = r * rowH;
        const cellOriginX = x0 + colInset;
        const baseline = y0 + rowH * 0.58;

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

      // 2. Bottom Lead II rhythm strip (independent general continuous time window)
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

      orderedLeads.forEach((lead, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const x0 = calMargin + c * colW;
        const y0 = r * rowH;
        ctx.font = `600 ${leadFontPx}px "IBM Plex Mono", monospace`;
        const lw = ctx.measureText(lead).width + 6;
        const lh = Math.ceil(leadFontPx + 3);
        ctx.fillStyle = palette.stampBg;
        ctx.fillRect(x0 + 3, y0 + 3, lw, lh);
        ctx.fillStyle =
          !isPaper && curSettings.activeLead === lead ? palette.hrColor : palette.textPrimary;
        ctx.fillText(lead, x0 + 6, y0 + 3 + leadFontPx * 0.95);
      });

      // Dynamic calibrated time ticks along the bottom of the rhythm strip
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
        data-testid="ecg-6lead-container"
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
            Plano Frontal (6 Derivaciones de Miembros) + Tira de Ritmo
          </div>
          <div className="text-[11px] text-[#889DBB] font-mono-tabular">
            Einthoven: II = I + III · Goldberger: aVR + aVL + aVF = 0 · QTcF (Fridericia): {coherence.qtcFridericiaMs || '—'} ms (QTcB {coherence.qtcBazettMs || '—'})
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {FRONTAL_LEADS.map((lead) => (
            <button
              key={lead}
              type="button"
              onClick={() => onSelectLead?.(lead)}
              className={`px-2.5 py-1.5 text-xs font-mono-tabular font-medium border transition-colors rounded-sm ${
                settings.activeLead === lead
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                  : 'bg-[#1B2942] border-[#24344D] text-[#EDF4FC] hover:border-[#BAE6FD]'
              }`}
            >
              {lead}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
