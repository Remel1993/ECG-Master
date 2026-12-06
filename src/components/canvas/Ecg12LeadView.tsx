import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  generateTwelveLeadChunk,
  getDisplayedHeartRate,
  sampleAllLeadsAtTime,
  validateEcgCoherence,
} from '../../engine/ecgMath';
import { EcgParameters, LeadName, MonitorSettings } from '../../types/ecg';
import { ClinicalLeadSelector } from '../ui/ClinicalLeadSelector';

interface Ecg12LeadViewProps {
  params: EcgParameters;
  settings: MonitorSettings;
  running?: boolean;
  resetToken?: number;
  sweepEffect?: boolean;
  onSelectLead?: (lead: LeadName) => void;
  hideSummaryCards?: boolean;
}

const LEAD_COLUMNS: LeadName[][] = [
  ['I', 'II', 'III'],
  ['aVR', 'aVL', 'aVF'],
  ['V1', 'V2', 'V3'],
  ['V4', 'V5', 'V6'],
];

const SAMPLE_HZ = 500; // 2 ms resolution locked to buffer indices (zero aliasing/flicker)

function get12LeadGeometry(
  cssWidth: number,
  cssHeight: number,
  isPortrait: boolean,
  isCompactLandscape: boolean,
  curSettings: MonitorSettings
) {
  const cols = isPortrait ? 2 : 4;
  const rows = isPortrait ? 6 : 3;
  const rhythmStripHeight = isCompactLandscape ? 68 : isPortrait ? 78 : 84;
  const pxPerMm = (isPortrait ? 1.85 : isCompactLandscape ? 1.95 : 2.25) * curSettings.zoom;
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
  pxPerMm: number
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
    drawPass(pxPerMm, 'rgba(38, 72, 92, 0.14)', 0.5);
  }
  drawPass(pxPerMm * 5, 'rgba(46, 92, 115, 0.28)', 0.75);
  bctx.restore();
}

interface CycleCache {
  cycleIndex: number;
  durationSec: number;
  paramsKey: string;
  buffers: Record<LeadName, Float32Array>;
}

interface StripCache {
  cycleIndex: number;
  durationSec: number;
  paramsKey: string;
  samples: Float32Array;
}

function sampleBufferLinear(buf: Float32Array, normRatio: number): number {
  const maxIdx = buf.length - 1;
  const clamped = Math.max(0, Math.min(maxIdx, normRatio * maxIdx));
  const i0 = Math.floor(clamped);
  const i1 = Math.min(maxIdx, i0 + 1);
  const frac = clamped - i0;
  return buf[i0] * (1 - frac) + buf[i1] * frac;
}

/**
 * Draws a horizontal slice [startPx, endPx] using fixed buffer indices so
 * interior vertices NEVER shift horizontal phase across frames (eliminates QRS peak strobing).
 */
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
  alpha: number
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
  ctx.strokeStyle = '#00F068';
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

export const Ecg12LeadView: React.FC<Ecg12LeadViewProps> = ({
  params,
  settings,
  running = true,
  resetToken = 0,
  sweepEffect = true,
  onSelectLead,
  hideSummaryCards = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgKeyRef = useRef<string>('');
  const [compareLeads, setCompareLeads] = useState<[LeadName, LeadName]>(['II', 'V1']);
  const [resizeTick, setResizeTick] = useState(0);

  const paramsRef = useRef(params);
  const settingsRef = useRef(settings);
  const runningRef = useRef(running);
  const sweepEffectRef = useRef(sweepEffect);
  const onSelectLeadRef = useRef(onSelectLead);

  paramsRef.current = params;
  settingsRef.current = settings;
  runningRef.current = running;
  sweepEffectRef.current = sweepEffect;
  onSelectLeadRef.current = onSelectLead;

  // Start beyond one sweep cycle so both current and previous cycles are immediately populated
  const simTimeRef = useRef(6.2);
  const lastSizeRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const channelCacheRef = useRef<{ prev: CycleCache | null; curr: CycleCache | null }>({
    prev: null,
    curr: null,
  });
  const stripCacheRef = useRef<{ prev: StripCache | null; curr: StripCache | null }>({
    prev: null,
    curr: null,
  });

  // Track layout cells for click-to-isolate lead
  const cellHitboxesRef = useRef<
    Array<{ lead: LeadName; x: number; y: number; w: number; h: number }>
  >([]);

  const coherence = useMemo(() => validateEcgCoherence(params), [params]);

  useEffect(() => {
    if (resetToken === 0) return;
    simTimeRef.current = 0;
    channelCacheRef.current = { prev: null, curr: null };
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
        // When running, drawFrame already picks up new dimensions on the very next frame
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
      cycleIndex: number,
      durationSec: number,
      p: EcgParameters,
      paramsKey: string
    ): CycleCache => {
      const cache = channelCacheRef.current;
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

      // +1 ensures buf[sampleCount - 1] lands exactly on startTimeSec + durationSec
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

    const getStripBuffer = (
      cycleIndex: number,
      durationSec: number,
      p: EcgParameters,
      paramsKey: string
    ): StripCache => {
      const cache = stripCacheRef.current;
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

      const sampleCount = Math.max(81, Math.round(durationSec * SAMPLE_HZ) + 1);
      const samples = new Float32Array(sampleCount);
      const startSec = Math.max(0, cycleIndex * durationSec);
      const dt = 1 / SAMPLE_HZ;
      for (let i = 0; i < sampleCount; i++) {
        samples[i] = sampleAllLeadsAtTime(startSec + i * dt, p).II;
      }
      const created: StripCache = { cycleIndex, durationSec, paramsKey, samples };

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
      curSettings: MonitorSettings
    ): HTMLCanvasElement | null => {
      const key = `${cssWidth}|${cssHeight}|${dpr}|${isPortrait}|${isCompactLandscape}|${curSettings.showGrid}|${curSettings.showCalibration}|${curSettings.zoom}|${curSettings.speedMmPerSec}|${curSettings.gainMmPerMv}|${curSettings.activeLead}`;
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

      bctx.fillStyle = '#03080C';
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
      } = get12LeadGeometry(cssWidth, cssHeight, isPortrait, isCompactLandscape, curSettings);

      const ry0 = gridHeight;
      const rBaseline = ry0 + rhythmStripHeight * 0.58;

      if (curSettings.showGrid) {
        for (let r = 0; r < rows; r++) {
          const y0 = r * rowH;
          const baseline = y0 + rowH * 0.58;
          if (calMargin > 0) {
            drawCellAlignedGrid(bctx, 0, y0, calMargin, rowH, calMargin, baseline, pxPerMm);
          }
          for (let c = 0; c < cols; c++) {
            const x0 = calMargin + c * colW;
            drawCellAlignedGrid(bctx, x0, y0, colW, rowH, x0 + 3, baseline, pxPerMm);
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
          pxPerMm
        );
      }

      // Hairline channel dividers
      bctx.strokeStyle = 'rgba(25, 42, 55, 0.85)';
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

      // Highlight active lead frame subtly
      const orderedGrid: LeadName[] = isPortrait
        ? ['I', 'V1', 'II', 'V2', 'III', 'V3', 'aVR', 'V4', 'aVL', 'V5', 'aVF', 'V6']
        : ['I', 'aVR', 'V1', 'V4', 'II', 'aVL', 'V2', 'V5', 'III', 'aVF', 'V3', 'V6'];
      orderedGrid.forEach((lead, idx) => {
        if (curSettings.activeLead === lead) {
          const r = Math.floor(idx / cols);
          const c = idx % cols;
          const x0 = calMargin + c * colW;
          const y0 = r * rowH;
          bctx.strokeStyle = 'rgba(0, 240, 104, 0.35)';
          bctx.lineWidth = 1;
          bctx.strokeRect(x0 + 0.5, y0 + 0.5, colW - 1, rowH - 1);
        }
      });

      // Row calibration pulses (exact 1.0 mV tall × 200 ms wide)
      if (curSettings.showCalibration) {
        const calH = 1.0 * gainPxPerMv;
        const pulseStartX = 6;
        bctx.strokeStyle = '#00F068';
        bctx.lineWidth = 0.9;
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

      // Bottom Lead II divider + calibration pulse
      bctx.strokeStyle = 'rgba(25, 42, 55, 0.95)';
      bctx.lineWidth = 1;
      bctx.beginPath();
      bctx.moveTo(0, ry0);
      bctx.lineTo(cssWidth, ry0);
      bctx.stroke();

      if (curSettings.showCalibration) {
        const calH = 1.0 * gainPxPerMv;
        const pulseStartX = 6;
        bctx.beginPath();
        bctx.strokeStyle = '#00F068';
        bctx.lineWidth = 0.9;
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
        simTimeRef.current += dtReal;
      }

      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) {
        if (runningRef.current) rafId = requestAnimationFrame(drawFrame);
        return;
      }

      const curParams = paramsRef.current;
      const curSettings = settingsRef.current;
      const useSweep = sweepEffectRef.current;

      const cssWidth = Math.max(300, Math.round(container.clientWidth));
      const viewportH = typeof window !== 'undefined' ? window.innerHeight : 800;
      const isPortrait = cssWidth < 560;
      const isCompactLandscape = !isPortrait && viewportH < 520;

      const cols = isPortrait ? 2 : 4;
      const rows = isPortrait ? 6 : 3;
      const rhythmStripHeight = isCompactLandscape ? 68 : isPortrait ? 78 : 84;
      const cssHeight = isCompactLandscape ? 316 : isPortrait ? 516 : 412;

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
        curSettings
      );
      if (bgCanvas) {
        ctx.drawImage(bgCanvas, 0, 0, cssWidth, cssHeight);
      } else {
        ctx.fillStyle = '#03080C';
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
      } = get12LeadGeometry(cssWidth, cssHeight, isPortrait, isCompactLandscape, curSettings);

      const cellTraceW = Math.max(24, colW - 6);
      const stripInnerW = Math.max(60, traceAreaW - 4);
      const channelSec = Number((cellTraceW / pxPerSec).toFixed(4));
      const stripSec = Number((stripInnerW / pxPerSec).toFixed(4));
      const paramsKey = JSON.stringify(curParams);
      const simT = simTimeRef.current;

      const chCycleIdx = Math.floor(simT / channelSec);
      const currCh = getChannelBuffers(chCycleIdx, channelSec, curParams, paramsKey);
      const prevCh =
        chCycleIdx > 0
          ? getChannelBuffers(chCycleIdx - 1, channelSec, curParams, paramsKey)
          : null;

      const sweepRatio = (simT % channelSec) / channelSec;

      const orderedGrid: LeadName[] = isPortrait
        ? ['I', 'V1', 'II', 'V2', 'III', 'V3', 'aVR', 'V4', 'aVL', 'V5', 'aVF', 'V6']
        : ['I', 'aVR', 'V1', 'V4', 'II', 'aVL', 'V2', 'V5', 'III', 'aVF', 'V3', 'V6'];

      const hitboxes: Array<{ lead: LeadName; x: number; y: number; w: number; h: number }> = [];

      orderedGrid.forEach((lead, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const x0 = calMargin + c * colW;
        const y0 = r * rowH;
        const cellInnerX = x0 + 3;
        const cellTraceW = Math.max(24, colW - 6);
        const baseline = y0 + rowH * 0.58;

        hitboxes.push({ lead, x: x0, y: y0, w: colW, h: rowH });

        ctx.save();
        ctx.beginPath();
        ctx.rect(x0 + 1, y0 + 1, colW - 2, rowH - 2);
        ctx.clip();

        const currSamples = currCh.buffers[lead];
        const prevSamples = prevCh?.buffers[lead] ?? null;

        if (useSweep) {
          const sweepPx = sweepRatio * cellTraceW;
          const gapPx = Math.min(12, cellTraceW * 0.06);
          strokeFixedIndexSlice(
            ctx,
            currSamples,
            0,
            sweepPx,
            cellInnerX,
            cellTraceW,
            baseline,
            gainPxPerMv,
            0.85,
            1.0
          );
          if (prevSamples && sweepPx + gapPx < cellTraceW) {
            strokeFixedIndexSlice(
              ctx,
              prevSamples,
              sweepPx + gapPx,
              cellTraceW,
              cellInnerX,
              cellTraceW,
              baseline,
              gainPxPerMv,
              0.85,
              0.48
            );
          }

          if (runningRef.current) {
            const tipMv = sampleBufferLinear(currSamples, sweepRatio);
            ctx.fillStyle = '#E6FFF0';
            ctx.beginPath();
            ctx.arc(cellInnerX + sweepPx, baseline - tipMv * gainPxPerMv, 1.25, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          strokeFixedIndexSlice(
            ctx,
            currSamples,
            0,
            cellTraceW,
            cellInnerX,
            cellTraceW,
            baseline,
            gainPxPerMv,
            0.85,
            1.0
          );
        }

        ctx.restore();

        // Compact crisp lead stamp
        ctx.fillStyle = 'rgba(3, 8, 12, 0.82)';
        ctx.fillRect(x0 + 3, y0 + 3, lead.length > 2 ? 26 : 18, 13);
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.fillStyle = curSettings.activeLead === lead ? '#00F068' : '#E6EFF4';
        ctx.fillText(lead, x0 + 5, y0 + 13);
      });

      cellHitboxesRef.current = hitboxes;

      // Bottom continuous Lead II Rhythm Strip
      const ry0 = gridHeight;
      const rBaseline = ry0 + rhythmStripHeight * 0.58;
      const stripCycleIdx = Math.floor(simT / stripSec);
      const currStrip = getStripBuffer(stripCycleIdx, stripSec, curParams, paramsKey);
      const prevStrip =
        stripCycleIdx > 0
          ? getStripBuffer(stripCycleIdx - 1, stripSec, curParams, paramsKey)
          : null;
      const stripSweepRatio = (simT % stripSec) / stripSec;

      ctx.save();
      ctx.beginPath();
      ctx.rect(calMargin, ry0 + 1, stripInnerW, rhythmStripHeight - 2);
      ctx.clip();

      if (useSweep) {
        const sweepPx = stripSweepRatio * stripInnerW;
        const gapPx = 16;
        strokeFixedIndexSlice(
          ctx,
          currStrip.samples,
          0,
          sweepPx,
          calMargin,
          stripInnerW,
          rBaseline,
          gainPxPerMv,
          0.95,
          1.0
        );
        if (prevStrip && sweepPx + gapPx < stripInnerW) {
          strokeFixedIndexSlice(
            ctx,
            prevStrip.samples,
            sweepPx + gapPx,
            stripInnerW,
            calMargin,
            stripInnerW,
            rBaseline,
            gainPxPerMv,
            0.95,
            0.48
          );
        }
        if (runningRef.current) {
          const tipMv = sampleBufferLinear(currStrip.samples, stripSweepRatio);
          ctx.fillStyle = '#E6FFF0';
          ctx.beginPath();
          ctx.arc(calMargin + sweepPx, rBaseline - tipMv * gainPxPerMv, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        strokeFixedIndexSlice(
          ctx,
          currStrip.samples,
          0,
          stripInnerW,
          calMargin,
          stripInnerW,
          rBaseline,
          gainPxPerMv,
          0.95,
          1.0
        );
      }
      ctx.restore();

      const stripLabel = isPortrait
        ? `II · Tira (${stripSec.toFixed(1)}s · ${curSettings.speedMmPerSec} mm/s)`
        : `II · Tira continua panorámica (${stripSec.toFixed(1)} s · ${curSettings.speedMmPerSec} mm/s · ${curSettings.gainMmPerMv} mm/mV)`;
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      const labelW = ctx.measureText(stripLabel).width + 8;
      ctx.fillStyle = 'rgba(3, 8, 12, 0.82)';
      ctx.fillRect(calMargin + 2, ry0 + 3, labelW, 14);
      ctx.fillStyle = '#38BDF8';
      ctx.fillText(stripLabel, calMargin + 5, ry0 + 13);

      const displayedHr = getDisplayedHeartRate(curParams);
      const hrText = displayedHr !== null ? `FC ${displayedHr} lpm` : 'FC —';
      ctx.font = '700 10.5px "IBM Plex Mono", monospace';
      const hrW = ctx.measureText(hrText).width + 10;
      ctx.fillStyle = 'rgba(3, 8, 12, 0.84)';
      ctx.fillRect(cssWidth - hrW - 6, ry0 + 3, hrW, 14);
      ctx.fillStyle = displayedHr !== null ? '#00F068' : '#EF4444';
      ctx.textAlign = 'right';
      ctx.fillText(hrText, cssWidth - 10, ry0 + 13);
      ctx.textAlign = 'left';

      ctx.restore();
      if (runningRef.current) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [params, settings, running, resetToken, sweepEffect, resizeTick]);

  // Comparison overlay canvas (strictly calibrated to 1 mm / 5 mm squares)
  const compareCanvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = compareCanvasRef.current;
    if (!c) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(280, Math.round(c.clientWidth || 460));
    const height = 104;
    c.width = Math.floor(width * dpr);
    c.height = Math.floor(height * dpr);
    const ctx = c.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#03080C';
    ctx.fillRect(0, 0, width, height);

    const pxPerMm = 2.6 * settings.zoom;
    const pxPerSec = settings.speedMmPerSec * pxPerMm;
    const gainPxPerMv = settings.gainMmPerMv * pxPerMm;
    const baseline = height * 0.58;

    if (settings.showGrid) {
      drawCellAlignedGrid(ctx, 0, 0, width, height, 0, baseline, pxPerMm);
    } else {
      ctx.strokeStyle = 'rgba(46, 92, 115, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, baseline);
      ctx.lineTo(width, baseline);
      ctx.stroke();
    }

    const hz = 500;
    const dur = width / pxPerSec;
    const sampleCount = Math.max(41, Math.round(dur * hz) + 1);
    const buffers = generateTwelveLeadChunk(params, 0, sampleCount, hz);

    const drawCompare = (lead: LeadName, color: string) => {
      const arr = buffers[lead];
      const denom = Math.max(1, arr.length - 1);
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.0;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      for (let i = 0; i < arr.length; i++) {
        const x = (i / denom) * width;
        const y = baseline - arr[i] * gainPxPerMv;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    drawCompare(compareLeads[1], '#38BDF8');
    drawCompare(compareLeads[0], '#00F068');
    ctx.restore();
  }, [
    params,
    settings.gainMmPerMv,
    settings.speedMmPerSec,
    settings.zoom,
    settings.showGrid,
    compareLeads,
    resizeTick,
  ]);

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
      {!hideSummaryCards && (
        <div className="grid grid-cols-2 sm:grid-cols-5 border border-[#192A37] bg-[#0A131A] divide-y sm:divide-y-0 sm:divide-x divide-[#192A37]">
          <div className="px-3 py-2">
            <div className="text-[11px] text-[#839BA8]">Frecuencia</div>
            <div className="text-base font-semibold font-mono-tabular text-[#00F068]">
              {params.rhythmId === 'asystole' || params.rhythmId === 'vfib' ? '—' : `${params.heartRate} lpm`}
            </div>
          </div>
          <div className="px-3 py-2">
            <div className="text-[11px] text-[#839BA8]">Intervalo PR</div>
            <div className="text-base font-semibold font-mono-tabular text-[#E6EFF4]">
              {params.pWaveMv <= 0.01 ? 'N/A' : `${params.prIntervalMs} ms`}
            </div>
          </div>
          <div className="px-3 py-2">
            <div className="text-[11px] text-[#839BA8]">Duración QRS</div>
            <div className="text-base font-semibold font-mono-tabular text-[#E6EFF4]">{params.qrsDurationMs} ms</div>
          </div>
          <div className="px-3 py-2">
            <div className="text-[11px] text-[#839BA8]">QT / QTc (Bazett)</div>
            <div className="text-base font-semibold font-mono-tabular text-[#38BDF8]">
              {params.qtIntervalMs} / {coherence.qtcBazettMs || '—'} ms
            </div>
          </div>
          <div className="px-3 py-2 col-span-2 sm:col-span-1">
            <div className="text-[11px] text-[#839BA8]">Eje Frontal</div>
            <div className="text-base font-semibold font-mono-tabular text-[#E6EFF4]">{params.axisDegrees}°</div>
          </div>
        </div>
      )}

      <div
        ref={containerRef}
        data-testid="ecg-12lead-container"
        className="w-full overflow-hidden border border-[#192A37] bg-[#03080C]"
      >
        <canvas
          ref={canvasRef}
          onClick={handleCanvasClick}
          data-sim-running={running ? 'true' : 'false'}
          style={{ height: '412px' }}
          className={`block w-full touch-pan-y ${onSelectLead ? 'cursor-pointer' : 'cursor-default'}`}
        />
      </div>

      {/* Hairline-divided clinical lead inspection & overlay comparator */}
      <div className="grid grid-cols-1 lg:grid-cols-2 border border-[#192A37] bg-[#0A131A] divide-y lg:divide-y-0 lg:divide-x divide-[#192A37]">
        <div className="p-3.5">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <h4 className="text-xs font-semibold text-[#E6EFF4]">
              Aislar derivación en monitor continuo
            </h4>
            <span className="text-[11px] text-[#839BA8] font-mono-tabular whitespace-nowrap shrink-0">
              Einthoven: II = I + III
            </span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-1">
            {LEAD_COLUMNS.flat().map((lead) => (
              <button
                key={lead}
                type="button"
                onClick={() => onSelectLead?.(lead)}
                className={`px-2 py-1.5 text-xs font-mono-tabular font-medium border transition-colors ${
                  settings.activeLead === lead
                    ? 'bg-[#00F068]/15 border-[#00F068] text-[#00F068]'
                    : 'bg-[#0F1B24] border-[#192A37] text-[#E6EFF4] hover:border-[#38BDF8]'
                }`}
              >
                {lead}
              </button>
            ))}
          </div>
        </div>

        <div className="p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <h4 className="text-xs font-semibold text-[#E6EFF4]">Superponer morfologías</h4>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <ClinicalLeadSelector
                label="A:"
                value={compareLeads[0]}
                accentColor="green"
                onChange={(lead) => {
                  if (lead) setCompareLeads([lead, compareLeads[1]]);
                }}
              />
              <ClinicalLeadSelector
                label="B:"
                value={compareLeads[1]}
                accentColor="blue"
                onChange={(lead) => {
                  if (lead) setCompareLeads([compareLeads[0], lead]);
                }}
              />
            </div>
          </div>
          <canvas
            ref={compareCanvasRef}
            className="w-full h-[104px] border border-[#192A37] bg-[#03080C]"
          />
        </div>
      </div>
    </div>
  );
};
